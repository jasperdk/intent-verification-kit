# `ivk accept <change>`

Records your acceptance of a verified change whose effective risk asks for one under the
[risk policy](../workflow.md#the-risk-policy) (by default: at `high`, when the change leaves something for a person to decide): the second of the three decisions, about the result
before it is archived. Needs an interactive terminal. In order, it refuses:

1. without an interactive terminal (`accept needs an interactive terminal: ...`),
   exit `2`, before anything is read;
2. a change whose effective risk has the acceptance rule `never` in the [risk policy](../workflow.md#the-risk-policy)
   (`risk.<class>.acceptance`; by default every class below `high`) (`<id>: no acceptance is
   asked at risk "<risk>"`);
3. a closed `intent` gate (`<id>: the intent gate is closed (<reason>): run
   "ivk approve <id>" first`);
4. no verify run, a latest run that failed, or a latest run made against other merged
   files than the current ones (`<id>: <why>: run "ivk verify <id>" first`);
5. a latest acceptance that answered `fix` with no verify run since;
6. at the rule `when-unchecked` (the default at `high`), a change in which nothing is
   left to decide: no row is `unchecked` and the latest acceptance did not answer `fix`
   (`<id>: no acceptance is asked: every row is checked`). At `always` this refusal does
   not apply;
7. with a remote `origin` on the `github` route, a computer that cannot publish: git has no
   identity, or `gh` is not installed or not logged in (`Cannot publish this step on GitHub
   from here, ...`), before anything is shown or asked.

Each of these exits `1`, and a broken `verify.yaml` exits `2`. A publish that fails before the push takes the acceptance back and exits `1`: see [An owner step opens its own pull request](../commands.md#an-owner-step-opens-its-own-pull-request). It then shows a summary
you can decide on without opening a file: the latest run, whether the files are those
that run was made on, the counts of what the
change added or modified, every row no check shows with the reason the spec gives,
the assumptions the change's spec adds or modifies, and the path to `fidelity.md` for
every row.

```
Accept "shift-handover"? Verify run 2 passed at 2026-12-01T11:00:00.000Z, 2 of 2
checks passed
Files: the same as verify run 2 was made on
Changed by this change: 1 outcome(s), 1 criterion(s), 2 check(s), 1 unchecked, 1
assumption(s), 0 baseline(s)

Not shown by any check:
  - handover / constraint / The note is plain text: read by hand
The agent assumed:
  - handover / Cancelled tasks: A cancelled task is not left to do.
Every row: ivk/changes/shift-handover/fidelity.md
Your name [A. Reviewer]:
  1. accept-with-gaps: the result may be archived, with the unchecked rows on record as accepted without a check
  2. fix: the work is wrong although its checks pass: it goes back to be fixed and verified again
  3. revise-intent: the intent was wrong: it is revised and approved again before more work
Choice (1-3):
Reasons:
  1. Accepted without a check: constraint "The note is plain text" (read by hand)
  2. Write my own
Reason (numbers, separated by commas):
```

It asks for your name, then offers three numbered answers, each with what it leads
to; you answer with a number. The first is `accept-with-gaps` while a row is
unchecked and `accept` when none is (after a `fix`). For anything but `accept` it then
offers reasons to pick, one or more numbers separated by commas, with `Write my own`
last:

| Answer | Offered reasons |
|---|---|
| `accept-with-gaps` | `Accepted without a check: <kind> "<item>" (<the spec's reason>)` per unchecked row |
| `fix` | `Needs a check: <kind> "<item>"` per unchecked row, `Wrong assumption: "<name>"` per assumption, `Not met although its checks pass: outcome "<name>"` per outcome the change adds or modifies |
| `revise-intent` | `Wrong or incomplete: <kind> "<name>"` per outcome and constraint the change adds or modifies |

The offered reasons are worded by the tool from the intent and the spec; no file
supplies the wording. The reason recorded is the text of what you picked, and what
you wrote, joined with `; `. Nothing is preselected: an empty answer or one that is
not a number of the list is explained and asked again; after three, nothing is
recorded. No prompt asks for a number on a scale.

| Answer | Meaning | What happens next |
|---|---|---|
| `accept` | The result is right. Offered only when no row is `unchecked` | The `accept` gate opens; next is `archive` |
| `accept-with-gaps` | The result is accepted with the unchecked rows as known gaps; needs a reason | The `accept` gate opens; next is `archive` |
| `fix` | The intent is right, the result is not; needs a reason | Fix it, run `verify`, then `accept` again |
| `revise-intent` | The intent itself was wrong; needs a reason | The `intent` gate closes (`superseded by revise-intent`); revise the intent and approve it again |

The acceptance is written to `reviews:` in `change.yaml` (the key keeps the name
it had before acceptances were called that) with the hashes of the merged intent and spec and the
number of the verify run it was made on, and `fidelity.md` and `verify.yaml` as shown
are copied to `reviews/<nn>/`. If the change, its verify runs, `fidelity.md` or the text
it is made on change while you are being asked, nothing is recorded.

**What ends an acceptance.** An acceptance is tied to what it was made on, which it records
under `bound:`: the change's own files under `intents/` and `specs/`, the canonical text of each
item they add, modify or remove, and every unchecked row with its reason. While that stands it
stays current: another verify run, or the archive of another change that alters none of it,
asks nobody again, although the checks have to pass on the new merged text before `archive`
publishes. When some of it changed, the `accept` gate closes with `stale: <what changed>`, for
instance `stale: the change's own files changed` or
`stale: unchecked row handover: Constraint "The note is plain text" is new`. A row that got a
check ends nothing. An unchecked scenario's row is its own text and the statement of the
criterion it is under: an edit of another scenario of that criterion ends nothing, unless the
change names the criterion or the edit is in its own files. An acceptance recorded before
that narrowing is compared on the whole criterion, as it was. An acceptance recorded before `bound:` existed is tied to the merged intent
and spec as a whole, and reads `stale`. See
[How long a decision lasts](../workflow.md#how-long-a-decision-lasts).

When you are asked again, the prompt ends, directly above the question, with the names of
what changed, under the whole summary:

```text
What changed since acceptance 1 of 2026-12-01:
  - handover: Criterion "The note lists open tasks" altered by another archive
```

**What an acceptance covers.** An acceptance also records its **accepted state**
(`state:`), the checked state of every file a check could read when it was recorded:
the same hash a verify run records as its `state` (every file under the project root
but `.git`, `node_modules` and the change's own records). `reviews/<nn>/files.txt`
holds the list that hash is made of, one `<hash> <path>` line per file, so the files
that change later can be named; it holds hashes and paths, never what a file contains.
The `Files:` line says, before you are asked, whether the files are those the run
shown was made on, and the acceptance records the answer as `files:`:

| `Files:` line | `files:` |
|---|---|
| `the same as verify run <n> was made on` | `verified` |
| `changed since verify run <n> was made; an acceptance is recorded on the files as they are now` | `changed` |
| `verify run <n> recorded no state, ...` or `a file cannot be read, ...` | `unknown` |

`accept` refuses nothing here: your checkout may hold other merged work the run did not
see. Files that change after an acceptance do not close the `accept` gate and ask
nobody again; [`status`](status.md),
[`archive`](archive.md), the fidelity report and
[the ledger](../file-formats.md#the-ledger) show it (see [Files changed after an acceptance](archive.md#files-changed-after-an-acceptance)).
Acceptances recorded before the accepted state existed are read as before, open the
same gates, and are shown as having no accepted state, never as changed.

Acceptances recorded before these words, when `accept` was called `review`, keep their words
and are read as before: `accept-deviation` as `accept-with-gaps`, `correct` as `fix`
and `reopen` as `revise-intent`. They open and close the same gates, and `status` and
`gate` show them in the new words. Nothing is rewritten.

The rows, their statuses and the counts are worked out again from the merged files the
latest run was made on. Whether that run passed, its number and its time are read from
`verify.yaml`, and the failures section from `fidelity.md`: both are written by
`verify`, and anyone who can write to the repository can edit them.

A recorded acceptance is [published in a pull request](../commands.md#an-owner-step-opens-its-own-pull-request)
labelled `owner-step`, holding `change.yaml` and `reviews/<nn>/`; with `--no-pr` the
commands that publish it are printed instead.
A project can set another route: see [Publishing owner steps](../file-formats.md#publishing-owner-steps).

A recorded acceptance fires the event `accepted`, after it is recorded and its pull request opened. A failing event command is a warning; it never changes the step. See [Event commands](../file-formats.md#event-commands).

## Reading the prompt without a terminal

What `accept` shows and offers can be read without a terminal, and without recording anything,
with [`ivk show <change> --prompt accept --json`](show.md#an-owners-prompt---prompt). `accept` itself
still needs a person at an interactive terminal.
