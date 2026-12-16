# Rules

A rule is a constraint that binds more than one capability, with its checks. Instead of
repeating it as a constraint in every intent, a project states it once in a **rule set**,
and every change it applies to inherits it: the owner approves the rule once, the agent is
told the rules of its change, and the rule's checks run with every change it is in scope for.

A project without a rule set sees no difference: every command prints and writes what it
did before.

## Where rules live

| Rule set | Folder | Name in a change and in the ledger |
|---|---|---|
| The project's | `ivk/rules/` | `rules` |
| A [context](contexts.md)'s | `ivk/contexts/<context>/rules/` | `rules/<context>` |

A project without contexts can still have project rules. Each rule set is a canonical
intent and spec, like a capability's, that hold constraints only:

```markdown
# rules

## Intent
The rules that hold for the whole project.

## Constraints

### Constraint: No new runtime dependency
The runtime dependencies stay `commander` and `yaml`.
```

```markdown
# Spec: rules

## Constraint Checks

### Constraint: No new runtime dependency
- CHECK: `npx vitest run tests/invariants/dependencies.test.ts`
```

The intent has a title, `## Intent` and at least one constraint under `## Constraints`, and
nothing else: no outcomes, no Domain Context, no Out of Scope, no Ethical Considerations and
no project sections. The spec has `## Constraint Checks` only. A rule no command can check
says so with `CHECK: none (<reason>)`, as any constraint does.

Start one with `ivk new <id> --capability rules`, or `--capability rules/<context>` for a
context's: `new` writes a rule-set template with only these sections, which passes
`validate` once its intent and a rule are written.

The names `rules` and `rules/<anything>` are reserved for rule sets: a capability cannot be
called so (`ivk new` refuses such a name unless it is `rules` or `rules/<context>` of a
context the project has), and `place:` cannot move a rule set.

## What is in scope

A rule is **in scope** for a capability when it is:

- a project rule (in `ivk/rules/`);
- a rule of the capability's own context; or
- a rule of another context whose text holds the line `Applies to: every context`.

So a `platform` context can own the technical rules of the whole project:

```markdown
### Constraint: Tests run on Node 26
Every test runs on Node.js 26.

Applies to: every context
```

The line is part of the rule's text: the owner reads it when the rule is approved, and
changing it changes the rule. In the project rule set it says nothing, and `validate` warns
(`rule-applies-project`).

A capability in the flat layout (`ivk/intents/`) inherits the project rules and the rules
that apply to every context. The context of a capability is the one it will have once the
change is archived: where its `place:` puts it, otherwise where it lives now.

The rules in scope for a change are those in scope for any capability it touches, each once.
A rule set the change itself alters is read as the change leaves it.

## A change inherits

An intent does not repeat an inherited rule: `validate` and `verify` treat the rule as a
constraint of every capability it is in scope for. A constraint with the name of an
inherited rule and other text is an error (`inherited-constraint-differs`); the same text,
in any line breaks, is no issue, so intents written before the rule set stay valid.

A change that creates or alters a rule set is checked against what the rule set will
govern: every canonical intent the change keeps (all but those it holds itself, complete
or as a delta, which are checked on their own file) and the rule set, as the change leaves
it, is in scope for. A constraint there with a rule's name and other text is
reported on the rule, in the change's rule set, so `validate`, `verify` and `archive`
refuse the change before its archive could leave a canonical intent it never named
invalid. Give the rule that constraint's text, or change that capability in the same
change.

A rule only adds: it removes and weakens no constraint, check or gate of a capability, and
a rule name is used by one rule set only (`rule-name-twice`), so a context's rule never
stands in for a project rule. A change that creates or alters a rule set, the project's
or a context's, has its rule names checked against every other rule set as the change
leaves them.

## What the commands show

- **`ivk approve`** lists, after the intent, the inherited rules by name under their rule
  set, without their text, under `Inherited rules (approved once; not part of this
  approval)`. None of those words counts towards the reading limit. A rule's full text is
  shown when a change adds or alters the rule itself: the rule set is then an intent of the
  change, shown like any other.
- **`ivk status <change>`** names the rule sets in scope: `Rules: rules, rules/billing`.
- **`ivk show <change>`** prints, under `Inherited rules`, each rule in scope in full with
  its checks, grouped by rule set. Rules that are not in scope are not printed.
- **`ivk verify <change>`** runs the checks of every rule in scope beside the change's own,
  each distinct command once. A failing rule fails the run, so `archive` refuses. The
  `fidelity.md` has a section `## Inherited rules` with a row for each rule: its rule set,
  its checks and its status. The run in `verify.yaml` records `rules:`, each rule set in
  scope with a hash of its text.
- **`ivk verify`** without a change runs the checks of every rule set once and lists each
  rule set beside the capabilities, as `rules: passed`.

## An unchecked rule is judged once

A rule whose check is `none` asks for the owner's acceptance in the change that adds or
alters it, as any unchecked row does at a risk whose acceptance is asked when a row is
unchecked. In a change that only inherits it, `fidelity.md` lists it as
`unchecked: not asked: judged when the rule was approved`, and no acceptance is asked for it.

## How a rule is added or changed

A rule set is created and altered only by `ivk archive` of an approved change, like any
canonical intent. The change holds the rule set under its own folders:

```
ivk/changes/<id>/intents/rules/intent.md      the project rule set, complete, or delta.md
ivk/changes/<id>/specs/rules/spec.md          its spec, or delta.md
ivk/changes/<id>/intents/rules/<context>/     a context's rule set, likewise
```

The owner approves it with `ivk approve`, which shows the rule's text in full. A change that
adds or alters a rule needs a red run of the rule's check like any new item.

An approval or acceptance of another open change does not end because a rule in scope for
it was added or altered. The rule binds through the files: a changed rule set changes what
the checks read, so `archive` cannot reuse an earlier verify run and runs the rule's checks
before it publishes.

## What protects rule sets

The hook refuses an edit under `ivk/rules/` (rule 4), as it does under `ivk/intents/` and
`ivk/contexts/`. The guard reports a file of a rule set that changed other than through an
archive of the pull request, and works out what the archive must write. `ledger --check`
compares each rule set's files with the hashes its latest ledger line published.

## What validate checks

| Code | When |
|---|---|
| `rule-set-section` | a rule set's intent with a section other than `## Intent` and `## Constraints`, or its spec with one other than `## Constraint Checks` |
| `rule-set-empty` | a rule set's intent with no constraint |
| `rule-name-twice` | a rule name in two rule sets, compared case-insensitively; reported on the context's rule set, or on the rule set a change creates or alters |
| `rule-applies-project` | warning: `Applies to: every context` in the project rule set |
| `rule-set-unknown-context` | a change's `rules/<context>` of a context neither the project nor the change has |
| `inherited-constraint-differs` | a constraint with the name of a rule in scope and other text; on a rule set a change creates or alters, a canonical intent the change keeps with such a constraint |
| `place-rule-set` | `place:` names a rule set |
| `reserved-capability-name` | a capability named `rules` or `rules/…` that is no rule set |

The reason for a rule, and what was rejected, can be kept in a [decision](decisions.md) of the same change that names it with `Rule: <name>`; `ivk show rules` then lists the decision under the rule.
