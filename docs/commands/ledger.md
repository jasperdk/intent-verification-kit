# `ivk ledger [--check] [--json]`

Prints one row per archived change, in ledger order, then the totals, and the verdicts
per risk class against the thresholds of
[Intent-Driven Development](https://intentdrivendevelopment.org) (IDD):

```text
streamlined-approval  2026-11-21  high  agent:claude  overall 98  rounds -  -
shift-handover  2026-12-01  standard  agent:claude  checks 2  unchecked 0  assumptions 1  baselines -  failed runs 2  rounds 7  removed -  no-progress stops -  partly  corrected by shift-handover-fix
shift-handover-fix  2026-12-12  standard  agent:claude  checks 3  unchecked 0  assumptions 1  baselines 1  failed runs 0  rounds 2  removed 1  no-progress stops 0  -
met 0, partly 1, missed 0, no verdict 2, corrected 1
By risk class:
standard: archived 2, corrected 1 (too few for a rate), met 0, partly 1, missed 0, no verdict 1
high: archived 1, corrected 0 (too few for a rate), met 0, partly 0, missed 0, no verdict 1
Verdicts per risk class, against IDD's thresholds (85% over 20, 95% over 50), which Intent Verification Kit does not adopt:
standard: archived 2, verdicts 1, met 0 of 1, corrected 1 of 2, unknown 1; IDD's thresholds: fewer than 20 verdicts, met and not corrected 0 of 1
high: archived 1, verdicts 0, met 0 of 0, corrected 0 of 1, unknown 1; IDD's thresholds: fewer than 20 verdicts, met and not corrected 0 of 0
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
`No archived changes.` The figures by risk class and the verdict rates per risk class
follow the totals (see below). `--json` prints `{ "rows": [...], "totals": {...},
"classes": [...], "verdictRates": [...] }`, each row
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
line 21: ivk/intents/shift-handover/spec.md differs from what line 21 published for shift-handover
ledger: 2 problem(s)
```

Lines written before the chain are listed as not chained and without content hashes;
they are never a problem. It exits `0` when there is nothing to report and `1`
otherwise; a line that is not JSON exits `2`. With `--json` it prints `{ "ok", "lines",
"chainStart", "unchained", "capabilities", "problems" }`, each problem with `line`,
`kind` (`chain`, `unchained` or `content`), `message` and, for `content`, `capability`
and `file`. A failing check blocks no command: `archive` and `verdict` decide as
before. What it proves, and what it does not, is under [The ledger](../file-formats.md#the-ledger).

With [contexts](../contexts.md), `--check` looks for each capability at the place its
latest line records (`content.<capability>.context`; absent is the flat layout), reports
the capability when a second place holds it too, and compares each context file with the
latest `contexts` hash written for it. Each [decision record](../decisions.md) a line names
under `decisions` is compared with the latest hash written for its path.

## Changes a policy let through

A change whose gate the [risk policy](../workflow.md#person-steps-and-a-lights-off-project)
opened instead of a person (its archive line has a `policy` fact) is marked `by policy` on its
row, and the totals end with `by policy <n>`. Its verdicts are then left out of the verdict
rates below and given in a section of their own, `Verdicts of changes a policy passed, per risk
class`, so that what passed without a person can be audited apart. A ledger without such a
line prints exactly what it printed before. `--json` adds `"policy": true` to such a row, and
`byPolicy` and `policyVerdictRates` (the same shape as `verdictRates`) to the result. Where the
policy required a request ([only work an owner asked for](../workflow.md#only-work-an-owner-asked-for)),
the row says `by policy, request #12` and `--json` adds `"request": 12`.

## Changes an approver let through

A change whose gate [an approver's recorded review](../ci.md#an-approvers-reviews) opened instead of a person (its
archive line has an `approver` fact) is marked `by approver <login>` on its row, and the totals end with
`by approver <n>`. Its verdicts are left out of the verdict rates and given in a section of their own,
`Verdicts of changes an approver passed, per risk class`. `--json` adds `"approver": "<login>"` to such a row, and
`byApprover` and `approverVerdictRates` to the result. The open changes an approver refused a step of are listed at
the end, each with the step and the reason, since each waits for the owner:

```
Refused by an approver:
  shift-notes  intent: refused by approver your-approver[bot]: The outcome cannot be checked.
```

`--json` gives them as `refusedByApprover` (`change`, `step`, `login`, `at`, `reason`, `review`). A ledger without
such a line, in a project without a refusal, prints exactly what it printed before.

## Verdict rates per risk class

After **By risk class**, `ledger` prints one more line per effective risk class (`low`,
`standard`, `high`, then any other value in the order it appears): how many changes
were archived at that risk, how many have a verdict, how many of those are `met`, how
many a later archived change corrected, and how many have no verdict (`unknown`). The
risk is the one the archive line records, after raising for the capabilities the
change touched. Archive lines written before `flow: 2` count with the risk they
record; a line without a risk is labelled `unknown` and counted, never dropped.

How each share is counted:

- **met** is taken over the changes of the class that have a verdict, by their latest
  verdict. `partly` and `missed` are not `met`. A change without a verdict counts
  neither for nor against: unknown is never `met`, and the `unknown` count is on every
  class line. A change that a later change corrected keeps its verdict here.
- **corrected** is taken over the archived changes of the class.
- Every share is printed as `<count> of <total>`. A whole percentage follows only when
  the class has at least five verdicts; below that the line shows the counts and no
  percentage at all. The share met is rounded down, so 84.6% shows as 84% and never
  reads as reaching a threshold it misses; the share corrected is rounded to the
  nearest whole percent.

Each line then says where the class stands against IDD's thresholds: the rates that
[Intent-Driven Development](https://intentdrivendevelopment.org) asks for
before an agent gets less review, 85% of 20 or more implementations before
spot-checks and 95% of 50 or more before monitoring only. The standing is one of
`fewer than 20 verdicts`, `below 85%`, `at or above 85% over 20 or more` or
`at or above 95% over 50 or more`, followed by `met and not corrected <n> of <m>`. For
the standing a change counts as met only when its latest verdict is `met` and no later
change corrected it; the sample is the number of verdicts, not of archived changes;
and the rate is taken over every verdict of the class, never a recent window, because
IDD's wording is that fidelity "stays" above a threshold.

The thresholds are IDD's, and IDD publishes them without data. Intent Verification Kit does not adopt
them, has no thresholds of its own and lowers no review by them: it only shows where its own
record stands against them. The figures decide nothing. `ledger` writes nothing,
exits `0` whatever they are, and no gate, prompt or risk class depends on them; a
change to the risk policy is a change of its own, decided by the owner. A small
sample, or one where the owner judged only a few changes, says little, which is why
every rate carries its counts. The figures are per risk class and never per
implementer or per person: they are for tuning how much oversight a class of change
gets, not a rating of anyone who did the work.

With `--json`, `verdictRates` holds one entry per class: `risk`, `archived`,
`verdicts`, `unknown`, `met` and `corrected` (each `{ "count", "of", "percent" }`,
`percent` `null` below five verdicts), and `standing` (`{ "met", "of", "level" }`,
`level` one of `fewer-than-20`, `below-85`, `85-over-20`, `95-over-50`).
