# Delta: decision-prompts

## ADDED Outcomes

### Outcome: Approving a change that is new to the default branch publishes it
When the folder of an intent-first change is not on the default branch at all,
`approve` (with `--all` too) publishes the change together with its approval: the
pull request it opens holds `change.yaml` with the approval and every file under the
change's `intents/`, as they were shown. The owner no longer has to get a draft onto
the default branch in one pull request and approve it in a second, or run git by
hand. The pull request says that it opens the change as well as approving it.
*My call:* only the files the approval covers are published; any other file in the
change's folder stays in the checkout and is named in the output. *My call:* the
branch, the commit subject and the label are those of any other approval.

### Outcome: Printed commands commit only the files they name
Whenever an owner step prints the commands instead of publishing, running them as
printed gives a commit that holds the named files and nothing else, whatever else is
staged in the checkout. For a change that is new to the default branch the commands
name its approved files as well as the approval, so that the pull request they open
is the one the step would have opened itself.

### Outcome: The README describes the new case
`README.md` says what `approve` publishes for a change that is new to the default
branch, and shows the printed commands as they now read.

## ADDED Constraints

### Constraint: A change that is on the default branch is published as before
When the change's folder is on the default branch, in whole or in part, every owner
step publishes, refuses and prints what it does today. Only a change whose folder is
absent there is treated differently.

### Constraint: Nothing new is asked
The prompt, its choices, what is recorded and the exit codes are unchanged. No
question, option or confirmation is added for the new case.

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
approval, or none. One case is published all the same: an intent-first change
whose folder is not on the tip at all. Its approved files, `change.yaml` and
everything under `intents/`, are committed as they were shown, together with the
approval, because the default branch then holds no other text for the approval to
disagree with.

### Constraint: The owner-step label still means the owner did it
The label tells the CI guard that a pull request carries the owner's own decision.
Added by the tool it means that and a little more: it is added only in the run in
which the owner answered at a terminal, from the owner's own `gh` login, and only to
a pull request holding nothing but the files that answer wrote and, for a change
new to the default branch, the files that answer approved. It proves no more
than before that a person acted, since anyone with the owner's login can add it.
*My call:* the Claude Code hook refuses a shell command that adds the label
`owner-step`, so an agent cannot add it by hand either.

## REPLACED Ethical Considerations

This capability removes a human checkpoint on purpose. Until now a high-risk change
was always looked at by a person before it became the source of truth. After this, a
high-risk change whose checks all pass is archived with nobody looking, and the
agent that did the work also wrote the checks. A passing check proves only what its
command tests. So the harm to weigh is plain: work that is wrong in a way its own
checks do not see goes through unseen, on exactly the changes classed as most
sensitive.

The case for doing it anyway is that the checkpoint was not working. A person asked
to review a result with nothing in front of them but "every row passed" cannot add a
judgement, and a review entered to get past the prompt is worse than none, because
the record then says a person vouched for it. What a person can judge is kept and
strengthened: the intent before the work, shown in full in the prompt; whatever the
checks could not show; and the verdict afterwards, which is where the quality of
the agent's checks is found out and written into the ledger.

Three things limit the risk. Failed checks are never open to acceptance. Nothing is
preselected, so no answer is given by default. And the record says honestly that a
change was not reviewed, so anyone relying on an archived change can see what stood
behind it. If experience shows that unreviewed high-risk changes are judged `missed`
more often than reviewed ones were, this should be reversed.

The same reasoning removes the scores of the earlier workflow. The owner typed
"df" and "ssdfg" into its "Why" questions: a score given to get past a prompt
records a judgement nobody made, which is worse than recording none. A reason is
still asked whenever the answer is not a plain accept.

Two new shortcuts carry their own risk. Approving several intents in one sitting
invites approving without reading, so each change is still shown and answered on
its own and no answer covers more than one. Accepting on recorded findings lets the
agent that wrote the findings shape what the person accepts, so the record names
each row accepted that way and never reads as a plain `accept`, and a row no finding
covers still needs a reason.

Publishing by itself acts outward in the owner's name: it pushes a branch and opens a
pull request from the owner's login, and the owner's name in the record becomes
visible to whoever can read the repository, as it would once the owner pushed it by
hand. So it publishes only the files the owner's own answer wrote, never merges, and
can be turned off with `--no-pr`. For a change that is new to the default branch it
also publishes the files the owner approved, which an agent may have drafted. They
then appear under the owner's login, so the prompt has to show the owner that text
before asking, as it does, and the pull request has to say that it opens the change
as well as approving it. The approval covers those files by hash, so what is
published is what was approved and nothing else from the change's folder. The `owner-step` label it adds keeps its meaning
because it is added only in a run where the owner answered at a terminal.

The people affected are the owner, whose name is kept with each decision, and anyone
who later relies on an approved intent or an archived change.
