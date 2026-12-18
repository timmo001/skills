---
name: herdr-workflows
license: Apache-2.0
compatibility: Requires herdr-core (hc), the Herdr desktop app (herdr-app) for spaces, Git for worktrees and transfers, and the separately installed herdr-core skill.
description: Local safeguards for Herdr linked worktrees and session recovery. Use alongside the herdr-core skill when creating or cleaning up a linked worktree for Herdr, moving its changes back to the host checkout, finding which herdr-core a terminal talks to, or recovering lost or finished hc terminals.
---

# Herdr Workflows

Load `herdr-core` for control, then run `hc --skill` (and `herdr-app --skill` for the window) for current CLI discovery. This companion covers recovery and preserving work when moving between checkouts; `session-coordination` owns assignments and collecting worker results.

## Recover Live Context

- `$HC_TERMINAL_ID` is your own address. Check inherited `HC_SESSION` and `HC_SOCKET` before assuming the user's default core; a test or scratch core uses its own. Let a normal `hc` command wake a stopped core, and never `hc server stop` or `hc server restart` the user's core unless asked: it affects every terminal.
- Use targeted `hc get <t>` and `hc ls` to recover known work, `hc ls --all` to include finished terminals, and `herdr-app ls` when the window's spaces, tabs and panes matter. Live state establishes what exists, not who authorised or owns it; `hc ls` includes the user's other work.
- `hc keep <t>` brings a lost terminal back in place, through the program's reported resume command when it has one. Kept terminals recover by themselves after a core restart or crash, so check whether one has already come back before resuming it by hand.
- A terminal's status comes only from what its program reports, and clears once its root shell is back in the foreground. A missing status is not evidence of lost work; read the terminal (`hc read <t>`) and the current Git state.
- After a launch, check `first_message.sent` in `hc get <t>`. If it is false the task was not delivered; read the screen before sending it, since a failed send may still have arrived.
- Pass a short continuation brief directly to the host agent. Use a durable handoff only when the work must survive beyond available session history.

## Create A Linked Worktree

Creating a worktree still needs the user's agreement. Put it where Herdr's own New worktree dialog would, so the user finds it in the same place: `<worktrees.directory>/<repo>/<branch>`, with any `/` in the branch written as `-`. `worktrees.directory` comes from `~/.config/herdr-app/settings.json` and defaults to `~/.herdr/worktrees`. Use another path only when the directory name matters, such as a name a dev server derives a URL from.

1. From the host checkout, run `git worktree add -b <branch> <path> <base>` for a new branch, or `git worktree add <path> <branch>` for an existing one.
2. Give it a space the user can see and switch to: `herdr-app do space.new --name <branch> --folder <path> --focus false`. Drop `--focus false` only when the user asked to switch. Read the returned IDs, confirm with `herdr-app ls`, then continue in that path.
3. Start any worker for it with `hc run --bg --cwd <path>` as `session-coordination` says, or in the new space through `herdr-app do tab.new` when the user should see it.

## Clean Up A Review Worktree

When a review or check done in a linked worktree is finished (the findings are reported, and posted if that was asked for), clean it up without asking. The user won't want it back.

1. Stop the worktree's own dev servers and daemons from inside it, such as `dot ha stop` in a Home Assistant frontend worktree. Leave the host checkout's servers alone.
2. Check `git status` in the worktree. If it has changes or commits that exist nowhere else, stop and ask instead of removing it.
3. Kill and remove the hc terminals you started there (`hc kill <t>`, then `hc rm <t>`), and close its space if you created it (`herdr-app do space.close --id <id> --confirmed true`), which ends every terminal in it.
4. Remove the checkout from the host with `git worktree remove <path>`, then confirm `git worktree list` and `herdr-app ls` no longer list it.
5. Delete its local branch with `git branch -D` from the host, unless the branch is the user's own: their pull request, a branch they created, or one with commits that aren't on any remote.
6. Leave scratch files such as screenshots and drafts where they are, and report what was removed.

## Transfer A Linked Worktree

`git worktree remove` removes the checkout and retains its branch. It does not merge or copy work. Closing a Herdr space or killing its terminals and removing a checkout are different operations; neither does the other.

1. Identify source and host through Git worktree metadata (`git worktree list`) and the terminals and spaces working in each (`hc ls`, `herdr-app ls`). The host is the primary non-linked checkout, whatever its branch is. Inspect staged, unstaged, and untracked changes in both. Coordinate outside the checkout that will be removed; renaming a space or tab does not move a terminal's process or cwd.
2. Preserve the reviewed source outside that checkout before removal:
   - For committed work, verify the source branch and commits are reachable from the host repository.
   - For uncommitted work, reproduce it in the host or create a verified transfer file. Include untracked content and staging state; `git diff` alone is not a complete transfer. Compare content, not just filenames.
   - Preserve unrelated host changes. Stop on conflicts or missing content rather than resetting, restoring, or implicitly stashing to force the transfer.
3. Recheck both checkouts immediately before removal. End only the terminals and space this work created there, then remove only the identified linked checkout with `git worktree remove` once every intended change is preserved. A force flag does not replace preservation or authorisation.
4. Verify Git and `herdr-app ls` no longer list the removed checkout and its branch still exists. If continuing on that branch is requested, switch the host only when Git can preserve its current changes; stop if it cannot.
5. Confirm the host's branch, changed content, and staging state. Rerun checks only when the checkout or generated state could affect their result. Report the host path, preservation method, verification, and any unfinished work.

Reference: `hc --skill`, `herdr-app --skill` and `herdr-app commands` for the installed versions' contracts.
