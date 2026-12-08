# Delta: decision-prompts

## REPLACED Domain Context

- **Decision prompt:** what `approve`, `review` or `verdict` prints and asks in the
  terminal before it records a person's decision on an intent-driven change.
- **Intent-driven change:** a change with `flow: 2` in `change.yaml`.
- **Real choice:** a point where the files do not settle what should happen and a
  person's answer changes it. Approving an intent is one. Giving a verdict is one.
  After the checks have run, a row left `unchecked` (a constraint declared
  `CHECK: none`) is one: nothing shows it holds, so someone has to accept that.
- **Nothing to decide:** after a passing verify run, every row passed and none is
  unchecked.
- **Summary:** the few lines a prompt shows about what is being decided: the purpose,
  outcomes and constraints of the intent; for a review, what is unchecked and why,
  and the agent's assumptions; for a verdict, the outcomes of the archived change.
- **Choice:** one entry of a numbered list; the person answers with its number.
- **Offered reason:** a reason the tool states from the files, such as naming the
  unchecked rows, which the person can pick instead of writing one.
- **Record:** what is kept of a decision: the approval or review entry in
  `change.yaml`, or the verdict line in the ledger.
- **Earlier workflow:** changes without `flow: 2`, with `fidelity --review` and its
  scores. It is due to be removed.

## MODIFIED Outcomes

### Outcome: A person is asked only when there is a real choice
After a passing verify run with nothing to decide, an intent-driven change is archived
without a review at every risk, high included. A review is asked only at high risk
when a row is unchecked. `status` and the approval prompt say which it will be.

### Outcome: Every pending approval in one sitting
`openintend approve --all` goes through every open intent-driven change whose intent
is waiting for approval, one after the other. For each it shows the change, its risk, the
purpose and the names of its outcomes and constraints, and the path to the full
text, and offers two numbered choices: approve or skip. The name is asked once.
Approvals are recorded for the changes chosen to approve, together, at the end.
*My call:* a change whose intent does not validate is listed as skipped, with why,
and is not asked about. So is a change without `flow: 2` with a step to approve, and
a stopped loop, each with the `approve <change>` command that asks about it.

## MODIFIED Constraints

### Constraint: The intent is always approved by a person
Every intent-driven change still needs a person's approval of its intent before any
work, at every risk. This capability removes no question from before the work.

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
- What CI asks of the owner and what the `owner-step` label lets through. This
  capability only adds the label to the pull request an owner step opens.
- Merging that pull request, and `archive`, which is the agent's step and is
  published by the agent's own pull request.
- Findings for intent-driven changes. Their `fidelity.md` is written by `verify` and
  has no findings section; an unchecked row there still needs `accept-deviation`.
- The names of the commands and answers. The open change `decision-words` renames
  `review` and its answers for intent-driven changes; this capability uses whichever
  names are on `main` when it is built.
- Removing the earlier workflow altogether. Retiring `fidelity --review` and closing
  `intent-first` and `deltas-and-authoring` without an owner review is the
  alternative to the one-command close; it would leave their partial rows accepted by
  nobody, so it is not done here.
- Approving several changes with one answer, or approving from a list without seeing
  each intent.
