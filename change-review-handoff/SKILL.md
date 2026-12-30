---
name: change-review-handoff
license: Apache-2.0
compatibility: Requires the Plannotator Inbox's guided reviews (`get_guide_brief` and `submit_guide`) and the groundwork-presenting skill for the message. A browser diff review uses Plannotator's `plannotator` agent tool or CLI; the `plannotator-guide` skill exports a guide as a file.
description: Hand a finished, verified code change to the user in the Plannotator Inbox, one guide per repository, never a diff pasted into a message. Their instructions choose between a walkthrough after the push, with nothing to approve, and a guided review before it, whose message says what Approve does (commit and push, unless a box says commit only) and which is replaced at once when the diff changes; without instructions it's the review. Use before reporting an implementation, fix, refactor or cleanup done, and before committing or pushing, including fixes made during a rebase or for a review comment.
---

# Change Review Handoff

When a change is complete and its checks pass, hand it to the user as a guide in the Inbox instead of only summarising it in chat. Their own instructions, or the repository's, say which way:

| The instructions | What to do |
| --- | --- |
| Changes are pushed first and shown afterwards | Commit and push as they say, then send a walkthrough (Shown After The Push). |
| Changes are reviewed before the push, or nothing either way | Send a guided review and wait (steps 1 to 4). Never commit or push changes the user hasn't reviewed, small fixes made along the way included: conflict or compile fixes after a rebase, and fixes for review comments. |

Skip this when the turn changed no files, the user has already seen this exact diff, or, for a review, they said not to review.

Working for an Upkeep coordinator, don't send the guide yourself: give the coordinator the guide, the patch and, for a review, what Approve does. It sends it and relays any verdict.

## The Diff

Send one guide per repository into the work stream's existing thread (`reply_to` a message in it, or its `thread` name; a message that names neither starts a new thread). Its `patch` is the diff that matches the work, so don't attach a patch file as well:

- **Not committed:** against `HEAD`, with `git add -N` on new files so they show.
- **A branch:** the whole branch against its base, a stacked branch against the branch below it.
- **Pushed to the base branch:** the commits either side of what landed (`git diff <before> <after>`).
- **Fixes for review comments** (from Copilot, a bot or a person) on a pull request that's already pushed: only the diff since the head those comments were made on, normally the last push (`git diff <pushed head>` while the fixes are uncommitted, `<pushed head>..HEAD` once committed). Say in the body that's what it shows.

A re-review after feedback and a replacement after a fix use the same base as the guide before, never only the changes since then. This overrides Plannotator's injected `review-recheck` instruction to send only those. Show what changed with chapter titles and line notes instead.

## Shown After The Push

Show work the user asked for, and anything that changes how something looks or works. A small fix gets a line with its commit instead: in the work's own report when it's part of that work, otherwise in Upkeep's Daily summary, with `upkeep_summary_add` where the session has it.

Call `get_guide_brief`, then `submit_guide` with the patch and no `review`, writing the guide as `references/guided-review.md` says. Its `body` is `groundwork-presenting`'s "A change that landed" template: no Approve line, no box and nothing about a verdict. Send it last in its turn, as that turn's report, and move the Board card as step 4 says. A reply asking for a change or an undo gets it, through Git, shown the same way. A repository that ships releases has Releases (below) to follow too.

## 1. Send The Guided Review

1. Call `get_guide_brief`, then `submit_guide` with `review: true` and the diff above. Write the guide as `references/guided-review.md` says. The guided review shows the full diff beside your walkthrough, takes line comments, and has Approve and Send feedback.
2. The guide's `body` is the short report from `groundwork-presenting`'s "A change, for review" template, ending in what Approve does (below), so one press is the whole answer. On the main branch, or a branch with an open pull request, add the box from `references/next-steps.md` to the same body.

Put any question of the thread this change settles, such as an earlier plan question, in `supersedes`. When the work has a Board card, move it to `in_review` with `you:` naming the review and `thread_id` this thread.

In chat, say in one line what's waiting, with the thread's link. Then end the turn. Don't poll, and send the review again only as Keep the review in sight says.

### What Approve does

| Where the change sits | The guide's last line | Box |
| --- | --- | --- |
| A branch with no pull request yet | "Approve commits and pushes to `<branch>`." | None |
| The main branch, or a branch with an open pull request | "Approve commits and pushes to `<branch>`." | "Commit only, don't push" |
| A repository whose `AGENTS.md` sets what approval does | That rule, in words, such as "Approve commits and pushes, then runs `dot up skills`." | None |

Under an Upkeep coordinator, a review agent checks the change while the guided review waits, so every guided review also gets a "Don't review, I'm happy with it" box, beside "Commit only, don't push" where that applies (`references/next-steps.md`).

Opening a pull request is part of Approve only when the user asked for one; otherwise the guide says nothing about it. A release, or a change to another repository, is never part of Approve: it comes after, as Releases below describes.

When Approve opens a pull request, the same message holds everything that goes out, so nobody is asked again:

- The repository, the base and head branches, the title, and the whole text word for word as it will be sent, the repository's template included, in a fold. Never a summary of it.
- Each checkbox in that text only the user can answer (they tested it, they read the policy), as a choice of one `:::question-multi`, with "Leave them all empty" as another choice so there's always an answer. The rest are ticked or empty in the text as they'll be sent.
- With such a question, say above it that the pull request opens once both the Approve and the boxes have been sent. They arrive separately.
- Anything else Approve does, such as handing the pull request to Shepherd.

### Keep the review in sight

The open review should be easy to find when the user opens the thread, without sending it over and over.

- Send the review last in the turn that hands it over. Its `body` is that turn's report: don't follow it with a wrap-up, a status line or a next-steps question. With several repositories, their reviews go back to back.
- While it's open, keep the thread quiet. Progress goes on the checklist, and questions about what comes next wait until Approve has run.
- A message after an open review is fine (an answer to the user, a blocker, another change landing). Name the review that still waits in a line of it rather than sending the review again.
- Send an unchanged review again only when the thread has moved on far enough to bury it: several messages after it, or a later day. A message or two minutes later doesn't count. Open the copy with a line saying it's the same review, sent again.
- Never send a review again once it has a verdict (Approve, feedback or mark read), even one that crossed with your message.
- When anything the review covers changes before its verdict (another edit, a fix for a check, a rebase, an amended commit), send a new review at once on the same base as the one it replaces (The Diff). Open its body with a line saying it replaces the earlier review and what changed. Don't wait for a verdict on a diff that no longer exists.
- Retract the old review as far as the Inbox allows: `supersedes` closes questions, not reviews, so name the old review's "Commit only, don't push" box there when it had one. A review with no box can't go in `supersedes` (the send is refused with `invalid_supersedes`), and its Approve button stays, so the opening line is what retracts it.
- A verdict on a review replaced because its diff changed doesn't count: say in the thread which review is current, and act only on a verdict on that one. A verdict on an unchanged review that was only sent again counts.

## 2. A Browser Review, Only When Needed

Open a diff review in a browser window only when the user asks for one, or when the Inbox can't show a guided review (it's off for the session, or set to review only).

- Reuse a live review of the same repository (the `plannotator` tool's `list` action, or `plannotator sessions --json`); otherwise open one per repository with the tool's `review` action (`target` for another directory). For committed branch work, pass `--base <ref> --diff-type since-base` on the CLI.
- Link it by the address the review returned. On a machine with no browser, the link has to open from where the user is, such as its Tailscale address; when the review only returned `localhost`, say so rather than sending a link that won't open.
- Attach the diff as a `.patch` file from the task's scratch directory, and ask what Approve does in the message beside the link, with the same rules as above.

An Approve in the browser review counts the same as one on the guided review: whichever comes first stands.

## 3. Act On What Arrives

- **Approve:** read the thread first (`read_thread`). When the "Commit only, don't push" box is ticked, whether it arrived with the verdict or on its own, only commit. When "Don't review, I'm happy with it" is ticked, end the review agent. Otherwise run what the guide's last line said (step 4). When the message also asked about checkboxes, wait for that answer before you push or open anything: Approve on its own, or boxes picked but not sent, isn't it yet.
- **Feedback** (guide comments, line comments, comments on the message's words, or notes asking for changes): make each change, rerun the checks, and send a new guided review for that repository in the same thread, on the same base as before (The Diff), retracting the old one as Keep the review in sight says. A review comment sent from a browser review window arrives as its own Inbox thread: answer each there, and say in the handoff thread which you handled.
- **Approved with notes:** notes are guidance, not change requests. Make the small, clear ones, say how you handled each, then run what Approve said.
- **A review closed without a decision:** nothing was decided. Don't resend it; point to it in chat if the user says "approved" somewhere else.
- **Mark read:** the user set it aside. Stop, and don't send it again.

## 4. Doing What Approve Says

Run the steps through the usual workflows (for example the commit skill), in order, for this change only: an Approve allows these steps once, not later changes.

- **Commit**, split into sensible commits as the repository's workflow says.
- **Push**, unless the box was ticked.
- **Pull request**, only when the user asked for one: create it (the `gh` Code Mode tools' PR create, or `gh pr create`), as a draft when they said so, or give them a prefilled link (below). Send the title and text they approved, changed only by ticking the boxes they picked; when anything else has to change, show it and ask again first. Text they haven't seen yet follows `writing-style`, inside the repository's pull request template, with only the checkboxes the change meets ticked. Add labels, assignees, a milestone or a project where the repository uses them. Give the user its URL.
- **Whatever the repository's rule adds,** such as a `dot up` stage.

Say what landed in the thread in one message, as `groundwork-presenting`'s Landed template shows. A step that found something the user needs to know (a bug, a failed check) gets its own message. Move the card with them: link the pull request, `ship` when merged or released.

### Prefilled Pull Request Links

GitHub fills in the pull request form from [query parameters](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/using-query-parameters-to-create-a-pull-request):

```text
https://github.com/<owner>/<repo>/compare/<base>...<branch>?quick_pull=1&title=...&body=...&labels=a,b
```

- `assignees` (comma-separated), `milestone` and `projects` (`<owner>/<n>`) work too. URL-encode every value. For a fork, use `<base>...<user>:<branch>`.
- `body` replaces the template, so put the filled-in template in it.
- There is no draft parameter. The user picks draft with the form's button.
- A bad value or a missing permission returns a 404 page, and a URL that is too long returns 414. Drop the optional parameters or shorten the body, and only use labels that already exist.

## Releases

When the repository ships releases, a commit is rarely the end. After the push, release as the user's instructions say and tell them what's in it. Where they don't settle it, ask as its own question, offering only steps the repository supports, saying in each option what it waits on (a workflow run, a published version), with alternatives rather than one fixed path. `references/next-steps.md` has the option wording.

- **Arch package source** (built into the public or private pacman repository, or its `-git` package): update the `-git` package when released, publish now through the repository's workflow or `dot private pkg publish`, and install from pacman once published to check the owner and version.
- **npm or JSR package:** release a new version through the repository's release workflow, bump the exact pinned versions in the repositories that use it once published, or hold for the next release when the change can wait for later work.
- **Dotfiles bump** (a submodule, plugin, skill import or pinned version in a dotfiles or skills repository): a bump does nothing until machines pull it, so it isn't done until it's pushed. After the push, run the matching stage on this machine yourself rather than offering it.
- **Source and the repository using it together:** offer the chain as one option ("Push the source, wait for its release, then bump and push the repository using it"), alongside doing only the source side now.
