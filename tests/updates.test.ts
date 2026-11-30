import { NodeServices } from "@effect/platform-node";
import { describe, expect, it } from "@effect/vitest";
import { Effect, FileSystem, Layer, Path, Stream } from "effect";
import { buildUpdateReport, updates } from "../src/commands/Updates.js";
import {
  DeletedOriginError,
  latestPathSha,
  originExists,
  parseOrigin,
  UpstreamDecodeError,
  UpstreamStatusError,
  UpstreamTransportError,
} from "../src/imports/upstream.js";
import {
  CommandError,
  CommandExecutor,
  type CommandExecutorService,
} from "../src/services/CommandExecutor.js";
import type { Mutable } from "effect/Types";
import {
  type ImportMetadata,
  SKILLS_FILE,
  renderSkillsFile,
} from "../src/imports/metadata.js";
import { withSkillsCli } from "./helpers/skills-cli.js";
import { writeImportsFixture } from "./helpers/skills-file.js";
import { fakeGitHub, type FakeGitHubHandlers } from "./helpers/fake-github.js";
import {
  GitHub,
  GitHubError,
  NetworkUnavailableError,
} from "../src/services/GitHub.js";

const sha = (character: string) => character.repeat(40);

const originUrl = "https://github.com/org/repo/tree/main/example";

const githubLayer = (overrides: FakeGitHubHandlers = {}) =>
  Layer.succeed(
    GitHub,
    fakeGitHub({
      run: () => Effect.succeed(""),
      apiJson: () => Effect.succeed([{ sha: sha("b") }]),
      ...overrides,
    }),
  );

const commandLayer = (overrides: Partial<CommandExecutorService> = {}) =>
  withSkillsCli(
    Layer.succeed(CommandExecutor, {
      capture: () => Effect.succeed({ stdout: "", stderr: "", exitCode: 0 }),
      run: () => Effect.succeed(""),
      exitCode: () => Effect.succeed(0),
      inherit: () => Effect.succeed(0),
      stream: () => Stream.empty,
      ...overrides,
    }),
  );

const snapshotLayer = (skillContent: string, pinnedContent = skillContent) =>
  withSkillsCli(
    Layer.effect(
      CommandExecutor,
      Effect.gen(function* () {
        const fs = yield* FileSystem.FileSystem;
        const path = yield* Path.Path;
        const pinned = new Set<string>();

        return CommandExecutor.of({
          capture: () =>
            Effect.succeed({ stdout: "", stderr: "", exitCode: 0 }),
          run: (command, args, options) =>
            Effect.gen(function* () {
              if (command === "git" && args.includes("--format=%H"))
                return sha("b");

              if (command === "git" && args.at(-1) === sha("a") && args[1])
                pinned.add(path.dirname(args[1]));

              if (command === "skills") {
                const sourceName = args[args.indexOf("--skill") + 1];

                if (!options?.cwd || !sourceName)
                  return yield* Effect.die("invalid skills fixture");

                const directory = path.join(
                  options.cwd,
                  ".agents",
                  "skills",
                  sourceName,
                );

                yield* fs.makeDirectory(directory, { recursive: true });
                yield* fs.writeFileString(
                  path.join(directory, "SKILL.md"),
                  pinned.has(options.cwd) ? pinnedContent : skillContent,
                );
              }

              return "";
            }).pipe(Effect.orDie),
          exitCode: () => Effect.succeed(0),
          inherit: () => Effect.succeed(0),
          stream: () => Stream.empty,
        });
      }),
    ),
  );

const makeRepository = Effect.fn("Test.makeRepository")(function* (
  body: string,
  localEdits: readonly string[] = [],
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;

  const root = yield* fs.makeTempDirectoryScoped({
    prefix: "skill-updates-test-",
  });

  const example: Mutable<ImportMetadata> = {
    origin: originUrl,
    upstreamSha: sha("a"),
    license: "MIT",
    localEdits,
  };

  if (localEdits.length === 0) example.distribution = "external";
  yield* writeImportsFixture(root, { example });

  if (localEdits.length === 0) return root;
  yield* fs.makeDirectory(path.join(root, "example"));
  yield* fs.writeFileString(
    path.join(root, "example", "SKILL.md"),
    `---\nname: example\ndescription: Example\nlicense: MIT\n---\n${body}\n`,
  );

  return root;
});

describe("command and GitHub services", () => {
  it.effect("preserves subprocess exit code and stderr", () =>
    Effect.gen(function* () {
      const executor = yield* CommandExecutor;

      const failure = yield* Effect.flip(
        executor.run("sh", ["-c", "printf output; printf problem >&2; exit 7"]),
      );

      expect(failure).toMatchObject({
        command: "sh -c printf output; printf problem >&2; exit 7",
        exitCode: 7,
        stderr: "problem",
      });
    }).pipe(
      Effect.provide(
        CommandExecutor.layer.pipe(Layer.provide(NodeServices.layer)),
      ),
    ),
  );

  it.effect("fails streamed commands after emitting their output", () =>
    Effect.gen(function* () {
      const executor = yield* CommandExecutor;
      const lines: string[] = [];

      const failure = yield* Effect.flip(
        executor
          .stream("sh", ["-c", "printf 'first\\nproblem\\n'; exit 9"])
          .pipe(
            Stream.runForEach((line) =>
              Effect.sync(() => {
                lines.push(line);
              }),
            ),
          ),
      );

      expect(lines).toEqual(["first", "problem"]);
      expect(failure).toMatchObject({
        exitCode: 9,
        stderr: "first\nproblem",
      });
    }).pipe(
      Effect.provide(
        CommandExecutor.layer.pipe(Layer.provide(NodeServices.layer)),
      ),
    ),
  );
});

describe("upstream status", () => {
  it.effect("parses tree and repository-root SKILL.md origins", () =>
    Effect.gen(function* () {
      expect(yield* parseOrigin(originUrl)).toMatchObject({
        path: "example",
        type: "directory",
      });
      expect(
        yield* parseOrigin("https://github.com/org/repo/blob/main/SKILL.md"),
      ).toMatchObject({ path: "SKILL.md", type: "file" });
      expect(
        (yield* Effect.exit(
          parseOrigin("https://github.com/org/repo/blob/main/README.md"),
        ))._tag,
      ).toBe("Failure");
    }),
  );

  it.effect(
    "returns a typed decode failure for malformed commit responses",
    () =>
      Effect.gen(function* () {
        const origin = yield* parseOrigin(originUrl);
        expect(yield* Effect.flip(latestPathSha(origin))).toBeInstanceOf(
          UpstreamDecodeError,
        );
      }).pipe(
        Effect.provide(githubLayer({ apiJson: () => Effect.succeed({}) })),
      ),
  );

  it.effect("distinguishes deleted, status, and transport failures", () =>
    Effect.gen(function* () {
      const origin = yield* parseOrigin(originUrl);

      const deleted = yield* Effect.flip(originExists(origin)).pipe(
        Effect.provide(
          githubLayer({
            api: () =>
              Effect.fail(
                new GitHubError({
                  command: "gh api contents",
                  exitCode: 1,
                  stderr: "HTTP 404",
                  status: 404,
                  retryable: false,
                }),
              ),
          }),
        ),
      );

      expect(deleted).toBeInstanceOf(DeletedOriginError);

      const status = yield* Effect.flip(latestPathSha(origin)).pipe(
        Effect.provide(
          githubLayer({
            apiJson: () =>
              Effect.fail(
                new GitHubError({
                  command: "gh api commits",
                  exitCode: 1,
                  stderr: "HTTP 403",
                  status: 403,
                  retryable: false,
                }),
              ),
          }),
        ),
      );

      expect(status).toBeInstanceOf(UpstreamStatusError);

      const transport = yield* Effect.flip(latestPathSha(origin)).pipe(
        Effect.provide(
          githubLayer({
            apiJson: () =>
              Effect.fail(
                new GitHubError({
                  command: "gh api commits",
                  exitCode: -1,
                  stderr: "network is unreachable",
                  status: null,
                  retryable: true,
                }),
              ),
          }),
        ),
      );

      expect(transport).toBeInstanceOf(UpstreamTransportError);
    }),
  );
});

describe("versioned update reports", () => {
  it.effect("defers updates without reading imports while offline", () =>
    Effect.gen(function* () {
      const failure = yield* updates("/unused", {
        check: false,
        update: true,
        json: false,
        noCommit: true,
        skipReview: true,
      }).pipe(
        Effect.provide(
          githubLayer({
            waitForNetwork: () =>
              Effect.fail(new NetworkUnavailableError({ message: "offline" })),
          }),
        ),
        Effect.provide(commandLayer()),
        Effect.provide(NodeServices.layer),
        Effect.flip,
      );

      expect(failure).toBeInstanceOf(NetworkUnavailableError);
    }),
  );

  it.effect("reports a deleted path even when its last SHA is unchanged", () =>
    Effect.gen(function* () {
      const root = yield* makeRepository("Old body");
      const report = yield* buildUpdateReport(root);
      expect(report.skills[0]).toMatchObject({
        state: "origin-gone",
        upstreamSha: null,
        reason: "upstream path no longer exists",
      });
    }).pipe(
      Effect.scoped,
      Effect.provide(
        githubLayer({
          api: () =>
            Effect.fail(
              new GitHubError({
                command: "gh api contents",
                exitCode: 1,
                stderr: "HTTP 404",
                status: 404,
                retryable: false,
              }),
            ),
          apiJson: () => Effect.succeed([{ sha: sha("a") }]),
        }),
      ),
      Effect.provide(commandLayer()),
      Effect.provide(NodeServices.layer),
    ),
  );

  it.effect(
    "reports an empty upstream commit history as a deleted origin",
    () =>
      Effect.gen(function* () {
        const root = yield* makeRepository("Old body");
        const report = yield* buildUpdateReport(root);
        expect(report.skills[0]).toMatchObject({
          name: "example",
          state: "origin-gone",
          reason: "upstream path no longer exists",
        });
      }).pipe(
        Effect.scoped,
        Effect.provide(githubLayer({ apiJson: () => Effect.succeed([]) })),
        Effect.provide(commandLayer()),
        Effect.provide(NodeServices.layer),
      ),
  );

  it.effect(
    "reads a tool repository's imports at its release without moving the pin back",
    () =>
      Effect.gen(function* () {
        const fs = yield* FileSystem.FileSystem;
        const path = yield* Path.Path;

        const root = yield* fs.makeTempDirectoryScoped({
          prefix: "skill-release-test-",
        });

        yield* fs.writeFileString(
          path.join(root, SKILLS_FILE),
          renderSkillsFile({
            skills: {
              example: {
                import: {
                  origin: originUrl,
                  upstreamSha: sha("a"),
                  license: "MIT",
                  localEdits: [],
                  distribution: "external",
                },
              },
              reviewer: { tools: [{ repo: "org/repo", reviewed: "v1" }] },
            },
          }),
        );

        const endpoints: string[] = [];

        const report = yield* buildUpdateReport(root).pipe(
          Effect.provide(
            githubLayer({
              apiJson: (endpoint) => {
                endpoints.push(endpoint);

                if (endpoint.endsWith("/releases/latest"))
                  return Effect.succeed({
                    id: 1,
                    node_id: "RE_1",
                    tag_name: "v2",
                    name: "v2",
                    html_url: "https://release",
                    url: "https://api.github.com/repos/org/repo/releases/1",
                    upload_url:
                      "https://uploads.github.com/repos/org/repo/releases/1/assets",
                    tarball_url: null,
                    zipball_url: null,
                    author: { node_id: "U_1", login: "org" },
                    draft: false,
                    prerelease: false,
                    target_commitish: "main",
                    created_at: "2026-11-01T00:00:00Z",
                    published_at: "2026-11-01T00:00:00Z",
                    assets: [],
                  });

                return Effect.succeed(
                  endpoint.includes("/compare/")
                    ? { status: "ahead" }
                    : [{ sha: sha("b") }],
                );
              },
            }),
          ),
        );

        // The pin is already past the release's latest commit, so it stays.
        expect(report.skills[0]).toMatchObject({
          name: "example",
          state: "up-to-date",
          storedSha: sha("a"),
          upstreamSha: sha("a"),
          release: "v2",
        });
        expect(endpoints).toContain(
          `repos/org/repo/commits?path=example&per_page=1&sha=v2`,
        );
        expect(endpoints).toContain(
          `repos/org/repo/compare/${sha("b")}...${sha("a")}`,
        );
      }).pipe(
        Effect.scoped,
        Effect.provide(commandLayer()),
        Effect.provide(NodeServices.layer),
      ),
  );

  it.effect("serialises complete file changes for clean updates", () =>
    Effect.gen(function* () {
      const root = yield* makeRepository("Old body");
      const report = yield* buildUpdateReport(root);
      expect(report).toEqual({
        version: 1,
        skills: [
          {
            name: "example",
            directory: "example",
            state: "update-available",
            origin: originUrl,
            storedSha: sha("a"),
            upstreamSha: sha("b"),
            files: [{ path: "SKILL.md", status: "modified" }],
            localEdits: [],
          },
        ],
      });
    }).pipe(
      Effect.scoped,
      Effect.provide(
        snapshotLayer(
          "---\nname: upstream\ndescription: Example\n---\nNew body\n",
          "---\nname: upstream\ndescription: Example\n---\nOld body\n",
        ),
      ),
      Effect.provide(githubLayer()),
      Effect.provide(NodeServices.layer),
    ),
  );

  it.effect("continues after one snapshot comparison fails", () =>
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem;

      const root = yield* fs.makeTempDirectoryScoped({
        prefix: "skill-report-failure-test-",
      });

      const imported = (name: string) =>
        ({
          origin: `https://github.com/org/repo/tree/main/${name}`,
          upstreamSha: sha("a"),
          license: "MIT",
          localEdits: [],
          distribution: "external",
        }) satisfies ImportMetadata;

      yield* writeImportsFixture(root, {
        broken: imported("broken"),
        later: imported("later"),
      });

      const pinned = new Set<string>();

      const executor = withSkillsCli(
        Layer.effect(
          CommandExecutor,
          Effect.gen(function* () {
            const fixtureFs = yield* FileSystem.FileSystem;
            const fixturePath = yield* Path.Path;

            return CommandExecutor.of({
              capture: () =>
                Effect.succeed({ stdout: "", stderr: "", exitCode: 0 }),
              run: (command, args, options) => {
                if (command === "git" && args.includes("--format=%H"))
                  return Effect.succeed(sha("b"));

                if (command === "git" && args.at(-1) === sha("a") && args[1])
                  pinned.add(fixturePath.dirname(args[1]));

                if (command !== "skills") return Effect.succeed("");

                if (options?.cwd?.includes("skill-import-broken-"))
                  return Effect.fail(
                    new CommandError({
                      command: "mise exec npm:skills",
                      exitCode: 1,
                      stderr: "snapshot failed",
                    }),
                  );
                const sourceName = args[args.indexOf("--skill") + 1];
                const cwd = options?.cwd;

                if (!cwd || !sourceName)
                  return Effect.die("invalid report fixture");

                return Effect.gen(function* () {
                  const generated = fixturePath.join(
                    cwd,
                    ".agents",
                    "skills",
                    sourceName,
                  );

                  yield* fixtureFs.makeDirectory(generated, {
                    recursive: true,
                  });
                  yield* fixtureFs.writeFileString(
                    fixturePath.join(generated, "SKILL.md"),
                    `---\nname: upstream\ndescription: Example\n---\n${pinned.has(cwd) ? "Old" : "New"} body\n`,
                  );

                  return "";
                }).pipe(Effect.orDie);
              },
              exitCode: () => Effect.succeed(0),
              inherit: () => Effect.succeed(0),
              stream: () => Stream.empty,
            });
          }),
        ),
      );

      const report = yield* buildUpdateReport(root).pipe(
        Effect.provide(executor),
      );

      expect(report.skills).toHaveLength(2);
      expect(report.skills[0]).toMatchObject({
        name: "broken",
        state: "error",
        reason: "mise exec npm:skills exited with code 1: snapshot failed",
      });
      expect(report.skills[1]).toMatchObject({
        name: "later",
        state: "update-available",
      });
    }).pipe(
      Effect.scoped,
      Effect.provide(githubLayer()),
      Effect.provide(NodeServices.layer),
    ),
  );

  it.effect("marks adapted changes for review", () =>
    Effect.gen(function* () {
      const root = yield* makeRepository("Old body", ["Keep local wording"]);
      const report = yield* buildUpdateReport(root);
      expect(report.skills[0]?.state).toBe("manual-review");
    }).pipe(
      Effect.scoped,
      Effect.provide(
        snapshotLayer(
          "---\nname: upstream\ndescription: Example\n---\nNew body\n",
        ),
      ),
      Effect.provide(githubLayer()),
      Effect.provide(NodeServices.layer),
    ),
  );

  it.effect("pins external SHA changes without committing content", () =>
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem;
      const path = yield* Path.Path;
      const root = yield* makeRepository("Same body");
      yield* updates(root, {
        check: false,
        update: true,
        json: false,
        noCommit: true,
        skipReview: true,
      });
      expect(yield* fs.exists(path.join(root, "example"))).toBe(false);
      expect(yield* fs.readFileString(path.join(root, "skills.yml"))).toContain(
        sha("b"),
      );
    }).pipe(
      Effect.scoped,
      Effect.provide(
        snapshotLayer(
          "---\nname: upstream\ndescription: Example\n---\nSame body\n",
        ),
      ),
      Effect.provide(githubLayer()),
      Effect.provide(NodeServices.layer),
    ),
  );
});
