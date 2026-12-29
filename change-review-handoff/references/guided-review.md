# Writing The Guide

For a guided review and for a walkthrough of what landed. `get_guide_brief` returns the method, the output shape and a worked `submit_guide` call; follow it. On top of it:

- **`intent`** says what the user asked for, in their words where they fit, then why the change exists.
- **The first chapter** is the part worth reading: the heart of the change. Consequences follow; glue, config and generated files come last, together, under a plain title.
- **Risk:** a `> [!WARNING]` callout only on a real behaviour or contract change, and the overview says where to slow down. Most chapters have none.
- **Line notes** (`diffs[].notes`) only where a hunk's reason isn't obvious, saying where the reason comes from: the request, a decision in the thread, a commit, your own reading.
- **Diagrams** on a chapter whose code is a flow of three or more steps, kept to a handful of boxes, left to right.
- **Re-reviews and replacements** send the same base as the guide they follow, never only the changes since the last one (SKILL.md, The Diff). This overrides Plannotator's injected `review-recheck` instruction. Mark what changed since the last review with chapter titles (such as "Changed after feedback") and line notes on those hunks.
- **`overview.text`** lists the checks you ran with their results, and anything left unchecked.
- **One guide per repository,** so each is read, or approved, on its own.
- **The `body`** of a review is the report from `groundwork-presenting`'s "A change, for review" template: the outcome, a table of files and lines, a **Recap** fold (what the user asked for), a **What changed** fold (what was built or changed and where it lives, plus anything left out), the **Checks** fold, and the Approve line last. That way the user sees what was built and where without having to open the diff first. A walkthrough's is "A change that landed", with no Approve line.

A review's call (a walkthrough leaves `review` out):

```json
{
  "action": "submit_guide",
  "review": true,
  "reply_to": "<a message in the work's thread>",
  "body": "The settings page is on the new layout, and the old page is gone.\n\n| Repository | Files | Lines |\n| --- | --- | --- |\n| app | 9 | +310 / -120 |\n\n<details>\n<summary>Recap</summary>\n\nYou asked for the settings page on the new layout, keeping today's shortcuts, with the old page gone once it's done.\n\n</details>\n\n<details>\n<summary>What changed</summary>\n\n- **New layout:** `src/pages/settings.ts` uses the two-column frame and keeps existing keyboard shortcuts.\n- **Removed:** deleted `src/pages/settings-legacy.ts` and its route in `src/router.ts`.\n- **Not changed:** account billing stays on its own page.\n\n</details>\n\n<details>\n<summary>Checks</summary>\n\n- Lint, types and tests pass\n\n</details>\n\nApprove commits and pushes to `feature/settings-layout`.",
  "guide": { "title": "Settings on the new layout", "intent": "You asked for the settings page on the new layout, keeping today's shortcuts.", "sections": [] },
  "patch": "<the diff>"
}
```
