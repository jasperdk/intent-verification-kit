# Design: acceptance-binding

## Approach

An acceptance already binds the merged intent and spec and a verify run number. It now
also records the **accepted state**: the checked state of the files when the
acceptance is recorded, computed by the same walk `verify` uses for a run's `state`
(`checkedState` in `src/verify/state.ts`). Because it is the same hash, it can be
compared with the state of the run shown (did the person accept the verified files?)
and with the state when `archive` publishes (did files change after the acceptance?).

A hash alone says only *whether* files changed. To name them, the acceptance also keeps
the list the hash is made of: one line per file, content hash and path, in
`reviews/<NN>/files.txt` beside what the acceptance showed. Nothing reads a file's
content back from it; it holds hashes and paths only.

Nothing is refused and nothing closes a gate. Every new output is a line or a key
beside what is there today.

## Modules

- `src/verify/state.ts`: `checkedFiles(root, id)` walks the files and returns the
  ordered map path → content hash (`link:<target>` and `other` as before);
  `stateOf(files)` hashes it; `checkedState` is `stateOf(checkedFiles(...))`, byte for
  byte the hash it was, so recorded runs stay reusable.
- `src/change/accepted.ts` (new): writing and reading `files.txt`, `runFiles` (accepted
  state against the run's state), `afterAcceptance` (accepted state against the state
  now, with the changed files when the list can be read), `latestAcceptance`, and the
  one line and the `fidelity.md` section every command prints.
- `src/change/gates.ts` `recordDecision`: records `state` and `files` and writes
  `files.txt`. All acceptances go through it, so every new one holds its state.
- `src/commands/accept.ts`: one `Files:` line before the questions.
- `src/archive/verified.ts`: computes `afterAcceptance` after the second read-only check
  and before anything is written (the canonical files `archive` writes would otherwise
  count as changed); adds it to the ledger line, writes the `fidelity.md` section, and
  returns it to `src/commands/archive.ts`, which prints the line and `--json` key.
- `src/commands/status.ts`: the line and `accepted_files` in `--json`.
- `src/ledger.ts`, `src/commands/ledger.ts`, `src/commands/verdict.ts`: the two new keys
  of `review`, the row field `acceptance`, the `after acceptance` column and the
  `After the acceptance:` line.

## File formats

`change.yaml`, an entry of `reviews:` (flow 2), two optional keys:

```yaml
    state: <sha256 hex>          # the accepted state
    files: verified              # verified | changed | unknown: against the state of `run`
```

`unknown` when the run recorded no state or a file could not be read. Both keys are
optional: an acceptance recorded before them is read as before and opens the same
gates. A `state` that is not a non-empty string, or a `files` outside the three words,
makes the file broken, as any other malformed acceptance.

`reviews/<NN>/files.txt`: `<content hash> <path>\n` per file, in walk order. Its lines
must hash to `state`; a list that is missing or does not match names nothing, and the
change is then reported as "files changed; they cannot be named".

Ledger, archive line `v: 3`, inside `review` (only present at `high` with an
acceptance), after `revisions`:

```json
"review": {"decision": "accept-with-gaps", "revisions": 1, "changed_after": true, "changed_files": 3}
```

`changed_after` is `null` when the acceptance holds no accepted state or a file could
not be read; `changed_files` is `null` when the files cannot be named. Lines written
before the keys existed lack them: unknown, never `false` or `0`.

## The states, and their words

| State | When | Line |
|---|---|---|
| `same` | state now = accepted state | `Acceptance <n>: the files are those it was made on` |
| `changed` | they differ, list readable | `Acceptance <n>: <k> file(s) changed after it (<a> added, <c> changed, <r> removed)` |
| `changed` | they differ, no list | `Acceptance <n>: files changed after it; they cannot be named` |
| `none` | acceptance without `state` | `Acceptance <n>: no accepted state recorded` |
| `unknown` | a file cannot be read now | `Acceptance <n>: whether files changed after it cannot be told: a file cannot be read` |

`archive` prints the line on a second line (with `: see fidelity.md` when files are
named) and `--json` carries `acceptance: {n, state, changed, files}`; `status` prints
it after the `Accept:` line, naming up to five paths, and `--json` carries
`accepted_files` (`null` without an acceptance). `fidelity.md` gets a section
`## Changed after acceptance` with the line and one `- <added|changed|removed>: <path>`
per file. `ledger` adds `after acceptance unchanged | <k> changed | changed | -` to a
row with an acceptance; `verdict` adds `After the acceptance: ...` to its summary.

## Which acceptance

`archive` uses the acceptance that opened the `accept` gate (`acceptingDecision`), only
at `high` effective risk: the same condition under which the ledger line has a
`review`. `status` uses the latest acceptance when it answered `accept` or
`accept-with-gaps`, at `high` effective risk. Below `high`, for a `high` change where no
acceptance was ever recorded, and without `flow: 2`, nothing new is computed or shown.

## Decisions a reader would otherwise guess

- **The list is committed, about 100 bytes per file.** In this repository that is about
  100 KB per acceptance. Acceptances are rare (only `high` with an unchecked row), and a
  hash alone cannot name a file, which the intent asks for where it can be known.
- **`dist/` and other untracked files are in the state,** as they are for a run's
  `state`. Files in the owner's checkout that the agent's checkout lacks show as
  changed, and are named, which is how a reader tells them from the change's own files.
- **The `fidelity.md` section is written at archive, not at verify.** It describes the
  published state, which exists only then. A second archive (after `--undo`) replaces
  the section rather than adding one.
- **`accept` compares the state when it shows the question; the record holds the state
  when it is recorded.** Between the two only the person's answers pass; the record is
  what the intent calls the accepted state.
