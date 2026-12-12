import { docsConfig } from "@timmo001/docs-kit/blume";
import { defineConfig } from "blume";

export default defineConfig(
  docsConfig({
    title: "Skills",
    description: "Agent Skills for coding agents, from timmo001/skills.",
    site: "skills.timmo.dev",
    github: { owner: "timmo001", repo: "skills", branch: "main" },
    // The repository doesn't cut releases, so there's no changelog to read
    releases: false,
    // The skills sit at the repository root, one folder each
    agents: { skills: ".." },
    navigation: { sidebar: ["/", "/catalogue"] },
  }),
);
