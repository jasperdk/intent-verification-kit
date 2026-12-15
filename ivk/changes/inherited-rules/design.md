# Design: inherited-rules

Written on `main` at 5ef1706c, on top of the design of the change `contexts` (its build
branch `orchestrator/change-contexts/root`). This change is built after `contexts` is
merged: it uses its layout (`src/context/layout.ts`), its `canonicalDir`, its `place:`
and its protection of `ivk/contexts/`. One build pull request: spec and tests, red run,
build, documentation, `ivk verify`, `ivk archive`. The pull request writes no rule set:
this repository's own rules stay repeated in its intents until a later change moves them
(Out of Scope).

## A rule set is a capability with a reserved name

A rule set is kept, approved, archived and protected exactly like a canonical capability,
so it reuses every path a capability already has (merge, delta, approval hash, summary,
red run, archive, `before.yaml`, `--undo`, the ledger's `content` and `ledger --check`).
Only its name and its folder are special:

| Rule set | Name in a change and in the ledger | Canonical folder |
|---|---|---|
| The project's | `rules` | `ivk/rules/` |
| A context's | `rules/<context>` | `ivk/contexts/<context>/rules/` |

- `src/rules/sets.ts` (new, pure apart from reading folders):
  `isRuleSetName(name)`, `ruleSetDir(root, name)`, `ruleSets(root)` (the names whose folder
  holds an `intent.md`, `rules` first, then by context name), and `ruleSetOfPath(path)` (the
  rule set of a project path, for the hook, the guard and `ledger --check`).
- `canonicalDir(root, capability)` asks `ruleSetDir` first for a rule-set name, then the
  layout of `contexts`. Without `ivk/rules/` and without a `rules/` under any context
  nothing new is found, and every other name resolves as before.
- `rules` and every name under `rules/` are reserved for rule sets: `validate` reports a
  canonical capability or a change's capability named so where it is not a rule set
  (`reserved-capability-name`, extended), `ivk new` refuses such a capability, and
  `place:` may not name a rule set (`place-rule-set`): a rule set does not move.
- A change creates or alters a rule set by holding `intents/rules/intent.md` (or a
  `delta.md`) and `specs/rules/spec.md`, or the same under `rules/<context>/`. The owner
  approves it like any intent, and `approve` prints its constraints in full: that is the one
  time the text is read ("A rule's full text is shown when the rule itself is approved").
- `rules/<context>` of a context that neither the project nor the change has:
  `rule-set-unknown-context`.

## What a rule set holds (Outcome: A rule is stated once)

The intent of a rule set: a title, `## Intent` (what the rules are for, one paragraph) and
`## Constraints` with at least one constraint. Its spec: `## Constraint Checks` only, one
entry per constraint, `CHECK: none (<reason>)` allowed as for any constraint.

`validateIntentFile` and `validateSpec` take `ruleSet: true` (set for a file whose
capability is a rule-set name). Then the sections the risk policy asks for are not asked;
instead:

| Code | When |
|---|---|
| `rule-set-section` | an `## Outcomes`, `## Ethical Considerations`, `## Out of Scope`, `## Domain Context` or project section in a rule set's intent, or `## Criteria` or an assumption in its spec (one issue each, with its line) |
| `rule-set-empty` | a rule set's intent with no constraint |
| `rule-name-twice` | a rule name in two rule sets (names compared case-insensitively); so a context's rule can never stand in for a project rule under its name (Constraint: A rule only adds) |
| `rule-applies-project` | `Applies to: every context` in the project rule set, where it says nothing (a warning) |

Everything else (duplicate names, a constraint without a check entry, a malformed CHECK)
is reported by the checks a capability already has.

## Where a rule applies (Outcome: A context can make a rule apply everywhere)

A constraint of a context's rule set applies everywhere when a line of its body is exactly
`Applies to: every context`. The line is part of the constraint's text, so the owner reads
it when the rule is approved, and changing it changes the rule.

`src/rules/scope.ts`, pure over texts:

```ts
interface Rule { set: string; name: string; body: string; everywhere: boolean; checks: Check[] }
rulesInScope(capability: string, context: string | null, sets: RuleSetText[]): Rule[]
```

A rule is in scope for a capability when it is in `rules`, in `rules/<its context>`, or in
another context's rule set with `everywhere`. A capability's context is where it will live
once the change is archived: its `place:` in the change, otherwise where it lives now
(`contexts`' layout), otherwise none (the flat layout: project rules and rules that apply
everywhere). A rule set is never in scope for itself or another rule set.

The rules in scope for a change are the union over the capabilities it touches
(`touchedCapabilities`, without rule sets), each rule once, in rule-set order and then in
the order of the rule set. The texts are the merged texts: a rule set the same change
alters is read as it will be after the archive, every other one as it is on disk.

## A change inherits (Outcome: A change inherits the rules in scope)

- **validate.** For a canonical intent, and for the merged intent of each capability a change
  touches, a constraint whose name is a rule in scope and whose text differs (compared with
  all whitespace collapsed, so other line breaks are the same text):
  `inherited-constraint-differs`, an error, naming the rule set. The same name with the same
  text is no issue: the 50 repeats in this repository's intents stay valid until the later
  change removes them. An intent that does not repeat a rule needs nothing.
- **coverage.** A capability's spec gives checks only for its own constraints, as today: a
  constraint check entry that names an inherited rule and no constraint of the intent is
  still `unknown-constraint`. The rule's checks are in its rule set's spec.
- **verify.** See below. Nothing is removed from what a capability checks: inherited rows
  are added beside its own rows (Constraint: A rule only adds).

## Inherited checks (Outcome: Inherited checks run with the change)

`verifyChange` adds the commands of every rule in scope to the commands it runs (each
distinct command still runs once). The rules do not become rows of the change: each gives
an `InheritedRow` (`src/verify/report.ts`) with its rule set, its checks and the worst
status of its commands, or `unchecked` for `CHECK: none`, kept apart from the change's
`VRow`s so that nothing that reads the change's rows (acceptance, binding, counts) sees them.

- **fidelity.md** gets a section `## Inherited rules` after the change's own rows, only when
  a rule is in scope: one row per rule, `| Rule set | Constraint | Checks | Status |`. An
  unchecked rule shows its reason and `not asked: judged when the rule was approved`.
- **The run.** The run counts the rules' checks in `checks`, `passed` and `failed`, and a
  failing rule fails the run, so `archive` refuses as for any failing check. `unchecked`
  counts the change's own rows only. The run gets `rules: { <rule set>: <sha256 of its
  intent and spec as read> }`, written only when a rule is in scope, so a run without rules
  is written byte for byte as today. `record.ts` reads it as optional.
- **The hashes stay as they are.** `changeHashes` (`intent`, `spec`, `approval`, `base`)
  holds no rule text. An approval, an acceptance or a red run therefore does not end
  because a rule in scope was added or altered (Constraint: Decisions already made keep
  their state). What binds instead is the checked state: a rule set is a file under the
  project, so after a rule changes `checkedState` differs, `archive` cannot reuse the
  earlier run and runs verify again, with the rule's checks.
- **Red runs and replays** run the change's own new and baseline items only, as today. A
  change that adds a rule has the rule as its own item, so the rule's check is seen red
  there.
- **`verify` without a change** (`verifyProject`) adds one entry per rule set to its plan,
  named by the rule set, after the capabilities; its commands join the distinct commands,
  so a check shared by a rule and a capability still runs once. A failing rule set is
  `pending` when an approved open change touches it, as for a capability.

## An unchecked rule is judged once (Outcome: An unchecked rule is judged once)

`reviewRows` (what `reviewNeeded`, `uncheckedRows`, the accept refusal and the acceptance
binding read) is built from the merged capabilities only, as today, so inherited rows never
ask for an acceptance and never bind one. In the change that adds or alters a rule, the
rule set is a touched capability: its unchecked constraint is an ordinary row of the
change, and at `when-unchecked` an acceptance is asked, as for any capability.

## What people and agents see

- **approve** (Outcome: The owner sees inherited rules by name). `intentSummary` and
  `intentBrief` end with, only when a rule is in scope:

  ```
  Inherited rules (approved once; not part of this approval)
    rules: No new runtime dependency, No new step for a person
    rules/platform: Tests run on Node 26
  ```

  No rule text. `addedWords` counts only what the change adds, so these lines add nothing
  to the reading limit. A change that alters a rule set shows that rule set in full as a
  capability, and not again under inherited rules.
- **status** (Outcome: The agent is told the rules of its change) prints one line
  `Rules: rules, rules/platform` after the `Contexts:` line of `contexts`, only when a rule
  set is in scope.
- **show <change>** ends with `Inherited rules`, then per rule set its name and each rule in
  scope as `Constraint: <name>` with its body and its `CHECK:` lines; `--json` gets `rules`. Rules that are not in
  scope, and rule sets with none, are not printed.
- **show rules**, **show rules/<context>** show a rule set like a capability.

## Protection (Constraint: Nothing gets weaker)

| Layer | Capability | Added for rule sets |
|---|---|---|
| Hook, rule 4 (`src/hooks/rules.ts`) | refuses edits under `ivk/intents/` and `ivk/contexts/` | refuses edits under `ivk/rules/`; a context's rule set is under `ivk/contexts/` already |
| Hook, rule 2 | `change.yaml`, `intents/**` of an approved change | unchanged: a rule set in a change is under `intents/` |
| Guard C | a changed canonical file that no new archive folder supplies | `ivk/rules/**` too, mapped to its rule set by `ruleSetOfPath` |
| Guard K | the bench copies the canonical trees, publishes, compares | the bench copies `ivk/rules/` too; `writtenByNone` walks it |
| Guard: case and Unicode doubles | the protected paths | `ivk/rules/` added |
| Guard M | everything under `ivk/` | unchanged |
| `ledger --check` | each capability's files at its place | a rule set's files at `ruleSetDir`, against its latest `content` hashes |

The ledger line of an archive that alters a rule set has `content.rules` (or
`content.rules/<context>`) like any capability, and no new key: an inheriting change's line
is unchanged (its rules' hashes are in the run in `verify.yaml`, which the archive folder
keeps).

## Without rule sets (Constraint: Without rule sets nothing changes)

Every addition is guarded by "a rule is in scope" or "a rule set exists": no `Rules:` line,
no inherited section in `show`, the summary or `fidelity.md`, no `rules:` key in a run, no
plan entry in `verify`. A project with `ivk/rules/` and no contexts has project rules; the
layout of `contexts` is not needed for them.

## Not built

- A risk is not inherited: a change that inherits a rule of a high-risk rule set keeps its
  own effective risk.
- Which rules apply is not narrowed by the files a change alters (Out of Scope); scope is by
  capability and context only.
- No `inherits:` key, no rule sets from other repositories.

## Test plan

Temporary projects from `tests/helpers/project.ts`; approvals through `approveIntentAs`,
acceptances through `decideAs`.

| File | Covers |
|---|---|
| `tests/inherited-rules/sets.test.ts` | a rule set created and altered by an archive only; its format and validate codes; reserved names |
| `tests/inherited-rules/scope.test.ts` | project rules, a context's rules, `Applies to: every context`, the flat layout, `place:`, a rule set the change alters |
| `tests/inherited-rules/validate.test.ts` | `inherited-constraint-differs`, a repeat with the same text, `rule-name-twice` |
| `tests/inherited-rules/verify.test.ts` | inherited rows and checks in `verify <change>` and `fidelity.md`, `verify` without a change, a failing rule refuses the archive |
| `tests/inherited-rules/judged.test.ts` | an unchecked rule asks in the change that adds it and not in one that inherits it; an approval and an acceptance survive an added rule, the archive runs its check |
| `tests/inherited-rules/shown.test.ts` | `approve` summary and word count, `status`, `show` |
| `tests/inherited-rules/protect.test.ts` | hook rule 4, guard C and K, `ledger --check` on `ivk/rules/` |
| `tests/inherited-rules/unchanged.test.ts` | a project without rule sets prints and writes the same; no new command or option; runtime dependencies |
| `tests/inherited-rules/docs.test.ts` | the README and the documentation pages describe rules |
