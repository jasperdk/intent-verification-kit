# Delta: invariant-tests

## REPLACED Intent

Intent Verification Kit's promise rests on a few rules that must hold whatever order things happen
in: an approval covers exactly what was read, a gate that should be closed is closed,
the archive publishes only what was verified, and the ledger only grows. Today those
rules are tested by examples that a person or an agent thought of. An order of steps
nobody thought of, such as an edit between a reopen and a new approval, is not tested
at all.

This capability adds tests that generate their own cases: many inputs and many
sequences of workflow steps, each checked against the rules stated as rules. It
succeeds when the owner can read the short list of rules, see that each one is
exercised by generated cases on every test run, and replay any failure exactly. It
also gives the project first-hand experience of the evidence such tests leave (a
seed, a number of cases, a smallest failing case) before Intent Verification Kit asks its users to
record the same.

## REPLACED Domain Context

- **Invariant:** a rule about Intent Verification Kit's behaviour that holds for every input or
  every sequence of steps, not for one example.
- **Generated case:** an input or a sequence of workflow steps produced by the test
  run itself from a seed, not written out by hand.
- **Workflow step:** something that changes a change's state: editing a file in it,
  an approval, a verify run that passes or fails, a review decision, an archive.
- **Seed:** the number a run's generated cases are derived from. The same seed gives
  the same cases.
- **Smallest failing case:** the shortest input or sequence the test run can find
  that still breaks the invariant.
- **Reference model:** a few lines of test code that say what the outcome of a
  sequence of steps must be, written from the rules and not copied from the code
  under test.
- **Pinned case:** a failing case, once found, kept as an ordinary example test.

## MODIFIED Outcomes

### Outcome: The rules are written down as rules
A person can read, in one place, the invariants of gates, approvals, archive, ledger
and parsers that the tests hold Intent Verification Kit to, each in a sentence, and find the test
that exercises it.

## REPLACED Ethical Considerations

These tests are evidence about Intent Verification Kit's gates, and the people who rely on a gate
are the ones harmed if the evidence is overstated. A passing run means the generated
cases conformed; it is not a proof, and the documentation and test names must not say
otherwise. The same agent may write both the tests and the reference model, so the
list of invariants is kept short and in plain sentences for a person to judge: that
list, not the test code, is what the owner is asked to stand behind.
