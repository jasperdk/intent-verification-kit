# Changes opened before the intent-driven workflow

A change whose `change.yaml` has no `flow: 2` follows the workflow OpenIntend had
before. `new` no longer creates one, but a change opened before keeps working: its
step digests, gates, commands, report and ledger line are unchanged.

**Intent format.** The intent holds the criteria and scenarios itself, under the
elements Intent, Domain Context, Success Criteria, Validation, Constraints and Ethical
Considerations. Criteria are `### Criterion: <name>` under Success Criteria with
`#### Scenario: <name>` under each, holding `WHEN` and `THEN`. There is no spec.

| Risk | Elements `validate` requires in an old-format intent |
|---|---|
| `low` | Intent, Constraints (with at least one constraint) |
| `standard` | plus Domain Context, Success Criteria (each criterion with a scenario), Validation |
| `high` | all six; Ethical Considerations must not be empty |

Old-format files also get `no-criterion-items` (Success Criteria has text but no
`### Criterion:`) and `no-constraint-items` (Constraints has text but no
`### Constraint:`). An old-format delta uses `ADDED`, `MODIFIED`, `REMOVED` Criteria
or Constraints and `REPLACED` Intent, Domain Context, Validation or Ethical
Considerations.

**Five approvals.** Such a change has the steps `intent`, `design`, `tasks`,
`fidelity` and `archive`. Each approval records a digest of what it covers; the
digests are chained (intent covers the change ID, its risk and every intent and delta;
design covers `design.md` and the intent digest; and so on), so an edit upstream makes
every approval downstream `stale`. A review that decides `reopen` closes them
(`superseded by reopen`). The archive approval also records the canonical intents it
was made against. `design.md` and `tasks.md` are approved files.

```sh
openintend approve <change>             # 1. the plan: intent, design and tasks in one confirmation
openintend fidelity <change>            # prepare the report; fill every row with status and evidence
openintend fidelity <change> --review   # 2. the owner's decision; an accept also approves the archive
openintend archive <change>             # the agent, once the owner accepted
```

- **`openintend gate <change> <step>`** takes `intent`, `design`, `tasks`, `fidelity`
  or `archive`. Closed reasons: `no approval`, `stale`, `superseded by reopen`.
- **`openintend approve <change> [step]`** without `step` approves every part of the
  plan that is not current, or, once the plan is approved and a review has accepted
  the work, the archive. With `step` it approves only that step, never before the one
  before it. Approving the archive of a `high` change asks for the change ID instead
  of `y`.
- **`openintend fidelity <change>`** creates or refreshes `fidelity.md` with a row per
  criterion, scenario and constraint the change adds or alters, and Ethical
  Considerations when they changed. The implementer fills in `Implementation:` (a
  reference such as a commit), each row's status (`met`, `partial`, `unmet` or
  `not addressed`) and its evidence. Statuses and evidence are kept across re-runs.
  Completeness (rows addressed) and correctness (scenario rows `met` with evidence)
  are computed.
- **`openintend fidelity <change> --review [--no-pr]`** is the owner's one command to
  close such a change. It needs an interactive terminal. It shows the report's scores
  and the rows not `met`, then asks your name and a decision from a numbered list, and
  no score. `accept` asks nothing more. It is offered when every row is `met`, or when
  every row not `met` is a recorded finding: the report has a section
  `## Findings for later changes` with at least one entry, and the row's evidence says
  "see Findings" or "see finding <label>" (in any case). Such an accept is recorded as
  `accept-deviation`, with a reason the tool words that names each of those rows as
  "recorded as a finding for later changes"; a ledger line never says `accept` for work
  with a row not `met`. `accept-deviation`, `correct` and `reopen` ask a reason, picked
  from one per row not `met` with `Write my own` last. An accepting decision also
  records the `fidelity` and the `archive` approval, with no typed change ID, so the
  next step is the agent's `openintend archive <change>`. Consistency and alignment are
  no longer asked: they are recorded as `null` (not asked), and overall is the lower of
  completeness and correctness. A review is written into the report and `change.yaml`,
  copied to `reviews/<nn>/`, and
  [published in a pull request](commands.md#an-owner-step-opens-its-own-pull-request), or by
  the [route the project set](file-formats.md#publishing-owner-steps).
- **`openintend status <change>`** shows the five gates, the latest review, the
  report's scores and the next step, in the same `Next (<who>): …` form.
- **`openintend archive <change>`** needs all five gates open and an accepting review,
  makes the same checks on capability names, links, folders, performers and the
  destination as for a `flow: 2` change, writes each merged intent and its risk,
  moves the folder to the archive and appends a `v` 2 line:

```json
{"v":2,"id":"streamlined-approval","date":"2026-11-21","risk":"high","implementer":"agent:claude","performers":{"intent":"agent:claude","design":"agent:claude","tasks":"agent:claude","implement":"agent:claude"},"completeness":100,"correctness":98,"consistency":100,"alignment":100,"overall":98,"decision":"accept","revisions":1}
```

A review recorded without scores writes `"consistency":null,"alignment":null` there.

`verify` and `accept` refuse a change without `flow: 2`; `verdict` takes any archived change.
