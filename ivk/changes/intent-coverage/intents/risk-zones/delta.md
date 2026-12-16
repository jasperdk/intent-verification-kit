# Delta: risk-zones

## REPLACED Domain Context

- **Risk class:** `low`, `standard` or `high`, set in a change's `change.yaml` and covered by the approval of its intent.
- **Zone:** a path pattern listed under `force_high` in `ivk/config.yaml`.
- **Zone path:** a file a pull request adds, changes or removes that matches a zone.
- **Guard:** the check that compares a branch with its base and reports every way the branch breaks a process rule.
- **Finding:** one rule a branch breaks, as the guard reports it. A finding fails the check.
- **Covering change:** a change with `flow: 2` and an open `intent` gate that the pull request works on: one that is open on the branch with a file in its folder changed by the pull request, or one the pull request archives. For a zone path its risk must also be `high`.
- **Coverage rule:** the guard rule a project switches on with `require_intent: true` in `ivk/config.yaml`: work outside `ivk/` needs a covering change at any risk.
- **Exempt path:** a file matched by a pattern under `intent_exempt` in `ivk/config.yaml`.
- **Covered path:** a file a pull request adds, changes or removes that is outside `ivk/` and is no exempt path.

## ADDED Outcomes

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

## MODIFIED Constraints

### Constraint: A project without zones behaves as before
With no `force_high` key, or an empty list, and without the coverage rule, every command and the guard behave as they do today, except that a change to `require_intent` or `intent_exempt` themselves is judged as this capability says.

### Constraint: Nothing changes outside the zones
Without the coverage rule, a pull request that touches no zone path is judged exactly as before, and no person is asked anything new for it, except that a change to `require_intent` or `intent_exempt` themselves is judged as this capability says.

### Constraint: Never an agent-settable bypass
No option, environment variable or file that an agent can set waives a zone or coverage finding, switches the coverage rule off or widens its exemptions. Only the owner's label does.

## ADDED Constraints

### Constraint: Off unless the owner switches it on
Without `require_intent`, or with `false`, every command, the hook and the guard behave as before, except that a change to `require_intent` or `intent_exempt` themselves is judged as this capability says. *My call:* this repository leaves it off in this change; switching it on is the owner's later decision.

## REPLACED Out of Scope

The rest of the risk policy (`risk-policy`). Raising risk by what a change contains instead of where it is. Checking zones or coverage locally in `verify`, `gate` or `archive`, which do not read a diff, and the hook refusing an edit outside a change. Recording which files a change touched. Zones and coverage for changes without `flow: 2`. Reporting other unknown keys of `config.yaml`.
