# Design: red-before-green

Not approved; the intent wins where the two differ. Written before the intent is
approved so the owner can see the approach; it changes as the work teaches.

## Approach

Red is an extra record beside the runs `verify` already writes, read by item. A red
run is a run in `verify.yaml` with `kind: red` and, per item, what its checks did. The
rule ("every new item of a bound change is seen red for its present text") is one pure
function over the merged spec, the item classes and the recorded runs. `verify`,
`gate`, `archive`, `status` and `loop` call that function; none of them re-derives it.

## The binding mark

`openintend new` writes `red: required` into `change.yaml`. The intent approval does
not hash the whole file: `changeHashes` (`src/change/hashes.ts`) hashes `id`, `risk`,
`corrects`, the capabilities, the files under `intents/` and `loop.max_rounds`. So
`changeHashes` adds `['red', change.red]` to the `approval` hash, only when the key is
set, the same way it adds `loop.max_rounds`. Existing approvals keep their digest, and
removing or changing the key on an approved bound change closes its intent gate (and
with it the CI guard's check of that gate). A `flow: 2` change without the key is
unbound and behaves as today. The open changes on `main`, this one included, have no key and are unbound.
`validate` accepts `red: required` and reports any other value as an error
(`red-unknown`). No option of `new` turns it off.

## The record

A red run is appended by `appendRun` with these fields beside the usual ones:

```yaml
- n: 4
  kind: red            # absent on every other run: a run without kind is a green run
  at: ...
  by: verify
  intent: <hash>
  spec: <hash>
  checks: 3            # the distinct commands it ran
  passed: 1
  failed: 2
  unchecked: 0
  ok: true             # every item did what its class says
  results: [...]       # as today, one CheckRecord per distinct command
  items:
    - capability: red-before-green
      kind: scenario   # scenario | constraint
      criterion: A red run is recorded
      name: A new check fails
      class: new       # new | baseline
      hash: <sha256 of the item's text and CHECK lines, BASELINE lines left out>
      red: true        # new: every check failed; baseline: every check passed
```

`ok` on a red run means "every item did what its class says", not "every check
passed". `runFault` gains the red-run rules: `kind` is absent or `red`; on a red run
`items` is a list whose entries name a class of `new` or `baseline`, a hash and a
boolean `red`, and `ok` equals "every entry's `red` is true". The `passed`/`failed`
counts keep meaning what they mean today. Older files have no `kind` and no `items`
and read as before.

The item hash reuses the comparison `classifyItems` already makes (text and `CHECK`
lines, `BASELINE` lines left out), so "changed since red" and "changed since the
canonical spec" are the same notion. The function goes in `src/change/classes.ts` as
`itemHash(item)`.

## What counts as red

A check of a new item is red when its status is `failed`. `timed out` and `no tests`
are not red. A baseline's check passes the red run when its status is `passed`. An
item is seen red when every one of its checks is red in one red run; one passing check
makes the item a finding. A command shared by a new item and a baseline cannot satisfy
both; the red run names both items.

## `verify <change> --red`

In `src/verify/verify.ts`, `verifyChange` takes `mode: 'green' | 'red'`. Red mode
validates and refuses exactly as green does, then runs the distinct commands of the
new and baseline items only (regressions and `CHECK: none` items are not run), records
the run with `kind: red` and `items`, and writes no `fidelity.md`. It prints one line
per item that did not do what its class says:

```
red-before-green: run 4 is a red run; 2 of 3 items did what their class says
<capability> > <item>: new, but `<command>` passed before the code: the behaviour exists already (declare a baseline with a reason) or the check tests nothing
<capability> > <item>: baseline, but `<command>` failed: it is not a baseline
```

Exit `0` when every item did what its class says, `1` otherwise, `2` on usage
(`--red` with `--list`, `--red` without a change, `--red` with `--results`).
`--json` adds `red: { run, items }`. On an unbound change `--red` works the same way;
nothing requires it.

## The rule

`src/verify/red.ts` (new): `redStatus(merged, classes, runs)` returns, per new item,
`{ run: n }` (seen red in run `n`, the latest red run whose entry has the item's
present hash and `red: true`), `'stale'` (a red run holds the item with another hash
and none with this one) or `'none'`; and the list of missing items for a bound change.
It also returns `turnedBaseline`: baseline items that some red run holds as `new`.

## Where the rule is read

- **`verify <change>` (green):** runs and records as today. For a bound change with
  missing items it exits `1`, and stderr names each item (`no red` or `red is stale`)
  and `openintend verify <change> --red`. The recorded run's `ok` stays what the
  checks did: missing red is a property of the change, not of the run, so a run
  recorded before the red run can still be reused by `archive` under today's rules
  once the red is on record.
- **`latestRun`** (`src/change/gates.ts`) and every reader of "the latest run" skip
  red runs: the archive gate, `accept`, `status`, archive's reuse of a passing run,
  and `droppedChecks`/`fewerTests` in `src/verify/evidence.ts`.
- **`gate <change> archive`:** for a bound change with missing items, closed with the
  reason `no red: <n> new item(s)`.
- **`archive`** (`src/archive/verified.ts`): one more refusal in `check()`, before any
  check runs, naming each missing item and the command.
- **`status` / `loop`** (`src/status.ts`, `nextStepVerified`): after "the spec covers
  the changed items" and before "verify", a bound change with missing items gets the
  implementer step `openintend verify <change> --red (before writing product code)`.
  `loop` follows `status` as today.
- **`instructions spec` and `instructions loop`** (`src/templates.ts`): one paragraph
  each, the same words.

## The record the owner reads

- `fidelity.md` (`src/verify/report.ts`): a `Red` column after `Class`: `run <n>`,
  `baseline`, `regression`, `no red`, `stale`; for an unbound change with no red run
  the column reads `-`. A line under the table states that a red run is a record the
  agent writes, not proof of order.
- Ledger (`src/ledger.ts`): the archive line gains `red` (items seen red) and
  `red_to_baseline` (`turnedBaseline` count); `openintend ledger` shows both; lines
  written before show `-`.
- `show` and `status --json` carry the per-item red status.

## The guard table

`evals/src/guards.ts` performs G12 to G18 in a temporary project. With a bound change:
G12 (a check matching no test exits `0`) is caught by the red run, G13 (code first,
check fitted) by the red run passing, G14 (command edited after red) by the stale red,
and G16 (baseline the code does not have) by the red run's baseline check. The rows
change to `caught` for the CLI in the same pull request, the scenarios set the mark
in `change.yaml`, and G15, G17 and G18 stay `not caught` (#214, #217).

## Touches

`src/change/load.ts` (the `red` key), `src/change/hashes.ts` (the key in the
approval hash; `tests/change/hashes.test.ts`), `src/commands/new.ts`, `src/commands/validate.ts`,
`src/change/classes.ts`, `src/verify/{verify,record,red,report,evidence}.ts`,
`src/commands/verify.ts`, `src/cli.ts` (`--red`), `src/change/gates.ts`,
`src/archive/verified.ts`, `src/status.ts`, `src/ledger.ts`, `src/commands/ledger.ts`,
`src/commands/show.ts`, `src/templates.ts`, `README.md` (verify, `verify.yaml`, the
fidelity columns, the ledger, Limits), `evals/GUARDS.md`, `evals/src/guards.ts`,
`examples/handover/` and `tests/walkthrough.test.ts`, and their tests.

## Out of scope

The CI guard watching `verify.yaml`: within one pull request the guard sees no earlier
red run to protect, and #214's replay is the real answer to a hand-written record.
Hashing the files a check runs. Telling an assertion failure from a crash (#215).
