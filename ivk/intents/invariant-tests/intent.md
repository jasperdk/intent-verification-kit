# invariant-tests

## Intent

OpenIntend's promise rests on a few rules that must hold whatever order things happen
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
seed, a number of cases, a smallest failing case) before OpenIntend asks its users to
record the same.

## Domain Context

- **Invariant:** a rule about OpenIntend's behaviour that holds for every input or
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

## Outcomes

### Outcome: The rules are written down as rules
A person can read, in one place, the invariants of gates, approvals, archive, ledger
and parsers that the tests hold OpenIntend to, each in a sentence, and find the test
that exercises it.

### Outcome: Gates hold for step sequences nobody wrote by hand
For generated sequences of workflow steps on a `flow: 2` change, the gates are open
or closed as the rules say: an edit to what an approval covers closes the intent
gate, an edit to anything else does not; after a reopen the intent gate stays closed
until a later approval; the review and archive gates are never open while an earlier
gate is closed.

### Outcome: Nothing unverified is published
For generated sequences, an archive succeeds only when the latest verify run passed
on exactly the intent and spec that were approved and, at high risk, reviewed. A
refused archive leaves the project's files as they were. The ledger only ever gains
lines, one per archived change, and a capability's stored risk goes down only when the
approved change states it.

### Outcome: Parsers survive any text
For generated text, including text that is nearly a valid intent, spec, delta or
`change.yaml`, the parsers never throw and the commands that read it exit `0`, `1` or
`2` and nothing else.

### Outcome: A failure can be replayed and is kept
When a generated case fails, the test output gives the seed and the smallest failing
case, the same seed reproduces it, and the case is added to the suite as a pinned
case before the fix.

### Outcome: A passing run says how much it tried
The test output states how many cases and steps a run exercised, so a run that
generated nothing, or whose steps were almost all skipped, is not mistaken for
evidence.

## Constraints

### Constraint: Tests only
Nothing under `src/`, `bin/` or `scripts/` uses these tests. *My call:* I recommend
a rule a check can show, because an unchecked one costs an acceptance at high risk.

### Constraint: No new runtime dependency
Runtime dependencies stay `commander` and `yaml`. At most one development dependency
is added, a library that generates cases and reduces failures.

### Constraint: The model is not a copy of the code
The reference model states outcomes from the rules in the documentation (`README.md`
and the pages under `docs/`). It does not reproduce the order of checks in the gate
code, because a copy can only agree with what it copies.

### Constraint: Approvals in tests stay labelled
Approvals and reviews inside these tests go through the existing test helpers as a
labelled test reviewer, in temporary projects. They never touch this repository's own
changes or ledger.

### Constraint: Deterministic and within the time CI has
A run with a given seed produces the same cases on every machine: clocks and
directory order do not leak into the cases. The generated tests add no more than two
minutes to `npm test`.

## Out of Scope

- Changing what `verify` records, the `CHECK:` line, `verify.yaml`, `fidelity.md` or
  the ledger. Recording what kind of evidence a check gives is a later change, to be
  designed after this one has been used.
- Guidance in the README for projects that want to use such tests as their own
  checks.
- A model in a specification language (Quint, TLA+, Alloy) and any proof of the
  TypeScript code.
- The earlier workflow (changes without `flow: 2`), which is due to be removed.
- Interruption during archive and concurrent use, which the product documents as not
  handled.
- Converting this repository's canonical intents to the intent-driven format.

## Ethical Considerations

These tests are evidence about OpenIntend's gates, and the people who rely on a gate
are the ones harmed if the evidence is overstated. A passing run means the generated
cases conformed; it is not a proof, and the documentation and test names must not say
otherwise. The same agent may write both the tests and the reference model, so the
list of invariants is kept short and in plain sentences for a person to judge: that
list, not the test code, is what the owner is asked to stand behind.
