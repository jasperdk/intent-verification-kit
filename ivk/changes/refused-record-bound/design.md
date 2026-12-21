# Design: refused-record-bound

## Approach

The archive job writes `ivk/changes/<id>/refused.yaml` on the default branch when it cannot
archive a queued change. `ivk status`, `ivk loop` and the job's next run read it. This change
makes it a record only the job writes, in the two places that bind the agent's rules: the guard
(binding, in CI) and the tool-call hook (early warning, locally). It follows how `loop.yaml` is
treated (rule D of the guard and rule 4 of the hook), with two differences: the record never
grows by an agent's command, so any difference counts, and its name is matched folded.

## Guard: rule T (`src/guard/refused.ts`)

A new module, so `src/guard/guard.ts` gets one import, one call after rule D and one line in its
header comment. Other open work edits the guard; this keeps the overlap small.

`refusalFindings({ base, head, archived })` returns findings that go into `found`, never into
the owner-step set: the label `owner-step` does not cover them, as for `loop.yaml` and the ledger.

- **Which files count.** Each change is read by its own path, `ivk/changes/<name>` for every name
  directly under `ivk/changes` on either side but one that folds to `archive`, through a link as
  the CLI reads it. In that folder each entry whose name folds to `refused.yaml` (`fold` from
  `doubles.ts`: Unicode NFC, then case) is a record; a folder under that name counts by the files
  in it, and an empty one by itself. No global walk is made, so another path under `ivk/changes`
  that leads to the same folder changes nothing that is read, and only a cycle on the current
  path ends the walk inside a record folder. The fold applies whether or not the base holds a
  record, which rule M (doubles) does not cover on its own: it reports a look-alike only of a
  name the base holds.
- **Open changes.** For each such path on either side, a different `fingerprint` (bytes, or what
  a link leads to) is a finding: added, altered or removed. Two cases are left to other rules:
  - a record gone from a change this pull request archives: judged in the archive below;
  - a record gone with its whole change folder (no entry left in `ivk/changes/<id>/`):
    dropping a change is judged as before (rule L for one with the owner's records). A change
    folder that holds no entry in the head, or is no folder, counts as dropped.
- **Archived changes.** For each change the pull request archives, the records the base holds
  under `ivk/changes/<id>/` are mapped to the new archive folder. Each mapped record must be
  there with the same fingerprint, and the archive folder may hold no other record (folded name).
  Anything else is a finding: altered, dropped or added on the way. Without this, every file of a
  new archive folder passes rule C.
- **What passes.** `ivk archive` (it renames the folder), `ivk archive --queue` and a re-queue
  (they write only `queued.yaml`), and `--undo` (it moves the folder back; an unmerged archive
  and its undo leave no difference). The job's own archive commits move the record as it is; its
  `archive: refused <id>` commits are never guarded.

Finding texts start with the path, say the record is the archive job's and that the label does
not cover it, and name the agent's next step: put the record back (or leave it out), and correct
and queue again; for an archive, `ivk archive <id> --undo`, put it back and archive again.

## Hook (`src/hooks/rules.ts`)

`checkProjectPath` refuses an edit or write whose path is `ivk/changes/<id>/<name>[/...]` with
`<id>` not `archive` and `<name>` folding to `refused.yaml`, citing rule 4 and naming the archive
job. It sits beside the `loop.yaml` check. Shell commands are not inspected for the record, as for
`loop.yaml`: `ivk archive` and its `--undo` keep running, and a shell write or removal is the
guard's to catch. The check folds the name itself (case and Unicode form) on every disk, so it
does not depend on whether the disk ignores case, which `claude-hook-hardening` probes for the
other protected paths.

## Written rules

- Rule 4 in `src/process-rules.ts` (the block `ivk init` writes into `AGENTS.md`) and the loop
  instructions in `src/templates.ts` name `refused.yaml` beside `loop.yaml`.
- CLAUDE.md: the guard paragraph, rule 4 and the paragraph on what the hook refuses.
- `docs/commands/guard.md` (finding T), `docs/ci.md` (the guard workflow and the job's refusals),
  `docs/file-formats.md` (the `refused.yaml` section), `docs/hooks.md`, `docs/commands/hook.md`,
  and the README's "Closing a change" line (the README lists no guard findings; that line is
  where it names the job's refusal).

## Out of scope

- `ivk override` gives no path to the record either (intent, *My call*). Its message for a file
  that is not approved says no hook refuses it, which is no longer true for `refused.yaml`; a
  follow-up can give the record its own message there.
- Shell commands that write or remove the record (left to the guard, as the intent says).
