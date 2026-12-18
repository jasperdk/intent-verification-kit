# Design: configurable-gates

The intent rule is one more field of the risk policy, `risk.<class>.intent: person | policy`.
Everything else follows from one function that answers, for a change, which person steps
its policy takes over, read from a source an agent cannot change.

## Modules

| File | What changes |
|---|---|
| `src/risk-policy.ts` | The field `intent` (`person`, `policy`; default `person`), its `validate` errors, `weakerPolicy` reports `person -> policy` |
| `src/change/policy.ts` (new) | Where the gate policy is read from, the governing class, what keeps a change with a person, and the policy records |
| `src/change/gates.ts` | The `intent` gate opens by policy; the `accept` gate reads the gate policy and says when the policy opened it |
| `src/change/load.ts` | `Change.policyFrom` (like `archives`), the `policy:` entries of `change.yaml` |
| `src/commands/gate.ts` | `GateOptions.policyFrom`, not a command-line option |
| `src/verify/verify.ts` | A passing or failing run writes the change's policy records to `change.yaml` |
| `src/archive/verified.ts`, `src/ledger.ts` | The ledger line's `policy` fact, only when not empty |
| `src/guard/guard.ts`, `src/guard/approved.ts` | Policy records judged against the base; covering changes and rule K read the base's policy |
| `src/hooks/policy.ts` (new), one call in `src/hooks/rules.ts` | The hook refuses an edit of `config.yaml` that weakens the risk policy |
| `src/commands/status.ts`, `src/commands/ledger.ts`, `src/verdict-evidence.ts` | What passed without a person |
| `src/templates.ts` | `instructions loop` and `instructions intent` |
| `README.md`, `docs/` | The person steps, the key, the record, the limits |

## Where the gate policy comes from

`gatePolicy(change)` gives the policy, the project it was read from and the commit:

1. `Change.policyFrom`, when set: a list of project folders (the guard names the base
   checkout and, where it differs, the tip of the base branch). A step goes to the policy
   only when every one of them gives it: the stricter wins, as the guard's other rules do.
2. Otherwise the default branch, as `carried-edits` reads it: `origin/HEAD` resolved by
   `defaultBranch`, and `git show <ref>:./ivk/config.yaml`, with the commit of `<ref>`.
   Nothing is fetched. A config missing on that branch gives today's rules.
3. Without git or without `origin/HEAD`, the checkout's own `config.yaml`, with commit
   `null`. That is a project with one copy of its config: nobody can open a pull request
   against it, and the guard still judges every pull request from its base.

The acceptance rule is read the same way, so `status`, `gate`, `loop`, `accept` and
`archive` agree on both steps. The required sections stay read from the checkout: they
are what `validate` checks, not a gate.

### Decision: Gates read the policy from the default branch
Applies to: project
Chosen: the `intent` and `acceptance` rules a gate follows are read from `origin/HEAD`'s `ivk/config.yaml`, or from the project folders the guard names; the checkout's config only when neither exists.
Reason: a pull request that edits `config.yaml` must not open its own gates, and the default branch is where only a merge, the owner's act, puts a setting.
Rejected: reading the checkout's config and relying on the guard alone: the local gate would open before the guard ran and the agent would build on it.
- CHECK: `npx vitest run tests/configurable-gates.test.ts -t "configurable-gates: a branch cannot open its own gate"`

## The governing class and what keeps a person

The class the intent rule is read at is the highest of the change's `risk`, the project's
`default_risk` and the stored risk of every capability it touches (`effectiveRisk`). A
zone raise is not visible to `gate`, which has no diff: a pull request that touches a zone
needs a covering change of declared risk `high` (guard rule F), so its class is `high`
already. The guard reads a covering change's gate with the base's policy.

The policy opens no `intent` gate (the gate says why, and names `ivk approve`) when:

- the change has a risk statement, or its `risk` is below `default_risk`;
- a person answered `revise-intent` after the latest approval;
- the merged intent does not validate (`validateIntentFile` on each merged intent, at the
  governing class): the gate stays closed until it does;
- the checkout weakens the policy source: its `risk:` policy is weaker than the source's
  (`weakerPolicy`), a zone of the source has no covering zone in the checkout, or its
  `default_risk` is lower. The gate cannot tell which change made that edit, so while it
  stands no gate of that checkout opens by policy. Without a separate source (case 3) there
  is nothing to compare and the guard's findings G and H, which only the owner's label
  waives, are the check.

`override` and `verdict` are unchanged: they need a terminal and the hook refuses them.

A person's approval keeps working as today: when it is current, the gate is open by it and
no policy record is made. `intentApproved` stays the person's gate only, because
`validate` uses it to soften issues of a settled intent, which a policy-opened intent is not.

## The record

A policy record is `{ step, key, value, commit }`, for example
`{ step: intent, key: risk.standard.intent, value: policy, commit: 3f2a… }`. For the
`accept` step it is written only where the default rules (`DEFAULT_POLICY`) would ask a
person and the policy's acceptance rule does not: that is the meaning of a policy-opened
gate in the intent.

- `verify <change>` writes the change's records now under `policy:` in `change.yaml`,
  replacing the list, and removes the key when there are none. Not under `approvals:` or
  `reviews:`, which hold only a person's records. The approval hash does not read the key.
- `archive` writes the same list, worked out again, as the ledger line's `policy` fact,
  only when it is not empty, so a line of a project without a policy-opened gate is as
  today.
- No record holds a name or `human`.

## The guard

- **Policy records (new rule S; P and Q are the coverage rule of intent-coverage, R the owners of owner-identities).** For each open change of the head whose `policy:` differs
  from the base's, every entry must be one the change's gates give with the base's policy
  (step, key and value; the commit is what the agent's checkout saw and is not compared). An
  entry the base does not give is a finding the label does not waive.
- **Rule K and N.** The bench already holds the base's (or the tip's) config and no git, so
  `flowGates` on the bench reads the base's policy; `onBench` also sets `policyFrom` so that
  this does not depend on the bench having no git. Rule N compares the `policy` fact without
  `commit`, which the bench cannot know, and a line that has a `policy` fact the archive does
  not give is a finding.
- **Rules A and F** run `gate` with `policyFrom` the base (and the tip).
- **Rule H** reports `person -> policy` through `weakerPolicy`, as it does an acceptance rule.

## The hook

`checkWrite` gets one more call for `ivk/config.yaml`, in its own file `src/hooks/policy.ts`:
an edit whose text leaves a risk policy weaker than the file now (`weakerPolicy`), or that
cannot be read, is refused and names the owner. Shell writes to `config.yaml` are refused
already. This is the one difference for a project without an intent rule: an edit that
lowers an acceptance rule or drops a required section is refused too.

## When the setting changes

Gates are worked out each time from the default branch, so a merged setting applies to open
changes from the next command: a stronger rule closes the gates the policy opened, which then
wait for `ivk approve`, and a weaker one opens gates still waiting. A person's approval is
not touched. The `policy:` records of an open change are rewritten by its next `verify`;
until then they say what the last run saw, which is what a record is. Archived lines are never
rewritten.

## What a person sees

- `status <change>` shows `intent: open (by policy risk.standard.intent: policy at <commit>)`,
  and the overview ends with the open changes a policy opened a gate of. A blocked change's
  next step stays the owner's, whatever the policy.
- `ledger` marks a row `by policy`, adds `by policy <n>` to the totals, and, only when some
  row was archived by policy, gives the verdict figures for those rows in their own section,
  and the existing ones over the other rows. `--json` carries `policy` on each row.
- `instructions loop` says a block stands under any policy; `instructions intent` says that
  under an intent rule of `policy` the agent quotes the request and marks each element it
  added as *My call*.

## Out of scope

Named presets, an `ivk policy` command, a policy for the verdict, fetching the default
branch, attributing a weakened config to one change, and the eval (see the intent).
