# Design: ledger-binding

Binds each new ledger line to the line before it and each `flow: 2` archive line to
the canonical files it published; adds `openintend ledger --check` and the figures per
risk class to `openintend ledger`. Hashing is `node:crypto` SHA-256, nothing else.

## The two new keys

- **`prev`**, on every line the CLI appends from now on (`v` 2 and `v` 3 archive lines
  and verdict lines), always the last key: the SHA-256 (lower-case hex) of the line
  before it, that is the previous non-blank line of the file as its bytes stand,
  without the line ending. `null` when the ledger has no line before it.
- **`content`**, on a `v` 3 archive line, just before `prev`: one entry per capability
  the change published, in the order `archive` published them:
  `{"<capability>":{"intent":"<sha256>","spec":"<sha256>"}}`. Each hash is of the
  canonical file as it stands once `archive` has written it (the intent a change did
  not supply is the one already there). `intent` is `null` when the capability has no
  canonical `intent.md`. `capability.yaml` is not hashed: the intent names intent and
  spec.

Key order stays fixed (`formatLine`); reading ignores keys it does not know, so `ledger`,
`new`, `status`, `verdict`, the CI guard and the owner step read the new lines as before.

## Where the lines are written

- `src/ledger.ts`: `lineHash(text)`, `appendLine` reads the file's last non-blank line
  and sets `prev`; `formatLine` writes `content` and `prev` in place. `rechain(base,
  added)` sets `prev` of each added line against `base`; it touches only lines that
  carry `prev`, and only that key.
- `src/archive/verified.ts`: after writing the canonical files, hashes them and puts
  `content` on the event. What `archive` accepts or refuses is unchanged.
- `src/owner-step.ts` (`layOnto`): a verdict is written in the owner's checkout and
  its appended bytes are laid onto the default branch's ledger, which may have moved
  on. The laid-on bytes go through `rechain`, so `prev` names the line before it on
  the default branch. When nothing moved this is a no-op.

## `openintend ledger --check [--json]`

`src/ledger-check.ts` (`checkLedger(root)`), reads only. It reports:

- `chain`: a line carrying `prev` whose value is not the hash of the line before it
  (`null` where a line exists before it counts).
- `unchained`: a line without `prev` after the first line that carries one. The CLI
  writes `prev` on every line, so such a line was not written by it.
- `content`: for each capability named in any line's `content`, the latest such line
  is the reference; a canonical `intent.md` or `spec.md` whose hash differs, that is
  missing while a hash is recorded, or that exists while `null` is recorded. A
  capability key that is not a path under `openintend/intents/` is reported and not
  read.

Lines before the first chained line are listed as not chained and without content
hashes, as information. Text output: one summary line, then `line <n>: <message>` per
finding; exit `0` with no finding, `1` with any. `--json`:
`{"ok","lines","chainStart","unchained":[<n>...],"capabilities":[...],"problems":[{"line","kind","capability"?,"file"?,"message"}]}`.
A ledger line that is not JSON exits `2`, as `ledger` does.

`src/commands/ledger.ts` gets `check?: boolean`; `src/cli.ts` the option.

## Figures per risk class

`summarise` also returns `classes`: per risk class (`low`, `standard`, `high`, then any
other value in order of appearance; an empty risk is `unknown`) the archived changes,
how many a later change corrected, the verdicts `met`, `partly`, `missed` and none,
and `rate`: corrected / archived as a whole percent, `null` below 5 archived changes
(`MIN_FOR_RATE`). Text output prints one line per class after the totals:
`high: archived 9, corrected 1 (11%), met 0, partly 0, missed 0, no verdict 9`, and
`(too few for a rate)` in place of the percentage. Nothing is per implementer.

## CI

`.github/workflows/ci.yml` gets a step `node bin/openintend.js ledger --check` after
`validate`. The README says how a project adds the same step.

## Known limits

- Two archives that race: each line's `prev` names the line that was last when it was
  written. If two archive pull requests are opened from the same `main`, the second
  one's line no longer chains once both are merged, and `ledger --check` fails on the
  merge. The way out is to drop the archive commit, merge `main` and run `archive`
  again. Documented in the README; no command repairs a line.
- A change without `flow: 2` writes no `content` (out of scope). If it publishes a
  capability after a hashed line did, the check reports that capability.

## Out of scope

Signatures, keys, external logs, hashes for changes without `flow: 2`, acting on the
rate.
