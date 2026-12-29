---
name: inbox-reporting
license: Apache-2.0
description: Keep the user in the loop through the Plannotator Inbox while work with several steps runs, with progress on the thread's checklist, short messages in Groundwork's message standard only when something lands or needs them, code changes shown once pushed or reviewed first as the user's instructions say, other sign-off through the Inbox's own reviews and questions as Inbox questions, so they can follow and steer without the terminal. Use whenever the `plannotator_inbox` tool is available and the work spans more than one reply or several steps, whether or not the user mentions the Inbox, and as an OpenCode `/goal` objective alongside a loop skill and a review mode, such as `/goal @issue-loop @inbox-reporting @review-steering`.
compatibility: Requires the Plannotator Inbox and its guided reviews, the groundwork-presenting skill for message shapes, and the asking-questions skill. Works in any session with those tools, and with OpenCode 2 `/goal`.
---

# Inbox Reporting

The user follows and steers from the Inbox and chat while the work runs; the terminal is not where they look, and they won't remind you to use the Inbox. Everything they need to follow, review or answer goes to the Inbox. Under `/goal`, the review mode loaded alongside (`review-stages` or `review-steering`) decides how changes get reviewed; otherwise a finished change goes through `change-review-handoff`, which shows it once pushed or puts it up for review first, as the user's instructions say.

If the Inbox's own instructions say it is for code review only (started with `plannotator inbox --review`, with Full Inbox off), use it only for reviews and replies in a review's thread, and send updates and questions in the chat instead.

If the Inbox tool answers that the person turned it off for this session (`/plannotator-inbox off`, or the session started with `PLANNOTATOR_INBOX=off`), don't retry: send updates and questions in the chat as plain text until they turn it back on. Reading a thread and searching still work.

Working for an Upkeep coordinator, don't post to the Inbox at all: no thread, checklist, question or review of your own. Report to the coordinator, which owns the thread, as `coordinator-agent` says; you may read the thread. The rest of this skill is for the coordinator and for sessions outside Upkeep.

## Thread

Use one Inbox thread for the work, named `<repository or area>: <the work>`, and start it when the work starts rather than at the end. Taking over a thread another session started, read it first and open with the "Picked up" line from `groundwork-presenting`. Keep every update, review link and question in it. A message that names no thread starts a new one, so give every message the same `thread` name, or `reply_to` a message in the thread. Keep the remaining steps as the thread's checklist (`steps`, or `steps` sent with the update), changed when a step starts, ends or waits on the user. Keep it to a few high-level steps in plain words, never your own to-do list; the Inbox shows it as a "Step 3 of 6 · name" line at the end of the thread's foot, with how long you've been on that step, so keep step names short. Where the Board is on, link the thread from the work's card.

Add each pull request the work opens to the thread with `pulls`.

## Status updates

Keep the thread quiet: every message lands in the user's Inbox, and a thread full of progress notes buries the one that needs them. Progress goes on the checklist, which notifies no one. Send a message only when:

- something the user asked for lands: a commit, a push, a pull request, a release, a check they asked for. One line, with the link (for a small fix, its commit); only a change they haven't seen that `change-review-handoff` shows goes as its walkthrough instead. Steps that finish together share one message.
- something changes what they'd do: a blocker, a failure, a surprise.
- the work stops, finishes or needs them, in the shape below.

## How a message reads

Every message follows Groundwork's message standard, in the `groundwork-presenting` skill: the outcome first in plain words, one coloured box only when something landed or something is wrong, a table where it shows the picture faster, folds for the recap and evidence, and the whole thing as an attached page (`groundwork-pages`), never pasted in. Its references have a template for each kind of message: opener, landed, blocker, picked up, report, a change that landed, a change for review and wrap-up. The user often reads on a phone and stops reading when a message is long, so keep to the template. A research report also has a public copy (the `research` skill's Publish step): put its link in the message beside the attached page.

The decision, when there is one, comes last as its own message straight after: why one way over the other, then the `:::question`, as `asking-questions` describes. A guided review or walkthrough comes after both, as the last message of the turn that hands it over. Later messages don't mean sending a review again: `change-review-handoff`'s Keep the review in sight says when a copy is worth it.

## Sign-off and questions

A loaded review mode can narrow this: under `review-steering` nothing is put up for sign-off and design questions aren't asked.

| What the user signs off | How |
| --- | --- |
| A code change, unless their instructions have it shown after the push | A guided review per repository, as `change-review-handoff` says, ending in what Approve does |
| A plan | The plan card with the full plan attached, as `plan` says |
| A document | The file attached with `approval` |
| A change to a live system | A guided review of the change's patch, as `remote-change-diff` says |

Open a review in a browser window only when the user asks for one, or when the Inbox can't show the review (it's off, or set to review only). Link a review from the thread with a `Holds up:` line, or `Stopped:` only if nothing else can move.

- Any other question goes in the thread as a `:::question` block, as `asking-questions` describes.
- Show what a question is about: a picture choice for looks, a `Prototype:` page to try, a diagram for a flow, as `groundwork-presenting` describes. When asking whether something you made is right or may ship, show its real pictures or a recording.
- Keep working on whatever doesn't depend on the answer while it's open.

## Acknowledging steering

When a steer, answer or review decision arrives in chat, an Inbox reply or review feedback, reply in the thread first, in a line or two: where it went in the checklist (usually after the current item) and what happens now, with any question it settles in `supersedes`. Don't repeat back what the user said; it already sits above in the thread. Only spell out your reading of it when it was ambiguous. A request made in chat counts the same as one in the Inbox.

## Ending

Don't come back in chat with something that waits on a reply; that goes to the Inbox. When the work stops or finishes, send the wrap-up from `groundwork-presenting`: what changed, what to look at and what's left, with the full detail attached. If work is left, close with the multi-select next-steps question `asking-questions` describes, as its own message, not a "next I'll..." line. A guided review or walkthrough's body is the wrap-up; with a review open, the next-steps question waits until it's decided. Resolve the thread only once nothing in it waits on the user, and leave a walkthrough's thread unresolved so it can be read.
