import { elicitSteps, PLACEMENT_QUESTION } from './guide.js';
import { NOT_PROTECTED, OPEN_ENDINGS, PROTECTED, SECURITY_LISTS } from './intent/security-lists.js';
import { DONE_ANSWER, PROBE, vagueProbe } from './probes.js';
import { INTENT_WORD_LIMIT } from './intent/intent-file.js';
import { README_PATH } from './readme/render.js';
import type { Risk } from './intent/types.js';
import { renderFidelity } from './verify/report.js';

/*
 * The files `ivk new` writes. Guidance sits in HTML comments, which `validate`
 * treats as empty, so an unfilled template fails until someone writes the content.
 * Example headings inside a comment are fenced: the parsers skip fenced lines but not
 * comments, and an unfenced example would count as a real heading.
 */

/** The rule on an intent's length, the same for an intent and a delta. */
const LENGTH_RULE =
  `Keep what the owner has to read to ${INTENT_WORD_LIMIT} words for the whole change: what it adds or alters in ` +
  'the purpose, the outcomes, the constraints and any section the project requires, names included. ' +
  '"ivk validate" warns above that (intent-too-long): act on the warning before the owner is asked to ' +
  'approve. Say each thing once, move how the change is built to design.md, or split the change. Never move a ' +
  'decision the owner is making out of those parts, and never cut the words of a person without asking.';

/**
 * The rule on what to run before review, the same for an intent, a delta and the guided
 * dialogue (draft-checks).
 */
const BEFORE_REVIEW_RULE =
  'Before you ask for review, run "ivk validate" and "ivk status <change>". "ivk validate" names the draft ' +
  'findings as warnings (outcome-not-observable, vague-word, outcome-after-merge, zone-path-not-high): fix each ' +
  'draft finding or answer it in the pull request, and never quiet one by taking information out of the draft. ' +
  '"ivk status <change>" lists the changes in flight, the other open changes that share a capability or a zone: ' +
  'name each change in flight in the pull request, with how the draft fits beside it. A draft with no finding is ' +
  'not a reviewed draft: no fixed rule tells whether a promise can be kept, whether two changes really conflict, ' +
  'or whether an outcome can be evaded.';

/** The rule on risk statements, the same for an intent and a delta (stored-risk). */
const RISK_STATEMENT_RULE =
  'When a high-risk change only rewords a capability stored at a lower risk, propose a risk statement in ' +
  'change.yaml that keeps that risk, so the change does not raise it for good: "risk_statements:", a list of ' +
  'entries with "capability", "from" (the risk stored now), "to" (no higher than "from") and a "reason". The ' +
  "owner's approval covers it; the owner may also lower a risk this way.";

/** The rule on the two lists of a security promise (security-promise-lists). */
const SECURITY_PROMISE_RULE =
  `"## ${PROTECTED}" and "## ${NOT_PROTECTED}" are optional, and hold list lines only. Writing either one marks the ` +
  'intent as making a security promise. At risk high "ivk validate" then requires both and checks their form, not ' +
  `their content: list lines only, at least one, none ending open (${OPEN_ENDINGS}). One list without the other is ` +
  'security-list-missing, a list without a line security-list-empty, a line that is no list item ' +
  'security-list-not-a-list and an item that ends open security-list-open: errors in an open change, warnings in a ' +
  'canonical intent. Whether a line names a real asset is not checked. Below high the two lists are accepted and not ' +
  'checked, and an intent with neither gets no issue at any risk. At high "ivk new" writes both headings into the ' +
  'template: fill in both when the change promises that something is protected, and delete both when it does not.';

/** A YAML double-quoted scalar: JSON strings are valid YAML, so no value can add a key. */
const quote = (value: string) => JSON.stringify(value);

/** `change.yaml` of a `flow: 2` change. Every value is quoted, so an ID such as `123` stays a string. */
export function changeYaml(o: {
  id: string;
  risk: Risk;
  implementer: string;
  created: string;
  corrects?: string[];
  /** The round budget of the change's loop; no `loop:` key without it. */
  maxRounds?: number;
}): string {
  return [
    `id: ${quote(o.id)}`,
    `risk: ${quote(o.risk)}`,
    'flow: 2',
    ...(o.maxRounds === undefined ? [] : ['loop:', `  max_rounds: ${o.maxRounds}`]),
    // Binds the change to red before green; covered by the intent approval.
    'red: required',
    `implementer: ${quote(o.implementer)}`,
    `created: ${quote(o.created)}`,
    ...(o.corrects && o.corrects.length > 0 ? [`corrects: [${o.corrects.map(quote).join(', ')}]`] : []),
    'approvals: []',
    '',
  ].join('\n');
}

/** What every comment under a heading of a security promise starts with: the author decides once, for both lists. */
const BOTH_OR_NEITHER =
  'Fill in both lists when the change promises that something is protected, and delete\nboth headings when it does not.';

/** The comment under each of the two headings of a security promise, in the order of `SECURITY_LISTS`. */
const LIST_COMMENTS = [
  `${BOTH_OR_NEITHER} Here: what the promise covers, by name, one\nasset, file or path per list line ("- <name>"). No line ends open:\n${OPEN_ENDINGS}.`,
  `${BOTH_OR_NEITHER} Here: the limits of the promise, one per\nlist line ("- <limit>"): what a reader might take as protected and is not.`,
];

/** The two headings of a security promise, each with its comment; `prefix` is `REPLACED ` in a delta. */
const securityListBlocks = (prefix = '') => SECURITY_LISTS.map((name, i) => `## ${prefix}${name}\n\n<!--\n${LIST_COMMENTS[i]}\n-->\n`);

/**
 * The intent template; `sections` are the project sections the risk policy requires at
 * the change's class, added as empty headings after Ethical Considerations. With `lists`,
 * as `new` writes it at risk high, it holds the two headings of a security promise after
 * Constraints (security-promise-lists).
 */
export function intentTemplate(capability: string, sections: readonly string[] = [], lists = false): string {
  const extra = sections.map(projectSectionBlock).join('');
  const promise = lists ? securityListBlocks().map((block) => `${block}\n`).join('') : '';
  return `# ${capability}

## Intent

<!--
Why this capability exists: the problem it solves, for whom, and what success looks
like for the people it serves. A few sentences; no implementation detail.
-->

## Domain Context

<!--
The terms a reader needs, in the project's own language, one per line, for example:
- **Term:** what it means here.
-->

## Outcomes

### Outcome: <name>

<!--
Rename the outcome above, then say in one or two sentences what is true for a person
or a system once the work is done. Add one "### Outcome: <name>" per outcome. An
outcome has no scenarios: the agent derives those, with their checks, in the spec.
-->

## Constraints

<!--
Limits the solution must respect, if any: dependencies, platforms, data, performance.
Shape:

\`\`\`markdown
### Constraint: <name>
<what must hold>
\`\`\`
-->

${promise}## Out of Scope

<!--
What this deliberately does not do. Required at risk high.
-->

## Ethical Considerations

<!--
Who is affected, what harm could arise, and whether this should exist at all.
Required at risk high.
-->
${extra}`;
}

/**
 * The template of a rule set's intent (inherited-rules): its title, `## Intent` and
 * `## Constraints` with one rule to fill, and no other section, so that once filled in it
 * passes `validate` with no `rule-set-section` error. `name` is `rules` or `rules/<context>`.
 */
export function ruleSetTemplate(name: string): string {
  return `# ${name}

## Intent

<!--
Why these rules exist: what they protect, for the whole project or for this context, and
for whom. A few sentences; no implementation detail.
-->

## Constraints

### Constraint: <name>

<!--
Rename the rule above, then say what must hold for every capability the rule set is in
scope for. Add one "### Constraint: <name>" per rule. A rule set holds rules only: no
outcomes and no other section.
-->
`;
}

/** The empty heading of a project section the risk policy requires, as `new` writes it. */
function projectSectionBlock(name: string): string {
  return `\n## ${name}\n\n<!--\nRequired by this project's risk policy (risk: in ivk/config.yaml).\n-->\n`;
}

/**
 * A project's own intent template with each project section it lacks (no `##` heading
 * of that name, matched case-insensitively) added at the end as an empty heading.
 */
export function withSections(template: string, sections: readonly string[]): string {
  const key = (text: string) => text.replace(/\s+/g, ' ').trim().toLowerCase();
  const headings = new Set([...template.matchAll(/^##[ \t]+(.*?)[ \t]*#*[ \t]*$/gm)].map((m) => key(m[1])));
  const missing = sections.filter((name) => !headings.has(key(name)));
  if (missing.length === 0) return template;
  return `${template.endsWith('\n') ? template : `${template}\n`}${missing.map(projectSectionBlock).join('')}`;
}

/**
 * The delta template. With `lists`, as `new` writes it at risk high, it ends with the two
 * headings of a security promise as REPLACED operations, each empty until it is filled
 * in or deleted (security-promise-lists).
 */
export function deltaTemplate(capability: string, lists = false): string {
  const promise = lists ? securityListBlocks('REPLACED ').map((block) => `\n${block}`).join('') : '';
  return `# Delta: ${capability}

<!--
A delta names only what changes in the canonical intent of "${capability}". Keep the
operations you need, uncommented, and delete the rest. Each operation heading may
appear once and must not be empty. Names match the canonical items case-insensitively.

\`\`\`markdown
## ADDED Outcomes

### Outcome: <a name the capability does not have yet>
<one or two sentences: what is true once the work is done>

## MODIFIED Outcomes

### Outcome: <an existing name>
<the whole outcome as it should now read>

## REMOVED Outcomes

### Outcome: <an existing name>
<why it is removed>

## ADDED Constraints

### Constraint: <a new name>
<what must hold>

## MODIFIED Constraints

### Constraint: <an existing name>
<the whole constraint as it should now read>

## REMOVED Constraints

### Constraint: <an existing name>
<why it is removed>

## REPLACED Out of Scope

<the whole element as it should now read; REPLACED also works for Intent,
Domain Context and Ethical Considerations>
\`\`\`
-->
${promise}`;
}

export function specTemplate(capability: string): string {
  return `# Spec: ${capability}

## Criteria

<!--
One criterion per behaviour that serves the intent. "Serves:" names one or more
outcomes or constraints of the intent, separated by commas (a name that holds a comma
is written as the intent writes it). Every scenario has at
least one CHECK line: one shell command in backticks, run from the project root;
exit code 0 means it passed. Shape:

\`\`\`markdown
### Criterion: <name>
Serves: <outcome or constraint>
The system SHALL ...

#### Scenario: <name>
- GIVEN ...
- WHEN ...
- THEN ...
- CHECK: \`<command>\`
\`\`\`
-->

## Constraint Checks

<!--
Every constraint of the intent that no criterion serves, with its checks. A
constraint no command can check says why. Shape:

\`\`\`markdown
### Constraint: <name>
- CHECK: \`<command>\`
- CHECK: none (<reason>)
\`\`\`
-->

## Assumptions

<!--
Decisions you made where the intent is silent, using its purpose to decide. Shape:

\`\`\`markdown
### Assumption: <name>
<what you assumed and why>
\`\`\`
-->
`;
}

export function designTemplate(id: string): string {
  return `# Design: ${id}

<!--
Optional: write this file when the change touches several modules, adds an
interface, a file format or an exit code, or carries decisions a reader would
otherwise have to guess, and at high risk unless the change is trivial. It says how
the change will meet its intents: the approach, the modules and files it touches, the
interfaces between them, and what is out of scope. Not approved: write it once the
intent is approved, and edit it as the work teaches you.
-->
`;
}

export function tasksTemplate(id: string): string {
  return `# Tasks: ${id}

<!--
Optional: write this file only to split the change across several pull requests or
across workers that run in parallel. Numbered tasks, each small enough for one pull
request, saying which files it owns and which tests prove it. Not approved. Progress
goes in progress.md, one line per task done: "- <n>. <task title>". Shape:

\`\`\`markdown
## 1. <task title>

- <files>
- Tests: <what is tested>
\`\`\`
-->
`;
}

/*
 * What `ivk instructions <artefact>` prints. It sits next to the templates so
 * the guidance and the files `new` writes cannot drift apart.
 */

export const ARTEFACTS = ['intent', 'delta', 'spec', 'design', 'tasks', 'fidelity', 'loop', 'elicit'] as const;
export type Artefact = (typeof ARTEFACTS)[number];

export interface Instructions {
  artefact: Artefact;
  purpose: string;
  contains: string[];
  rules: string[];
  template: string;
}

export function isArtefact(value: string): value is Artefact {
  return (ARTEFACTS as readonly string[]).includes(value);
}

const GUIDANCE: Record<Artefact, Omit<Instructions, 'artefact' | 'template'>> = {
  intent: {
    purpose:
      'An intent file says what a person asked for: what must be true once the work is done. A ' +
      'person approves it once, by hash, and the agent derives the spec from it. It lives at ' +
      'ivk/changes/<id>/intents/<capability>/intent.md for a capability that has no ' +
      'canonical intent yet, or whose canonical intent is in the old format.',
    contains: [
      'Intent: why the capability exists, the problem, and what success looks like for the people it serves.',
      'Domain Context: the terms and entities, in the project\'s own language.',
      'Outcomes: one "### Outcome: <name>" per outcome, one or two sentences about what is true for a ' +
        'person or a system once the work is done.',
      'Constraints: one "### Constraint: <name>" per limit the solution must respect.',
      'Out of Scope: what this deliberately does not do, as prose.',
      'Ethical Considerations: who is affected, what harm could arise, and whether this should exist.',
      `${PROTECTED}: optional, for an intent that makes a security promise: the assets, files and paths the promise ` +
        'covers, by name, one per list line.',
      `${NOT_PROTECTED}: optional, and written together with it: the limits of the promise, one per list line.`,
    ],
    rules: [
      'Required by risk class: low needs Intent and at least one outcome or one constraint; standard ' +
        'adds Domain Context and at least one outcome; high needs all six, with Out of Scope and ' +
        'Ethical Considerations not empty.',
      'An outcome has no scenarios. A "#### Scenario:" heading or a GIVEN, WHEN or THEN line in an ' +
        'intent is the error scenario-in-intent: scenarios belong in the spec.',
      'An element that holds only an HTML comment counts as empty.',
      SECURITY_PROMISE_RULE,
      'Names of outcomes and constraints are unique, compared case-insensitively.',
      'Approving the intent covers change.yaml and everything under the change\'s intents/: any edit ' +
        'afterwards closes the intent gate.',
      'Run "ivk validate" until it reports no errors.',
      LENGTH_RULE,
      BEFORE_REVIEW_RULE,
      RISK_STATEMENT_RULE,
      'An outcome must be checkable in the closing pull request, the one that completes the build: a ' +
        'check or a person can see it hold before the merge. What only shows once the work is merged or in ' +
        'use, such as adoption or fewer incidents, belongs to the verdict or to a later change.',
      'When a person starts the change through you, lead them through its intent as ' +
        '"ivk instructions elicit" says, and write it from their answers.',
      'Where risk.<class>.intent is policy in ivk/config.yaml, nobody approves the intent: write it from the request ' +
        'you were given, quote the request in the Intent, and mark each element you added beyond it as *My call*, so a ' +
        'person reading it later can tell the request from your choices.',
    ],
  },
  delta: {
    purpose:
      'A delta names only what a change alters in a capability whose canonical intent is in the ' +
      'intent-driven format. It lives at ivk/changes/<id>/intents/<capability>/delta.md, ' +
      'instead of an intent.md, and is applied to the canonical intent when the change is archived. ' +
      'A spec delta works the same way at ivk/changes/<id>/specs/<capability>/delta.md.',
    contains: [
      'A title "# Delta: <capability>" ("# Spec delta: <capability>" for a spec delta).',
      'One section per operation that is needed, holding the items it applies to.',
      'For an added or modified item, the whole item as it should read.',
      'For a removed item, the reason it is removed.',
    ],
    rules: [
      'Intent operations: ADDED Outcomes, MODIFIED Outcomes, REMOVED Outcomes, ADDED Constraints, ' +
        'MODIFIED Constraints, REMOVED Constraints, and REPLACED <element> for Intent, Domain Context, ' +
        `Out of Scope, Ethical Considerations, ${PROTECTED} or ${NOT_PROTECTED}. Any other operation heading is delta-unknown-operation; ` +
        'REPLACED of an element with items is delta-replace-not-allowed.',
      `A security promise is written in a delta as "## REPLACED ${PROTECTED}" and "## REPLACED ${NOT_PROTECTED}", each ` +
        'holding the whole list: REPLACED adds the element where the canonical intent has none, and "ivk validate" judges ' +
        'the merged intent by the rule "ivk instructions intent" gives. At risk high "ivk new" writes both headings ' +
        'into delta.md: fill in both when the change promises that something is protected, and delete both when it does not.',
      'Spec operations: ADDED, MODIFIED and REMOVED Criteria, Constraint Checks and Assumptions. A ' +
        'modified criterion is written whole, with its Serves: line and all its scenarios and checks.',
      'ADDED needs a name the canonical file does not have (delta-item-exists); MODIFIED and REMOVED ' +
        'need one it has (delta-item-missing). Names match case-insensitively.',
      'A removal must give its reason (delta-removal-without-reason).',
      'Each operation heading appears once (delta-duplicate-operation); an empty operation, or a delta ' +
        'with no operation, is delta-empty.',
      'A capability without a canonical intent takes an intent.md, not a delta ' +
        '(delta-for-new-capability), and so does one whose canonical intent is in the old format ' +
        '(delta-against-old-format): write a complete intent.md and spec.md. A capability folder ' +
        'holds a complete file or delta.md, never both (intent-and-delta).',
      'Run "ivk validate": it checks the delta and the merged file at the higher of the ' +
        "change's risk and the capability's stored risk.",
      LENGTH_RULE,
      BEFORE_REVIEW_RULE,
      RISK_STATEMENT_RULE,
    ],
  },
  spec: {
    purpose:
      'A spec says how the agent will show that an approved intent is met: criteria that serve its ' +
      'outcomes and constraints, scenarios, and the commands that check them. The agent writes it ' +
      'after the intent is approved; it is not approved itself. It lives at ' +
      'ivk/changes/<id>/specs/<capability>/spec.md, and "ivk verify" runs its checks.',
    contains: [
      'A title "# Spec: <capability>".',
      'Criteria: one "### Criterion: <name>" per behaviour, saying SHALL or MUST, with a ' +
        '"Serves: <name>, <name>" line naming outcomes or constraints of the intent.',
      'Under each criterion, at least one "#### Scenario: <name>" with GIVEN, WHEN and THEN lines and ' +
        'one or more "- CHECK: `<command>`" lines.',
      'Constraint Checks: one "### Constraint: <name>" for every constraint no criterion serves, with ' +
        'its CHECK lines.',
      'Assumptions: one "### Assumption: <name>" per decision made where the intent is silent, with ' +
        'the reason, decided from the intent\'s purpose rather than guessed.',
    ],
    rules: [
      'Every Serves: name exists in the intent (unknown-serves); at risk standard and high every ' +
        'outcome is served by at least one criterion (outcome-not-served).',
      'Every criterion has a scenario, and every scenario has a CHECK line (scenario-without-check).',
      'A CHECK: holds one shell command in backticks, run from the project root; exit code 0 means ' +
        'it passed. Anything else is check-malformed.',
      'Under Constraint Checks, a constraint no command can check says so: "- CHECK: none (<reason>)". ' +
        'A scenario may not use "none" (scenario-check-none). The reason is shown to the person asked to accept ' +
        'the change: at risk high a row left unchecked is what an acceptance is asked about.',
      'Every constraint of the intent is served by a criterion or listed under Constraint Checks ' +
        '(constraint-not-covered).',
      'Names are unique, compared case-insensitively.',
      'For every criterion, walk the discovery list before writing its scenarios: boundaries (exactly at ' +
        'a limit, the first value outside it); time (time zone, clock, the edges of a day); state (already ' +
        'done, a repeated request); errors (what the user observes, what is stored); quantities (rounding, ' +
        'units, zero, negative); identity and permission; quality attributes, which need a number and a unit.',
      'An area the criterion leaves open is a finding. Decide each one on record: where the intent answers ' +
        'it, write a scenario; where the intent is silent and its purpose decides it, write an "### Assumption:" ' +
        'with the reason; where it is too large to assume, run "ivk block <id> --reason <text>" and stop. ' +
        'An area the criterion does not leave open needs nothing written.',
      'A limit is a number or a time in a criterion that separates accepted from refused, or one behaviour ' +
        'from another. For each limit, write one scenario exactly at the limit and one just outside it.',
      'A scenario describes an observable outcome: what a person or another system can see or receive, in ' +
        "the domain's own words, not the files, functions, tables or endpoints that produce it. " +
        '"ivk validate" warns (then-names-code) about a THEN line that names a source file or a ' +
        'function of the project; it is a warning, never an error.',
      'A spec runs as a script: its checks run with the permissions of whoever runs verify or archive.',
      'Red before green: once the spec covers the change and before writing product code, run ' +
        '"ivk verify <change> --red". Every check of a new item must fail and every check of a baseline ' +
        'must pass. A change whose change.yaml says "red: required" (every change "ivk new" opens) does not ' +
        'verify or archive until each new item was seen failing for its present text and CHECK lines; an edit ' +
        'after its red makes it stale. A new check that passes before the code means the behaviour exists ' +
        'already (declare a baseline with a reason) or the check tests nothing.',
      'A change that corrects an archived one ("corrects:" in change.yaml): write the scenario that reproduces ' +
        'the fault first, before the code, and see it fail in the red run. Without one new item seen red the change ' +
        'does not verify or archive, unless it only removes. A reproduction that passes on the present code is ' +
        'wrong, or the behaviour was never broken: do not declare it a baseline to get past the rule.',
      'A replay runs the present checks on the code at the commit of the red run: new items must still fail there. ' +
        'Commit the spec and the tests before the red run, and do not rebase after it: merge the default branch. ' +
        'When a file a check runs is both test and product code, write "- REPLAY: none (<reason>)" beside its CHECK lines.',
      'The spec is yours and may change, but a check exists to show that an outcome or a constraint ' +
        'holds. Do not remove or weaken a check to get a pass. When a check and the intent conflict, ' +
        'record it with "ivk block <id> --reason <text>" and stop.',
    ],
  },
  design: {
    purpose:
      'design.md is optional. It says how the change will meet its intents. Whether one is worth ' +
      'writing depends on the size of the change and its risk, and the agent decides. It is not ' +
      'approved, and editing it closes no gate. It may hold decisions, which archive publishes as records.',
    contains: [
      'The approach, and what is in and out of scope.',
      'The modules and files it touches, and the interfaces between them.',
      'Decisions a reader would otherwise have to guess, such as error codes, formats and names.',
      'Decisions that should outlast the change, each written as "### Decision: <name>" with these ' +
        'lines: "Applies to: project" or "Applies to: context <name>"; "Chosen:" what was chosen; ' +
        '"Reason:" why; "Rejected:" what was rejected; and at least one "- CHECK:" line, a command ' +
        'in backticks as in a spec, or "none (<reason>)" when no check can show it. Optional: ' +
        '"Supersedes: <name>" of a current decision it replaces, one per line, and "Rule: <name>" of a ' +
        'rule it gives the reason for.',
    ],
    rules: [
      'Write one when the change touches several modules, adds an interface, a file format or an ' +
        'exit code, or carries decisions a reader would otherwise have to guess.',
      'Write one at high risk unless the change is trivial: a reviewer of a large or high-risk ' +
        'change without one has nothing that explains the approach.',
      'A small change needs none. A change without a design is built from its intent and spec, ' +
        'and nothing is missing: no gate reads design.md, and without a decision no check or archive does.',
      'A decision is a choice about how the software is built that no intent asked for and that ' +
        'could have gone another way. A check that serves an outcome or a constraint belongs in the ' +
        'spec; a rule the owner must choose (a cloud provider, a language) belongs in a rule set, ' +
        'and a decision can give its reason.',
      'Adding a decision asks nothing of the owner: archive publishes it as ivk/decisions/<slug>.md, ' +
        'or ivk/contexts/<name>/decisions/<slug>.md, and verify runs its checks from then on. A name ' +
        'is never used again.',
      'Superseding or removing a current decision is the owner\'s to see: name it in change.yaml under ' +
        '"decisions:" with "supersede: [<name>]" or "remove: [<name>]", which the owner approves. ' +
        'A decision\'s checks change only that way. "ivk decisions" lists the current ones.',
      '"ivk new" does not write it: create design.md from the template below when you decide to.',
      'Where it and the approved intent differ, the intent wins. Where a task description differs ' +
        'from it, the design wins.',
      'Keep it to what the change needs; later work goes under "out of scope".',
    ],
  },
  tasks: {
    purpose:
      'tasks.md is optional. It splits the change into numbered tasks, each small enough for one ' +
      'pull request, when the work is to be spread over several pull requests or over workers that ' +
      'run in parallel. An agent that works on a change alone needs none. It is not approved, and ' +
      'editing it closes no gate.',
    contains: [
      'One "## <n>. <title>" section per task.',
      'The files each task owns.',
      'The tests that prove each task is done.',
    ],
    rules: [
      '"ivk new" does not write it: create tasks.md from the template below when you split the work.',
      'Record progress in progress.md, which you also create yourself: one line "- <n>. <title>" per task done.',
      'Tasks that run in parallel should own different files.',
      'Without tasks.md and progress.md nothing is missing: no gate, check or archive reads them.',
    ],
  },
  fidelity: {
    purpose:
      'fidelity.md shows, row by row, what the last check run found. "ivk verify <id>" ' +
      'writes it, and "ivk archive <id>" rewrites it when it runs the checks again; nobody ' +
      'edits it by hand.',
    contains: [
      'A "Verified:" line: the run number, its time, and how many checks passed.',
      'A row per outcome, criterion, scenario, constraint and assumption of every capability the ' +
        'change touches, with what serves it, its status, and whether the change added or modified it.',
      'A Failures section with the end of the output of every check that did not pass.',
    ],
    rules: [
      'Statuses: passed, failed, timed out, unchecked.',
      'verify exits 0 only when validation has no errors, at least one check ran, and every check passed.',
      'At risk high a person is asked to accept it only when a row is unchecked (or the last acceptance answered fix): ' +
        'the owner then records the acceptance with "ivk accept <id>"; an agent never does. ' +
        'When every row is checked nobody is asked and the change is archived when its checks pass.',
    ],
  },
  loop: {
    purpose:
      'The contract for an agent that works on a change in a loop, whatever runs the loop. The goal ' +
      'is the approved intent of the change. "ivk loop <change>" says whether you may stop: ' +
      'exit 0 means stop, exit 1 means keep working.',
    contains: [
      'Read progress.md, if the change has one, and fidelity.md: what was done, and what the last check run found.',
      'Before writing product code, run "ivk verify <change> --red": the checks of the new items must fail.',
      'Do one piece of work.',
      'Run "ivk verify <change>".',
      'Note what you did in progress.md, when the change has one.',
    ],
    rules: [
      'The spec is yours and may change, but a check exists to show that an outcome or a constraint ' +
        'holds. Do not remove or weaken a check to get a pass.',
      'Red before green: once the spec covers the change and before writing product code, run ' +
        '"ivk verify <change> --red". Every check of a new item must fail and every check of a baseline ' +
        'must pass. A change whose change.yaml says "red: required" (every change "ivk new" opens) does not ' +
        'verify or archive until each new item was seen failing for its present text and CHECK lines; an edit ' +
        'after its red makes it stale. A new check that passes before the code means the behaviour exists ' +
        'already (declare a baseline with a reason) or the check tests nothing.',
      'Commit the spec and the tests before the red run: it records the commit and whether the tree was clean, and ' +
        '"ivk verify <change> --replay" (in CI, for every red run a pull request adds) runs the present checks ' +
        'on the code at that commit, where new items must still fail. So after red do not weaken a test, and do not ' +
        'rebase: merge the default branch, or the commit is gone and the red cannot be replayed.',
      'When you think you are done, or want to stop, run "ivk loop <change>". Exit 1 means ' +
        'keep working: the line it prints names the next step. Exit 0 means you may stop: the change ' +
        'is archived or queued for the archive job with nothing left, the next step is the owner\'s, the round ' +
        'budget is spent, a block stands, or the loop made no progress.',
      'When the latest run fails the same checks at loop.no_progress_rounds rounds in a row (3 unless ' +
        'config.yaml says otherwise), "ivk loop" says stop (no progress) and names the checks. ' +
        'Stop, and say why with "ivk block <change> --reason <text>". The stop ends when a later ' +
        'run passes or fails other checks, or the owner approves again. Changing a check to get past it ' +
        'is not a way out: each round records the checks that failed and the spec they ran on, and the ' +
        'owner reads it.',
      'Run "ivk block <change> --reason <text>", with "--item <name>" for the outcome, ' +
        'constraint, criterion or scenario it is about, and stop, when a check and the intent ' +
        'conflict, when two parts of the intent cannot both hold, or when the intent is silent on ' +
        'something too large to settle as an assumption in the spec. That is a correct way to end a round.',
      'The owner answers a block by approving again; "ivk block <change> --lift" is for when ' +
        'the owner answered in conversation.',
      'A block stands under any risk policy: where the policy opened the gates instead of a person, block all ' +
        'the same and stop. Nobody may be there to answer; the block is the record that the work needs a person, ' +
        'and "ivk status" shows it waiting for one.',
      'The round budget is in change.yaml, which the owner approved: an edit closes the intent gate, ' +
        'and "ivk loop" then says stop. Never edit loop.yaml: the CLI writes it. Never edit refused.yaml either: ' +
        'only the archive job writes it.',
      'Approvals, acceptances and verdicts are the owner\'s. When one is next, stop and say which command ' +
        'the owner needs to run.',
      'The closing pull request of a change ends with "ivk archive <change> --queue": the one that completes ' +
        'the build (for a change with tasks.md, that of the last task) holds the code, the spec, the passing ' +
        'verify run and the queue record, and no ledger line, canonical file or archive. After the merge the ' +
        'archive job on the default branch archives it, so merging it finishes the change, and two closing ' +
        'pull requests do not conflict. Queue it also when only the owner\'s acceptance is missing: the job ' +
        'archives the change once "ivk accept" is on the default branch. Queue only checks that are test ' +
        'selections: the job answers them from the test reports and runs no command. After "ivk archive <change> ' +
        '--queue" "ivk loop" answers stop (queued) and writes nothing, so the pull request stays as you committed ' +
        'it. When the job refuses a queued change, "ivk status <change>" names why and "ivk loop" continues with ' +
        'the fix it names, made in a new pull request that runs --queue again. A standing block, a gate that waits for ' +
        'the owner and a spent budget still come first and stop the loop.',
      'In a project without the archive job, the closing pull request archives itself with ' +
        '"ivk archive <change>". Leave the archive out only when an ' +
        'acceptance is asked (risk high with an unchecked row, or the last acceptance answered fix: the owner ' +
        'accepts once it is merged, and a second pull request archives) or the intent gate is closed; an ' +
        'implementer who leaves it out says in the pull request which exception applies.',
      'After a merge of the default branch into a branch that archived, run "ivk archive <change>" ' +
        'again: it puts the ledger line of the branch after the new ones, and the archive stands. When it ' +
        'refuses, because the default branch published the same capability, follow the order it prints: leave ' +
        'the merge first, and only then take the archive back.',
      'Before a review fix on a branch that archived, run ' +
        '"ivk archive <change> --undo": the change is open again and the canonical files and the ledger ' +
        'are as they were. Commit everything it changed with "git add -A ivk" (the reopened change ' +
        'folder is new to git, so "git commit -a" would leave it out), fix, run ' +
        '"ivk verify <change>", and archive again. Undo refuses a ' +
        'merged archive. Never edit the ledger, a canonical file or the archive by hand.',
    ],
  },
  elicit: {
    purpose:
      'How to lead a person through the intent of a change they start through you: which capabilities it ' +
      'touches, then the same questions, follow-ups and probes that "ivk new" asks at a terminal, so that the intent they approve holds ' +
      'their words, not yours.',
    // Rendered from the guided dialogue by `instructionsFor`, so the two cannot drift apart.
    contains: [],
    rules: [
      `Before the first question, read the capabilities, by context, in ${README_PATH} (each has one line ` +
        'there). Propose the capabilities the request touches, each with the words of the request that make it ' +
        'relevant, or, when none fits, a name for a new one. Create the change only with the capabilities the user ' +
        'confirms; when they confirm none, tell them the change names no capability and "ivk validate" will ' +
        'report change-empty until it has one.',
      'Ask one question at a time and wait for the answer before you ask the next. Ask the follow-ups ' +
        'of a question only after a non-empty answer.',
      'Probe the answers: after an answer and its follow-ups, ask further where it leaves something open, for as ' +
        'long as the user adds something. A vague or unmeasurable word gets ' +
        `"${vagueProbe('<word>')}"; an outcome that only shows once the work is in use gets ` +
        `"${PROBE.afterMerge}"; as the risk requires, ask the counter-case, "${PROBE.counterCase}", and what the ` +
        `user would refuse, "${PROBE.refuse}". At low risk ask only the probes an answer calls for; at standard ` +
        'ask each outcome its counter-case and the change once, at Out of Scope, what the user would refuse; at ' +
        'high ask every outcome and constraint both. A probe never offers an answer.',
      'Probe further than the terminal can, at every risk: when two answers cannot both hold, say which two and ' +
        'ask which one stands; when the user seems to make an assumption, put it back to them as a question; ' +
        'probe a vague answer in your own words, not only the listed ones.',
      'An empty answer to a probe ends the probing of that item. Stop when the user says they have nothing more, ' +
        `or wants to stop (at the terminal they answer "${DONE_ANSWER}"), and write what they have given.`,
      `Once the answers run past ${INTENT_WORD_LIMIT} words, say so and name the longest elements. Point to answers that ` +
        'repeat each other and let the user replace an answer with a shorter one of their own; write no wording ' +
        'the user did not give.',
      'Write intent.md only from the user\'s answers: put each answer, as given, under the element or ' +
        'item it answers, and a follow-up\'s answer as its own paragraph after it. Add only headings and ' +
        'the names the user gave. Do not reword, complete or summarise.',
      "Write both lists only from the user's words, one answer per list line, as given, at risk high for a complete " +
        'intent and for a delta. For anything the outcomes or constraints protect that neither list names, do not place ' +
        `it yourself: name it to the user and ask "${PLACEMENT_QUESTION}". When the user names what is protected and no ` +
        'limit, say that "ivk validate" will report the missing list, and fill nothing in.',
      'Where something seems missing, ask instead of filling the gap yourself. An empty answer skips ' +
        'the question: leave that element as the template has it, and tell the user which elements ' +
        'their risk class still requires.',
      'An outcome the user gives must be checkable in the closing pull request, the one that completes the build: a ' +
        'check or a person can see it hold before the merge. What only shows once the work is merged or in ' +
        'use, such as adoption or fewer incidents, belongs to the verdict or to a later change.',
      'Do not ask again what the user\'s own words in their request already answer; say which of ' +
        'their words you used for it.',
      'Create the change with "ivk new <id> --no-guide" (and a "--capability <path>" for each confirmed capability), so the ' +
        'command itself asks nothing, then write the answers into its intent.md and run ' +
        '"ivk validate".',
      BEFORE_REVIEW_RULE,
      'Approving the intent is the user\'s step: once it is written, tell them to run ' +
        '"ivk approve <id>".',
    ],
  },
};

function templateFor(artefact: Artefact): string {
  switch (artefact) {
    case 'loop':
      // The loop has no file to fill in: the CLI writes loop.yaml.
      return '';
    case 'elicit':
      // A dialogue, not a file: the agent writes the intent template "new --no-guide" gives.
      return '';
    case 'intent':
      return intentTemplate('<capability>');
    case 'delta':
      return deltaTemplate('<capability>');
    case 'spec':
      return specTemplate('<capability>');
    case 'design':
      return designTemplate('<id>');
    case 'tasks':
      return tasksTemplate('<id>');
    case 'fidelity':
      return renderFidelity(
        '<id>',
        [],
        { n: 1, at: '<time>', by: 'verify', intent: '', spec: '', checks: 0, passed: 0, failed: 0, unchecked: 0, ok: false },
        [],
      );
  }
}

export function instructionsFor(artefact: Artefact): Instructions {
  const { purpose, contains, rules } = GUIDANCE[artefact];
  const steps = artefact === 'elicit' ? elicitSteps() : contains;
  return { artefact, purpose, contains: steps, rules, template: templateFor(artefact) };
}
