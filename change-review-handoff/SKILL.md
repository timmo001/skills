---
name: change-review-handoff
license: Apache-2.0
compatibility: Requires Plannotator, through its `plannotator` agent tool or the `plannotator` CLI. Guided reviews use the Plannotator Inbox or the `plannotator-guide` skill; the next-steps question follows `asking-questions`.
description: Hand a finished, verified code change to the user as a Plannotator diff review and a guided review in the Inbox, with the patch attached and a next-steps question, never a diff pasted into a message. Use before reporting an implementation, fix, refactor or cleanup done, and before asking whether to commit or push, including fixes made during a rebase or for a review comment.
---

# Change Review Handoff

When a change is complete and its checks pass, hand it to the user in Plannotator instead of only summarising it in chat. Nothing else happens until they approve.

Never ask whether to commit or push changes the user hasn't reviewed. Small fixes made along the way count too: conflict or compile fixes after a rebase, and fixes for review comments. Open the review first, and let its next-steps question carry the commit and push.

Skip this when the user said not to review, the turn changed no files, or the user has already reviewed this exact diff.

## 1. Open The Review

- Always open a diff review, unless the user asked for something else.
- Reuse a live review of the same repository (the `plannotator` tool's `list` action, or `plannotator sessions --json`). Otherwise open one per repository with the tool's `review` action (`target` for another directory), or the `plannotator` skill's CLI.
- Match the diff to the work. Uncommitted work uses the user's saved default. For committed branch work, pass `--base <ref> --diff-type since-base` (CLI; the tool's `options.base` sets only the base). For a stacked branch, the base is the branch below it.
- The Inbox also gets a guided review of the same change in step 2, so the user can read and judge it there without opening anything else.

## 2. Hand It Over In The Inbox

The user approves without reading when the diff is a wall of text in a message, so the diff never goes in a message. It goes in reviews they can open, and in a patch file. Send these into the work stream's existing thread, in order:

1. **The report**, one `send_message`, shaped as `inbox-reporting` describes:
   - what changed and why, in a few lines;
   - a table of the changed files per repository, with added and removed line counts;
   - a link to each open diff review, one line per repository, using the URL the review action returned (for example `[Diff review: frontend](http://localhost:38113)`). On a machine with no browser, the link has to open from where the user is, such as a Tailscale address; when the review only returned `localhost`, say so rather than sending a link that won't open;
   - the patch attached: `git diff` (or the branch's diff) written to a `.patch` file in the task's scratch directory and passed in `attachments`.
2. **The guided review**, `get_guide_brief` then `submit_guide` with `review: true` and `reply_to` set to the report, covering every repository. It shows the full diff beside your walkthrough, takes line comments, and has Approve and Send feedback; the verdict comes back as a reply. Use the `plannotator-guide` skill instead when the user wants an exported file.
3. **The decision**, its own message last: the next steps as a `:::question-multi` block, so the user can tick several (options in step 4). Word the question to fit the change and make clear it is for when they have no notes.

Set `reply_to` to a message already in the thread, or repeat the thread's `thread` name. A message that names neither starts a new thread, so the handoff would land apart from the work it belongs to.

Put any question of the thread this change settles, such as the plan review question, in `supersedes`. When the work has a Board card, move it to `in_review` with `you:` naming the tick and `thread_id` this thread.

An Approve on the guided review counts the same as an Approve on the diff review: whichever comes first stands.

An option can be one step or several at once ("Commit, push and create the pull request"), and can say briefly what it does or why after a spaced hyphen. Write them for the change rather than repeating the same list every time.

```markdown
:::question-multi
Nothing to change? Tick what happens next.

Stopped: waiting on your review

- [ ] Commit only - keeps it local for now
- [ ] Commit, push and create the pull request - ready for review as it is
- [ ] Commit, push and open a draft pull request - CI runs before anyone looks
- [ ] Commit and push, then link me to create it - prefilled form, you press create

Recommended: Commit, push and create the pull request
:::
```

`Recommended:` names the option you recommend, or several separated by `;`. Never use `- [x]`: it marks a question as already answered. Note the message id and ask the same question in chat as `asking-questions` says. In chat, say in one line what opened, with the same review links, and that the user can send notes from the review or answer in the Inbox or chat. Then end the turn. Don't poll, rerun or reopen the review.

## 3. Act On What Arrives

- **Feedback** (review comments, guide comments, which arrive as a reply in the guide's thread, comments on the words of the handoff message or its patch, or notes asking for changes): if the question is still open, replace it first with `supersedes: ["<old message id>"]` so a tick on the old diff can't be sent. Then make each change, rerun the checks, reopen the review, and send a new question with it, in the same thread (`reply_to` or `thread`, as in step 2). A review comment the user sent to you from the review window arrives as its own Inbox thread, one per comment, and a reply there shows under its lines in the review: answer each in its own thread, and say in the handoff thread which comments you handled.
- **Approved with notes:** notes are guidance, not change requests. Make the small, clear ones and say how you handled each. Replace the question only if that changed the diff or which steps fit.
- **Ticked steps:** treat as approval with no notes and run them (step 4).
- **The Inbox answered first:** whichever answer comes first counts, from the review or the Inbox. When ticks or a note arrive in the Inbox while the review is still open, close the review (the `plannotator` tool's `close` action, with its session from `list`) so it stops waiting, then act on the answer as above. A note is feedback, just as from the review; line comments still need the review, and closing keeps unsent ones as a draft. If review comments arrive after the Inbox answer, say in the thread that the first answer was used and ask whether the later one changes anything.
- **A reply that ticked nothing,** or a review closed without a decision: the question stays open. Don't ask again or reopen the review; if the user says "approved" without ticking anything, point to the question or ask it in chat.
- **Mark read:** the user set it aside. Stop, and don't reopen the review or ask again.

## 4. Next Steps

Offer only the steps that fit when the question is sent. Run the ticked ones in order (commit, push, pull request, release, dependent repositories), and include any earlier step a later one needs: "Create the pull request" on its own still commits and pushes. If two ticks clash (two kinds of pull request, or "Leave it uncommitted" with anything else), ask which one.

- **Commit**, split into sensible commits as the repository's workflow says.
- **Push**.
- **Pull request**, when the repository uses them or the branch is a feature branch: **Create the pull request** (the `gh` Code Mode tools' PR create, or `gh pr create`), **Create it as a draft** (`--draft` on the CLI), or **Link me to create it** (a prefilled link, below). Write the title and body as `writing-style` says, inside the repository's pull request template, ticking only the checkboxes the change meets. If the user reviews the pull request text and ticks boxes or says which to tick, their choices win. Add labels, assignees, a milestone or a project where the repository uses them. Give the user the pull request's URL, or the link.
- **Push to the existing pull request**, when the branch has one.
- **Release**, when the change needs one (see Releases below).
- **Update a dependent repository** (a submodule pin, plugin bump, or a repository that uses this one), when another checkout uses this change.
- **Leave it uncommitted.**

For several repositories, say which repositories each option covers, or ask per repository when they need different steps.

A tick allows those steps once, not later changes. Run them through the usual workflows (for example the commit skill); a step that found something the user needs to know (a bug, a failed check) gets its own reply. Move the card with them: link the pull request, `ship` when merged or released.

### Releases

When the repository ships releases, a commit is rarely the end. Offer only release steps the repository supports, say in the option what it waits on (a workflow run, a published version), and offer alternatives rather than one fixed path:

- **Arch package source** (built into the public or private pacman repository, or its `-git` package): update the `-git` package when released, publish now through the repository's workflow or `dot private pkg publish`, and install from pacman once published to check the owner and version.
- **npm or JSR package:** release a new version through the repository's release workflow, bump the exact pinned versions in the repositories that use it once published, or hold for the next release when the change can wait for later work.
- **Dotfiles bump** (a submodule, plugin, skill import or pinned version in `~/.config/dotfiles`, `~/.config/dotfiles-private` or `~/repos/skills`): recommend commit and push, since a bump does nothing until machines pull it (`dot up dotfiles` or `dot up skills`, which Upkeep also runs in the background). After a push, run the matching stage on this machine yourself rather than offering it. Offer commit only as the alternative.
- **Source and the repository using it together:** offer the chain as one option ("Push the source, wait for its release, then bump and push the repository using it"), alongside doing only the source side now.

### Prefilled Pull Request Links

GitHub fills in the pull request form from [query parameters](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/using-query-parameters-to-create-a-pull-request):

```text
https://github.com/<owner>/<repo>/compare/<base>...<branch>?quick_pull=1&title=...&body=...&labels=a,b
```

- `assignees` (comma-separated), `milestone` and `projects` (`<owner>/<n>`) work too. URL-encode every value. For a fork, use `<base>...<user>:<branch>`.
- `body` replaces the template, so put the filled-in template in it.
- There is no draft parameter. The user picks draft with the form's button.
- A bad value or a missing permission returns a 404 page, and a URL that is too long returns 414. Drop the optional parameters or shorten the body, and only use labels that already exist.
