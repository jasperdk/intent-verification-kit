# Delta: verdict-evidence

## REPLACED Intent

The owner wants fewer human steps, and the ledger already holds the evidence that
could justify dropping one: the effective risk of every archived change, which later
change corrected it, and the verdict a person gave it afterwards. `ivk ledger`
shows `met`, `partly` and `missed` only as project totals, so nobody can read from it
whether, for example, `high` changes turn out well often enough to stop asking for an
acceptance.

Intent-Driven Development (intentdrivendevelopment.org, Risk Dials) states the rate it
asks for before an agent gets less review: work that met its intent in 85% of 20 or
more implementations before spot-checks, and 95% of 50 or more before monitoring only.
IDD publishes these thresholds without data. Intent Verification Kit does not adopt them and has no
Risk Dials; it only shows where its own record stands against them.

Success is that the owner reads in one command, per effective risk class, how many
verdicts there are, how many were `met`, how many changes a later change corrected,
and how that compares with IDD's thresholds, and then decides any change to the risk
policy themselves, in a change of its own. It fails if the numbers look like proof
when the sample is small, or if changes nobody judged are counted as good.

## MODIFIED Outcomes

### Outcome: Each class is placed against IDD's thresholds
For each risk class the output says where it stands against IDD's thresholds, in words
that name them as IDD's and not Intent Verification Kit's: fewer than 20 verdicts, below 85%, at or
above 85% over 20 or more, or at or above 95% over 50 or more. *My call:* for this
standing a change counts as met only when its latest verdict is `met` and no later
change corrected it; the sample is the number of verdicts, not of archived changes;
and the rate is taken over all verdicts in the class, not a recent window, which the
README says because IDD's wording is that fidelity "stays" above a threshold.

## REPLACED Out of Scope

Risk Dials, Red, Amber or Green states, earned autonomy and any per-step or per-agent
setting: they have been a non-goal since 2026-11-23 and stay one. Figures per
implementer, per agent or per person. Acting on the figures in any way, including
suggesting a new risk class, dropping a gate or changing the default risk. Adopting
IDD's thresholds as Intent Verification Kit's own, or adding thresholds of Intent Verification Kit's. Confidence
intervals and other statistics beyond counts and shares. Rates over a time window,
trends, or figures per capability. The old flow's four fidelity scores. Recording a
verdict for anyone: verdicts stay the owner's step.
