# The Approve Box And Later Questions

## The box

On the main branch, or a branch with an open pull request, the guide's body ends with its Approve line, then this box. An Inbox card can't start ticked (a ticked box means already decided), so pushing is the default and the box is its opposite:

```markdown
Approve commits and pushes to `main`.

:::question-multi
Anything other than commit and push?

- [ ] Commit only, don't push
:::
```

When Approve arrives, read the thread: if the box is ticked, whether it came with the verdict or on its own, only commit.

Under an Upkeep coordinator, the box also offers to skip the review agent, and a review on a branch with no pull request gets the box with only that choice:

```markdown
Approve commits and pushes to `main`, with a review agent checking it meanwhile.

:::question-multi
Anything other than commit and push?

- [ ] Commit only, don't push
- [ ] Don't review, I'm happy with it
:::
```

A ticked "Don't review" ends the review agent; the commit and push go ahead as the other box says.

## Questions after the push

A release, a pull request the user didn't ask for, or a change to a repository that uses this one comes after the push (with a review, once Approve has run). Ask only about what the user's instructions don't settle, as its own `:::question-multi`. Write the options for the change rather than repeating one list. An option can be one step or several, with what it does or waits on after a spaced hyphen:

```markdown
:::question-multi
Pushed. Anything else for this change?

- [ ] Release 1.4.0 - publishes to npm through the release workflow
- [ ] Open a pull request - ready for review as it is
- [ ] Bump the app using it - once the release is on npm

Recommended: Release 1.4.0; Bump the app using it
Why: the app needs the fix, and it only reaches it through a release.
:::
```

Run ticked steps in order, including any earlier step a later one needs. If two ticks clash, ask which one.
