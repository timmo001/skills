---
name: review-stages
license: Apache-2.0
description: Review mode for long autonomous work where each stage gets a guided review in the Plannotator Inbox before it is pushed, with feedback fixed and re-reviewed while independent work carries on. Use ONLY as an explicitly invoked OpenCode `/goal` objective alongside a loop skill, such as `/goal @issue-loop @inbox-reporting @review-stages`; use `review-steering` instead when the user only wants to steer.
compatibility: Requires the Plannotator Inbox's guided reviews and Git, with Plannotator's browser review when the Inbox is unavailable. Designed for OpenCode 2 `/goal`.
disable-model-invocation: true
---

# Review Stages

The user signs off each stage of the work before it's pushed.

## Stages

A stage is one coherent change the user can review on its own: an issue, a checklist item, or a slice of a larger one split as `staged-implementation` describes. Keep stages small enough to read in one sitting.

## Each stage

1. Finish the stage, run the checks it needs and commit it. Don't push yet.
2. Send a guided review of the stage in the Inbox thread (`submit_guide` with `review: true`, its patch based on the last pushed commit), as `change-review-handoff` describes, ending its message with "Approve pushes this stage." and a `Holds up:` line naming the stage. Say what the stage does and anything the user should look at by eye as well. Open a browser review instead only when the user asks for one.
3. While it waits, carry on with the next item only if it doesn't build on the unreviewed stage; otherwise work on independent items. If none are left, end the turn and let the review arrive. Keep the review the thread's last message the whole time, as `change-review-handoff`'s Keep the review last says: anything you post for other work goes before a fresh copy of it, and any change to the stage means a new review at once.
4. On feedback, fix it in new commits, queue any wider steer in the checklist for after this stage, and send a new review of the same stage straight away, retracting the old one as `change-review-handoff` says.
5. On approval, push, then tick the tracker and move on as the loop describes.

Never push a stage that hasn't been approved, and don't fold an unrelated change into a stage that is already up for review.
