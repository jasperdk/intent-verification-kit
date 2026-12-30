# `ivk validate [path] [--risk <class>] [--json]`

Checks intents, specs and deltas against the rules above and the elements their risk
requires.

- Without `path`: every intent and spec under `ivk/intents/` and every open
  change, including each `delta.md` in a change's `intents/` or `specs/` folder. A
  `delta.md` anywhere else is ignored. `config.yaml` is checked too, every
  [key](../file-formats.md#config-keys) and the [zones](../workflow.md#zones-the-autonomy-boundary) under
  `force_high` and the [coverage rule](../workflow.md#coverage-no-work-without-an-intent), reported against `ivk/config.yaml`. A `default_risk` that is
  not a risk class stops the run there: only the config is reported, the summary ends
  `intent files not checked: fix default_risk first`, `--json` adds
  `"skipped": "default_risk"`, and `validate` exits `1`. The project's own
  [guidance](instructions.md#project-guidance) is checked too: each file in
  `ivk/templates/` and `ivk/instructions/` whose name the folder does
  not accept (`guidance-unknown-file`), and each `intent`, `delta` or `spec` template
  with a section or heading its parser cannot place (`template-unreadable`), reported
  against the file with `"risk": null`. Only a template's structure is checked, not
  its placeholder or empty content; `design` and `tasks` templates are accepted as
  written.
- With `path`: that file, or every `intent.md`, `spec.md`, change `delta.md` and change
  `change.yaml` under that folder.
- In a change, the intent and the spec are checked merged with the canonical files, at
  the change's effective risk. The spec is checked against the merged intent. Issues
  are reported against the change's file; issues of the merged file have no line and
  end `(in the merged intent)` or `(in the merged spec)`. A change that alters the
  intent but keeps the canonical spec has that spec checked against the changed
  intent, and its issues are reported against the change's intent file, with one
  exception, [the intent-only state](../intents-and-specs.md#the-intent-only-state): while the
  change has no spec file of its own for the capability (under `specs/<capability>/`),
  an outcome or a constraint its intent adds or modifies is not reported as unserved
  (`outcome-not-served`, `constraint-not-covered`), so an intent can be reviewed and
  approved alone. A change that
  keeps the canonical intent (a spec-only change, or a capability named only under
  `capabilities:`) has that intent checked at the same risk; for a capability with no
  file in the change, the issues go against `change.yaml`, and only when `change.yaml`
  is validated: project-wide, or a folder or path that holds it.
- A canonical intent is checked at its stored risk, or the project default.
- A canonical intent with `Success Criteria` or `Validation` is old-format: it is
  checked by the old rules and gets the warning `old-format`. One with `Outcomes` or
  `Out of Scope`, or with a `spec.md` beside it, is checked by the new rules, and so is
  that `spec.md`. One with neither is checked by the old rules, without the warning.
- `--risk` checks everything at the given class instead. It is a diagnostic; it does
  not change what `verify` or `archive` require.

Output is one line per issue, `path:line level code message`, each followed by an
indented line with its fix hint, then a summary. Exit `1` if there is any error;
warnings do not fail. `--json` prints
`{ "files": [{ "path", "risk", "issues" }], "errors", "warnings" }`; each issue is
`{ "level", "code", "message", "line"?, "hint" }`.

The hint is the agent's (`Next (agent): <fix>`) for a file the agent writes: a spec, or
an intent no one has approved yet. For an approved file of an open change it is the
owner's (`Next (owner): in the approved <path>, <fix>, then ivk approve <id>`),
for a canonical file the owner's through a new change, and for `ivk/config.yaml`
(the owner's settings: `force_high` zones, the risk policy and the loop budget) the owner's. The table
gives the fix of each code.

| Code | Level | Meaning | Hint (what to do next) |
|---|---|---|---|
| `missing-title` | error | No `# <Capability>` or `# Spec: <capability>` title | make the first line `# <Capability>` (an intent) or `# Spec: <capability>` (a spec) |
| `missing-element` | error | A required element is absent; a warning for a section the [risk policy](../workflow.md#the-risk-policy) requires beyond the defaults, in an approved or canonical intent | add the `##` element the message names, with content under it |
| `empty-element` | error | A required element has no content; a warning in the same case as `missing-element` | write content under the element the message names |
| `empty-item` | error | An outcome or constraint of an open change's intent, delta or rule set whose text is empty once comments are removed, or whose name is still a placeholder wholly in angle brackets, such as `<name>`; a warning in a canonical file | rename the outcome or constraint and write its text, or remove it; in a canonical file, through a change |
| `duplicate-element` | error | An element heading appears twice | merge the two headings of the element into one |
| `duplicate-item` | error | Two items of one kind share a name | rename one of the two items, or merge them into one |
| `unknown-heading` | warning | A `##` heading that is not one of the elements | rename the heading to one of the elements, or make it an item under one |
| `mislevelled-heading` | error | An item heading at the wrong level or place; in a delta, also any heading whose text would not be applied (an extra `#` title, or a heading outside every operation and item), any text under an operation that no item holds, and any text between the title and the first operation other than HTML comments | put the heading at its level and place (`###` for an item, `####` for a scenario), or remove text that no operation or item holds |
| `scenario-in-intent` | error | A scenario heading or a `GIVEN`/`WHEN`/`THEN` line in an intent | move the scenario and its `GIVEN`, `WHEN` and `THEN` lines to the spec in `specs/<capability>/spec.md` |
| `security-list-missing` | error | At risk `high`, an intent holds one of [the lists of a security promise](../intents-and-specs.md#a-security-promise) without the other; a warning in a canonical intent | write the list the message names as missing, one thing per list line, or delete the other list when the intent makes no security promise |
| `security-list-empty` | error | At risk `high`, a list of a security promise holds no text outside comments; a warning in a canonical intent | name at least one thing in the list, one per list line, or delete both lists when the intent makes no security promise |
| `security-list-not-a-list` | error | At risk `high`, a line in a list of a security promise is not a list item; a warning in a canonical intent | write the line as a list item (`- <one asset, file, path or limit>`), or remove it |
| `security-list-open` | error | At risk `high`, an item in a list of a security promise ends open: "etc.", "and so on" or "…"; a warning in a canonical intent | end the item without "etc.", "and so on" or "…": name each thing on a list line of its own, and put what the promise leaves out under `## What Is Not Protected` |
| `no-outcome` | error | The intent has no outcome (standard, high) | add an `### Outcome:` under `## Outcomes` |
| `no-outcome-or-constraint` | error | The intent has neither an outcome nor a constraint (low) | add an `### Outcome:` or a `### Constraint:` |
| `criterion-without-serves` | error | A criterion without a `Serves:` line | add a `Serves: <outcome>` line under the criterion, naming the outcome it serves |
| `unknown-serves` | error | A `Serves:` name that the intent lacks | name an outcome of the intent on the `Serves:` line, as the intent spells it |
| `serves-other-capability` | error | A `Serves:` part that is an item id of another capability (`<other>#O2`); it serves nothing, reported on the delta's or spec's `Serves:` line | name an item of the criterion's own capability, by its name, `O2` or `<capability>#O2` |
| `unknown-constraint` | error | A Constraint Checks item that the intent lacks | name a constraint of the intent, as the intent spells it, or remove the item |
| `outcome-not-served` | error | An outcome no criterion serves (standard, high); not an outcome an open change adds or modifies while it has no spec file of its own for the capability ([the intent-only state](../intents-and-specs.md#the-intent-only-state)) | add a criterion with `Serves: <outcome>` for the outcome the message names |
| `constraint-not-covered` | error | A constraint neither served nor listed | serve the constraint from a criterion, or list it under `## Constraint Checks` with a `CHECK:` line |
| `criterion-without-scenario` | error | A criterion without a scenario | add a `#### Scenario:` under the criterion |
| `scenario-not-testable` | error | A scenario without `WHEN` or `THEN` | give the scenario a `WHEN` line and a `THEN` line |
| `scenario-without-check` | error | A scenario without a `CHECK:` line | add a `- CHECK:` line with one command in backticks that runs the scenario's test |
| `constraint-without-check` | error | A Constraint Checks item without a `CHECK:` line | add a `- CHECK:` line with one command in backticks, or `none (<reason>)` |
| `check-malformed` | error | A `CHECK:` line that is neither one command in backticks nor `none (reason)` | write the line as `CHECK:` followed by one command in backticks, or `none (<reason>)` |
| `scenario-check-none` | error | `none` in a scenario | give the scenario a command in backticks: `none` is allowed only for a constraint |
| `baseline-without-reason` | error | A `BASELINE:` line with no reason (in a `delta.md` the line is the delta's) | write the reason after `BASELINE:` |
| `baseline-repeated` | error | A second `BASELINE:` line in one item (in a `delta.md` the line is the delta's) | keep one `BASELINE:` line in the item |
| `baseline-misplaced` | error | A `BASELINE:` line outside a scenario and a constraint check entry | move the `BASELINE:` line into a scenario or a constraint check entry, or remove it |
| `baseline-on-regression` | error | A `BASELINE:` line on an item that is otherwise the same as in the canonical spec, and not the canonical item's own line | remove the `BASELINE:` line: the item is as in the canonical spec, so it counts as a regression |
| `replay-malformed` | error | A `REPLAY:` line that is not `none (<reason>)` | write the line as `REPLAY: none (<reason>)`, or remove it |
| `replay-repeated` | error | A scenario or constraint check entry has more than one `REPLAY:` line | keep one `REPLAY:` line in the item |
| `replay-misplaced` | error | A `REPLAY:` line outside a scenario and a constraint check entry | move the `REPLAY:` line into a scenario or a constraint check entry, or remove it |
| `criterion-not-normative` | warning | A criterion says neither `SHALL` nor `MUST` | say SHALL or MUST in the criterion |
| `then-names-code` | warning | A scenario's `THEN` line names a source file or a code-shaped call instead of what can be observed | say in the `THEN` line what a person or another system can observe, without a file name or code |
| `intent-too-long` | warning | A change nobody has approved yet asks the owner to read more than 800 words; see [The length of an intent](../intents-and-specs.md#the-length-of-an-intent). Reported against its `change.yaml`, whichever of its intent files is validated | say each thing once, move how the change is built to `design.md`, or split the change; keep every decision the owner is making in the purpose, the outcomes and the constraints, and ask before cutting words the owner wrote |
| `outcome-not-observable` | warning | A [draft finding](#draft-findings): an outcome of a draft whose name and text hold no term in backticks, no number and no word for what a person or a system sees happen | say what a person or a test would see happen (a command, an output, a number), or answer the finding in the pull request; never quiet it by taking information out of the draft |
| `vague-word` | warning | A [draft finding](#draft-findings): an outcome or a constraint of a draft holds a word of the guided dialogue's [vague-word list](new.md#the-guided-dialogue) outside backticks; once per item, naming its words | say what someone would measure or see and how much is enough, or answer the finding in the pull request; never quiet it by taking information out of the draft |
| `outcome-after-merge` | warning | A [draft finding](#draft-findings): every sentence of an outcome of a draft names a result that shows only after the merge, by the guided dialogue's list (such as adoption or fewer tickets) | name a result a check or a person can see hold in the closing pull request, and leave what shows later to the verdict or a later change |
| `zone-path-not-high` | warning | A [draft finding](#draft-findings): a draft names, in backticks, a path in a [zone](../workflow.md#zones-the-autonomy-boundary) of `force_high`, and the change's effective risk is not `high` | set `risk: high` in the `change.yaml` of the draft, or say in the pull request why the change leaves the files of the zone alone |
| `spec-without-intent` | error | A spec, or a capability under `capabilities:`, with no intent in the change or under `ivk/intents`; a capability with no file in the change is reported against `change.yaml` | remove the spec; if the capability belongs to the change, stop and say so: its intent is added and approved by the owner |
| `delta-item-exists` | error | ADDED names an item the canonical file already has | use MODIFIED for an item the canonical file has, or give the new item another name |
| `delta-item-missing` | error | MODIFIED or REMOVED names an item the canonical file lacks | use ADDED for an item the canonical file lacks, or name it as the canonical file does |
| `delta-item-moved` | warning | `delta-item-exists` or `delta-item-missing` on an outcome or constraint an archive dated on or after the change's `created` added, altered or removed, or on a criterion of its spec delta that serves one; it names the item and the archived change. The change is corrected after that archive, so the default branch stays valid; an item moved before the change was created stays an error | correct the change to fit the canonical text an archive changed, then have the owner approve it again |
| `delta-removal-without-reason` | error | A REMOVED item has no reason | write a `Reason:` line under the removed item |
| `delta-unknown-operation` | error | A `##` heading in a delta that is not an operation | use one of the operations the message lists as the `##` heading |
| `delta-replace-not-allowed` | error | REPLACED names an element that is not a prose element | use REPLACED only for a prose element; change an item with MODIFIED |
| `delta-empty` | error | A delta with no operations, or an operation with nothing in it | add an operation with at least one item, or remove the empty operation |
| `delta-duplicate-operation` | error | An operation heading appears twice | merge the two headings of the operation into one |
| `delta-for-new-capability` | error | A delta for a capability with no canonical file: use the complete file | write the complete `intent.md` or `spec.md` instead of `delta.md`: the capability has no canonical file |
| `intent-and-delta` | error | A capability folder holds both a complete file and `delta.md` | keep either the complete file or `delta.md` in the capability folder, not both |
| `force-high-invalid` | error | `force_high` in `config.yaml` is not a list of path patterns, or an entry is not a valid pattern (empty, starts with `/`, holds a backslash, an empty segment or a `.` or `..` segment) | write `force_high` as a list of path patterns relative to the project, each without a leading `/`, a backslash, an empty segment or a `.` or `..` segment |
| `force-high-no-match` | warning | A pattern under `force_high` matches no file of the project. A zone may protect a path before it exists, so the step is the agent's and `validate` exits `0` | go on with the work, and name the zone in your report or pull request, so that the owner corrects the pattern if it is a typo; change nothing in `force_high`, and create no file only to make the zone match (a file the task needs there is created as usual). A zone this pull request emptied is a guard finding for the owner |
| `require-intent-invalid` | error | `require_intent` in `config.yaml` is not `true` or `false`, or `intent_exempt` is not a list of path patterns, or an entry is not a valid pattern | write `require_intent` as true or false, and `intent_exempt` as a list of path patterns relative to the project, each without a leading `/`, a backslash, an empty segment or a `.` or `..` segment |
| `owners-invalid` | error | `owners` in `config.yaml` is not a list, or an entry is not a GitHub login | write `owners` as a list of GitHub logins (letters, digits and single hyphens, at most 39 characters); the owner changes it, with the label owner-step |
| `owners-no-value` | warning | `owners` in `config.yaml` is a key with no value (`owners:` or `owners: ~`): it names no one, as an absent key does, so the guard counts the label `owner-step` without asking GitHub | list the owners' GitHub logins under `owners`, or remove the key (an empty list `[]` names no one on purpose); the owner changes it, with the label owner-step |
| `intent-exempt-no-match` | warning | A pattern under `intent_exempt` matches no file of the project | take the pattern out of `intent_exempt`, or correct it so that it matches a file of the project (a pattern that exempts more needs the owner's label owner-step) |
| `risk-policy-invalid` | error | A value under `risk:` in `config.yaml` that cannot be used, on its line: a class that is not `low`, `standard` or `high`, an unknown field, an `acceptance` that is not `never`, `when-unchecked` or `always`, a `request` that is not `required`, `request: required` where `owners` names nobody, or `sections` that is not a list of names; the default is used for it | give the `risk:` value the message names one the risk policy allows: a class low, standard or high, with `sections` a list of names and `acceptance` never, when-unchecked or always |
| `config-unknown-key` | warning; error under `on:` and `publish:` | A key of `config.yaml` that is not a [known key](../file-formats.md#config-keys), at the top level or under `verify:`, `loop:`, `on:` or `publish:`; names the nearest known key when one is within two edits. Under `on:` it is an error: an [event](../file-formats.md#event-commands) nobody fires. So it is under `publish:`: an owner step would [publish](../file-formats.md#publishing-owner-steps) by a route the project did not choose | rename the key to the known key the message names, or take it out |
| `config-invalid-value` | error | A value of a key in `config.yaml` that the command reading it refuses, with that command's message; for `harnesses`, a value that is not a list of names or a name the package has no adapter for | give the key a value the message allows |
| `config-not-read` | warning | A key of `config.yaml` that is designed but not read by this version | nothing now: this version reads no such key; take it out to silence the warning |
| `config-unknown-version` | warning | `version` in `config.yaml` is not `1` | set `version` to 1 |
| `guidance-unknown-file` | error | A file in `ivk/templates/` that is not `intent.md`, `delta.md`, `spec.md`, `design.md` or `tasks.md`, or in `ivk/instructions/` that is not `<artefact>.md`; also anything there that is not a file | rename the file to an artefact the folder accepts, or remove it |
| `template-unreadable` | error | A project template for `intent`, `delta` or `spec` with a section its parser does not know or a heading it cannot place; the message is the parser's | rename or move the heading the message names so the parser can place it, or remove it |
| `reserved-capability-name` | error | A capability path, in a change (`intents/`, `specs/` or `capabilities:`, reported against `change.yaml`) or under `ivk/intents`, has a segment named `intent.md`, `delta.md`, `spec.md` or `capability.yaml`, or is named `rules` or `rules/…` without being a [rule set](../rules.md) | rename the capability so that no segment is `intent.md`, `delta.md`, `spec.md` or `capability.yaml` |
| `old-format` | warning | A canonical intent in the [old format](../earlier-workflow.md#old-format-intents). It is named and not judged; the next change to it must supply a complete `intent.md` and `spec.md` | nothing now; the next change to the capability supplies a complete `intent.md` and `spec.md` |
| `delta-against-old-format` | error | A delta for a capability whose canonical intent is old-format | write a complete `intent.md` and `spec.md` instead of a delta: the canonical intent is old-format |
| `old-format-needs-complete-files` | error | A change touches an old-format capability without a complete `intent.md` and `spec.md` | supply a complete `intent.md` and `spec.md` for the capability |
| `wrong-format-for-flow` | error | An old-format intent in a change, or a canonical spec beside an old-format intent | write the intent in the intent-driven format, with a spec beside it |
| `earlier-workflow` | error | An open change of the [earlier workflow](../earlier-workflow.md), which is removed: `flow` in its `change.yaml` is missing or `1`. Reported once, against its `change.yaml`; none of its other files is checked | keep what is needed of the text, remove the folder of the change, and start an intent-driven change with ivk new |
| `change-empty` | error | A change with no intent, no spec, no capability under `capabilities:` and no risk statement: it changes nothing, so there is nothing to approve | write its intent: ivk instructions intent says how, under intents/<capability>/intent.md of the change |
| `no-change-yaml` | error | A folder under `ivk/changes/` with intents or specs and no `change.yaml` | start the change with ivk new, or remove the folder |
| `context-file-unreadable` | error | A folder under `ivk/contexts/` whose name is not a context name, or that has no readable `context.md` ([contexts](../contexts.md)) | give the folder a valid context name and a context.md, through a change: its contexts/<context>/context.md |
| `context-file-invalid` | error | A context file, under `ivk/contexts/` or a change's `contexts/`, without `## Purpose`, `## Language` or `## Paths`, with one of them empty, a Language line that is not `- **<term>:** <meaning>`, or a Paths line that is not one valid pattern in backticks | write the section or line as the message says; a context file in ivk/contexts changes through a change |
| `context-path-claimed` | error | Two contexts list the same path pattern, or a pattern of one covers a pattern of the other (as zones are matched); reported against the later context's file | give the path to one context, through a change that alters a context file |
| `capability-twice` | error | A capability name in two places: two contexts, or a context and `ivk/intents`. Reported against the context file of the last place | keep the capability in one place: a change whose place: names it moves it |
| `place-unknown-context` | error | An entry of `place:` in a `change.yaml` names a context that neither the project nor the change's `contexts/` has | name a context the project has, or add its context file under the change's contexts/ |
| `rule-set-section` | error | A [rule set](../rules.md)'s intent with a section other than `## Intent` and `## Constraints`, or its spec with one other than `## Constraint Checks` | keep a rule set to "## Intent" and "## Constraints" in its intent and "## Constraint Checks" in its spec; move anything else into a capability |
| `rule-set-empty` | error | A rule set's intent with no `### Constraint:` | give the rule set at least one "### Constraint: <name>" under "## Constraints", through a change |
| `rule-name-twice` | error | A rule name in two rule sets, compared case-insensitively; reported against the context's rule set, or against the rule set a change creates or alters | give the rule a name no other rule set uses, through a change; a rule never stands in for another |
| `rule-applies-project` | warning | `Applies to: every context` in the project rule set, where every rule applies everywhere | take the line "Applies to: every context" out of the project rule set, through a change: every project rule applies everywhere |
| `rule-set-unknown-context` | error | A change's `intents/rules/<context>/` of a context neither the project nor the change has | name a context the project has, or add its context file under the change's contexts/ |
| `inherited-constraint-differs` | error | A constraint of an intent, canonical or in a change, with the name of a rule in scope and other text. The same text in other line breaks is no issue. Also reported on a rule set a change creates or alters, for each canonical intent the change keeps (does not hold itself) that the rule set will govern and that has such a constraint | leave the constraint out of the intent (the rule is inherited), or repeat the rule's text exactly |
| `place-rule-set` | error | `place:` names a rule set, which lives at its own folder and does not move | take the rule set out of place: a rule set lives at its own folder and does not move |
| `place-unknown-capability` | error | An entry of `place:` names a capability that is neither canonical nor under the change's `intents/` | name a canonical capability or one under the change's intents/, or take the entry out |
| `decision-invalid` | error | A `### Decision:` of an open change's `design.md` without `Applies to:`, `Chosen:`, `Reason:`, `Rejected:` or a `- CHECK:` line, with `Applies to:` neither `project` nor `context <name>`, or a malformed `CHECK:` ([decisions](../decisions.md)) | write the decision with "Applies to:", "Chosen:", "Reason:", "Rejected:" and at least one "- CHECK:" line (ivk instructions design) |
| `decision-unknown-context` | error | A decision applies to a context that neither the project nor the change's `contexts/` has | name a context the project has, or add its context file under the change's contexts/ |
| `decision-twice` | error | Two decisions of a design, or a decision and any decision record, share a name (case-insensitively) or a slug | give the decision a name no other decision of the design and no published record has |
| `decision-not-current` | error | `Supersedes:` of a decision, or a name under `decisions:` in `change.yaml`, names no current decision record | name a current decision (ivk decisions), or take the name out |
| `decision-unnamed` | error | A decision supersedes a current decision that `decisions.supersede` of the change's `change.yaml` does not name; reported against `design.md` | name the decision under decisions: supersede: in change.yaml; the owner approves the change again |
| `decision-named-unused` | error | `decisions.supersede` of `change.yaml` names a decision that no decision of the change's `design.md` supersedes | add "Supersedes: <name>" to the decision that replaces it, or move the name under decisions: remove: |
| `decision-unknown-rule` | error | `Rule:` of a decision names no rule of a rule set the change adds or alters, nor of a canonical rule set | name a rule of a rule set the change adds or alters, or of a canonical rule set, or take the Rule: line out |
| `risk-statement-invalid` | error | `risk_statements` in a `change.yaml` is not a list of entries with `capability`, `from`, `to` (`low`, `standard` or `high`) and a `reason` that is not empty, or names a capability twice (reported against `change.yaml`) | write each risk statement with capability, from, to and a reason, one per capability |
| `risk-statement-raises` | error | A risk statement's `to` is above its `from`: a statement only lowers a stored risk or keeps it | set to no higher than from, or take the statement out |
| `risk-statement-moved` | warning | A risk statement's `from` is no longer the capability's stored risk: another archive moved it. The intent gate stays closed until the owner approves again | nothing for the agent: the owner approves the change again, or the statement is corrected before an approval |
| `risk-statement-unknown` | warning | A risk statement names a capability with no canonical intent; `archive` refuses it | name a capability that has a canonical intent, or take the statement out |
| `policy-record-invalid` | error | `policy:` in a `change.yaml` is not what `ivk verify` writes: a list of records with exactly `step` (`intent` or `accept`), `key` (`risk.<class>.intent` or `risk.<class>.acceptance`), `value` and `commit` (a full commit hash or `null`), at most one per step (reported against `change.yaml`) | run ivk verify on the change again; never write policy: by hand |
| `approver-record-invalid` | error | `approver:` in a `change.yaml` is not what the review-approval job writes: a list of records with exactly `step`, `answer`, `login`, `account_id`, `digest`, `review` (`id`, `url`, `commit`), `at` and `reason`, at most one per step and none for a step that has a `policy:` record, on its line | take the hand-written approver: out of change.yaml; only the review-approval job writes it, on the default branch |
| `approver-without-names` | error | `risk.<class>.intent: approver` or `risk.<class>.accept_by: approver` in `config.yaml`, on the setting's line, while the config does not name both `owners` and `approvers`: the step stays a person's | the owner names `owners` and `approvers` in ivk/config.yaml, or sets the step back to person; until then a person takes the step |
| `approver-is-owner` | error | A login is named under both `owners` and `approvers`, on its line: its reviews count as no approver's | the owner names under `approvers` only the app account of the approver, never a login that is under `owners` |
| `approvers-invalid` | error | `approvers` in `config.yaml` is not a list of GitHub logins, with or without the ending `[bot]` | write `approvers` as a list of GitHub logins, with or without the ending [bot]; the owner changes it, with the label owner-step |
| `request-invalid` | error | `request:` in a `change.yaml` is not an issue number (a whole number above zero), on its line ([only work an owner asked for](../workflow.md#only-work-an-owner-asked-for)) | give request: the number of an issue of the project's repository, or take the key out |
| `change-folder-link` | error | An entry under `ivk/changes/`, other than `archive`, is a link, wherever it leads: a change folder is a plain folder, and no command reads a link as a change (reported against the link, `ivk/changes/<id>`; nothing behind it is validated) | put the folder itself there: remove the link and move the change's folder to that place |
| `request-twice` | error | Two changes, open or archived, name the same `request:`: a request serves one change (reported against the open change's `change.yaml`) | name another request, or take request: out and say in the issue that the change waits for a person |
| `red-unknown` | error | `red:` in a `change.yaml` holds a value other than `required` (reported against `change.yaml`) | set `red:` to `required`, or leave the key out |
| `hook-missing` | warning | An Intent Verification Kit hook the project installed is missing (on the file it lives in); only the hooks of the harnesses chosen in `harnesses` count | run `ivk hooks install` |
| `hook-out-of-date` | warning | An installed Intent Verification Kit hook is out of date | run `ivk hooks install` |
| `readme-missing` | warning | There is no `ivk/README.md`, the [project README](../file-formats.md#the-project-readme) | run `ivk init` and commit the project README it writes |
| `readme-stale` | warning | `ivk/README.md` is not what this version writes from the canonical files, or was not written by ivk (it has no format line) | run `ivk init` and commit the project README; move a README of your own elsewhere first |
| `readme-format-old` | warning | `ivk/README.md` is in an older format than this version writes: a change to its format, or an upgrade of `ivk`, was merged | run `ivk init` and commit the project README |
| `hooks-disabled` | warning | The hooks are turned off by `disableAllHooks` | take `disableAllHooks` out of the settings file, so the hooks run again |
| `machine-hooks-no-package` | warning | `ivk/config.yaml` names a harness under `machine_hooks`, but `package.json` does not list `ivk`, so nothing holds the machine's `ivk` to the project's version (reported against `ivk/config.yaml`) | add ivk to the project's packages (devDependencies), so the machine's ivk hands each call to the project's version |

## Draft findings

Before a reviewer reads a drafted intent, `validate` names its mechanical faults: four
warnings, found by fixed rules and word lists in the tool, from the files of the checkout
alone. No model is asked and nothing is fetched.

What each rule reads:

- **`outcome-not-observable`** reads an outcome's name and text. It names something observable when it holds a term in backticks, a number, or a word for what a person or a system sees happen: print, list, refuse, exit, show, send, report, write, warn, fail, pass, return, display, record, say, tell, ask, answer, reject, accept, create, delete, remove, receive, see, read, log, stop, start, open, close, block, allow, deny, appear, output, render, emit, save, store, respond, reply, notify, name or contain, in any of its forms.
- **`vague-word`** reads the name and text of an outcome or a constraint, without its terms in backticks, against the vague-word list of [the guided dialogue](new.md#the-guided-dialogue) (fast, easy, better, robust, some, several and the rest). One warning per item names every such word.
- **`outcome-after-merge`** reads an outcome's text, sentence by sentence, against the dialogue's list of results that show only once the work is in use (adoption, fewer, tickets, incidents, satisfaction, over time and the rest). It is reported when every sentence holds one; a sentence that names something a check can see is enough not to be.
- **`zone-path-not-high`** reads every term in backticks of the draft's file. It is reported when the term is a path a `force_high` pattern matches and the change's effective risk (or the class `--risk` names) is not `high`: the [guard](guard.md) asks a change at `high` risk of a pull request that touches the zone. The file need not exist.

What holds for all four:

- **Only drafts are checked:** the `intent.md` and `delta.md` files of an open change for
  which no approval of the intent is recorded. An intent with a recorded approval, also once
  its gate has closed again, is the owner's to change and gets no draft finding, and neither
  does a canonical intent. Of a delta only the outcomes and constraints it adds or modifies
  are read; an item that is still empty gets `empty-item` alone.
- **A finding is a warning, never a gate.** It is reported against the draft's file with the
  line of the item, and its hint is the agent's step. It changes no exit code of `validate`,
  `approve`, `gate`, `verify`, `loop`, `archive`, `guard` or the hook, and no next step that
  `status` names. No option turns it into an error: a fixed word list is wrong at times, and
  a finding that blocked would push a drafter to write around it instead of saying what they
  mean.
- **What to do with one:** fix it, or answer it in the pull request that asks for review.
  Never quiet a finding by taking information out of the draft.
- **What the check cannot judge.** A draft with no finding is not a reviewed draft: no fixed rule tells whether a promise can be kept (as the packing step in #702 could not), whether two changes really conflict, or whether an outcome can be evaded. A check that finds nothing may also mean only that the text was worded around its rules.
  Specs, designs and task lists are not checked for these faults (`then-names-code` reads a
  scenario's `THEN` line), and what a term the draft leaves undefined means is not judged
  either.

[`ivk status <change>`](status.md#changes-in-flight) lists the other open changes that
share a capability or a zone with the draft.
