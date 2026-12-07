# Delta: decision-prompts

## ADDED Outcomes

### Outcome: A plain accept asks for nothing more
`openintend fidelity <change> --review` asks for no score and no "Why". It asks the
person's name and a decision. A reason is asked only when the decision is not a plain
accept, and then it is picked from reasons naming the rows not met, with "Write my
own" last, as `review` does. *My call:* the scores it used to ask are recorded as not
asked, never as a number.

### Outcome: Known findings do not block an accept
When every row of a `fidelity.md` that is not `met` is already a recorded finding,
the person can choose accept with no reason to write. A row is a recorded finding
when the report has a section "Findings for later changes" with at least one entry
and the row's evidence points to it. *My call:* "points to it" means the evidence
says "see Findings" or "see finding <label>", case-insensitively. A row not met that
no finding covers still needs `accept-deviation` and a reason, as now.

### Outcome: Every pending approval in one sitting
`openintend approve --all` goes through every open intent-first change whose intent
is waiting for approval, one after the other. For each it shows the change, its risk, the
purpose and the names of its outcomes and constraints, and the path to the full
text, and offers two numbered choices: approve or skip. The name is asked once.
Approvals are recorded for the changes chosen to approve, together, at the end.
*My call:* a change whose intent does not validate is listed as skipped, with why,
and is not asked about. So is a change without `flow: 2` with a step to approve, and
a stopped loop, each with the `approve <change>` command that asks about it.

### Outcome: An earlier-workflow change closes with one owner command
For a change without `flow: 2`, the owner's part of closing it, once the agent has
prepared `fidelity.md`, is one command: `openintend fidelity <change> --review`. When
the decision accepts the work, the same prompt also records the archive approval, so
the agent can run `openintend archive <change>` next. This is how `intent-first` and
`deltas-and-authoring` close.

## MODIFIED Outcomes

### Outcome: No ratings
No decision prompt asks a person for a number on a scale, for a change with or
without `flow: 2`. If a later change adds a rating, it is on a scale of at most 0 to
10.

## ADDED Constraints

### Constraint: Agents still never record a decision
`approve --all` and the combined close need an interactive terminal like every other
decision prompt. The Claude Code hook and the CI guard refuse them as they refuse
`approve` and `fidelity --review`. No new option records a decision without a person
answering at a terminal.

### Constraint: Each intent is still approved on its own
`approve --all` asks about each change separately and records an approval only for a
change the person chose to approve. There is no "approve all" choice. Its answers
follow the rules of every other decision prompt: nothing is preselected, an invalid
answer is asked again, and after three, or if any change shown is edited before the
approvals are recorded, nothing is recorded for any change and it exits `1`.

### Constraint: An accept that relied on findings says so
When a decision is accepted because the rows not met are recorded findings, the
record says it: the review is recorded as `accept-deviation` with a reason worded by
the tool that names each such row as "recorded as a finding for later changes". The
text of the finding is not copied into the person's reason. A ledger line or a
`change.yaml` never shows `accept` for work with a row not met.

## MODIFIED Constraints

### Constraint: The earlier workflow is unchanged
Apart from what this capability says about `fidelity --review` (no scores, accepting
known findings, recording the archive approval with an accept), a change without
`flow: 2` keeps its step digests, gates, approvals and records. Its archive still
needs every gate open and an accepting review.

### Constraint: The formats of the records are unchanged
The entries in `change.yaml` and the ledger lines keep their keys and meaning. A
score that was not asked is written as `null`, which means not asked. Records
written before this capability read as before, and a review already recorded on an
open change still counts.

## REPLACED Out of Scope

- Asking a person about the agent's assumptions on their own. They are shown in the
  summary when a review is asked; an assumption alone does not cause one.
- A review at low or standard risk, which is not asked today either.
- The intent of the open change `intent-first`, whose criterion "A high-risk change
  is reviewed" says archive requires a review at high risk. This capability replaces
  that rule; the sentence is an approved file of that change and is revised there.
- A graphical or web interface, and choosing with arrow keys.
- Summaries, recommendations or reasons written by a model for the person to accept.
- Which decisions exist (`accept`, `accept-deviation`, `correct`, `reopen`; `met`,
  `partly`, `missed`) and what each one does to the gates.
- The `owner-step` label and what CI asks of the owner.
- Findings for intent-first changes. Their `fidelity.md` is written by `verify` and
  has no findings section; an unchecked row there still needs `accept-deviation`.
- The names of the commands and answers. The open change `decision-words` renames
  `review` and its answers for intent-first changes; this capability uses whichever
  names are on `main` when it is built.
- Removing the earlier workflow altogether. Retiring `fidelity --review` and closing
  `intent-first` and `deltas-and-authoring` without an owner review is the
  alternative to the one-command close; it would leave their partial rows accepted by
  nobody, so it is not done here.
- Approving several changes with one answer, or approving from a list without seeing
  each intent.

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

The people affected are the owner, whose name is kept with each decision, and anyone
who later relies on an approved intent or an archived change.
