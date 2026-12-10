# Delta: decision-words

## REPLACED Domain Context

- **Decision:** something only a person records on a change: the approval, the
  acceptance or the verdict.
- **Approval:** the decision that an intent is right, recorded before any work, with
  `openintend approve`.
- **Acceptance:** the decision on a verified result before it is archived. Today it
  is called a review and is recorded with `openintend review`.
- **Verdict:** the decision, some time after the archive, on how well the result met
  the intent: `met`, `partly` or `missed`, recorded with `openintend verdict`.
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
with `openintend accept <change>`. The word "review" is no longer used for it.

### Outcome: The old word leads to the new one
Someone who runs `openintend review` on an intent-driven change is told, in one line,
that the command is now `openintend accept`. Nothing is recorded.
