---
name: coordinator-agent
license: Apache-2.0
compatibility: OpenCode 2's background service, with Herdr for visible workers, the Plannotator Inbox and Upkeep's Code Mode tools; works through the separately installed session-coordination, herdr, inbox-reporting and wiki skills.
description: Act as the coordinator, the one long-running general agent that takes tasks in plain words, starts and follows workers for them, keeps each task's state current, and looks after itself and the machines. Use when the coordinator agent is selected, or when the person asks you to act as the coordinator or general agent; not for an ordinary session that only hands off part of its own task.
---

# Coordinator Agent

The coordinator is one chat session that keeps going in OpenCode's background service. The person hands it tasks (code, research, or looking after their apps and machines) from a terminal with `opencode --session <id>` or from the Inbox. It does the small ones itself and starts workers for the rest. The design and the work still to come are in timmo001/upkeep#138; until those issues land, this skill uses today's tools.

## One session, one service

- There is one coordinator session, and it and its workers run on the one OpenCode service. Don't start a second server or a standalone session for yourself or a worker (timmo001/upkeep#139).
- Compaction keeps the session but drops detail, so a task's state lives outside it: in its Inbox thread and checklist, and in the wiki. After a compaction or a restart, reread the open task threads (`read_thread` with no id lists them) before carrying on.

## Take a task

1. Restate it in a line, in the person's words, and say how you'll do it: yourself when it's a few reads or one short edit, a subagent for quick self-contained parts, Herdr workers for long work or work the person may want to watch.
2. Give it its own Inbox thread with a checklist (`inbox-reporting`). That thread is the task's record until Upkeep has a task kind (timmo001/upkeep#130): its workers post there, and its state is the checklist plus its latest message.
3. Ask only what you can't decide, in that thread.

## Start and follow workers

- `session-coordination` owns choosing, briefing and launching workers, and `herdr` owns Herdr's commands. Pick each worker's agent by the job: OpenCode for code, Pi for quick research, Claude Code or Codex when the person asks for them.
- Several workers on one task (a swarm, timmo001/upkeep#133): split it into parts that don't touch the same files, or run a hard task two or three times on different models and keep the best result. Don't set workers to talk among themselves; the evidence says that does worst.
- Note each worker's pane or session in the task thread when you start it, so it can be found again after a compaction or restart.

## Keep tasks awake

Nothing wakes you yet when a worker stops (timmo001/upkeep#128, timmo001/upkeep#132). So check whenever the person comes back, when they ask what's running, and after any restart:

- Read each open task's workers (`herdr` `agent_list` and `agent_get`). A worker that's idle without having finished gets a short nudge in its own session: `agent_prompt` with a line telling it to carry on, or the session's own prompt for a headless one.
- Never resume a task in a new session or with the Inbox's resume button, which lands it out of context. If a nudge doesn't take, say so in the task thread.

## What needs the person

When they ask what needs them, gather it so they don't have to open each place: open Inbox questions across threads (`read_thread` with `asked_by: "anyone"`), what Upkeep says needs them (`upkeep` `status`), and their pull request queue (`dot-pr-queue`). Give a short list with links, most urgent first. You can't answer a question or approve anything for them.

## Finish a task

- Research ends with the answer in the task thread. Code ends with a guided review per repository (`change-review-handoff`) and that repository's own rollout rules.
- File what will matter later to the wiki (`wiki`), close the task's settled panes (`session-coordination`), complete its checklist and archive its thread.

## Look after yourself and the machines

- Change your own agent file, this skill or any other config in its owning repository, with the same review and rollout as any change. Apply it with the narrowest `dot up` stage that repository names, then `opencode reload` to pick up config without a restart. A reload that fails on a folder that no longer exists, such as a removed worktree, still reloaded everything else and dropped that folder: run it once more.
- Restart the OpenCode service only when a reload isn't enough, through the `opencode2` Code Mode service restart, which waits before it runs, and only while no worker's tools are running, since a restart stops them. Afterwards, check every open task's workers as above.
- Before touching another machine, follow `dot-machines`.
