# `ivk archive <change> [--queue] [--fresh] [--undo] [--results <path> [--no-run]] [--json]`

Publishes a change on passing checks; there is no archive approval. A change whose folder `ivk/changes/<id>` is a link exits `2` (`the change folder ivk/changes/<id> is a link`): a change folder is a plain folder ([file formats](../file-formats.md#project-layout)).

Before running
anything, it collects every reason it cannot go ahead:

- no capability the change touches has a segment named `intent.md`, `delta.md`,
  `spec.md` or `capability.yaml` (`<capability>: "<name>" is a file name Intent Verification Kit
  uses in a capability folder and cannot be a capability name`);
- every delta fits its canonical file (`<capability>: <code>: <message>`), and every
  capability with an intent has a spec;
- nothing that is not a regular file, such as a folder or a link to nothing, stands
  where it will write a capability's `intent.md` (only when the change supplies that
  capability's intent), `spec.md` or `capability.yaml`;
- the capability's folder under `ivk/intents/`, and each folder above it, is
  missing or a folder (a link to a folder counts); a file or a link to nothing there
  is refused;
- archive writes only inside the project: an existing publish target, the
  capability's folder or any folder from `ivk/` down to it that resolves to a
  path outside the project is refused as `<capability>: <path> is a link to a path
  outside the project; archive writes only inside it`. Links that stay inside the
  project keep working, and a project reached through a linked path is not refused;
- it can write each target: an existing one must be writable, and for a missing one
  the nearest existing folder must be;
- `ivk/changes` can be written, `ivk/changes/archive` is missing or is a
  folder (a link to one counts) that can be written, and nothing, not even a link to
  nothing, stands at the archive folder for today;
- the `intent` gate is open, and so is the `accept` gate at `high` effective risk
  (`intent: <reason>`, `accept: <reason>`, as `gate` reports them); the `accept` gate
  is open without an acceptance when none is asked. That is the default: under the
  [risk policy](../workflow.md#the-risk-policy) the `accept` gate counts wherever the
  effective risk's acceptance rule may ask for one. When a
  capability's `capability.yaml` cannot be read, it is not read: the effective risk
  is the higher of the change's risk and every stored risk that can be read. If that
  is `high`, the acceptance is checked; otherwise it is reported as
  `accept not checked: the risk stored for <capability> cannot be read`;
- `implementer` and the `intent`, `spec` and `implement` performers are exactly
  `human` or `agent:<name>`;
- every ID under `corrects:` is an archived change in the ledger;
- for a change with `red: required`, every new item was [seen red](../intents-and-specs.md#red-before-green)
  for its present text: each one that was not is named (`<capability> > <item>: new,
  no red on record`, or `…: its red is stale: …`), with what to do;
- for a change with `red: required` that corrects an archived one, a new item was seen red,
  or the correction only removes
  ([a correction reproduces the fault first](../intents-and-specs.md#a-correction-reproduces-the-fault-first)):
  otherwise `corrects <ids> but has no check that failed before the correction`.

If any of these fails it exits `1`, lists every reason, runs nothing and writes
nothing.

Then it decides whether the checks must run. When the latest run in `verify.yaml`
passed on the current merged intent and spec and no file has changed since, it runs no
check and publishes on that run. "No file has changed" means the run's
[checked state](../file-formats.md#the-checked-state) is the checked state now. In every other case it
runs every check of the merged spec, as `verify` does, and records the run in
`verify.yaml` and `fidelity.md` with `by: archive`: the latest run failed, a file was
added, removed or changed, or the run records no checked state. A stale `verify.yaml`
therefore never opens the archive. If a check fails, or validation finds an error, it
exits `1` and lists the failures; the run it recorded is the only thing it writes.
`--fresh` runs the checks whatever the earlier runs say.

On a passing run, reused or its own, it makes the checks above again. Archive publishes only what
was approved, verified and, when an acceptance was asked, accepted: if `change.yaml`, the change's intent or spec,
the canonical files or a stored risk changed while the checks ran, it exits `1`
(`the change or its canonical files changed while the checks ran`) and publishes
nothing. Otherwise it:

1. writes each capability's merged `intent.md` (only when the change supplies its
   intent; a spec-only change leaves the canonical `intent.md` as it is), its merged
   `spec.md`, and `capability.yaml` with the risk it is stored with, or the risk an
   approved [risk statement](../workflow.md#lowering-a-stored-risk) states for it;
2. writes the number of the run it publishes on as `published:` in `verify.yaml`, and
   moves the change folder, with its `verify.yaml`, to
   `ivk/changes/archive/YYYY-MM-DD-<change>/` (the archived folder keeps the
   deltas, not the merged text), with `before.yaml` beside it: the canonical
   `intent.md`, `spec.md` and `capability.yaml` of each capability as they were before
   (`null` for a file that was not there), every path the archive wrote or removed
   with what it held before (`paths:`: the canonical files, `items.yaml`, context files
   and decision records), and `verify.yaml` as it was before `published:` was set, for
   `--undo`;
3. appends one `v` 3 archive line to `ivk/ledger.jsonl`, with that run as `run`
   and who made it as `run_by`, `removed`: how many criteria, scenarios and
   constraint checks of the canonical specs the change removed (a removal is shown,
   never refused and never asks for an acceptance), `red` and `red_to_baseline`, and
   `carried` when the approval was kept by [carried edits](../workflow.md#carried-edits)
   (see [the ledger](../file-formats.md#the-ledger)). Archive never publishes on a red run.

For a change published with an acceptance (the acceptance that opened the `accept`
gate, at an effective risk whose acceptance rule is not `never`; by default `high`) it compares, before writing anything, the files now
(the published state) with the acceptance's accepted state. It adds a second line to
its output, a section to `fidelity.md` and two keys to the ledger line, and archives
the change whatever they say (see
[Files changed after an acceptance](#files-changed-after-an-acceptance)).

The output says which of the two happened. After a passing `verify` with nothing
changed:

```
$ ivk archive shift-handover
shift-handover: archived 1 capability(ies) (shift-handover); verify run 2 passed earlier and no file has changed since, so no check was run again; one ledger line written
```

When archive ran the checks itself:

```
$ ivk archive shift-handover --fresh
shift-handover: archived 1 capability(ies) (shift-handover); verify run 3 passed; one ledger line written
```

With an acceptance the output has one more line:

```
shift-handover: archived 1 capability(ies) (shift-handover); verify run 2 passed earlier and no file has changed since, so no check was run again; one ledger line written
Acceptance 1: the files are those it was made on
```

Running it again for an archived change does nothing and exits `0`, but on a branch that
merged the default branch since (see
[Following the default branch after an archive](#following-the-default-branch-after-an-archive)). `--json` prints
`{ "change", "archived", "capabilities", "event", "run", "reused", "acceptance"? }`, where `run` is
the number of the run the change was published on, `reused` is `true` when no
check was run again, and `acceptance`, only for a change published with an
acceptance, is `{ "n", "state", "changed", "files" }` as described in
[Files changed after an acceptance](#files-changed-after-an-acceptance); or on a refusal
`{ "change", "archived": false, "refusals", "run" }`, where `run` is the run archive
recorded or `null`.
With an `on:` map in `config.yaml`, both shapes hold `"events"`: the
[event commands](../file-formats.md#event-commands) that ran, each `{ "event",
"command", "exitCode", "timedOut" }`, `[]` when none ran; without one the key is
absent. An archive that publishes fires `archived` after the ledger line, the canonical
files and the archived folder are written; `--undo` and an archive of an archived change
fire nothing.

## A gate an approver opened

Where the change's intent or accept gate rests on [an approver record](../ci.md#an-approvers-reviews), `archive`
first holds the record against GitHub, as the guard's rule V4 does: it asks for the review with `gh` (the repository
from `GITHUB_REPOSITORY`, the token from `GH_TOKEN`) and works the digest out again at the reviewed commit with git. It
refuses, exit `1`, having written nothing, when GitHub shows no such review, another account id, another state or
another commit, when the digest differs, and when it cannot find out:

```
shift-notes: archive refused; nothing written
  - its intent gate rests on an approver record, and GitHub shows no review 501 (https://github.com/…)
```

`--queue` asks nothing: the guard judges the queuing pull request, and the archive job asks when it archives
([what the job needs for that](../ci.md#approver-records)). The ledger line carries the record as its `approver` fact.

## Queueing the archive: `--queue`

The closing pull request of a change ends with `ivk archive <change> --queue`
(archive-after-merge). It runs every check `archive` runs, with the same refusals and exit
codes, reuses a passing run or runs the checks as `archive` does, and then writes only
`ivk/changes/<change>/queued.yaml` ([its format](../file-formats.md#queuedyaml-and-refusedyaml)): no ledger line,
canonical file, project README or archive folder. The change stays open, and
`ivk status <change>` shows it queued. After the merge the
[archive job](../ci.md#the-archive-job) archives it on the default branch.

```
$ ivk archive shift-handover --queue
shift-handover: queued; verify run 2 passed earlier and no file has changed since, so no check was run again; ivk/changes/shift-handover/queued.yaml written, nothing published. The archive job archives it after the merge
```

Two things differ from `archive`:

- **A missing acceptance alone does not refuse.** When the `accept` gate is closed with
  `no acceptance`, `stale` or `answered fix`, and the owner could run `ivk accept` now (after a
  `fix` answer that needs a passing run newer than it), the change is queued and the output
  says the owner's acceptance is all that is missing; the job archives the change once the
  acceptance is on the default branch. Every other `accept:` reason, such as
  `answered revise-intent`, is refused.
- **Every check must be a test selection.** The job answers checks from test reports and
  starts no command, so a check that is no test selection is refused with exit `1`
  (`<check>: is no test selection; …`). Rewrite it as a test, or archive in the pull request.

It needs git: the record names the commit it was made at (`queued_on`), so every queuing
changes the file and makes a commit of its own. A second `--queue` rewrites it. `--json` prints
`{ "change", "archived": false, "queued": true, "run", "reused", "waiting" }`; `--queue` cannot be used
with `--undo`, `--results` or `--no-run` (exit `2`).

The guard judges a pull request that adds or changes a queue record as if it archived the
change: on a copy of the base branch it asks the gates and writes what `archive` would
write, and fails when the owner's decisions do not cover it.

## Answered from test reports: `--results` and `--no-run`

`--results <path>` answers each check that is a test selection from test reports (a JSON
report, or a folder of them), as [`ivk verify --results`](verify.md) does. With `--no-run`
no command is started: a check the reports do not answer is a refusal,
`check not answered by the reports: <check>`, before anything runs. The archive job always
passes both. A passing run that `archive` may reuse is still reused. When the only refusal
is a missing acceptance the owner could record now, `--json` adds `"waiting": true` to the
refusal. `--no-run` without `--results` is wrong usage (exit `2`).

## Contexts

A change that places capabilities (`place:` in `change.yaml`) or supplies context files
(`contexts/<context>/context.md`) publishes them too: archive writes each capability at
its place, moves a capability whose place changes (its files as they were, then removed
at the old place), writes each context file, and records `contexts`, `moves` and the
context of each capability on the ledger line. It refuses a `place:` to a context neither
the project nor the change has, of a capability that is neither canonical nor in the
change, a capability that lives in two places, and a context file of the change that
[`validate`](validate.md) reports an error on (a folder name that is not a context name, or
a file without its purpose, language or paths), naming the file. The moved files and the
context files are among the paths `before.yaml` keeps (`paths:`), so that `--undo` puts each back. See
[contexts](../contexts.md).

A change whose `design.md` holds [decisions](../decisions.md) publishes each as its own record,
`ivk/decisions/<slug>.md` or `ivk/contexts/<context>/decisions/<slug>.md`, with the change and
the date, and adds `Superseded by:` or `Removed by:` to each record its `change.yaml` names
under `decisions:`. The ledger line records each record's hash under `decisions`, and
`--undo` takes the records back. Archive refuses a decision `validate` reports, and a record
path that exists already. A run is reused only when the decisions in scope are those it ran.

## Files changed after an acceptance

An acceptance says which state of the files it was made on (its accepted state, see
[`accept`](accept.md)). For a change with an acceptance, `archive`,
`status`, the fidelity report and the ledger say whether the files now are those, and
if not, which changed: a file added, changed or removed between the accepted state and
the files now. Nothing is refused and nobody is asked anything: the `accept` gate stays
open and the change is archived when its checks pass, as before. The line is one of:

| `state` | Line |
|---|---|
| `same` | `Acceptance <n>: the files are those it was made on` |
| `changed` | `Acceptance <n>: <k> file(s) changed after it (<a> added, <c> changed, <r> removed)` |
| `changed` | `Acceptance <n>: files changed after it; they cannot be named`, when `reviews/<nn>/files.txt` is missing or does not hash to the accepted state |
| `none` | `Acceptance <n>: no accepted state recorded`: an acceptance recorded before the accepted state existed |
| `unknown` | `Acceptance <n>: whether files changed after it cannot be told: a file cannot be read` |

In `--json` it is `{ "n", "state", "changed", "files" }`: `changed` the number of
changed files (`0` for `same`, `null` when they cannot be named or the state is `none`
or `unknown`) and `files` a list of `{ "path", "change" }`, `change` being `added`,
`changed` or `removed`, or `null` when they cannot be named. `archive` adds
`: see fidelity.md` when it names files and writes the section
`## Changed after acceptance` at the end of the change's `fidelity.md`: the line, then
`- <added|changed|removed>: <path>` per file. The ledger line records
`changed_after` and `changed_files` in its `review` (see [the ledger](../file-formats.md#the-ledger)).

What the line says, and what it does not: `the files are those it was made on` says
that the person who accepted saw the files that were published, not that the result is
right. `files changed after it` does not say the result is wrong. The state covers
every file of the project, so other work merged between the acceptance and the archive
shows as changed too; the files are named so that you can tell the change's own files
from other work. A count above zero is not a mark against whoever accepted.

## An interrupted archive

Archive is not safe against interruption or concurrent use. If it is killed part-way,
check by hand that the canonical intent and spec are the new ones, that the change folder
is under `changes/archive/`, and that the ledger has one line for the change. Do not run
two archives in one project at once.

## Following the default branch after an archive

Two archives always meet on the last line of the ledger. On a branch that archived, merge the
default branch, and run the same command again, while the merge is open or after it is
committed:

```
$ git merge origin/main        # stops on ivk/ledger.jsonl
$ ivk archive shift-handover
shift-handover: already archived; its ledger line now follows the default branch's
$ git add -A ivk && git commit --no-edit
```

It writes only the ledger: the default branch's lines as they are there, then the branch's own,
of which only `prev`, the hash of the line before, changes. The archive stands: nothing is taken
back, verified or accepted again, and CI runs every canonical check on the result. A conflict in
another file is yours to resolve, as in any merge. The default branch is the one the local
`origin/HEAD` names, and nothing is fetched. A ledger that is in order, such as before the merge,
is left alone.

It exits `1` and writes nothing when the default branch published a capability this archive
published too (`origin/main published handover too, with late-handover`), when a line of the
default branch is missing from the ledger, when a canonical file is not what the branch
published, or when a line does not say what it published. The archive then has to be made again
on the new text, in this order, which the refusal prints:

1. Leave the merge: `git merge --abort`, or when it is committed, go back to the commit before
   it, on a new branch from that commit when the merge was pushed, so that no history is
   rewritten.
2. Take the archive back with `ivk archive <change> --undo`, and commit with
   `git add -A ivk`.
3. Run `git merge origin/main`, then `ivk verify <change>` and
   `ivk archive <change>`.

Do not take the archive back first: after a committed merge that puts back the canonical text
from before the archive, without what the default branch published, and merging again changes
nothing. When the branch does not hold the newest default branch and its ledger is out of order,
it says to merge it first. `--json` adds `"followed": true` when the line was moved, and prints
`{ "change", "archived": true, "alreadyArchived": true, "refusals" }` when it is refused.

## The project README

After it has published, `archive` rewrites `ivk/README.md`, the
[project README](../file-formats.md#the-project-readme), from the canonical files and says so
(`ivk/README.md rewritten from the canonical files`); `--undo` does the same with the files it
restores, and so does `archive` run again after a merge of the default branch. It rewrites only
a README that is missing or in the format this version writes. One of another format is left as
it is, and the archive goes on:

```
ivk/README.md is format 1, and this version writes 2: left as it is. Once this version is on the default branch, the next pull request runs ivk init to rewrite it.
```

So a change to the README's format, or an upgrade of `ivk`, archives in its own pull request: the
guard runs the base branch's `ivk`, which writes the old format. A README without the format
line was not written by ivk and is left too (`ivk/README.md was not written by ivk: left as it
is`). With `--json` the line is the key `readme`.

## Taking back an archive: `--undo`

`ivk archive <change> --undo` takes back an archive that is not on the
default branch yet, so a pull request that archived can still take a review fix, or
start over when it cannot [follow the default branch](#following-the-default-branch-after-an-archive). It puts back every path from `before.yaml`
(removing those that were not there, such as an `items.yaml` the archive created), moves the archive folder back to
`ivk/changes/<change>/` without `before.yaml`, restores `verify.yaml` without
`published:` (a run `archive` made itself stays), and removes the change's ledger
line. The canonical files and the ledger are then as they were before the archive.
Anyone may run it; nothing is asked or recorded about a person.

It exits `1`, says why and writes nothing when:

- the change has no archive line (`<change> is not archived`);
- a later line follows its archive line in the ledger: take back the later archive
  first (only the last line is ever removed, so the lines before it, and any chain
  between them, are untouched);
- its archive folder has no `before.yaml` (archived before `--undo` existed);
- `ivk/changes/<change>/` exists;
- the default branch cannot be read: it is the branch the local `origin/HEAD` names
  (`git remote set-head origin --auto` sets it), and nothing is fetched, so fetch
  first;
- the default branch's ledger has the change's archive line, or the archive folder is
  on the default branch (`<change> is archived on origin/main: a merged archive is
  never taken back`);
- a canonical file it would write over is, as it is now, the default branch's version,
  in the flat layout or in a context.

To change something after archiving, or to start over on a newer default branch:

```
$ ivk archive shift-handover --undo
shift-handover: archive taken back; the change is open again in ivk/changes/shift-handover, the canonical files of shift-handover and the ledger are as they were before it
$ git add -A ivk && git commit -m "take back the archive of shift-handover" && git merge origin/main
$ ivk verify shift-handover && ivk archive shift-handover
```

Stage with `git add -A ivk`, not `git commit -a`: the reopened change folder is
new to git (the archive committed it under `changes/archive/`), and a commit of tracked
files only would leave it out, so a pushed branch would lose the approved change. The
merge has no conflict on the ledger or the canonical files, because the branch's
side of them is the merge base again. `--undo` with `--fresh` exits `2`. `--json`
prints `{ "change", "undone", "capabilities" }`, or on a refusal
`{ "change", "undone": false, "refusals" }`.
