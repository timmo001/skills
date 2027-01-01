# Portability

This inventory classifies the current skills by what must be present for their instructions to work. It is a migration guide, not a quality ranking.

Skills with concrete prerequisites declare the optional [Agent Skills compatibility field](https://agentskills.io/specification#compatibility-field) as a 1–500 character string. Branch-specific tools are labelled as such; general language and engineering guidance needs no field merely to repeat its subject. External imports retain upstream frontmatter and need compatibility additions at their source. This metadata does not install dependencies or grant tool permissions.

## Portable

These skills use general engineering concepts and ordinary agent capabilities. They should work across Agent Skills clients with only normal tool-name translation.

| Skill | Notes |
| --- | --- |
| `asking-questions` | Asks through the Plannotator Inbox when available and in chat, never through a blocking question tool; always explains in chat first. |
| `bro` | Reusable explicit-invocation response behaviour. |
| `browser-access` | General evidence and permission workflow; uses the chosen browser driver's skill or documentation for tool mechanics. |
| `changeset-scope` | No repository-specific dependency. |
| `chill` | Explicit-invocation workflow. |
| `cleanup-unnecessary-variables` | General code guidance. |
| `code-review` | General review workflow with optional delegation. |
| `diagnose` | General diagnosis workflow with optional client metadata. |
| `effect-principles` | General engineering guidance. |
| `evidence-first` | General evidence and decision guidance. |
| `human-step-guide` | General workflow guidance. |
| `interview` | General one-decision-at-a-time design interview; uses the Plannotator Inbox when available, chat otherwise. |
| `lit-rendering` | Requires Lit in the target project. |
| `maintain-docs` | Uses ordinary repository and documentation tools. |
| `plan` | General planning workflow. |
| `remove-single-use-functions` | General code guidance. |
| `research` | Capability-based primary-source research workflow. Its publish step needs Bun, `groundwork-pages` and the `files` skill, and falls back to scrubbed Markdown in chat without them. |
| `show-me` | Uses ordinary text diagrams and an optional HTML artefact. |
| `skill-prefixes` | General Agent Skills naming guidance. |
| `staged-implementation` | General implementation sequencing. |
| `task-runners` | General guidance for running and writing fast tasks; per-tool commands apply only where the project uses that tool. |
| `testing` | General test-selection and verification policy based on concrete regression value. |
| `to-questionnaire` | General channel-aware questionnaire drafting. |
| `types-enforce-ts` | Requires TypeScript in the target project. |
| `writing-dot-skills` | General Agent Skills authoring guidance. |
| `writing-style` | General writing guidance. |

## Environment-Bound

These are agent-agnostic in format, but their workflows or specific branches depend on a named tool, service, or target repository.

| Skill | Required environment |
| --- | --- |
| `agentic-workflows` | GitHub `gh aw` extension and Agentic Workflows. |
| `baku` | Baku's `ba` CLI 0.7.5 on `PATH` (Linux x86_64, macOS arm64 or Windows x64), and a GPU for anything but CPU Cycles renders. |
| `change-review-handoff` | The Plannotator Inbox's guided reviews and the `groundwork-presenting` import for the message; Plannotator's browser review, through its agent tool or CLI, when the Inbox is unavailable or the user asks. |
| `ci-loop` | Git, authenticated GitHub CLI and GitHub Actions; a client that can run background shells and wake on their end, such as OpenCode 2 with `/goal`. |
| `decision-models` | A decision model provider: local Ollaya (CLI, MCP server or HTTP API) or Ollama 0.35.0 or later (HTTP API, or the CLI from 0.40.4), or hosted Cloudflare Clef via the Cloudflare API MCP server or authenticated Workers AI API access, billed per input token beyond the free daily allocation. |
| `github-bot-posts` | The effect-gh OpenCode plugin's `gh` Code Mode tools with a bot account and token command in the plugin's options; the Plannotator Inbox for the draft approval when available. |
| `github-development-rulesets` | Authenticated GitHub CLI, jq, Bash, and ruleset write access for mutations. Includes the Development JSON baseline for creation, whose bypass list names the Upkeep GitHub App installed on `timmo001`; other owners drop that entry. |
| `github-repository-setup` | Authenticated GitHub CLI, Git, jq, and repository creation/settings write access. Encodes preferred personal repository defaults, discovers workflow examples from the authenticated account, and leaves dependency updates in personal repositories to Upkeep, with `timmo001/renovate-config` as the policy. Delegates reusable workflows and post-push rulesets to `shared-workflows` and `github-development-rulesets`. |
| `herdr-core` | herdr-core (`hc`) for persistent terminals, visible workers and other machines; the Herdr desktop app (`herdr-app`) for spaces, tabs, layouts and mods. Defers the subagent-or-worker choice to `session-coordination`. |
| `herdr-workflows` | herdr-core (`hc`), the Herdr desktop app (`herdr-app`) for spaces, Git for linked worktrees, and the `herdr-core` skill. |
| `hyprland-crash-recovery` | Hyprland under uwsm with systemd user services, hyprctl, journalctl and coredumpctl; the cursor branch assumes Omarchy's startup cursor. |
| `inbox-reporting` | Plannotator Inbox and its guided reviews, with the `groundwork-presenting` import for message shapes; any session with them, and OpenCode 2 `/goal` alongside a loop skill. |
| `issue-loop` | Git, authenticated GitHub CLI; designed for OpenCode 2 `/goal` with background shells; the Plannotator Inbox checklist and Board when available. |
| `home-assistant-frontend` | Home Assistant frontend checkout, or a custom card or dashboard repository with the frontend's `ha-frontend-*` skills linked from a submodule. |
| `home-assistant-lit-rendering` | Home Assistant frontend checkout, or a custom card or dashboard repository, with Lit. |
| `npm-jsr-first-publish` | npm 11.15 or later, jq, curl, Git, npm and JSR accounts, and a GitHub Actions release workflow that publishes with OIDC. The bundled script needs an interactive terminal for npm and JSR sign-in. |
| `opencode-automations` | OpenCode 2 with the Code Mode `automation` namespace. |
| `opencode-effect` | OpenCode V2 plus mutually compatible plugin, client, SDK, and Effect package contracts. |
| `pitchfork-dev-servers` | Project-declared dev-server runtime and tasks; Pitchfork and daemon configuration only for the fallback tier. The hosting standard assumes Pitchfork's HTTPS proxy is set up on the machine (`pitchfork proxy setup`). |
| `pkexec-root` | Linux with polkit/pkexec; pacman or yay for Arch package operations, sudo as fallback. |
| `release-oxlint-rules` | Writable central Oxlint rules checkout, mise, Bun, npm, and registry access; authenticated GitHub CLI and release access for publication. |
| `remote-change-diff` | Git for the scratch repository; the Plannotator Inbox's guided reviews for approval when available, Plannotator's browser review otherwise; whatever tool reads the target system. |
| `review-stages` | The Plannotator Inbox's guided reviews and Git, with Plannotator's browser review when the Inbox is unavailable; designed for OpenCode 2 `/goal` alongside a loop skill. |
| `review-steering` | Designed for OpenCode 2 `/goal` alongside a loop skill, for work whose design is already settled; the Plannotator Inbox when available. |
| `safe-process-signals` | Linux shell process tools, including pgrep, pkill, killall, and timeout. |
| `shared-workflows` | Authenticated GitHub access and consumer and owner-selected shared GitHub Actions workflow source, including pinned historical revisions. |
| `wrangler` | Project-local Wrangler dependency, supported Node.js runtime, and Cloudflare authentication for remote operations. |

## Workflow-Bound

These encode the current OpenCode, dotfiles, notes, or maintainer workflow. Compatibility metadata documents those requirements; it does not make the workflows portable.

| Skill | Portability work needed |
| --- | --- |
| `check-skill-updates` | Consumer updates use mise and the Skills CLI; repository reviews depend on the built skill-maintenance CLI, skills.yml, Git, and authenticated GitHub CLI. |
| `coordinator-agent` | Upkeep's coordinators after the rebuild: the upkeep OpenCode plugin's `upkeep_*` agent tools (work, sessions, coordinators, held, checks, live and wiki), which start workers on their roles' models, headless or in Herdr, and the Plannotator Inbox, through `session-coordination`, `inbox-reporting`, `change-review-handoff`, `testing` and `wiki`. |
| `git-context` | Uses Context for repository snapshots (its Code Mode namespace, or the `context-cli` skill) and dotfiles Git helpers. |
| `handoff` | Uses Notes for repository-note storage and cleanup (its Code Mode namespace, or the `notes-cli` skill). |
| `import-external-skill` | Depends on this repository's skills.yml and built skill-maintenance CLI, Git, mise, Skills CLI, authenticated GitHub CLI, and upstream access. |
| `retro` | Reads other sessions through the OpenCode 2 CLI and routes findings to the dot-managed skills, dotfiles, and private overlay repositories. |
| `session-coordination` | Host-native child sessions (subagents), plus herdr-core (`hc`) terminals shown in the Herdr desktop app for visible workers, through the `herdr-core` skill. Under an Upkeep coordinator, the upkeep OpenCode plugin's agent tools and `coordinator-agent`. Plannotator's swarm and coordinator are optional and only apply when they are on. |
| `task-focus` | Uses BTW or fresh sessions, and linked worktrees in their own Herdr spaces through the `herdr-core` and `herdr-workflows` skills. |
| `wiki` | Reads the wiki in the notes vault and proposes changes through Upkeep's `upkeep_wiki_propose` tool, whose `wiki-filing` automation writes it. |

## Follow-Up

Migrate one coherent family at a time:

1. Split reusable behaviour from personal wrappers in git, notes, and handoff skills.
2. Replace runtime-specific tool names with capability descriptions plus small client adapters where needed.
3. Keep `compatibility` metadata aligned with owning workflows; request external-import additions upstream and check target-client discovery when fields change.
4. Commit imported skills only when they contain documented local edits. Mark unchanged imports `external` in `skills.yml`; `skill-maintenance install` installs them from their origin at the pinned SHA.
5. Use `skills.yml` as the single maintenance record for imports, so skills keep only Agent Skills frontmatter.
6. Build `dist/skill-maintenance` and use `./dist/skill-maintenance import <name>` to fetch and compare upstream content before manually reviewing an adapted skill. This requires Bun 1.4.0 and the locked Effect 4 dependencies, but makes no dotfiles assumptions.
