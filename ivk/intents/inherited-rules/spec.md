# Spec: inherited-rules

## Criteria

### Criterion: A rule set is kept once, in its own place
Serves: A rule is stated once
The project's rules SHALL be kept in the rule set `rules` at `ivk/rules/` and a context's in `rules/<context>` at `ivk/contexts/<context>/rules/`, each an intent of constraints only and a spec of constraint checks only, written only by `ivk archive` of an approved change that holds it under its `intents/` and `specs/`.

#### Scenario: A change creates the project rule set
- GIVEN a project without rule sets and an approved, verified change that holds the rule set `rules` with one constraint and its check
- WHEN the change is archived
- THEN `ivk/rules/` holds the rule's intent and spec, and the ledger line records the rule set like a capability
- CHECK: `npx vitest run tests/inherited-rules/sets.test.ts -t "an archive creates the project rule set"`

#### Scenario: A change alters a context's rule set
- GIVEN a context with a rule set and an approved change whose delta modifies one of its rules
- WHEN the change is verified and archived
- THEN the context's rule set holds the new text and the other rules as they were
- CHECK: `npx vitest run tests/inherited-rules/sets.test.ts -t "an archive alters a context's rule set by a delta"`

#### Scenario: A rule set holds constraints only
- GIVEN a rule set whose intent has an outcome or another section, whose spec has a criterion, or whose intent has no constraint
- WHEN `ivk validate` runs
- THEN it reports each with its line and exits 1
- CHECK: `npx vitest run tests/inherited-rules/sets.test.ts -t "a rule set with an outcome, a criterion or no constraint is reported"`

#### Scenario: The rule-set names are reserved
- GIVEN a capability named `rules` or `rules/<name>` that is no rule set, a `place:` that names a rule set, or a rule set of a context nobody has
- WHEN `ivk validate` runs and `ivk new` is asked for such a capability
- THEN validate reports each and new refuses it
- CHECK: `npx vitest run tests/inherited-rules/sets.test.ts -t "the rule-set names are reserved"`

### Criterion: A context's rule can apply everywhere
Serves: A context can make a rule apply everywhere
A rule of a context's rule set SHALL be in scope for that context's capabilities only, unless a line of its text is `Applies to: every context`; then it SHALL be in scope for every capability of the project.

#### Scenario: A context's rule stays in its context
- GIVEN contexts `billing` and `shipping`, each with a capability, and a rule in `rules/billing`
- WHEN the rules in scope of a change touching the shipping capability are asked for
- THEN the billing rule is not among them, and for the billing capability it is
- CHECK: `npx vitest run tests/inherited-rules/scope.test.ts -t "a context's rule is in scope for its own context only"`

#### Scenario: A platform rule applies everywhere
- GIVEN a rule in `rules/platform` with the line `Applies to: every context`
- WHEN the rules in scope of a capability in another context and of one in the flat layout are asked for
- THEN the rule is in scope for both
- CHECK: `npx vitest run tests/inherited-rules/scope.test.ts -t "a rule that applies to every context is in scope everywhere"`

#### Scenario: The line in the project rule set
- GIVEN the project rule set with a rule that holds `Applies to: every context`
- WHEN `ivk validate` runs
- THEN it warns that the line says nothing there and exits 0
- CHECK: `npx vitest run tests/inherited-rules/scope.test.ts -t "the every-context line in the project rule set is a warning"`

### Criterion: A change inherits the rules in scope
Serves: A change inherits the rules in scope, A rule only adds
`ivk validate` and `ivk verify` SHALL treat each rule in scope as a constraint of every capability it is in scope for, reading the context a capability will have after the change and the rule sets as the change leaves them; a constraint with an inherited rule's name and other text SHALL be an error, and the same text SHALL be no issue.

#### Scenario: The project rules reach every capability
- GIVEN a project with project rules, a capability in the flat layout and one in a context
- WHEN the rules in scope of a change touching both are asked for
- THEN every project rule is in scope, each once
- CHECK: `npx vitest run tests/inherited-rules/scope.test.ts -t "project rules are in scope for every capability, each once"`

#### Scenario: Project rules without contexts
- GIVEN a project with a project rule set and no contexts
- WHEN a change touching one of its capabilities is shown
- THEN the project rules are its inherited rules
- CHECK: `npx vitest run tests/inherited-rules/unchanged.test.ts -t "project rules work without contexts"`

#### Scenario: A placed capability inherits its new context's rules
- GIVEN a change that places a capability into the context `billing`
- WHEN the rules in scope of the change are asked for
- THEN the rules of `billing` are in scope, and those of its old place's context are not
- CHECK: `npx vitest run tests/inherited-rules/scope.test.ts -t "a placed capability inherits the rules of the context it is placed in"`

#### Scenario: A rule the change alters is read as altered
- GIVEN a change that alters a project rule and touches a capability
- WHEN the rules in scope of the change are asked for
- THEN the rule has the text of the change
- CHECK: `npx vitest run tests/inherited-rules/scope.test.ts -t "a rule set the change alters is read as the change leaves it"`

#### Scenario: A constraint that differs from a rule
- GIVEN a project rule and a change whose intent has a constraint of the same name with other text
- WHEN `ivk validate` and `ivk verify <change>` run
- THEN both report the constraint as differing from the rule, name the rule set, and exit 1 without running a check
- CHECK: `npx vitest run tests/inherited-rules/validate.test.ts -t "a constraint with a rule's name and other text is an error"`

#### Scenario: A repeat of a rule
- GIVEN a project rule and a canonical intent that repeats it with the same text in other line breaks
- WHEN `ivk validate` runs
- THEN it reports nothing about it and exits 0
- CHECK: `npx vitest run tests/inherited-rules/validate.test.ts -t "a constraint that repeats a rule with the same text is no issue"`
- BASELINE: before this change no constraint was compared with a rule, so a repeat was valid; the check keeps it valid once rules are read

#### Scenario: A context's rule under a project rule's name
- GIVEN a project rule and a context's rule of the same name in another case
- WHEN `ivk validate` runs
- THEN it reports the name as used twice and exits 1
- CHECK: `npx vitest run tests/inherited-rules/validate.test.ts -t "a rule name in two rule sets is an error"`

### Criterion: The owner sees inherited rules by name
Serves: The owner sees inherited rules by name
The summary `ivk approve` prints, in full and in its short form, SHALL list each rule in scope by name under its rule set, without its text, and SHALL count none of those words towards the reading limit; a change that alters a rule set SHALL show that rule set's text like any intent.

#### Scenario: The names, not the text
- GIVEN a change touching a capability with two project rules and one platform rule in scope
- WHEN the approval summary and its short form are made
- THEN each lists the three rules by name under their rule sets and no word of their text
- CHECK: `npx vitest run tests/inherited-rules/shown.test.ts -t "the approval summary names the inherited rules without their text"`

#### Scenario: The reading limit
- GIVEN the same change with and without the rule sets
- WHEN the words the change asks the owner to read are counted
- THEN the count is the same
- CHECK: `npx vitest run tests/inherited-rules/shown.test.ts -t "inherited rules add no word to the reading limit"`
- BASELINE: before this change no rule was read, so none was counted; the check keeps the count once rules are

#### Scenario: Approving a rule shows its text
- GIVEN a change that adds a rule to the project rule set
- WHEN the approval summary is made
- THEN the rule's statement is shown in full, and the rule is not listed again as inherited
- CHECK: `npx vitest run tests/inherited-rules/shown.test.ts -t "a change that adds a rule shows its full text"`
- BASELINE: the summary shows the constraints of a new intent in full today; the check keeps it so for a rule set, and keeps it out of the inherited list

### Criterion: The agent is told the rules of its change
Serves: The agent is told the rules of its change
`ivk status <change>` SHALL name the rule sets in scope for the change, and `ivk show <change>` SHALL print each rule in scope in full under its rule set, and neither SHALL print a rule that is not in scope.

#### Scenario: status names the rule sets
- GIVEN a change touching a billing capability, with project rules, billing rules and shipping rules
- WHEN `ivk status <change>` runs
- THEN it names `rules` and `rules/billing` and not `rules/shipping`
- CHECK: `npx vitest run tests/inherited-rules/shown.test.ts -t "status names the rule sets in scope"`

#### Scenario: show prints the rules in full
- GIVEN the same change
- WHEN `ivk show <change>` runs
- THEN it prints the text of each project and billing rule and no shipping rule
- CHECK: `npx vitest run tests/inherited-rules/shown.test.ts -t "show prints the rules in scope in full and no other"`

### Criterion: Inherited checks run with the change
Serves: Inherited checks run with the change, A rule only adds
`ivk verify <change>` SHALL run the checks of every rule in scope beside the change's own, each distinct command once, a failing rule SHALL fail the run, and `fidelity.md` SHALL have a row for each rule with its rule set; `ivk verify` without a change SHALL run the checks of every rule set once.

#### Scenario: The rows of the fidelity report
- GIVEN a change with two rules in scope, one of them in a context
- WHEN `ivk verify <change>` passes
- THEN `fidelity.md` has the change's own rows as before and a row for each rule with its rule set and status
- CHECK: `npx vitest run tests/inherited-rules/verify.test.ts -t "fidelity has a row for each inherited rule with its rule set"`

#### Scenario: A failing rule
- GIVEN a change whose own checks pass and a rule in scope whose check fails
- WHEN `ivk verify <change>` and `ivk archive <change>` run
- THEN verify exits 1 naming the rule's check, and archive refuses
- CHECK: `npx vitest run tests/inherited-rules/verify.test.ts -t "a failing inherited check fails verify and refuses the archive"`

#### Scenario: A check shared by a rule and a capability
- GIVEN a rule whose check is also a check of the change's own spec
- WHEN `ivk verify <change>` runs
- THEN the command runs once
- CHECK: `npx vitest run tests/inherited-rules/verify.test.ts -t "a check shared with a rule runs once"`

#### Scenario: verify without a change
- GIVEN a project rule set and a context's rule set
- WHEN `ivk verify` runs
- THEN each rule set is listed with its state and its checks ran once
- CHECK: `npx vitest run tests/inherited-rules/verify.test.ts -t "verify without a change runs every rule set once"`

### Criterion: An unchecked rule is asked about once
Serves: An unchecked rule is judged once
At a risk whose acceptance is asked when a row is unchecked, the change that adds or alters a rule whose check is `none` SHALL ask for an acceptance, and a change that only inherits it SHALL list it in `fidelity.md` with its reason and ask nothing for it.

#### Scenario: The change that adds the rule
- GIVEN a high-risk change that adds a rule with `CHECK: none` and a reason
- WHEN it passes verify
- THEN `ivk status` names `ivk accept` as the owner's next step
- CHECK: `npx vitest run tests/inherited-rules/judged.test.ts -t "an unchecked rule asks for an acceptance in the change that adds it"`

#### Scenario: A change that inherits it
- GIVEN that rule archived, and a high-risk change whose own rows are all checked
- WHEN it passes verify
- THEN `fidelity.md` lists the rule as unchecked with its reason, no acceptance is asked and the change can be archived
- CHECK: `npx vitest run tests/inherited-rules/judged.test.ts -t "an inherited unchecked rule is listed and asks nothing"`

### Criterion: The documentation describes rules
Serves: The documentation describes rules
The README and the documentation pages SHALL describe the rule sets and where they live, what is in scope, what `approve`, `status`, `show` and `verify` show of them, and how a rule is added or changed.

#### Scenario: The pages
- GIVEN the README and the pages under `docs/`
- WHEN they are read
- THEN a page on rules covers each of those, the README names it, and the pages of `approve`, `status`, `show`, `verify` and `validate` describe what they show of rules
- CHECK: `npx vitest run tests/inherited-rules/docs.test.ts -t "the documentation describes rule sets, scope and what the commands show"`

### Criterion: A changed rule set is checked against the canonical intents
Serves: A changed rule set is checked against what it will govern
When a change creates or alters a rule set, `ivk validate`, `ivk verify <change>` and `ivk archive <change>` SHALL report, on the change's rule-set intent, each canonical intent the change does not hold itself (complete or as a delta), also of a capability the change names only by its spec, `capabilities:`, `place:` or a risk statement, that has a constraint with the name of a rule of that rule set, as the change leaves it and in scope for the capability, and other text; verify SHALL run no check and archive SHALL publish nothing.

#### Scenario: A new project rule that differs from a canonical constraint
- GIVEN a canonical capability with the constraint "No new runtime dependency", and a change that adds the project rule set with a rule of that name and other text and does not touch the capability
- WHEN `ivk validate`, `ivk verify <change>` and `ivk archive <change>` run
- THEN each reports the constraint as differing from the rule, names the capability and the rule set, and exits 1, and the archive publishes nothing
- CHECK: `npx vitest run tests/inherited-rules/reach.test.ts -t "a new rule that differs from an untouched canonical constraint is refused"`

#### Scenario: A capability the change touches only by its spec
- GIVEN a canonical capability with the constraint "No new runtime dependency", and a change that adds the project rule set with a rule of that name and other text and holds only a spec delta of that capability
- WHEN `ivk validate`, `ivk verify <change>` and `ivk archive <change>` run
- THEN each reports the constraint as differing from the rule, names the capability, and exits 1, and the archive publishes nothing
- CHECK: `npx vitest run tests/inherited-rules/reach.test.ts -t "a capability the change touches only by its spec is checked against the new rule"`

#### Scenario: A context's rule reaches only its context
- GIVEN canonical capabilities in the contexts `billing` and `shipping`, each with the constraint "Amounts in cents" in its own text, and a change that adds that rule with other text to `rules/billing`
- WHEN `ivk validate` runs
- THEN it reports the billing capability and not the shipping one
- CHECK: `npx vitest run tests/inherited-rules/reach.test.ts -t "an added context rule is checked against its own context's intents only"`

#### Scenario: A rule that repeats a canonical constraint
- GIVEN a canonical capability with a constraint, and a change that adds a project rule with the same name and the same text
- WHEN `ivk validate` and `ivk verify <change>` run
- THEN neither reports it
- CHECK: `npx vitest run tests/inherited-rules/reach.test.ts -t "a new rule that repeats an untouched canonical constraint is no issue"`
- BASELINE: before this change a new rule was compared with no canonical intent, so a repeat was valid; the check keeps it valid once it is

### Criterion: A rule name is checked against every other rule set
Serves: A rule name is used once across rule sets in the change that adds it
When a change creates or alters a rule set, `ivk validate`, `ivk verify <change>` and `ivk archive <change>` SHALL report a rule whose name, in any case, a rule of another rule set uses, as the change leaves those rule sets: the project rule set's names against every context's, and a context's against the project's and every other context's.

#### Scenario: A project rule under a context rule's name
- GIVEN a context's rule set with the rule "Amounts in cents", and a change that adds the project rule set with a rule "amounts in cents"
- WHEN `ivk validate`, `ivk verify <change>` and `ivk archive <change>` run
- THEN each reports the name as used twice on the change's rule-set intent and exits 1, and the archive publishes nothing
- CHECK: `npx vitest run tests/inherited-rules/reach.test.ts -t "a new project rule under a context rule's name is refused"`

#### Scenario: Two context rules under one name, one applying everywhere
- GIVEN the rule set `rules/platform` with the rule "Amounts in cents" that holds `Applies to: every context`, and a change that adds the rule "amounts in cents" to `rules/billing`
- WHEN `ivk validate` and `ivk verify <change>` run
- THEN each reports the name as used twice on the change's rule-set intent and exits 1
- CHECK: `npx vitest run tests/inherited-rules/reach.test.ts -t "a new context rule under another context rule's name is refused"`
- BASELINE: a context's rule name is already checked against every other rule set; the check keeps it so for a rule that applies to every context

## Constraint Checks

### Constraint: Without rule sets nothing changes
- BASELINE: before this change no command reads a rule set; the check keeps every output the same in a project without one
- CHECK: `npx vitest run tests/inherited-rules/unchanged.test.ts -t "a project without rule sets prints and writes the same"`

### Constraint: Decisions already made keep their state
- CHECK: `npx vitest run tests/inherited-rules/judged.test.ts -t "an added rule ends no decision and the archive runs its check"`

### Constraint: Nothing gets weaker
- CHECK: `npx vitest run tests/inherited-rules/protect.test.ts -t "the hook refuses an edit of a rule set"`
- CHECK: `npx vitest run tests/inherited-rules/protect.test.ts -t "the guard finds a rule set changed other than by an archive"`
- CHECK: `npx vitest run tests/inherited-rules/protect.test.ts -t "ledger check finds a rule set that differs from its ledger line"`

### Constraint: No new step for a person
- BASELINE: the commands and options are those of today; the check keeps the list unchanged
- CHECK: `npx vitest run tests/inherited-rules/unchanged.test.ts -t "no command, option or question is added"`

### Constraint: No new runtime dependency
- BASELINE: the runtime dependencies are `commander` and `yaml` before this change
- CHECK: `npx vitest run tests/inherited-rules/unchanged.test.ts -t "the runtime dependencies stay commander and yaml"`

## Assumptions

### Assumption: A rule set is named like a capability
The intent says where rule sets live but not how a change names one. A change names the project rule set `rules` and a context's `rules/<context>` under its `intents/` and `specs/`, so that a rule set is approved, merged, archived, recorded and protected by the paths a capability already has, and those names are reserved.

### Assumption: How a rule says it applies everywhere
The intent leaves open how a rule states it. It does so with the line `Applies to: every context` in its own text, so that the owner reads it when the rule is approved and changing it changes the rule.

### Assumption: A repeat with the same text is allowed
The intent forbids a constraint with an inherited name and different text, and leaves removing today's repeats to a later change. A repeat with the same text is therefore no issue, so that this repository's intents stay valid once a rule set exists.

### Assumption: Altering a rule set asks about its other unchecked rules
A change that alters one rule of a rule set touches the whole rule set, as a change touches a whole capability today, so an unchecked rule of that rule set is asked about in that change too. The intent's "in a change that only inherits it" does not cover such a change, and asking keeps the rule of today for capabilities.

### Assumption: Rules bind by the checked state, not by the change's hashes
The intent says a decision made does not end because a rule changed, and that the next verify run must pass the rule's checks before the archive. The change's hashes therefore hold no rule text; a changed rule set changes the checked state, so the archive cannot reuse an earlier run and runs the rule's checks.
