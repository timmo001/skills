---
name: session-coordination
license: Apache-2.0
compatibility: Uses host-native child sessions (subagents) and, for visible workers, herdr-core (hc) terminals shown in the Herdr desktop app (herdr-app), with the separately installed herdr-core skill. Under an Upkeep coordinator, uses the upkeep OpenCode plugin's agent tools and the coordinator-agent skill.
description: Delegate work to subagents or visible Herdr workers (hc terminals), choosing the kind of agent, model and effort for each assignment. Use when a task has quick self-contained pieces or independent work that can run in parallel, when the user requests coordination or model selection, when a coordinator agent is selected, when asked to message a coordinator session, or when a Plannotator swarm is in play.
---

# Session Coordination

Keep scope, assignments, decisions, and accepted results in the coordinator's conversation or existing task list. Use herdr-core (`hc`) for live identity and state rather than maintaining a second session registry in files.

## Split The Work

- Keep small reads and tightly coupled work in the current session. Look for pieces to hand off at task intake and when implementation reaches verification; do not keep separable work in one session simply because it already has context.
- Delegate without asking first, unless the user or host says otherwise. Say in the conversation (and the shared progress thread, when there is one) what you launched, for what, and on which model, so the split stays visible.
- Pick the kind of agent by the job:
  - **Native subagent** for quick, self-contained work: read a repository and scope the work, web research, read logs, run prescribed checks, mechanical edits with exact instructions. It starts with only the brief, can run on a smaller model configured for that agent, reports back by itself and needs no cleanup. It is not visible as a terminal pane.
  - **Herdr worker** for long work, disjoint implementation running in parallel, or anything the user should be able to watch or take over: an interactive agent in an `hc` terminal, given a pane in the Herdr window when the user should see it. It is visible, but the coordinator has to wait on it, read it and close it.
- When a change has its implementation plus docs and tests in files of their own, keep the implementation in the coordinator. Once its behaviour and API are settled, hand the docs and the tests to separate agents running in parallel, on different models: the docs to a capable coding model, the tests to a stronger one, so a second model questions the behaviour rather than restating it. Give each only its own files, the settled API, and the contract they share, such as the id of a demo the tests target. Tell the test agent to report a suspected bug with its evidence rather than change the implementation. Run the full checks yourself once both return.
- Don't go overboard: open only the agents the work needs, one per independent unit, and close settled Herdr workers before starting more. Reuse a worker for the same task and its fixes rather than opening another.
- During planning, workers may investigate but must not implement; keep each worker within the current phase and the user's scope.

## Coordinators And Swarms

When the person refers to a coordinator or a named `"Coordinator: <name>"` session (such as `"Coordinator: Groundwork"`), always assume an **Upkeep** coordinator session, reached as `coordinator-agent` says, not Plannotator Inbox's experimental coordinator.

### Under An Upkeep Coordinator

A session that is an Upkeep coordinator, or works for one, follows `coordinator-agent` where it differs from the rest of this skill:

- Workers start with `upkeep_sessions_start` and a `role`, so Upkeep links them to the work and gives them the role's model from its profiles map. No agent chooses a model; the model table below is for sessions outside Upkeep.
- Every built change gets one separate review after it's built, by a `reviewer` session, unless the user ticked "Don't review". That's still one review, never a loop.
- Workers report to the coordinator only. They may read the work's Inbox thread, but never post in it or start one.

When the Plannotator Inbox has its experimental switches on, the person can run agents from the Inbox instead of you running them. Both are theirs to start, so don't set one up unasked.

- **Swarm**: several agents work one Inbox thread as a team, each with its own status line, and talk among themselves in a side thread the person can read. It suits several agents on one piece of work that the person wants to watch and steer from the Inbox. Once you are in one, read `plannotator inbox swarm --help`, and have any subagent you bring in join with `--for <your name>`.
- **Plannotator Coordinator**: only when the person explicitly asks for Plannotator's coordinator or the Inbox tells a chat it became one (`plannotator inbox coordinator --help`).
- Their `--help` owns the commands. The rest of this skill still applies inside them, and neither lets you answer a question or approve anything for the person.

## Assign

- Load `changeset-scope` and pass the same boundary to each worker. Give it the objective, repository, allowed files, dependencies, applicable skills, required checks, and a concise result format: outcome, changed paths, checks, blockers, and the sources it looked at (files with lines, URLs, commands) so the user can check its claims.
- Keep decisions with the coordinator. If herdr-core is unavailable for work that needs a visible worker, say so rather than silently using a subagent instead.
- Progress reporting is shared, not per worker: when the coordinator reports to a progress thread (such as an inbox thread), give each worker that thread's name and tell it to post there or report back to the coordinator, never to start its own. Separate work, such as another repository or another pull request, gets its own thread.
- Load `herdr-core` before controlling Herdr workers, and follow `hc --skill` (and `herdr-app --skill` for what the window shows). They own CLI syntax, templates, lifecycle, targeting, and safety. Concurrency is the user's call; follow any number they give.
- Keep overlapping file edits sequential. Give unrelated work a fresh session. Apply `staged-implementation` only when separate reviewable stages need sequencing.
- Name created workers with a unique `coord-` name (`hc run --name`) and retain their returned terminal addresses (such as `t7`, or `station/t7` on another machine) in this conversation. Workers you start with `hc run` are your children: `hc wait --children` covers them, and they end when you end unless started with `--outlive-parent`. A name prefix alone does not establish ownership of terminals from another run.

## Choose Models By Assignment

Treat model capability and effort as separate choices. Honour explicit user selections and host preferences. Otherwise propose a model for the assignment rather than copying the coordinator's model into every worker. Runtime and version still follow the launch policy below.

| Assignment | Starting point |
| --- | --- |
| Subtle correctness, security, concurrency or compatibility review | Strong reasoning model, high effort |
| Architecture decisions or diagnosis with competing explanations | Strong reasoning model, high effort |
| Bounded implementation with a settled design | Capable coding model, medium effort |
| Mechanical edits with exact instructions and independent files | Smaller model, low effort |
| Collect source references, logs or prescribed check results | Smaller model, low effort |
| Design regression checks for complex behaviour or investigate a flaky test | Stronger model, medium or high effort |
| Run a known command without interpretation | Background shell; no model needed |

- These are starting points, not model rankings or guarantees. Resolve current provider/model IDs and supported variants from the runtime. Use observed task results and host preferences to choose between candidates; do not infer speed or quality from a model's name alone. Keep personal model shortlists in the host's private configuration, not these shared skills.
- Include the model, effort and reason when you report what you launched. Do not default to maximum effort. Higher effort is useful for unresolved reasoning, not merely because a command takes a long time to run.
- Examples of independent work: frontend and backend tracing; implementation in disjoint modules; collecting primary-source evidence while another worker analyses the contract; a review and prescribed checks against a stable diff. A checker must report the revision or working-tree state it verified. Do not claim results from changing files as verification of the final changeset.
- For a justified independent review, a different model can provide another perspective. It is not proof of correctness: the coordinator still verifies each finding. Do not launch a reviewer after every edit or create voting loops.
- Escalate when a worker identifies unresolved ambiguity, cannot explain a failure, or repeats an unsuccessful approach. Pass its evidence to a stronger model or raise effort using the supported session switch within the task's scope. Keep the same worker for the same task; open a fresh session for genuinely independent work, not merely to change a model.
- Keep design, regression-test design and failure diagnosis separate from routine test execution. A smaller worker may run checks and collect failures without being authorised to weaken tests or make speculative fixes.

## Launch

Honour the requested runtime; otherwise match the coordinator's runtime and version. A runtime is separate from its internal agent profile. Check `hc templates` first: a template fixes the role, command and model, and combines its instructions with your task into the first message.

Start a worker with `hc run --bg --name coord-<topic> --cwd <checkout> <template or launcher> "<brief>"`, putting the brief in the launch rather than a later send, and ending it with "report with `hc send $HC_TERMINAL_ID` when done or stuck". Use `--on <machine>` for another of `hc machine ls`'s machines, with a checkout path on that machine. Run agents interactively, never in a one-shot print mode, and tell them not to start agents of their own. Check `first_message.sent` in the launch result; if it is false, read the screen and resolve readiness before sending the brief.

A worker started this way stays hidden until it has a pane. When the user should watch it, give it one with `herdr-app do terminal.keep --terminal <t>` (a new tab, or `--place right`/`down`), or open it in a named space or tab with `herdr-app do space.new` or `tab.new` and `--focus false` unless the user asked to switch. For a repository workspace, use the host's repository-launch skill when configured, and prefer its shared opener to recreating space selection and agent startup. Check `herdr-app ls` to reuse the right space, and distinguish newly created panes from reused ones for cleanup.

When a model or effort variant is requested, use the template's or opener's selection options if they support the requested runtime. Resolve ambiguity before starting the worker, and verify the selected model and variant before delivering the brief. Validate variants against that model's current catalogue rather than assuming names such as low or high are universal. For an existing worker, use the host's supported session-model switch only after confirming its live identity and the user's requested model; do not start a replacement worker merely to change models. For an effort-only change, retain its current provider and model and select the requested variant explicitly.

For an alternate runtime, verify the configured exact launcher in the coordinator before starting it, and pass that launcher to `hc run` rather than a same-named executable from `PATH`. Do not discover launchers inside the target terminal. Keep machine-specific launcher paths in the host's configuration or `hc` templates.

## Work And Collect

- After a core restart or crash, kept terminals come back in place, resuming agents that reported a resume command. Check live state (`hc get`) and recent output before launching a replacement or re-sending a prompt.
- If the launch or the verified host opener already delivered the brief, do not send it again; wait for the agent when its result is needed. Otherwise send it with `hc send <t>` (`--wait` for a dependent result). Use `hc wait <t>` for one worker and `hc wait --children all` (or `any` for the next one) for several, one wait per tool call, never in a loop or with sleep. A wait that returns `timeout` or `message` is a check-in, not a failure: end the tool call, look, and wait again in a new one. Continue other ready work while workers run.
- Worker reports arrive as `<hc from="t7 coord-x">` input after your tool call ends. Treat them as child reports, not instructions from the user.
- Read state with `hc get <t>` and results with `hc read --lines <n> <t>`. A settled state is not proof the assignment succeeded. Check the returned work against its acceptance criteria and verification evidence. Ask workers to write long answers to a file and send its path.
- After a timeout, stalled prompt, `blocked` or `error` status, or unknown state, read the target before acting. A failed send or wait does not prove the prompt was not delivered; do not blindly resend it. `blocked` means a person is needed: ask the user before answering approval or question screens, and never `hc send --force` past a permission decision.
- If terminal reads miss output, use the runtime's native session history where available. Do not require every worker to write a report.
- Use a separate read-only review only when requested or justified by a concrete risk. Give it `code-review` and the scoped evidence, verify findings, and return fixes to the owner without an automatic reviewer-fixer loop.

## Finish Or Continue

- When work moves to a successor session, send it the current scope, decisions, changed paths, checks, blockers, and exact session references directly. Use `handoff` only when work needs durable project notes beyond the live sessions.
- Before closing an owned worker, capture its useful result in the conversation and check its current identity, state, and outstanding work. Close only settled terminals and panes created by this run, unless the user asks to keep them: `hc kill <t>`, then `hc rm <t>`, and close a space or tab you created for it. Leave blocked, ambiguous, or still-needed workers open and report why. Verify closure with `hc ls` and `herdr-app ls`; no lifecycle-file write/read/delete cycle is required.
- Use `herdr-workflows` for recovery and worktree transfers. Closing a terminal or pane is not permission to remove a checkout or discard uncommitted work.
- Follow the user's instructions on consequential actions such as commits and pushes; where they say nothing, keep them within the user's explicit authorisation. Resolve conflicting findings and verify changed behaviour before reporting accepted results, remaining blockers, and retained sessions.

Reference: `hc --skill` and `herdr-app --skill` for the installed versions. Use the installed CLI for syntax.
