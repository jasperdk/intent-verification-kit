# Design: governed-walkthrough

This file is the whole approved design for the change. Where it differs from
`docs/superpowers/`, this file wins.

## Scope

In: `approve`, `gate`, `fidelity`, `fidelity --review`, `archive`, stored capability
risk in `validate`, a versioned ledger event, the shift-handover example, and raising
the minimum runtime to Node 26.

Out, for later changes: item-level deltas, `new`, `status`, `instructions`, Amber and
Green gates, per-agent dial positions, `dial move`, the evidence reader and its
thresholds, per-step review scores, `force_high`, project locking and recovery from
an interrupted archive.

## Files in a change

```
change.yaml          id, risk, implementer, performers, approvals
intents/<capability>/intent.md     complete files, new or replacing
design.md
tasks.md             numbered tasks, no checkboxes
progress.md          which tasks are done; never hashed
fidelity.md          implementation reference, rows, scores, latest review
reviews/NN/          snapshot of intents, design.md, tasks.md, fidelity.md per review
```

`change.yaml` gains:

```yaml
id: <same as folder name; immutable>
performers: { intent: agent:x, design: agent:x, tasks: agent:x, implement: agent:x }
approvals:
  - { step: intent, by: "Name", at: 2026-11-21T10:00:00Z, digest: <sha256> }
reviews:
  - { n: 1, by: "Name", at: ..., implementation: <ref>, decision: reopen, reason: "..." }
```

## Digests

All SHA-256, over a canonical text built from the inputs in a fixed order.

| Step | Digest covers |
|---|---|
| intent | change ID, risk, and every `intents/**/intent.md` (path and content, sorted by path) |
| design | `design.md` and the intent digest |
| tasks | `tasks.md` and the design digest |
| fidelity | `fidelity.md` and the tasks digest |
| archive | the fidelity digest and the canonical base digest |

The canonical base digest covers, for each capability in the change, the current
canonical `intent.md` and `capability.yaml`, or the word `absent`.

An approval is current when its digest equals the one computed now and it was
recorded after the latest `reopen` review. Chaining means a change to intent closes
every later gate without any bookkeeping. `approve` refuses a step whose previous
step has no current approval.

## Module layout

```
src/change/load.ts        read and write change.yaml; locate a change by ID
src/change/digest.ts      the five digests (pure, given file contents)
src/change/approvals.ts   isCurrent, recordApproval (internal, not a command)
src/fidelity/report.ts    build and re-merge rows; compute completeness, correctness
src/fidelity/review.ts    recordReview, snapshot a revision, decision rules
src/archive/preflight.ts  every check; returns a list of refusals
src/archive/publish.ts    write canonical files, move folder, append ledger
src/ledger.ts             read legacy and v2 lines; append one event
src/prompt.ts             interactive questions over injected streams; TTY check
src/commands/{approve,gate,fidelity,archive}.ts   thin wrappers, like validate
```

Pure functions take file contents and return results. Only `load`, `publish`,
`ledger` and the command wrappers touch the file system.

## Interactive commands and tests

`approve` and `fidelity --review` check that standard input is a terminal before
doing anything else and exit `2` if it is not. There is no flag, environment variable
or file that substitutes for the terminal.

`src/prompt.ts` takes its input and output streams as arguments, so the question
flow is tested in-process with fake streams. `recordApproval` and `recordReview` are
internal functions, not reachable from any command without the terminal check.
Tests that need an approved change call them directly from `tests/helpers/` with a
reviewer named `test:<something>`. The helpers are not in the published package
(`files` stays `["bin", "dist"]`).

This is not tamper-proof: anything that can run Node in the repository can import the
same functions or edit `change.yaml`. That limit is already stated in the seed
intent and is repeated in the README.

## Commands

- `gate <change> <step>`: exit `0` with one line if the approval is current; exit `1`
  with the step and reason (`no approval`, `stale`, `superseded by reopen`); exit `2`
  for an unknown change or step. `--json` supported.
- `approve <change> <step>`: shows the files the digest covers and their paths, asks
  for the reviewer's name and for the change ID to be typed back, then appends the
  approval. For `fidelity` it also requires the latest review to be an acceptance.
- `fidelity <change>`: creates or refreshes `fidelity.md`. Rows are keyed by kind and
  name; status and evidence already entered are kept; rows no longer in the intent
  are dropped; new rows are `not addressed`. Row statuses: `met`, `partial`, `unmet`,
  `not addressed`. Completeness is the share of rows that are not `not addressed`.
  Correctness is the share of scenario rows that are `met` with non-empty evidence;
  with no scenario rows it is `null`. Never touches the review block.
- `fidelity <change> --review`: requires an implementation reference in `fidelity.md`
  and no row `not addressed` unless the decision is not an acceptance. Asks for
  consistency and its note, alignment and its note, the decision, a reason when the
  decision is not `accept`, and the reviewer's name. Writes the review block into
  `fidelity.md`, appends to `reviews` in `change.yaml`, and copies the reviewed files
  to `reviews/NN/`. After `correct`, a further review is refused until the
  implementation reference differs from the corrected one. Overall is the lowest of
  the four scores, or `null` when correctness is `null`.
- `archive <change>`: if the ledger already has an event with this ID, print that and
  exit `0`. Otherwise run preflight and print every refusal. If there are none:
  write each `intent.md` and `capability.yaml`, move the folder to
  `changes/archive/<date>-<id>/`, then append the ledger event. `--json` supported.

## Stored capability risk

`openintend/intents/<capability>/capability.yaml` holds `risk: <class>`. `validate`
uses it for canonical files and falls back to `default_risk`. On archive, a new
capability stores the change's risk; a replaced capability stores the higher of the
change's risk and what it had (or the default if it had none). Preflight validates
each intent at the risk it will be stored with.

## Ledger event

One line, keys in this order:

```json
{"v":2,"id":"shift-handover","date":"2026-11-21","risk":"standard","implementer":"agent:x","performers":{"intent":"human","design":"agent:x","tasks":"agent:x","implement":"agent:x"},"completeness":100,"correctness":100,"consistency":90,"alignment":95,"overall":90,"decision":"accept","revisions":2}
```

A line without `v` is a legacy row: readable, shown in history, never rewritten.
Appending writes only the new line.

## The example

`examples/handover/` holds a two-task data file, a script that prints the handover,
its tests, starter OpenIntend files and a README. The README is the walkthrough: copy
the folder somewhere fresh, then follow numbered steps marked **you** or **agent**.
It ends with what to look at in the archive. An acceptance test replays the same
sequence in a temporary folder with the built binary, using test helpers where the
README has a person approve or review.

## Closing this change

Intent, design and tasks for this change are approved by hand in the bootstrap
format, because `approve` does not exist yet; that is a recorded deviation. Once the
commands work, the owner re-records those three approvals with `approve`, then the
change goes through `fidelity`, `fidelity --review`, `approve` and `archive` like any
other. It replaces two capabilities and adds one, which the archive described above
supports. OpenIntend's own ledger then receives its first versioned event.

## Runtime

`package.json` `engines.node` becomes `>=26`. The locked `commander` needs 22.12 or
later and the locked `vitest` does not support 23 or 25; 26 is the version this
project is developed and tested on.
