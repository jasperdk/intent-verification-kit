# Risk zones

## Intent

The risk class of a change is chosen when the change is started, and nothing checks it against what the change then touches. A change at `standard` risk can edit the gate code or the guard, and nobody is told. `openintend/config.yaml` has carried a `force_high` key since the first design, meant to raise the risk of a change by the paths it touches, but no command reads it, and the paths this repository lists under it do not exist.

Designated zones are the deterministic half of risk-tiered oversight: the owner names once the paths where a mistake is costly, and the tooling holds every change that touches them to the highest class. Everything outside the zones can then run at a lower class, and ask nobody, with a clear conscience.

Success is that `force_high` works: a pull request that touches a zone without a change at `high` risk behind it is reported by the guard, the zones cannot be shrunk unnoticed, and this repository's own zones cover its enforcement.

## Domain Context

- **Risk class:** `low`, `standard` or `high`, set in a change's `change.yaml` and covered by the approval of its intent.
- **Zone:** a path pattern listed under `force_high` in `openintend/config.yaml`.
- **Zone path:** a file a pull request adds, changes or removes that matches a zone.
- **Guard:** the check that compares a branch with its base and reports every way the branch breaks a process rule.
- **Finding:** one rule a branch breaks, as the guard reports it. A finding fails the check.
- **Covering change:** a change with `flow: 2`, risk `high` and an approved intent that the pull request works on: one that is open on the branch, or one the pull request archives.

## Outcomes

### Outcome: The zones of a project are read and checked
`force_high` in `config.yaml` is a list of path patterns that Intent Verification Kit reads. `ivk validate` reports a value that is not a list of patterns as an error, and a pattern that matches no file of the project as a warning.

### Outcome: A pull request that touches a zone needs a change at high risk
The guard reports a finding for each zone path in a pull request that has no covering change. The finding names the path, the zone it matched and what to do: raise the change's risk to `high`, which the owner approves. *My call:* the guard decides this from the diff against the base branch and the changes on the branch, because Intent Verification Kit has no record of which files a change touched; a pull request with a covering change passes for all its zone paths.

### Outcome: The zones cannot be shrunk unnoticed
A pull request that removes or narrows a zone, or removes `force_high`, is a finding unless it carries the owner's `owner-step` label. Adding or widening a zone is not a finding.

### Outcome: This repository's zones cover its enforcement
This repository's `config.yaml` lists real paths: the guard, the hook and their configuration, the CI workflows, and the code that decides gates and approvals. The paths that do not exist are gone.

### Outcome: The README documents the zones
`README.md` describes `force_high`, the pattern syntax, the guard's finding and how to resolve it, and no longer lists `force_high` as not built.

## Constraints

### Constraint: A project without zones behaves as before
With no `force_high` key, or an empty list, every command and the guard behave as they do today.

### Constraint: Nothing changes outside the zones
A pull request that touches no zone path is judged exactly as before, and no person is asked anything new for it.

### Constraint: Zones are decided by paths only
Whether a file is in a zone follows from its path and the patterns. No model classifies a change, and the same diff always gives the same answer.

### Constraint: Never an agent-settable bypass
No option, environment variable or file that an agent can set waives a zone finding. Only the owner's label does.

### Constraint: Existing records stay valid
Approvals, archived changes and ledger lines are read as before. A change archived before the zones existed is never reported for the paths it touched.

### Constraint: No new runtime dependency
Pattern matching uses Node's own modules or Intent Verification Kit's own code. The runtime dependencies stay `commander` and `yaml`.

## Out of Scope

The rest of the risk policy that issue #253 proposes: required intent sections per class as settings, a project's own sections, and when an acceptance is asked. Raising risk by what a change contains instead of where it is. Checking zones locally in `verify` or `archive`, which do not read a diff. Zones for changes without `flow: 2`. Reporting other unknown keys of `config.yaml`, which issue #251 proposes.

## Ethical Considerations

The people affected are owners, who decide how much attention a change gets, and anyone who relies on the enforcement the zones protect. The harm this reduces is a quiet change to the code that keeps the rules, made at a risk class that asks nobody. The harm to avoid is zones drawn so wide that every change becomes `high`, which brings back the uniform review that risk classes exist to remove: the README should say to keep the list short. A zone raises the bar for a path, not for a person, and the finding names files and patterns only.
