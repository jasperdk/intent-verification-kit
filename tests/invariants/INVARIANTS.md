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
