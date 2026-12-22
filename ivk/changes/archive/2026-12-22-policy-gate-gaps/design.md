# Design: policy-gate-gaps

The change closes four gaps in the configurable gates: `default_risk` read from the
checkout, an owner's stronger setting reported by the guard, a repeated policy record
that passes, and this repository naming no owners. It adds no command, option, exit
code or file format; it tightens one rule of an existing format (`policy:` in
`change.yaml`).

## Approach

### `default_risk` comes from the policy source

`gatePolicy` (`src/change/policy.ts`) already reads the risk policy from the policy
source: the folders `Change.policyFrom` names (the guard's base branch and its tip), else
the default branch from git, else the checkout. It now also returns `defaultRisk`, read
from the same texts: the highest of the `policyFrom` folders, the default branch's, or the
checkout's. A text whose `default_risk` does not read gives `null`.

`governingClass` and `personNeeded`, which read `default_risk` from the checkout until
now, take it from `gatePolicy`. `null` keeps today's meaning: the governing class falls
back to the change's own classes and the gate waits for a person ("default_risk cannot be
read"). A checkout whose own `default_risk` is lower than the source's is still caught by
`checkoutWeakens`, which is unchanged.

### An owner's stronger setting is no finding

No guard code changes. Rule A computes each head gate with `policyFrom` set to the base
branch (and its tip). With the governing class now read from that source, a pull request
that raises `default_risk` no longer closes a policy-opened gate in the head, so rule A
has nothing to report. A pull request that sets a stronger intent rule already left the
head gate open, as it reads the base's policy. Once the pull request is merged the default
branch holds the stronger setting and the gate closes at the next command (the existing
behaviour of "Open changes follow a new setting"). A weaker setting is still rule H's (the
risk policy) or the defaults' finding, which only the owner's label turns into a notice.

### A change that declares no risk

`loadChange` fills an undeclared `risk:` from `default_risk`. It now reads that from the
policy source too (`sourceDefaultRisk`), and `gate`, which the guard runs with `policyFrom`
set after loading, reads it again from there (`withSourceRisk`). So every gate decision,
the intent rule and the acceptance rule alike, starts from the default branch's (the base
branch's) `default_risk`, never the branch's own. A `default_risk` that does not read at the
source falls back to the checkout's, as before; the intent gate still waits for a person.

The policy need not rise with the class (`high.intent: policy` with `standard.intent:
person` is valid), so a raise of `default_risk` is not always stronger. The guard's defaults
rule reports a raise as a weaker default, which only the owner's label covers, where the
rules at the new class are looser for the intent approval or the acceptance than those at
the old class.

A canonical capability without a stored risk (no `risk:` in its `capability.yaml`) counts at
`default_risk` in `storedRisk`, and so in the effective risk and the governing class. That
default is now the policy source's too (`currentRisk` takes it as a fallback).

The guard's zone rule reads a change's class itself (`riskOf`), to see whether a high-risk
change covers a zone path. For an undeclared `risk:` of a head it now reads the base
branch's `default_risk`, so a pull request that raises its own `default_risk` makes no
change the policy opened (which has no approval, and so no `risk:` written by `approve`) a
covering change.

### A step has one policy record

`policyRecordsProblem` reports an entry whose `step` an earlier entry already has:
`entry 2 repeats the step "intent" of entry 1`. `validate` (`policy-record-invalid`) and
the guard's rule S both call it, so both report the repeat, and the label does not waive
rule S. `verify` writes at most one record per step (`intent`, then `accept`), so nothing
it writes changes. JSON Schema cannot say "unique by `step`" without a new keyword, so
`schemas/change.schema.json` says it in the description of `policy`.

### The local default branch is a documented limit

`gate` keeps reading `origin/HEAD` as the checkout's git has it, nothing fetched. The
README's Limits and `docs/workflow.md` say that a stale or locally changed copy of the
default branch can open a gate the default branch does not hold, and that the guard, which
reads the base branch, is the check that binds. A hook refusal of ref edits is out of
scope: it would touch the process hooks, where another change is open.

### This repository names its owners

The criterion's check is a test in `tests/self.test.ts` against this repository's own
`ivk/config.yaml` and `.github/workflows/ivk-guard.yml`. Both are the owner's edits (the
hook refuses an agent's edit of `owners` and of the guard workflow), so the check stays
red until the owner adds `owners:` and reruns `ivk hooks install`. The behaviour itself
(the guard reading owners, the workflow for a project with owners) is already on `main`
and tested with fixtures.

## Files

- `src/change/policy.ts`: `GatePolicy.defaultRisk`; `governingClass`, `personNeeded`;
  `sourceDefaultRisk`, `withSourceRisk`; the repeat check in `policyRecordsProblem`.
- `src/change/load.ts`: an undeclared `risk` from the policy source; `Change.riskDeclared`.
- `src/change/merged.ts`, `src/change/risk-statements.ts`: an unstored capability risk from the policy source.
- `src/commands/gate.ts`: `withSourceRisk` once `policyFrom` is set.
- `src/guard/guard.ts`: the defaults rule, a raise to a looser class; `riskOf` for zone cover.
- `schemas/change.schema.json`: the description of `policy`.
- `tests/policy-gate-gaps.test.ts` (new), `tests/self.test.ts`.
- `README.md` (Limits), `docs/workflow.md`, `docs/file-formats.md`,
  `docs/commands/validate.md`, `docs/commands/gate.md`.

## Out of scope

- A hook refusal of edits to `origin/*` refs or `git remote set-head`.
- The hook's refusal of a weaker `config.yaml` does not judge a `default_risk` raise to a
  looser class; the guard does (the hook files are open in other changes).
- The zone-raise spec mismatch and the acceptance-rule exception (another open change).
