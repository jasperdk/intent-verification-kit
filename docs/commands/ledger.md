# `openintend ledger [--check] [--json]`

Prints one row per archived change, in ledger order, then the totals:

```text
streamlined-approval  2026-11-21  high  agent:claude  overall 98  rounds -  -
shift-handover  2026-12-01  standard  agent:claude  checks 2  unchecked 0  assumptions 1  baselines -  failed runs 2  rounds 7  removed -  no-progress stops -  partly  corrected by shift-handover-fix
shift-handover-fix  2026-12-12  standard  agent:claude  checks 3  unchecked 0  assumptions 1  baselines 1  failed runs 0  rounds 2  removed 1  no-progress stops 0  -
met 0, partly 1, missed 0, no verdict 2, corrected 1
By risk class:
standard: archived 2, corrected 1 (too few for a rate), met 0, partly 1, missed 0, no verdict 1
high: archived 1, corrected 0 (too few for a rate), met 0, partly 0, missed 0, no verdict 1
```

A `v` 3 row shows its checks, unchecked items, assumptions, baselines (`-` on a line
written before baselines were counted, which is unknown and not `0`) and failed
verify runs; a
`v` 1 or 2 row its old `overall` score; an unversioned row neither. Every row then
shows `rounds`, the rounds of the change's [loop](../file-formats.md#loopyaml): `-` when the line was
written before rounds were counted, which is unknown and not `0`. A `v` 3 row then
shows `removed`, the items the change removed from canonical specs, `-` on a line
written before they were counted, and `no-progress stops`, the times its loop stopped
for no progress, `-` on a line written before they were counted. A `v` 3 row with an
acceptance then shows `after acceptance` and `unchanged`, `<k> changed`, `changed`
(the files could not be counted) or `-` (unknown: a line written before it was
recorded, or an acceptance without an accepted state); a row without an acceptance
has no such field. With `--json` each
row has `rounds`, `removed` and `noProgressStops`, each a number or `null`, and
`acceptance`, `{ "changed", "files" }` (each `null` when unknown) or `null` without an
acceptance. Then the latest
verdict or `-`, and the archived changes whose `corrects` names it. A verdict for an ID
with no archive line and lines of an unknown type are not shown. An empty ledger prints
`No archived changes.` `--json` prints `{ "rows": [...], "totals": {...} }`, each row
with `id`, `date`, `v`, `risk`, `implementer`, `checks`, `unchecked`, `assumptions`,
`baselines`, `failedRuns`, `rounds`, `removed`, `noProgressStops`, `acceptance`, `overall`, `verdict`, `verdictNote` and `correctedBy`, and totals `met`,
`partly`, `missed`, `none` and `corrected`. A line that is not JSON exits `2`.

**By risk class** is what you need to see whether a risk class is set right: for each
class (`low`, `standard`, `high`, then any other), how many changes were archived, how
many of them a later change corrected (its `corrects` names them), and the verdicts
recorded for them. The share corrected is printed as a percentage only when the class
has at least 5 archived changes; below that the line says `(too few for a rate)` and
gives the counts. With `--json` the same figures are `classes`, each with `risk`,
`archived`, `corrected`, `rate` (a whole percent or `null`), `met`, `partly`, `missed`
and `none`. The figures are per risk class only, never per implementer or person: they
are there to tune how much oversight a class of change gets, not to rate anyone.
Nothing acts on them; changing a default risk is yours to decide.

**`--check`** checks the ledger against itself and against the canonical files, and
writes nothing:

- every line carrying [`prev`](../file-formats.md#the-ledger) whose value is not the hash of the line
  before it (an earlier line was edited, removed or put in another order);
- every line without `prev` after the first line that carries one (the CLI writes
  `prev` on every line, so such a line was not written by it);
- every capability whose canonical `intent.md` or `spec.md` differs from what the
  latest line with [`content`](../file-formats.md#the-ledger) for it published, is missing, or exists
  where that line published none.

```text
21 line(s); chained from line 19; 2 capability(ies) checked
lines 1-18 written before the chain: not chained, no content hashes
line 20: prev does not match the hash of line 19
line 21: openintend/intents/shift-handover/spec.md differs from what line 21 published for shift-handover
ledger: 2 problem(s)
```

Lines written before the chain are listed as not chained and without content hashes;
they are never a problem. It exits `0` when there is nothing to report and `1`
otherwise; a line that is not JSON exits `2`. With `--json` it prints `{ "ok", "lines",
"chainStart", "unchained", "capabilities", "problems" }`, each problem with `line`,
`kind` (`chain`, `unchained` or `content`), `message` and, for `content`, `capability`
and `file`. A failing check blocks no command: `archive` and `verdict` decide as
before. What it proves, and what it does not, is under [The ledger](../file-formats.md#the-ledger).
