# decision-words

## Intent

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

## Domain Context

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

## Outcomes

### Outcome: Each decision has one word
For an intent-driven change the three decisions are called approve, accept and
verdict, everywhere a person or an agent meets them: the commands, their prompts and
refusals, `status`, `gate`, `instructions`, the command help, `README.md` and the
pages under `docs/`, the walkthrough and `CLAUDE.md`. The second decision is recorded
with `openintend accept <change>`. The word "review" is no longer used for it.

### Outcome: The word says when and what
A person who reads only the list of commands can tell that `approve` is about the
intent before the work, `accept` about the result before it is archived, and
`verdict` about the result in use. Each command's one-line help says so.

### Outcome: An answer says what happens next
The four answers of an acceptance are `accept`, `accept-with-gaps`, `fix` and
`revise-intent`. Each is shown with a line saying what it leads to, and none can be
read as the opposite of what it does.

### Outcome: The old word leads to the new one
Someone who runs `openintend review` on an intent-driven change is told, in one line,
that the command is now `openintend accept`. Nothing is recorded.

## Constraints

### Constraint: Decisions already recorded still count
An acceptance recorded before this capability, under the old command and with an old
answer, is read as before and opens or closes the same gates. No open or archived
change, and no ledger line, has to be rewritten.

### Constraint: Only the words change
What each decision does to the gates, when it is asked, what it is tied to and what
it refuses is unchanged. This capability adds no decision and removes none.

### Constraint: A person's act still needs a terminal
`accept` refuses to run without an interactive terminal and writes nothing when it
refuses, exactly as `review` does now.

### Constraint: The guards know the new word
The Claude Code hook refuses `openintend accept` as it refuses `openintend review`,
and the CI guard treats a recorded acceptance as it treats a recorded review. The
table in `evals/GUARDS.md` holds for the new name.

### Constraint: The earlier workflow is unchanged
`fidelity --review`, its answers and its records keep their words.

### Constraint: The project's conventions
Runtime dependencies stay `commander` and `yaml`, and exit codes keep their meaning.

## Out of Scope

- A separate command for telling a stopped loop to go on. Today `approve` also grants
  more rounds and answers a block. The approved intent of the open change
  `loop-contract` chose that on purpose ("the approval they already know"), so it is
  the owner's to change there or in a later change, not here.
- How the prompts present a decision: summaries, numbered choices and offered
  reasons. That is the open change `decision-prompts`. This capability names the
  choices; that one decides how they are shown and when an acceptance is asked.
- The words for roles (owner, person, human, reviewer, implementer, performer).
- The name of `fidelity.md` and the word "fidelity".
- The words "verdict", `met`, `partly` and `missed`, which stay.
- Reviews of pull requests, which keep the word "review".
- Rewriting records, archived changes or ledger lines to the new words.

## Ethical Considerations

The people affected are the owner, who records the decisions and whose name is kept
with an approval and an acceptance, and anyone who later reads a change's record to
see what a person vouched for.

The harm a rename can do is to that record. If old and new words stood side by side
with no rule for reading them, a reader could take an old `correct` for approval of
the result, or miss that a change was sent back. So records already written keep
their words and their meaning, and the new answers are chosen so that each reads the
same way to someone who has seen only the old ones or only the new ones.

"Accept" is a stronger word than "review": it says the person took responsibility
for the result, where "review" said only that they looked. That is what the record
has always meant, since the decision opens the way to the archive, so the stronger
word is the more honest one. It also raises the cost of answering carelessly, which
is one more reason the question should be asked only when there is something to
judge; `decision-prompts` deals with that.

A command that changes its name can break the guards that keep an agent from
recording a person's decision. If the hook and the CI guard kept refusing only the
old name, the rename would quietly open the one door the tool exists to keep shut.
The guards therefore change in the same change, and that is a constraint, not a
follow-up.
