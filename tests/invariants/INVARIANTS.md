# Invariants

The rules the generated tests hold OpenIntend to. Each is one sentence that must hold
for every input or every sequence of workflow steps, not for one example. A generated
test passes its identifier to `checkInvariant` (`support/run.ts`).

A passing run means the generated cases conformed. It is not a proof.

## Reading a run

A passing test prints one line:

```
invariant <id> seed=<n> cases=<n> skipped=<n> steps=<kind>:<n>,...
```

A run fails without any rule being broken when it exercised too little: more cases
skipped than run, fewer cases run than asked for, or an outcome or a kind of step the
invariant is about never reached.

## Replaying a failure

A broken invariant reports its seed, its smallest failing case and the command that
replays it:

```sh
INVARIANT_SEED=<n> npx vitest run tests/invariants/<file>.test.ts
```

In PowerShell: `$env:INVARIANT_SEED = '<n>'; npx vitest run tests/invariants/<file>.test.ts`.

Each run draws a new seed unless `INVARIANT_SEED` is set. `INVARIANT_RUNS=<n>` sets
the number of cases for every test, for a longer local run.

When a generated test finds a failing case, add the case to `pinned.test.ts` as an
ordinary example test before fixing anything, and open an issue: the fix is a change
of its own.

## The list

| Identifier | Invariant | Where the README says it | Test file |
|---|---|---|---|
| `parsers-total` | A parser of an intent, an old-format intent, a spec, a delta or a section delta returns a value for any text and never throws. | Conventions in `CLAUDE.md`: "Parsers never throw." | `parsers.test.ts` |
| `ledger-reader-total` | The ledger reader returns its entries or refuses the text as a broken project file; it fails in no other way. | Commands: "`2` for wrong usage, a broken project file". | `parsers.test.ts` |
| `exit-codes` | Whatever text the files of a project hold, `validate`, `status`, `gate`, `show`, `verify`, `archive` and `ledger` return exit `0`, `1` or `2` and do not throw. | Commands: "Every command exits `0` on success, `1` when the workflow refuses or a check fails, and `2` for wrong usage, a broken project file". | `command-exits.test.ts` |
