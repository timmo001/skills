# Repository Guidance

## Scope

- `<name>/` at the repository root holds authored skills and distributed imported snapshots. Authored skills are edited here; imported skills are edited in their owning repositories. This preserves direct stow consumers that use the repository root as `~/.agents/skills`.
- dotfiles has no submodule pin. `dot up skills` fetches `main` into its own checkout and links it into `~/.agents/skills`, so a push to `main` reaches every machine on its next `dot up` (or Upkeep's background run). Only push skills that are ready to use.
- Preserve imported history, provenance records in `skills.yml`, and upstream licence material.
- Do not create checked-in copies under `.agents/`, `.claude/`, `.cursor/`, or `.opencode/`.
- Keep agent-specific packaging as metadata around the canonical skills, not forks of their content.
- `opencode-plugin/` is the OpenCode plugin for `skill-maintenance`, loaded from this repository. It registers the `skill-maintenance` Code Mode namespace from `skill-maintenance agent tools --json` (`src/agent/Agent.ts`), so a new tool there needs no plugin change. It has its own `bun.lock` and pins OpenCode's `@opencode/plugin` and Effect versions; `typecheck` installs and checks it.

## Tool-Owned Skills

- `timmo001/context` owns `skills/context-cli/` and `skills/context-mcp/`; `timmo001/notes` owns `skills/notes-cli/` and `skills/notes-mcp/`.
- Import only `context-cli` and `notes-cli` here, as `external` imports with no local content edits. Do not import either MCP skill. `git-context` and `handoff` own the surrounding Git and handoff workflows and route CLI operations to those imports.
- `skills.yml` records each origin and reviewed source commit; imported `SKILL.md` files carry no provenance comments.
- Update order: source repository commit and push -> `./dist/skill-maintenance import <name> --apply` here -> catalogue regeneration and validation -> skills commit and push. Machines pick up the new `main` on their next `dot up skills`.
- New imports need a published source revision containing the skill. Do not invent a revision or point at a commit that predates the skill.

## Skill Changes

- Follow `writing-dot-skills` for descriptions and structure, and keep supporting files inside the skill. `validate` checks that `name` matches the directory, the description is set, only allowed frontmatter fields are used (a vendor-specific one only when deliberately documented), and relative links resolve.
- Update `PORTABILITY.md` and `skills.sh.json` when a skill is added, removed, or changes runtime, tool, repository, or machine assumptions.
- Regenerate `SKILLS.md` and `.claude-plugin/marketplace.json` with `mise run catalogue` (or `./dist/skill-maintenance catalogue`) after skill, grouping or import changes; validate fails on drift.
- Commit imported skills only when they contain documented local edits. Mark unchanged imports `external` in `skills.yml`; never commit their content. `skill-maintenance install` installs them at the pinned SHA, and `dot up skills` runs it.
- Keep adapted imports as top-level reviewed snapshots. `skills.yml` is the single maintenance record: it owns origin, reviewed SHA, licence, local-edit metadata, and distribution mode. `skills.schema.json` specifies it and is generated from the CLI's schema with `mise run schema`; `validate` fails when either is stale or `skills.yml` is not in canonical form. Skills keep only Agent Skills frontmatter, with the local `name` and `license` written in by the CLI.
- Build `dist/skill-maintenance`, then run `./dist/skill-maintenance import <name> --metadata-only` after editing `skills.yml` by hand: it rewrites the file in canonical form and writes the name and licence into `SKILL.md`. Compare upstream changes with `import <name>`.
- A `skills.yml` entry's `tools` list records the tool releases a skill was last reviewed against. `skill-maintenance skill-reviews` reports skills whose tools have a newer release, `--reviewed <skill>` records the latest tags after a review, and `--format` rewrites a hand-edited file in canonical form. `check-skill-updates` owns the review workflow.
- The generated Claude plugin marketplace points at the top-level skills and pins each external import to its reviewed SHA.
- `consumers.yml` lists the repositories that receive project copies of skills from here. Only committed skills and licensed external imports that keep their upstream name can be listed. `skill-maintenance consumers add` adds skills to an entry, creating it if needed, and `consumers remove` takes them out; both push `consumers.yml` to skills `main` and sync that repository straight away, so they need explicit authorisation to push. `skill-maintenance consumers` pushes to those repositories, so run it with `--dry-run` unless the user asked for the push.

## Verification

Run before committing repository setup or skill metadata changes:

```bash
bun install --frozen-lockfile
mise run validate
mise exec npm:skills -- skills add . --list
```

`mise run validate` runs the checks in parallel. For a narrow change, run only the tasks it touches, for example `mise run validate:skills` after editing a skill.

`hk.pkl` runs the shared lint from `timmo001/workflows` (Oxlint, markdownlint, yamllint, jactionlint, ShellCheck) on the files a push changes, then `mise run validate`, before every push. `hk check` runs only the lint; run `mise run validate` separately.

## Rollout

- Changes are reviewed before they're pushed, unlike dotfiles, which pushes first. Hand the change over with `change-review-handoff` and an approval question, and approval of the skills change (on the review, or a reply in the Inbox or chat) is the go-ahead to commit through `dot git commit` and push to `main` without asking again. An approval for another repository doesn't count here. Notes on an approval are guidance: make the small, clear ones, rerun the checks and push without a second review. Only push skills that are ready to use.
- `skill-maintenance consumers`, `consumers add` and `consumers remove` push to other repositories, so they still wait for the user to ask.

## After Committing

- Every change here reaches this machine through `dot up skills`, which reads `main` from the remote. After a push, run `dot up skills` yourself without offering it: it is headless and only moves the checkout, rebuilds `skill-maintenance` and relinks. Without a push it has nothing to pick up, so don't run it.
