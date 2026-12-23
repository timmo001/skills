---
name: wiki
license: Apache-2.0
compatibility: Searches and reads the wiki through Upkeep's upkeep_wiki_search and upkeep_wiki_page tools (Upkeep 0.85 or later), or the notes vault's wiki/ folder; proposes changes through upkeep_wiki_propose, or `upkeep wiki propose` without the OpenCode plugin.
description: Look up, add to and refresh the wiki of what's known about each repository (its layout, architecture, conventions, tooling and quirks) and the outside sources it uses (libraries, platforms, specs, design systems, tools, devices), and the decisions made on them. Use before researching a repository or an outside source, after learning something lasting about one or settling a decision on one, after a change that leaves a repository's wiki page out of date, or when asked what is known or was decided about either.
---

# Wiki

Lineage: Andrej Karpathy's [LLM Wiki](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f), and [Astro-Han/karpathy-llm-wiki](https://github.com/Astro-Han/karpathy-llm-wiki), which packages it as a skill.

The wiki lives in the `wiki/` folder of the notes vault, and Upkeep's dashboard reads it at `wiki/`. Its `README.md` sets the format: a page per repository (`repos/<owner>/<name>`) and per outside source (`sources/<slug>`), topic pages under either, gaps marked `> [!TODO]`, an `index.md` listing every page and an append-only `log.md`. Only Upkeep writes it: it queues what's proposed and its `wiki-filing` automation lands the queue in batches, so the pages, index and log stay in step, and its `wiki-check` automation verifies stale entries against the real world.

## Read first

Before researching a repository or an outside source, search the wiki with Upkeep's `upkeep_wiki_search` tool (`text` and a `limit`), then read a page in full with `upkeep_wiki_page` by its `path`, such as `repos/owner/name`. Without the Upkeep tools, read `wiki/index.md` and the pages it points to in the notes vault. A repository's page says what it is, how it's laid out and fits together, what it uses, its conventions, tooling, quirks and decisions, and the commit it was last surveyed at (`surveyed`). A source page says what the source says now, what changed and when, and what was decided, with links. A repository's page lists the sources that touch it. Start from what's there, check the links when the page's `checked` date is old, and treat a recorded decision as standing unless the source has changed since.

## File what you learn

Propose changes with Upkeep's `upkeep_wiki_propose` tool, or `upkeep wiki propose --json '<input>'` without the OpenCode plugin. Propose everything one piece of work found once you have it all, rather than one call per thought. Don't edit `wiki/` yourself.

Each proposal has:

- `path`: the page, such as `repos/owner/name` for a fact about a repository's own code, `sources/<slug>` for an outside source, or a topic page under either.
- `kind`: `fix` for a fact the page has wrong, missing or out of date; `decision` for a choice made, the user's or an agent's; `new-page` for a page that doesn't exist yet, which starts with front matter between `---` lines. Each lands by itself, unless Whose decision it is says it waits.
- `said` (Upkeep newer than 0.93): `{ quote, where }`, the user's own words or pick behind the change, and the Inbox message or question id, or the chat and its date, where they said it. Pass it whenever the change writes down or changes something they decided, or edits an `automations/` page because they asked for it.
- `text`: the entry as it should read now, replacing what's there, not a diff. State what it says or what changed and why it matters to the repositories it touches, and cite where you learned it with links.
- `heading`: the `###` entry `text` replaces, or adds when the page lacks it; `text` leaves the heading line out. A `decision` needs one, and so does a `fix` unless `text` is the whole page below its title, sent with no `heading` or `section`.
- `section` (optional): the `##` section a new entry goes at the end of, such as `Decisions` or `Quirks`. It never stands in for `heading`.
- `indexLine` (new pages only, Upkeep 0.91 or later): the page's line in `index.md`, one list item naming it first, such as `- [[sources/hex]]: what it covers.`. Landing adds it, so don't propose `index.md`. It's required when the wiki's check wants the page listed there.
- `why`: what prompted the change, in a line.
- `by`: your coordinator from your brief as `coordinator`, and your `session` when you have its id.
- `key` (optional): repeating a key returns the proposal already made, so a retry never files twice.

Propose something lasting that the next agent would otherwise research again: what a source says that a repository depends on, a quirk, a change in one, the answer to a page's `[!TODO]` gap, or a decision made on one, with its choices, the pick, why and the Inbox thread it was settled in. Keep one finding per proposal.

Leave out what the page already says, anything only about the current run, and private values such as tokens or private repository details. The wiki holds facts and decisions, never how agents should work: that belongs in skills and `AGENTS.md`.

## Whose decision it is

A decision's `Kind:` line says whose it is, and Upkeep adds it to a `decision` that has none: `Kind: design decision, set by the user` with `said`, `Kind: design decision, proposed by an agent` without. What the user says or picks lands straight away, and the Daily summary lists it.

- Never put your own choice, or your reading of what they'd want, in `said`. Quote them, and leave it out when they didn't say it.
- Without `said`, a change waits for the user when it would overturn, remove or unmark a decision of theirs, give another entry the same heading as one, or edits a page under `automations/`. Don't work around that: ask them, or leave it to wait.
- When you rewrite one of their decisions, keep its `Kind:` line, whether or not you have `said`.
- An entry that has a `Kind:` line keeps it, even with `said`. When the user takes up a choice an agent made, change that line to `Kind: design decision, set by the user` yourself.
- Check that the proposal you get back carries `said`. A session loaded before Upkeep had the field drops it silently, and the change then lands as an agent's, waits or is refused.

## When a proposal is refused

A proposal is refused with `ProposalInvalid` and the reasons when its text is too short to say anything, a `decision` has no `heading`, it marks a decision as the user's that wasn't already theirs with no `said`, a `fix` has a `section` but no `heading`, a new page has no front matter or a missing or wrong `indexLine`, or it makes the page fail the vault's markdown lint. Fix what it names and propose again.

## When a page is out of date as a whole

Upkeep no longer has a survey automation that rewrites a repository's pages from its code, so a repository's page is kept current by proposals. When a change reshapes a repository (a package added, removed or split, a new process or storage, a different way of building, releasing or deploying it), or adds, drops or replaces something it's built on, read its page and propose a `fix` for each entry the change left wrong, in one go. A repository with no page yet gets a `new-page`, and what you couldn't find goes in as a `> [!TODO]` gap. For a page far behind the code, say so to your coordinator rather than guessing at everything.
