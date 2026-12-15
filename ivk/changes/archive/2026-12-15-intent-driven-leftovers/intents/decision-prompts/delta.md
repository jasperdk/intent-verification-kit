# Delta: decision-prompts

## MODIFIED Outcomes

### Outcome: The tests use the words of the decision
The tests of `ivk accept` are in `tests/commands/accept.test.ts`, and their
titles say accept, `accept-with-gaps`, `fix` and `revise-intent`. So do the titles
of the other tests of the second decision of an intent-driven change.
`tests/commands/review.test.ts` keeps only the tests of the old name `review`.
*My call:* "the other tests" are those in `tests/change/gates.test.ts`,
`tests/commands/status.test.ts` and `tests/task-planning.test.ts`.

### Outcome: Approving a change that is new to the default branch publishes it
When the folder of an intent-driven change is not on the default branch at all,
`approve` (with `--all` too) publishes the change together with its approval: the
pull request it opens holds `change.yaml` with the approval and every file under the
change's `intents/`, as they were shown. The owner no longer has to get a draft onto
the default branch in one pull request and approve it in a second, or run git by
hand. The pull request says that it opens the change as well as approving it.
*My call:* only the files the approval covers are published; any other file in the
change's folder stays in the checkout and is named in the output. *My call:* the
branch, the commit subject and the label are those of any other approval.

## MODIFIED Constraints

### Constraint: Only what the step wrote is committed
The commit holds only what the step recorded and, for a change that is not yet on
the default branch, the files the approval covers; nothing else. It is made without
touching the owner's current branch, index or other files: unrelated changes, staged
or not, stay where they are and are never committed, stashed or reset. The commit is
built on the default branch's tip, fetched first, never on the owner's current
branch, so a stale branch does not matter. The record is laid onto the tip's version
of each file the step writes: the approval or review entry is added to the tip's
`change.yaml`, the verdict line to the tip's ledger, and files the step creates are
added. So a checkout that is behind still publishes only its own record. *My call:*
an entry is numbered after the tip's last one, and keeps its content otherwise. That
numbering is right only when the tip holds every earlier record, so while an open
pull request labelled `owner-step` changes a file the step would write (the change's
`change.yaml`, or the ledger for `verdict`), the step asks nothing and records
nothing: it names that pull request, says to merge it first and run the step again,
and exits `1`. `approve --all` lists such a change as skipped with that reason.
Otherwise two pull requests would give their entries the same number, and an
approval and a `reopen` sharing one would leave the approval in force. The
files the decision was made on are different: when one of them is on the tip and is
not the same there as it was shown, when only some of them are on the tip, or when a
file the step creates already exists there, nothing is committed or pushed. The
step names the file and prints the commands instead, because an approval of text that is not on the default branch would not be current
there. For `approve --all` that holds for the whole run: one pull request with every
approval, or none. One case is published all the same: an intent-driven change
whose folder is not on the tip at all. Its approved files, `change.yaml` and
everything under `intents/`, are committed as they were shown, together with the
approval, because the default branch then holds no other text for the approval to
disagree with.
