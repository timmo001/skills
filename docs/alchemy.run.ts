/**
 * The docs site's infrastructure as an Alchemy stack: the `skills-docs`
 * Worker at skills.timmo.dev, serving what `blume build` leaves in
 * `dist/`. Deploy it with `mise run docs:deploy`, which builds the site first.
 */
import * as Cloudflare from "@alchemy.run/cloudflare";
import { blumeWorker } from "@timmo001/docs-kit/blume/worker";
import * as Alchemy from "alchemy";
import * as Effect from "effect/Effect";

export default Alchemy.Stack(
  "skills-docs",
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    const built = yield* Effect.promise(() =>
      blumeWorker(new URL("dist/", import.meta.url)),
    );

    // Blume only writes the flags from a root wrangler config, which this
    // site has none, so keep the Worker's nodejs_compat here
    const docs = yield* Cloudflare.Worker("Docs", {
      name: "skills-docs",
      domain: "skills.timmo.dev",
      ...built,
      compatibility: {
        ...built.compatibility,
        flags: [...built.compatibility.flags, "nodejs_compat"],
      },
    });

    return { url: docs.url };
  }),
);
