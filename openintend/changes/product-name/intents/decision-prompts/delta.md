# Delta: decision-prompts

## REPLACED Intent

Intent Verification Kit asks a person for very little: to approve an intent, sometimes to review
a result, and later to say how well the intent was met. Those moments are the whole
of the human control, so each one has to be a decision the person can actually make.
Today two things get in the way.

First, a person is asked when there is nothing to decide. Every high-risk change is
sent to review after its checks pass, also when every check passed and nothing was
left unchecked. The person has no more to go on than the tool has, so the review is
filled in to get past it, and the record then claims a judgement nobody made.

Second, when there is something to decide, the prompt makes it hard. `approve` lists
the files an approval covers and leaves the person to open them. `review` says to
read `fidelity.md`, then wants a decision typed as a word and a reason written from
scratch. `verdict` wants a written note. The person finds the context themselves and
composes text.

This capability changes both. A person is asked only when there is a real choice,
and then gets a short summary and a few options to pick from. It succeeds when the
owner is never asked a question whose answer is already settled, can answer the
ones that remain in under a minute without opening a file or writing a sentence,
and every recorded decision is one a person made.

## MODIFIED Outcomes

### Outcome: The record still reads in words
The record of a decision holds the decision and the text of the reasons picked or
written, so `change.yaml`, the ledger and `ivk ledger` read as they do today,
without a reader needing to know which number meant what.

### Outcome: A plain accept asks for nothing more
`ivk fidelity <change> --review` asks for no score and no "Why". It asks the
person's name and a decision. A reason is asked only when the decision is not a plain
accept, and then it is picked from reasons naming the rows not met, with "Write my
own" last, as `review` does. *My call:* the scores it used to ask are recorded as not
asked, never as a number.

### Outcome: Every pending approval in one sitting
`ivk approve --all` goes through every open intent-driven change whose intent
is waiting for approval, one after the other. For each it shows the change, its risk, the
purpose and the names of its outcomes and constraints, and the path to the full
text, and offers two numbered choices: approve or skip. The name is asked once.
Approvals are recorded for the changes chosen to approve, together, at the end.
*My call:* a change whose intent does not validate is listed as skipped, with why,
and is not asked about. So is a change without `flow: 2` with a step to approve, and
a stopped loop, each with the `approve <change>` command that asks about it.

### Outcome: An earlier-workflow change closes with one owner command
For a change without `flow: 2`, the owner's part of closing it, once the agent has
prepared `fidelity.md`, is one command: `ivk fidelity <change> --review`. When
the decision accepts the work, the same prompt also records the archive approval, so
the agent can run `ivk archive <change>` next. This is how `intent-first` and
`deltas-and-authoring` close.
