import {
  Auth,
  GitHub as GitHubApi,
  GitHubTimeoutError,
  RateLimit,
  httpStatus as apiHttpStatus,
  isTransient as isApiTransient,
  layerHttpClient,
  type GitHubError as GitHubApiError,
} from "@timmo001/effect-gh";
import {
  Gh,
  Version,
  httpStatus,
  isTransient,
  type GhError,
  type GhOptions,
  type Interface as GhInterface,
} from "@timmo001/effect-gh/cli";
import {
  Config,
  Context,
  Effect,
  FileSystem,
  Layer,
  Match,
  Option,
  Redacted,
  Schedule,
  Schema,
  Scope,
  Stream,
} from "effect";
import { HttpClient } from "effect/http";

export class GitHubError extends Schema.TaggedError<GitHubError>()(
  "GitHubError",
  {
    command: Schema.String,
    exitCode: Schema.Int,
    stderr: Schema.String,
    status: Schema.NullOr(Schema.Int),
    retryable: Schema.Boolean,
    /** The response did not match the operation's schema. */
    decode: Schema.optionalKey(Schema.Boolean),
    /** GitHub could not be reached, or did not answer in time. */
    network: Schema.optionalKey(Schema.Boolean),
  },
) {}

/** The network probe exhausted its bounded wait without reaching GitHub. */
export class NetworkUnavailableError extends Schema.TaggedError<NetworkUnavailableError>()(
  "NetworkUnavailableError",
  { message: Schema.String },
) {}

export interface GitHubService {
  readonly waitForNetwork: () => Effect.Effect<
    void,
    GitHubError | NetworkUnavailableError
  >;
  readonly isAvailable: () => Effect.Effect<boolean, GitHubError>;
  /**
   * Run a known-idempotent effect-gh read, retrying transient failures.
   * `label` names the operation in errors.
   */
  readonly read: <A, R>(
    label: string,
    operation: Effect.Effect<A, GhOperationError, R>,
  ) => Effect.Effect<A, GitHubError, Provided<R>>;
  /** Run an effect-gh mutation. A failed mutation may have applied, so it is never retried. */
  readonly write: <A, R>(
    label: string,
    operation: Effect.Effect<A, GhOperationError, R>,
  ) => Effect.Effect<A, GitHubError, Provided<R>>;
  /** Run an effect-gh stream, such as a run watch. Streams are never replayed. */
  readonly stream: <A, R>(
    label: string,
    operation: Stream.Stream<A, GhOperationError, R>,
  ) => Stream.Stream<A, GitHubError, Provided<R>>;
}

/** What an operation still needs once this service provides gh and the API. */
type Provided<R> = Exclude<Exclude<R, GitHubApi>, Gh>;

/** Failures effect-gh operations can raise: gh CLI runs and API requests. */
export type GhOperationError = GhError | GitHubApiError;

const isNetworkFailure = (error: GitHubError) =>
  error.network === true ||
  (error.status === null &&
    /connection reset|could not resolve host|error connecting to|no such host|temporary failure in name resolution|network is unreachable|no route to host|failed to connect|connection timed out|timed out after|tls handshake/i.test(
      error.stderr,
    ));

// Git transport drops that effect-gh's network pattern does not cover.
const isGitTransportDrop = (stderr: string) =>
  /closed by remote host|kex_exchange_identification|remote end hung up unexpectedly|early EOF/i.test(
    stderr,
  );

const causeMessage = (cause: unknown) =>
  cause instanceof Error ? cause.message : String(cause);

/** Map an effect-gh failure into the domain error. */
export const fromGhError = (
  command: string,
  error: GhOperationError,
): GitHubError =>
  Match.value(error).pipe(
    Match.tags({
      GhCommandError: (error) =>
        new GitHubError({
          command,
          exitCode: error.exitCode,
          stderr: error.stderr.trim(),
          status: Option.getOrNull(httpStatus(error)),
          retryable: isTransient(error) || isGitTransportDrop(error.stderr),
        }),
      GhTimeoutError: (error) =>
        new GitHubError({
          command,
          exitCode: -1,
          stderr: `Command timed out after ${error.timeoutMs}ms`,
          status: null,
          retryable: isTransient(error),
        }),
      GhDecodeError: (error) =>
        new GitHubError({
          command,
          exitCode: 0,
          stderr: String(error.cause),
          status: null,
          retryable: false,
          decode: true,
        }),
      GhPlatformError: (error) =>
        new GitHubError({
          command,
          exitCode: -1,
          stderr: String(error.cause),
          status: null,
          retryable: false,
        }),
      GhOutputLimitError: (error) =>
        new GitHubError({
          command,
          exitCode: -1,
          stderr: `Command output passed ${error.limitBytes} bytes`,
          status: null,
          retryable: false,
        }),
      GhInvalidOptionsError: (error) =>
        new GitHubError({
          command,
          exitCode: 0,
          stderr: String(error.cause),
          status: null,
          retryable: false,
        }),
      GitHubHttpError: (error) =>
        new GitHubError({
          command,
          exitCode: 1,
          stderr: `${error.message} (HTTP ${error.status})`,
          status: error.status,
          retryable: isApiTransient(error),
        }),
      GitHubGraphQLError: (error) =>
        new GitHubError({
          command,
          exitCode: 1,
          stderr: error.errors.map((entry) => entry.message).join("; "),
          status: Option.getOrNull(apiHttpStatus(error)),
          retryable: isApiTransient(error),
        }),
      GitHubNetworkError: (error) =>
        new GitHubError({
          command,
          exitCode: -1,
          stderr: `GitHub could not be reached: ${causeMessage(error.cause)}`,
          status: null,
          retryable: isApiTransient(error),
          network: true,
        }),
      GitHubTimeoutError: (error) =>
        new GitHubError({
          command,
          exitCode: -1,
          stderr: `Request timed out after ${error.timeoutMs}ms`,
          status: null,
          retryable: isApiTransient(error),
          network: true,
        }),
      GitHubDecodeError: (error) =>
        new GitHubError({
          command,
          exitCode: 0,
          stderr: causeMessage(error.cause),
          status: null,
          retryable: false,
          decode: true,
        }),
      GitHubInvalidOptionsError: (error) =>
        new GitHubError({
          command,
          exitCode: 0,
          stderr: causeMessage(error.cause),
          status: null,
          retryable: false,
        }),
      GitHubFileError: (error) =>
        new GitHubError({
          command,
          exitCode: 0,
          stderr: causeMessage(error.cause),
          status: null,
          retryable: false,
        }),
    }),
    Match.exhaustive,
  );

/** Merge an auth token into every gh call made through this service. */
const withEnv = (
  gh: GhInterface,
  env: Readonly<Record<string, string>> | undefined,
): GhInterface => {
  if (!env) return gh;

  const merge = <O extends GhOptions | undefined>(options: O) => ({
    ...options,
    env: { ...env, ...options?.env },
  });

  return {
    execute: (args, options) => gh.execute(args, merge(options)),
    json: (args, schema, options) => gh.json(args, schema, merge(options)),
    stream: (args, options) => gh.stream(args, merge(options)),
    interactive: (args, options) => gh.interactive(args, merge(options)),
  };
};

const probeTimeoutMs = 2000;

export class GitHub extends Context.Service<GitHub, GitHubService>()(
  "skill-maintenance/GitHub",
) {
  /**
   * API requests use `GH_TOKEN` or `GITHUB_TOKEN`, or else the token gh is
   * signed in with, read on the first request.
   */
  static readonly layer = Layer.effect(
    GitHub,
    Effect.gen(function* () {
      const gh = yield* Gh;
      const scope = yield* Scope.Scope;

      const services = yield* Effect.context<
        HttpClient.HttpClient | FileSystem.FileSystem
      >();

      const token = yield* Config.option(Auth.Token.fromEnv);

      const retries = yield* Config.Int(
        "SKILL_MAINTENANCE_GITHUB_RETRIES",
      ).pipe(
        Config.withDefault(2),
        Config.map((value) => Math.max(0, value)),
      );

      const service = withEnv(
        gh,
        token.pipe(
          Option.map((value) => ({ GH_TOKEN: Redacted.value(value) })),
          Option.getOrUndefined,
        ),
      );

      const connect = yield* Effect.cached(
        Option.match(token, {
          onSome: Effect.succeed,
          onNone: () =>
            Auth.Token.fromGhCli().pipe(Effect.provideService(Gh, service)),
        }).pipe(
          Effect.flatMap((token) =>
            Layer.buildWithScope(
              layerHttpClient({ token, userAgent: "skill-maintenance" }),
              scope,
            ),
          ),
          Effect.provideContext(services),
          Effect.map((context) => Context.get(context, GitHubApi)),
        ),
      );

      const write: GitHubService["write"] = (label, operation) =>
        connect.pipe(
          Effect.flatMap((api) =>
            operation.pipe(Effect.provideService(GitHubApi, api)),
          ),
          Effect.provideService(Gh, service),
          Effect.mapError((error) => fromGhError(label, error)),
        );

      const stream: GitHubService["stream"] = (label, operation) =>
        Stream.unwrap(
          connect.pipe(
            Effect.map((api) =>
              operation.pipe(Stream.provideService(GitHubApi, api)),
            ),
          ),
        ).pipe(
          Stream.provideService(Gh, service),
          Stream.mapError((error) => fromGhError(label, error)),
        );

      const read: GitHubService["read"] = (label, operation) =>
        write(label, operation).pipe(
          Effect.retry({
            schedule: Schedule.exponential("1 second"),
            times: retries,
            while: (error) => error.retryable,
          }),
        );

      const waitForNetwork = Effect.fn("GitHub.waitForNetwork")(function* () {
        yield* write(
          "GET rate_limit",
          RateLimit.get("core").pipe(
            Effect.timeoutOrElse({
              duration: probeTimeoutMs,
              orElse: () =>
                Effect.fail(
                  new GitHubTimeoutError({ timeoutMs: probeTimeoutMs }),
                ),
            }),
          ),
        ).pipe(
          // Timer runs missed during suspend start at resume, before Wi-Fi
          // reconnects, so allow about a minute for the connection.
          Effect.retry({
            schedule: Schedule.min([
              Schedule.exponential("500 millis"),
              Schedule.spaced("5 seconds"),
            ]),
            times: 10,
            while: isNetworkFailure,
          }),
          Effect.mapError((error) =>
            isNetworkFailure(error)
              ? new NetworkUnavailableError({
                  message:
                    "[WARN] Network unavailable; skill updates deferred to a later run",
                })
              : error,
          ),
        );
      });

      const isAvailable = Effect.fn("GitHub.isAvailable")(function* () {
        return yield* Version.version().pipe(
          Effect.provideService(Gh, service),
          Effect.as(true),
          Effect.catchTag("GhCommandError", () => Effect.succeed(false)),
          Effect.mapError((error) => fromGhError("gh --version", error)),
        );
      });

      return GitHub.of({ read, write, stream, isAvailable, waitForNetwork });
    }),
  );
}
