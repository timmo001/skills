// Writes src/content/docs/catalogue.md from the repository's SKILLS.md. Run with: bun run catalogue
const source = await Bun.file(new URL("../../SKILLS.md", import.meta.url)).text();

// Drop the title and the how-to-regenerate preamble, keep the groups
const groups = source.slice(source.indexOf("\n## ") + 1);

// Table links point at skill folders in the repository
const linked = groups.replaceAll(
  "](./",
  "](https://github.com/timmo001/skills/tree/main/",
);

const page = `---
title: Catalogue
description: Every skill published from timmo001/skills.
---

The skills committed to the repository, grouped by how portable they are. External imports are installed from their origin and are not listed.

${linked}`;

await Bun.write(
  new URL("../src/content/docs/catalogue.md", import.meta.url),
  page,
);

console.log("Wrote src/content/docs/catalogue.md");
