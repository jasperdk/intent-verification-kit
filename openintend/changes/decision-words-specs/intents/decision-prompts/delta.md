# Delta: decision-prompts

## REPLACED Intent

OpenIntend asks a person for very little: to approve an intent, sometimes to accept
a result, and later to say how well the intent was met. Those moments are the whole
of the human control, so each one has to be a decision the person can actually make.
Before this capability two things got in the way.

First, a person was asked when there was nothing to decide. Every high-risk change
was sent to a person after its checks passed, also when every check passed and
nothing was left unchecked. The person had no more to go on than the tool had, so
the answer was given to get past the prompt, and the record then claimed a judgement
nobody made.

Second, when there was something to decide, the prompt made it hard. `approve`
listed the files an approval covers and left the person to open them. The second
decision, now `accept`, said to read `fidelity.md`, then wanted a decision typed as
a word and a reason written from scratch. `verdict` wanted a written note. The
person found the context themselves and composed text.

This capability changes both. A person is asked only when there is a real choice,
and then gets a short summary and a few options to pick from. It succeeds when the
owner is never asked a question whose answer is already settled, can answer the
ones that remain in under a minute without opening a file or writing a sentence,
and every recorded decision is one a person made.

## REPLACED Domain Context

- **Decision prompt:** what `approve`, `accept` or `verdict` prints and asks in the
  terminal before it records a person's decision on an intent-first change.
- **Acceptance:** the decision on a verified result before it is archived, recorded
  with `openintend accept`. Its answers are `accept`, `accept-with-gaps`, `fix` and
  `revise-intent`.
- **Intent-first change:** a change with `flow: 2` in `change.yaml`.
- **Real choice:** a point where the files do not settle what should happen and a
  person's answer changes it. Approving an intent is one. Giving a verdict is one.
  After the checks have run, a row left `unchecked` (a constraint declared
  `CHECK: none`) is one: nothing shows it holds, so someone has to accept that.
- **Nothing to decide:** after a passing verify run, every row passed and none is
  unchecked.
- **Summary:** the few lines a prompt shows about what is being decided: the purpose,
  outcomes and constraints of the intent; for an acceptance, what is unchecked and
  why, and the agent's assumptions; for a verdict, the outcomes of the archived
  change.
- **Choice:** one entry of a numbered list; the person answers with its number.
- **Offered reason:** a reason the tool states from the files, such as naming the
  unchecked rows, which the person can pick instead of writing one.
- **Record:** what is kept of a decision: the approval or acceptance entry in
  `change.yaml`, or the verdict line in the ledger.
- **Earlier workflow:** changes without `flow: 2`, with `fidelity --review` and its
  scores. It is due to be removed.

## MODIFIED Outcomes

### Outcome: A person is asked only when there is a real choice
After a passing verify run with nothing to decide, an intent-first change is archived
without an acceptance at every risk, high included. An acceptance is asked only at
high risk when a row is unchecked. `status` and the approval prompt say which it
will be.

### Outcome: The record shows whether a person decided
A change archived without an acceptance is recorded as not accepted by anyone, in
the same way a standard-risk change is. Nothing in the ledger or the archived change
suggests a person looked at a result they were never asked about.

### Outcome: The summary is in the prompt
A person asked to approve, accept or give a verdict reads a summary of what they are
deciding on in the terminal, complete enough to decide on, with the path to the full
text for whoever wants it. They do not have to open a file first.

## ADDED Outcomes

### Outcome: The tests use the words of the decision
The tests of `openintend accept` are in `tests/commands/accept.test.ts`, and their
titles say accept, `accept-with-gaps`, `fix` and `revise-intent`. So do the titles
of the other tests of the second decision of an intent-first change.
`tests/commands/review.test.ts` keeps only the tests of the old name `review`.
*My call:* "the other tests" are those in `tests/change/gates.test.ts`,
`tests/commands/status.test.ts` and `tests/task-planning.test.ts`.

## MODIFIED Constraints

### Constraint: A person's act still needs a terminal
`approve`, `accept` and `verdict` refuse to run without an interactive terminal and
write nothing when they refuse or when the person stops before the end, exactly as
now.

### Constraint: The formats of the records are unchanged
The entries in `change.yaml` and the ledger lines keep their keys and meaning. A
score that was not asked is written as `null`, which means not asked. Records
written before this capability read as before, and an acceptance already recorded
on an open change still counts.
*My call:* this constraint and the Out of Scope below take the approved text of the
change `lighter-owner-steps` and change only its words. This change is archived
after `lighter-owner-steps`. If that change is not archived first, or is abandoned,
this change is blocked and its intent revised.

## ADDED Constraints

### Constraint: Every check still tests something
After the rename, every CHECK of the canonical specs of `decision-prompts`,
`task-planning` and `decision-words` that runs tests by title selects at least one
test, and each `-t` alternative matches a test. No check passes because it selects
nothing.

## REPLACED Out of Scope

- Asking a person about the agent's assumptions on their own. They are shown in the
  summary when an acceptance is asked; an assumption alone does not cause one.
- An acceptance at low or standard risk, which is not asked either.
- The intent of the open change `intent-first`, whose criterion "A high-risk change
  is reviewed" says archive requires a review at high risk. This capability replaces
  that rule; the sentence is an approved file of that change and is revised there.
- A graphical or web interface, and choosing with arrow keys.
- Summaries, recommendations or reasons written by a model for the person to accept.
- Which decisions exist (`accept`, `accept-with-gaps`, `fix`, `revise-intent`; `met`,
  `partly`, `missed`) and what each one does to the gates.
- What CI asks of the owner and what the `owner-step` label lets through. This
  capability only adds the label to the pull request an owner step opens.
- Merging that pull request, and `archive`, which is the agent's step and is
  published by the agent's own pull request.
- Findings for intent-first changes. Their `fidelity.md` is written by `verify` and
  has no findings section; an unchecked row there still needs `accept-with-gaps`.
- The names of the commands and answers, which the capability `decision-words` sets.
- Removing the earlier workflow altogether. Retiring `fidelity --review` and closing
  `intent-first` and `deltas-and-authoring` without an owner review is the
  alternative to the one-command close; it would leave their partial rows accepted by
  nobody, so it is not done here.
- Approving several changes with one answer, or approving from a list without seeing
  each intent.
- The word "review" where it means the earlier workflow (`fidelity --review`) or a
  review of a pull request, and the record keys `reviews:`, `reviews/<NN>/` and the
  ledger's `review`. Records and archived changes are not rewritten.
