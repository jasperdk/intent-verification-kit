# verdict-evidence

## Intent

The owner wants fewer human steps, and the ledger already holds the evidence that
could justify dropping one: the risk and implementer of every archived change, which
later change corrected it, and the verdict a person gave it afterwards. `openintend
ledger` shows `met`, `partly` and `missed` only as project totals, so nobody can read
from it whether, for example, `high` changes by `agent:claude` turn out well often
enough to stop asking for an acceptance.

Intent-Driven Development (intentdrivendevelopment.org, Risk Dials) states the rate it
asks for before an agent gets less review: work that met its intent in 85% of 20 or
more implementations before spot-checks, and 95% of 50 or more before monitoring only.
IDD publishes these thresholds without data. OpenIntend does not adopt them and has no
Risk Dials; it only shows where its own record stands against them.

Success is that the owner reads in one command, per effective risk and per
implementer, how many verdicts there are, how many were `met`, how many changes a later
change corrected, and how that compares with IDD's thresholds, and then decides any
change to the risk policy themselves, in a change of its own. It fails if the numbers
look like proof when the sample is small, or if changes nobody judged are counted as
good.

## Domain Context

- **Ledger:** `openintend/ledger.jsonl`, one JSON line per event, appended only by the
  CLI.
- **Archived change:** a change with an archive line in the ledger, carrying its
  effective risk, its implementer and the changes it `corrects`.
- **Effective risk:** the risk class (`low`, `standard`, `high`) recorded on the
  archive line, after raising for the capabilities the change touched.
- **Implementer:** the `implementer` recorded on the archive line: `human` or
  `agent:<name>`. It never names a person.
- **Verdict:** `met`, `partly` or `missed`, recorded by the owner with `openintend
  verdict` on an archived change. The latest verdict for a change is the one that
  counts.
- **Unknown:** an archived change with no verdict.
- **Corrected:** an archived change that a later archived change names in `corrects`.
- **Group:** the archived changes sharing an effective risk, or an effective risk and
  an implementer.
- **IDD's thresholds:** 85% over 20 or more implementations, and 95% over 50 or more,
  as published by IDD for moving a Risk Dial.
- **ledger-binding:** the open change (PR #295) that chains ledger lines and adds
  correction figures per risk class to `openintend ledger`. This change builds on its
  per-class figures.

## Outcomes

### Outcome: Verdict figures per risk and implementer
`openintend ledger` shows, for each effective risk, and within it for each
implementer, the number of archived changes, the number of verdicts, how many of those
are `met`, how many changes a later change corrected, and how many are unknown. *My
call:* the groups are effective risk, and effective risk with implementer; there is no
total per implementer across risk classes, because mixing `low` and `high` work makes
the rate mean less.

### Outcome: Rates count only what a person judged
The share `met` is taken over the changes that have a verdict, so an unknown change
never counts as met and never counts against; the share corrected is taken over the
archived changes of the group. *My call:* `partly` is not `met`, and a change that was
later corrected still counts in the share `met` by its latest verdict, while the share
corrected shows the correction beside it.

### Outcome: The count stands beside every rate
Every share is printed with the numbers it comes from, for example `met 17 of 19`, and
a group with too few verdicts shows the counts and no percentage. *My call:* the
minimum is five verdicts, the same minimum ledger-binding uses for its correction
rate.

### Outcome: Each group is placed against IDD's thresholds
For each group the output says where it stands against IDD's thresholds, in words
that name them as IDD's and not OpenIntend's: fewer than 20 verdicts, below 85%, at or
above 85% over 20 or more, or at or above 95% over 50 or more. *My call:* for this
standing a change counts as met only when its latest verdict is `met` and no later
change corrected it; the sample is the number of verdicts, not of archived changes;
and the rate is taken over all verdicts in the group, not a recent window, which the
README says because IDD's wording is that fidelity "stays" above a threshold.

### Outcome: The same figures as JSON
`openintend ledger --json` carries every figure the text output shows, each rate with
its numerator and denominator, the unknown count and the standing against IDD's
thresholds, so a script can read them without parsing text.

### Outcome: The README explains the figures and their limits
`README.md` documents the figures, how each share is counted, that unknown is not met,
that the thresholds are IDD's and published without data, and that the figures decide
nothing: a change to the risk policy is a change of its own.

## Constraints

### Constraint: A report, never a decision
The figures change no gate, ask nobody anything, write nothing, and never move a risk
class, a default risk or a capability's stored risk. What `ledger` exits with, and
what every other command accepts and refuses, are unchanged.

### Constraint: Unknown is never met
No figure counts a change without a verdict as `met`, and the number of unknown
changes is shown beside the figures of every group.

### Constraint: Computed from the ledger as it is
The figures come from the archive and verdict lines the ledger already holds. *My
call:* this change adds no ledger line type and no field, so it does not depend on
the ledger format ledger-binding introduces, only on its per-class figures being in
place.

### Constraint: Earlier lines are counted, not refused
Archive lines written before `flow: 2` are counted with the risk and implementer they
record. *My call:* a line without a risk or an implementer is counted in a group
labelled unknown, never dropped and never reported as an error.

### Constraint: Nobody is named
The figures are grouped by the recorded implementer, which is `human` or
`agent:<name>`, and never by a person; `human` is one group and is not split further.
*My call:* this deliberately goes beyond ledger-binding's constraint "Nobody is
named", which keeps its correction figures per risk class and never per implementer.
The two must be reconciled before this change is built: either a delta to
ledger-binding allows grouping by implementer once it is canonical, or the owner drops
the split by implementer here.

### Constraint: No new dependency
The runtime dependencies stay `commander` and `yaml`.

## Out of Scope

Risk Dials, Red, Amber or Green states, earned autonomy and any per-step or per-agent
setting: they have been a non-goal since 2026-11-23 and stay one. Acting on the
figures in any way, including suggesting a new risk class, dropping a gate or changing
the default risk. Adopting IDD's thresholds as OpenIntend's own, or adding thresholds
of OpenIntend's. Confidence intervals and other statistics beyond counts and shares.
Rates over a time window, trends, or figures per capability. Figures per person. The
old flow's four fidelity scores. Recording a verdict for anyone: verdicts stay the
owner's step.

## Ethical Considerations

The people affected are the owner, who may use the figures to decide how much
oversight a class of change gets, and anyone who reads the ledger later. The first
harm is false assurance: a rate over a handful of verdicts, or over the few changes
the owner happened to judge, can look like proof that review is no longer needed. That
is why every rate carries its count, small groups show no percentage, unknown changes
are shown and never counted as met, and the README says IDD's thresholds come without
data. The second harm is turning the figures into a score for whoever did the work.
Grouping by implementer is there to tell agents and setups apart, as IDD's per-agent
dials do; it uses only the recorded `human` or `agent:<name>`, names no person, and the
README says the figures are for tuning oversight, not for rating anyone. The figures
inform the owner's decision and never make it.
