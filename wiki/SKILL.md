---
name: wiki
license: Apache-2.0
compatibility: Searches and reads the wiki through Upkeep's wiki_search and wiki_page operations, or the notes vault's wiki/ folder; files entries through Upkeep's wiki_add operation, from the `upkeep` Code Mode namespace or `upkeep mcp`.
description: Look up and add to the wiki of what has been learned from outside sources (specs, design systems, the docs and changes of tools and libraries) and the decisions made on them. Use before researching an outside source, after learning something lasting about one or settling a decision on one, or when asked what is known or was decided about a source.
---

# Wiki

Lineage: Andrej Karpathy's [LLM Wiki](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f), and [Astro-Han/karpathy-llm-wiki](https://github.com/Astro-Han/karpathy-llm-wiki), which packages it as a skill.

The wiki lives in the `wiki/` folder of the notes vault. Its `README.md` sets the format: a page per outside source and per repository, an `index.md` listing every page and an append-only `log.md`. Upkeep's `wiki` job is its only writer, so the pages, index and log stay in step.

## Read first

Before researching an outside source, search the wiki with Upkeep's `wiki_search` operation (words, each matched as a prefix; add `"meaning": true` to ask a question in plain words when the server has QMD set up), then read a page in full with `wiki_page` by its path. Without the `upkeep` Code Mode namespace, read `wiki/index.md` and the pages it points to in the notes vault. A source page says what the source says now, what changed and when, and what was decided, with links. A repository's page lists the sources that touch it. Start from what's there, check the links when the page's `checked` date is old, and treat a recorded decision as standing unless the source has changed since.

## File what you learn

Send an entry with Upkeep's `wiki_add` operation, from the `upkeep` Code Mode namespace, or `upkeep mcp` without one. In a run Upkeep started, whose prompt asks for it, end the summary with a fenced `wiki` block holding a JSON array of entries instead; Upkeep files them with the run. Don't edit `wiki/` yourself.

- `about`: the source's name, such as `WCAG 2.2`.
- `text`: one finding in plain words: what it says or what changed, and why it matters to the repositories it touches.
- `links`: where you learned it.
- `repos`: the repositories it touches, as `owner/name`.

File something lasting that the next agent would otherwise research again: what a source says that a repository depends on, a change in one, or a decision made on one, with its choices, the pick, why and the Inbox thread it was settled in. Send one entry per finding.

Leave out what the page already says, anything only about the current run, and private values such as tokens or private repository details. The wiki holds facts and decisions, never how agents should work: that belongs in skills and `AGENTS.md`.

`wiki_entries` shows whether an entry was filed, and in which commit.
