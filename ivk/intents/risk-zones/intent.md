# Risk zones

## Intent

The risk class of a change is chosen when the change is started, and nothing checks it against what the change then touches. A change at `standard` risk can edit the gate code or the guard, and nobody is told. `openintend/config.yaml` has carried a `force_high` key since the first design, meant to raise the risk of a change by the paths it touches, but no command reads it, and the paths this repository lists under it do not exist.

Designated zones are the deterministic half of risk-tiered oversight: the owner names once the paths where a mistake is costly, and the tooling holds every change that touches them to the highest class. Everything outside the zones can then run at a lower class, and ask nobody, with a clear conscience.

Success is that `force_high` works: a pull request that touches a zone without a change at `high` risk behind it is reported by the guard, the zones cannot be shrunk unnoticed, and this repository's own zones cover its enforcement.

## Domain Context

- **Risk class:** `low`, `standard` or `high`, set in a change's `change.yaml` and covered by the approval of its intent.
- **Zone:** a path pattern listed under `force_high` in `ivk/config.yaml`.
- **Zone path:** a file a pull request adds, changes or removes that matches a zone.
- **Guard:** the check that compares a branch with its base and reports every way the branch breaks a process rule.
- **Finding:** one rule a branch breaks, as the guard reports it. A finding fails the check.
- **Covering change:** a change with `flow: 2` and an open `intent` gate that the pull request works on: one that is open on the branch with a file in its folder changed by the pull request, or one the pull request archives. For a zone path its risk must also be `high`.
- **Coverage rule:** the guard rule a project switches on with `require_intent: true` in `ivk/config.yaml`: work outside `ivk/` needs a covering change at any risk.
- **Exempt path:** a file matched by a pattern under `intent_exempt` in `ivk/config.yaml`.
- **Covered path:** a file a pull request adds, changes or removes that is outside `ivk/` and is no exempt path.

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

### Outcome: A project can require an intent for all its work
Today a pull request that adds product code with no change behind it passes the guard unless it touches a zone. The owner asked that "nothing is built before an intent is approved" be "something an agent cannot get past, not something it is told". With `require_intent: true` the guard reports a finding for each covered path of a pull request that no covering change backs, at any risk class, naming the path and what to do. *My call:* one covering change backs every covered path of its pull request, as for the zones, because nothing records which files a change touched.

### Outcome: What covers is settled
An open change covers only while its `intent` gate is open, however `intent-first-workflow` opens it (also by the owner's policy where `risk-policy` hands the step over), and only a pull request that changes a file in its folder. An archived change covers only the pull request that archives it; a change archived earlier covers no later pull request. *My call.*

### Outcome: Exempt paths are named by the project
`intent_exempt` lists path patterns in the zones' syntax that the coverage rule leaves out, such as documentation. `ivk validate` reports a `require_intent` that is not `true` or `false`, or an `intent_exempt` that is not a list of patterns, as an error, and a pattern that matches no file as a warning. *My call:* two flat keys; nothing besides `ivk/` is exempt by default.

### Outcome: Only the owner switches the rule off or widens it
The guard reports a finding for a pull request that switches the coverage rule off, removes or breaks `require_intent`, or adds or widens an exempt pattern, unless it carries the owner's `owner-step` label. A pull request is judged by the strictest of its base, the tip of the base branch and its own head: switching the rule on applies to it at once, an exemption it adds does not. Adding an exemption is a finding also while the rule is off or in the pull request that switches it on. *My call:* the hook also refuses an edit of `config.yaml` that does either, as `risk-policy` has it refuse a weaker policy.

### Outcome: The documentation describes the coverage rule
`README.md` and `docs/` describe `require_intent`, `intent_exempt`, what covers, the findings and how to resolve them.

### Outcome: A zone may name a path that does not exist yet
A zone that matches no file of the project is still the warning `force-high-no-match` of `ivk validate`, naming the pattern, and `validate` still exits `0`. Its next step is now the agent's, and it does not tell the agent to stop: the agent goes on with its work and names the zone in its report or pull request, so the owner sees it and corrects the pattern if it is a typo. The step tells the agent to change nothing in `force_high` and to create no file only to make the zone match; a file its task needs at that path it creates as usual. `docs/commands/validate.md` and `docs/workflow.md` show the new step. *My call:* no key or marker for "matches nothing yet": one an agent could write would hide a typo as well as a future path, and one only the owner may write adds a guard rule and an owner step for a warning that blocks nothing.

### Outcome: A pull request that empties a zone is a finding
A zone can also stop matching because of a pull request's own work: the files it matched are removed or moved. The guard reports a finding for each zone that matches at least one file on the base and none on the head, naming the zone and the owner's label. Only the owner's `owner-step` label turns it into a notice, as for a shrunk zone. A covering change does not waive it. The validate warning's step says that a zone this pull request emptied is this finding. A zone only partly emptied, or whose files stay while their content moves, is no finding; `docs/commands/guard.md` lists that among its limits. *My call:* the guard, not the hint, because it holds whether or not the agent's report names the zone; it is decided by paths only, and it costs an owner step only when work really empties a zone.

## Constraints

### Constraint: A project without zones behaves as before
With no `force_high` key, or an empty list, and without the coverage rule, every command and the guard behave as they do today, except that a change to `require_intent` or `intent_exempt` themselves is judged as this capability says.

### Constraint: Nothing changes outside the zones
Without the coverage rule, a pull request that touches no zone path is judged exactly as before, and no person is asked anything new for it, except that a change to `require_intent` or `intent_exempt` themselves is judged as this capability says.

### Constraint: Zones are decided by paths only
Whether a file is in a zone follows from its path and the patterns. No model classifies a change, and the same diff always gives the same answer.

### Constraint: Never an agent-settable bypass
No option, environment variable or file that an agent can set waives a zone or coverage finding, switches the coverage rule off or widens its exemptions. Only the owner's label does.

### Constraint: Existing records stay valid
Approvals, archived changes and ledger lines are read as before. A change archived before the zones existed is never reported for the paths it touched.

### Constraint: No new runtime dependency
Pattern matching uses Node's own modules or Intent Verification Kit's own code. The runtime dependencies stay `commander` and `yaml`.

### Constraint: Off unless the owner switches it on
Without `require_intent`, or with `false`, every command, the hook and the guard behave as before, except that a change to `require_intent` or `intent_exempt` themselves is judged as this capability says. *My call:* this repository leaves it off in this change; switching it on is the owner's later decision.

### Constraint: A typo stays in sight
The warning is not dropped, lowered to a notice or shown only once: every `ivk validate`, also with `--json`, reports it with the code, level and message it has today. Every exit code, what the hook decides, and what the guard decides about zones other than the emptied zone above, are unchanged.

### Constraint: Only the zone warning moves
`intent-exempt-no-match`, `force-high-invalid` and every other issue of `ivk/config.yaml` keep the owner's step. *My call:* an exemption that matches nothing exempts nothing and is worth correcting, as the issue says; only a zone is meant to protect a path before it exists.

## Out of Scope

The rest of the risk policy (`risk-policy`). Raising risk by what a change contains instead of where it is. Checking zones or coverage locally in `verify`, `gate` or `archive`, which do not read a diff, and the hook refusing an edit outside a change. Recording which files a change touched. Zones and coverage for changes without `flow: 2`. Reporting other unknown keys of `config.yaml`.

## Ethical Considerations

The people affected are owners, who decide how much attention a change gets, and anyone who relies on the enforcement the zones protect. The harm this reduces is a quiet change to the code that keeps the rules, made at a risk class that asks nobody. The harm to avoid is zones drawn so wide that every change becomes `high`, which brings back the uniform review that risk classes exist to remove: the README should say to keep the list short. A zone raises the bar for a path, not for a person, and the finding names files and patterns only.
