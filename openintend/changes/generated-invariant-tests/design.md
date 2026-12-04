# Design: generated-invariant-tests

## Approach

A new folder `tests/invariants/` holds tests that generate their own cases with
`fast-check` (the one new development dependency) and check them against rules
written as rules. Nothing under `src/`, `bin/` or `scripts/` changes. A defect the
tests find is pinned in `pinned.test.ts` as a failing example marked `it.fails`, with
a note naming the issue opened for it, and fixed in a change of its own.

There are three kinds of test:

1. **Plain properties** over generated values: parser totality, exit codes, and the
   gate order over generated approvals, decisions, runs and hashes. No project on
   disk for the parsers and the gate order.
2. **Sequence properties** over generated workflow steps, run in temporary projects
   and compared after every step with a reference model.
3. **Tests of the harness itself**: that a failure reports seed, smallest case and
   replay command; that a vacuous run fails; that generators are deterministic.

## Files

```
tests/invariants/
  INVARIANTS.md              the list: id, sentence, README sentence it comes from, test file
  support/
    run.ts                   checkInvariant(): seed, runs, report line, vacuity guards
    text.ts                  generators of arbitrary and nearly valid text
    records.ts               generators of approvals, decisions, runs, hashes (plain objects)
    model.ts                 the reference model; imports nothing from src/
    steps.ts                 the workflow steps as fast-check commands
    clock.ts                 a counting clock
    budget.mjs               runs the folder once, fails over 120 s
  list.test.ts               INVARIANTS.md and the tests agree
  harness.test.ts            the runner's own behaviour, on toy properties
  report.test.ts             the real sequence tests print their line
  determinism.test.ts
  dependencies.test.ts       package.json: dependencies are commander and yaml; devDependencies gained only fast-check
  model-independence.test.ts model.ts has no import from src/ and no gate reason string
  labelled.test.ts           tests/invariants records approvals and decisions only through tests/helpers, in project() folders
  parsers.test.ts
  command-exits.test.ts
  gate-order.test.ts
  gate-sequences.test.ts
  archive-sequences.test.ts
  ledger-risk.test.ts
  pinned.test.ts
```

Outside the folder, three small edits:

- `package.json` and `package-lock.json`: `fast-check` under `devDependencies`.
- `tests/helpers/cli.ts` and `tests/helpers/workflow.ts`: `approveIntentAs` and
  `decideAs` take an optional `now: Date` (default `new Date()`, so existing callers
  are unchanged).
- `README.md`, Development: two sentences saying the generated tests exist, where
  the list is, and how to replay a seed.

## The runner (`support/run.ts`)

```ts
checkInvariant(id: string, property: fc.IProperty<unknown>, options?: {
  runs?: number;                 // default per test, see Budget
  reach?: Record<string, number> // counters that must end above zero, filled by the test
}): void
```

- Seed: `INVARIANT_SEED` when set, otherwise drawn once per process from the clock.
  Number of cases: `INVARIANT_RUNS` when set, otherwise `options.runs`.
- It runs `fc.check`, not `fc.assert`, so that it has the run details on a pass too.
- On a pass it prints one line and nothing else:
  `invariant <id> seed=<n> cases=<n> skipped=<n> steps=<kind>:<n>,...`
- It throws when fewer cases ran than asked, when skipped cases outnumber run cases,
  or when a `reach` counter is zero (for instance `archived`, `refused-gate`,
  `refused-check`, `reopened`).
- On a failure it throws a message with the seed, the smallest failing case and
  `INVARIANT_SEED=<n> npx vitest run <file>`. Steps print through each command's
  `toString`, one per line, in words (`edit intent`, `approve`, `verify (fails)`).

The exact names of fast-check's run details (runs, skips, seed, counterexample,
path) are to be read from the installed version's types when task 1 starts; the
research could not confirm them from the documentation.

## Generators

- **Text** (`text.ts`): `fc.string` over full Unicode including lone surrogates,
  plus a mutator over the valid examples in `tests/helpers/project.ts`
  (`INTENT_OK`, `SPEC_OK`, `STANDARD_OK`) and the README's examples copied into the
  file: delete, double or swap lines, change a heading's level, open a fence and not
  close it, switch to CRLF, prefix a byte order mark, insert an HTML comment.
- **Records** (`records.ts`): approvals, decisions and runs as plain objects with
  small sequence numbers (so ties occur) and hashes drawn from three values (so
  matches and mismatches both occur), and a risk.
- **Steps** (`steps.ts`): edit intent, edit spec, edit design, edit tasks, edit
  progress, set risk, set implementer, approve, verify with every check passing,
  verify with one failing, decide (`accept`, `accept-deviation`, `correct`,
  `reopen`), archive, open a second change on the same capability. Sequences are at
  most 25 steps. An edit appends a generated line, so each edit changes the hash.

## The reference model (`support/model.ts`)

State, all plain values: effective risk; `approvedAt`, `coveredEditAt`, `reopenAt`
(step counters, or none); `intentVersion` and `specVersion` (counters bumped by
edits); the versions seen by the last run and whether it passed; the last decision
and the versions it saw; the number of ledger lines; the stored risk per capability.

Rules, each quoted in `INVARIANTS.md` beside the README sentence it restates:

- intent open: `approvedAt` is later than `coveredEditAt` and than `reopenAt`.
- review open: risk is not high; or intent open, the last decision accepts, and it
  saw the current versions.
- archive succeeds: intent open, review open, and the checks pass now.
- a decision is refused unless risk is high, intent is open and the last run passed
  on the current versions (and, after `correct`, a newer run exists).
- ledger lines grow by one on a successful archive only; stored risk becomes the
  maximum.

The model compares outcomes (open or closed, exit code, counts). It never compares
the reason text of a closed gate, and it does not follow the order of checks in
`src/change/gates.ts`. Where the model and the code disagree, the first question is
which one the README supports.

## How a sequence step is checked

After every step: `flowGates(loadChange(...), changeHashes(...), readRuns(...))`
gives open or closed per gate, compared with the model; the gate order is asserted;
the ledger text is compared by prefix with the text before the step. A step the
model says is refused must throw `Refusal` or return exit `1`, and must leave what
the spec says it leaves. An archive step takes a `snapshot()` before and after.

Steps use `runVerify` and `runArchive` with an injected `Runner` and `now`, and the
helpers `approveIntentAs` and `decideAs`, all in a `project()` folder with
`flow2Files()`. Each case makes its own project and removes it afterwards.

The second change on an archived capability supplies a complete `intent.md` and
`spec.md`. If the product refuses that for an intent-first canonical intent, the
step writes a delta that modifies the one outcome instead; decide when task 5 starts.

## Budget

Default cases per test: 300 for parsers and gate order, 60 sequences for each
sequence test, 100 for command exits. These are starting figures; task 6 measures
and adjusts them so the folder runs in well under 120 seconds on CI, and records the
measured time in the pull request. `budget.mjs` spawns `npx vitest run
tests/invariants` and exits `1` over 120 seconds or on a failing run.

## Decisions a reader would otherwise guess

- No `-t` filters in checks; one file per check (see the spec's assumption).
- Fresh seed per run, printed (see the spec's assumption).
- Invariant identifiers are short kebab-case names, e.g. `intent-gate-covers`,
  `gate-order`, `archive-only-verified`, `refused-archive-publishes-nothing`,
  `ledger-grows`, `risk-never-falls`, `parsers-total`, `exit-codes`.
- `list.test.ts` reads `INVARIANTS.md` as a Markdown table; a test file declares its
  invariant by passing the identifier to `checkInvariant`.
- Temporary projects are removed in the property's own cleanup, not in `afterEach`,
  because the property runs many cases inside one test.

## Differences from the intent to report

- The intent says a refused archive leaves the project's files as they were. An
  archive refused by a failing check records that run in `verify.yaml` and
  `fidelity.md`, as the README documents. The spec checks the narrower statement and
  records the reading as an assumption. The intent is approved and is not edited; the
  owner may want to reword it.

## Out of scope

- Properties the intent does not name: applying a valid delta gives a valid file, the
  fidelity status roll-up, the "next step" line of `status` agreeing with the gates.
  They are cheap to add once the harness exists and belong to a later change.
- The earlier workflow, interruption during archive, concurrent use.
- Any change to `verify`, `CHECK:` lines, `verify.yaml` or the ledger.
- A model in a specification language.
