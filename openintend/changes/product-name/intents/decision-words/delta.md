# Delta: decision-words

## REPLACED Intent

Intent Verification Kit asks a person for three decisions on a change: that the intent is right
before anything is built, that a verified result may become the source of truth, and
later how well the result met the intent in use. The words for them are `approve`,
`review` and `verdict`. Read without the manual, any of the three could name any of
the three moments, and `review` is the weakest: it names an activity, not a decision,
and it is also what a pull request gets. What a review records is called a decision
in one place and a review in another, and two of its four answers do not say what
they mean: `correct` reads as "it is correct" and means the opposite, and `reopen`
does not say what is opened again.

A person who decides rarely, which is the point of the tool, should not have to look
up which command belongs to which moment or what an answer will do. This capability
gives the second decision a name that says what is decided, and gives its answers
words that say what happens next. It succeeds when someone who knows only the three
words can say which comes first, second and third and what each one settles, and
when no answer to a prompt can be read as its opposite.

## REPLACED Domain Context

- **Decision:** something only a person records on a change: the approval, the
  acceptance or the verdict.
- **Approval:** the decision that an intent is right, recorded before any work, with
  `ivk approve`.
- **Acceptance:** the decision on a verified result before it is archived. Today it
  is called a review and is recorded with `ivk review`.
- **Verdict:** the decision, some time after the archive, on how well the result met
  the intent: `met`, `partly` or `missed`, recorded with `ivk verdict`.
- **Answer:** one of the choices of an acceptance. Today `accept`,
  `accept-deviation`, `correct` and `reopen`.
- **Record:** what is kept of a decision: the entry in `change.yaml` or the line in
  the ledger.
- **Intent-driven change:** a change with `flow: 2` in `change.yaml`.
- **Earlier workflow:** changes without `flow: 2`, with `fidelity --review`. It is
  due to be removed.
- **Guards:** the Claude Code hook and the CI guard, which keep an agent from
  recording a person's decision.

## MODIFIED Outcomes

### Outcome: Each decision has one word
For an intent-driven change the three decisions are called approve, accept and
verdict, everywhere a person or an agent meets them: the commands, their prompts and
refusals, `status`, `gate`, `instructions`, the command help, `README.md` and the
pages under `docs/`, the walkthrough and `CLAUDE.md`. The second decision is recorded
with `ivk accept <change>`. The word "review" is no longer used for it.

### Outcome: The old word leads to the new one
Someone who runs `ivk review` on an intent-driven change is told, in one line,
that the command is now `ivk accept`. Nothing is recorded.

## MODIFIED Constraints

### Constraint: The guards know the new word
The Claude Code hook refuses `ivk accept` as it refuses `ivk review`,
and the CI guard treats a recorded acceptance as it treats a recorded review. The
table in `evals/GUARDS.md` holds for the new name.
