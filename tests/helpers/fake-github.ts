import {
  GitHub as GitHubApi,
  GitHubDecodeError,
  GitHubHttpError,
  GitHubNetworkError,
  type RestRequest,
} from "@timmo001/effect-gh";
import {
  Gh,
  GhCommandError,
  GhDecodeError,
  type GhChunk,
  type GhOptions,
} from "@timmo001/effect-gh/cli";
import { Effect, Option, Schema, Stream } from "effect";
import {
  GitHub,
  GitHubError,
  fromGhError,
  type GitHubService,
} from "../../src/services/GitHub.js";

/** A REST request as the fake sees it. */
export interface FakeApiRequest {
  readonly method: string;
  readonly body?: Schema.Json;
}

/** Handlers for the gh commands and API requests the real effect-gh operations send. */
export interface FakeGitHubHandlers {
  /** gh CLI commands; returns stdout. */
  readonly run?: (
    args: readonly string[],
  ) => Effect.Effect<string, GitHubError>;
  /** API requests read as text or with no body (`Api.text`, `Api.empty`). */
  readonly api?: (
    endpoint: string,
    request: FakeApiRequest,
  ) => Effect.Effect<string, GitHubError>;
  /** API requests decoded as JSON (`Api.json`, `Api.pages`); falls back to `api`. */
  readonly apiJson?: (
    endpoint: string,
    request: FakeApiRequest,
  ) => Effect.Effect<Schema.Json, GitHubError>;
  /** Streaming gh commands. */
  readonly stream?: (
    args: readonly string[],
    options: GhOptions | undefined,
  ) => Stream.Stream<GhChunk, GitHubError>;
  readonly waitForNetwork?: GitHubService["waitForNetwork"];
  readonly isAvailable?: GitHubService["isAvailable"];
}

const toGhError = (error: GitHubError) =>
  new GhCommandError({
    executable: "gh",
    exitCode: error.exitCode,
    stdout: "",
    stdoutTruncated: false,
    stderr: error.stderr,
    stderrTruncated: false,
  });

/** An answered status becomes an HTTP error, anything else a network failure. */
const toApiError = (request: RestRequest) => (error: GitHubError) =>
  error.status === null
    ? new GitHubNetworkError({ cause: new Error(error.stderr) })
    : new GitHubHttpError({
        status: error.status,
        method: request.method,
        url: request.endpoint,
        message: error.stderr,
        documentationUrl: null,
        retryAfter: null,
        rateLimit: null,
      });

const unexpected = (kind: string) => (args: readonly string[] | string) =>
  Effect.die(`Unexpected ${kind}: ${String(args)}`);

/**
 * A GitHub service that runs the real typed effect-gh operations against
 * handlers, so tests still see the exact argv and endpoint each one sends.
 */
export function fakeGitHub(handlers: FakeGitHubHandlers = {}): GitHubService {
  const run = handlers.run ?? unexpected("gh");

  const toRequest = (request: RestRequest): FakeApiRequest => ({
    method: request.method,
    ...(request.body !== undefined && { body: request.body }),
  });

  const respondText = (request: RestRequest) =>
    (handlers.api
      ? handlers.api(request.endpoint, toRequest(request))
      : (handlers.apiJson ?? unexpected("API request"))(
          request.endpoint,
          toRequest(request),
        ).pipe(Effect.map((value) => JSON.stringify(value)))
    ).pipe(Effect.mapError(toApiError(request)));

  const respondJson = (request: RestRequest) =>
    handlers.apiJson
      ? handlers
          .apiJson(request.endpoint, toRequest(request))
          .pipe(Effect.mapError(toApiError(request)))
      : respondText(request).pipe(
          Effect.flatMap((text) =>
            Schema.decodeUnknownEffect(Schema.fromJsonString(Schema.Json))(
              text,
            ).pipe(
              Effect.mapError((cause) => new GitHubDecodeError({ cause })),
            ),
          ),
        );

  const decode = <S extends Schema.Constraint>(schema: S, value: Schema.Json) =>
    Schema.decodeUnknownEffect(schema)(value).pipe(
      Effect.mapError((cause) => new GitHubDecodeError({ cause })),
    );

  const api = GitHubApi.of({
    send: (request) =>
      respondText(request).pipe(
        Effect.map((text) => ({ status: 200, headers: {}, text })),
      ),
    rest: (request, schema) =>
      respondJson(request).pipe(
        Effect.flatMap((value) => decode(schema, value)),
      ),
    restPages: (request, schema) =>
      Stream.fromEffect(
        respondJson(request).pipe(
          Effect.flatMap((value) => decode(schema, value)),
        ),
      ),
    graphql: (query) => Effect.die(`Unexpected GraphQL request: ${query}`),
    upload: (input) => Effect.die(`Unexpected upload: ${input.path}`),
    rateLimit: () => Effect.succeed(Option.none()),
  });

  const gh = Gh.of({
    execute: (args) =>
      run(args).pipe(
        Effect.map((stdout) => ({ stdout, stderr: "", exitCode: 0 })),
        Effect.mapError(toGhError),
      ),
    json: (args, schema) =>
      run(args).pipe(
        Effect.mapError(toGhError),
        Effect.flatMap((stdout) =>
          Schema.decodeEffect(Schema.fromJsonString(schema))(stdout).pipe(
            Effect.mapError((cause) => new GhDecodeError({ cause })),
          ),
        ),
      ),
    stream: (args, options) =>
      handlers.stream
        ? handlers.stream(args, options).pipe(Stream.mapError(toGhError))
        : Stream.die(`Unexpected gh stream: ${args.join(" ")}`),
    interactive: (args) =>
      Effect.die(`Unexpected interactive gh: ${args.join(" ")}`),
  });

  const write: GitHubService["write"] = (label, operation) =>
    operation.pipe(
      Effect.provideService(GitHubApi, api),
      Effect.provideService(Gh, gh),
      Effect.mapError((error) => fromGhError(label, error)),
    );

  return GitHub.of({
    waitForNetwork: handlers.waitForNetwork ?? (() => Effect.void),
    isAvailable: handlers.isAvailable ?? (() => Effect.succeed(true)),
    read: write,
    write,
    stream: (label, operation) =>
      operation.pipe(
        Stream.provideService(GitHubApi, api),
        Stream.provideService(Gh, gh),
        Stream.mapError((error) => fromGhError(label, error)),
      ),
  });
}
