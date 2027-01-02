import type { CommandResult } from './project.js';

/**
 * Fix hints: one line after an issue, a refusal, a usage error, a guard finding or a
 * hook refusal that says what to do next and whose step it is. A hint is fixed text,
 * with names and paths filled in; no model writes it. `agentNext` never names an owner
 * command or an edit of a file the rules protect (tests/hints/rules.test.ts).
 */

/** The agent's next step. */
export const agentNext = (text: string): string => `Next (agent): ${text}`;

/** The owner's next step: an agent stops and names it. */
export const ownerNext = (text: string): string => `Next (owner): ${text}. An agent stops here and says so.`;

/** The hint when an owner command is run without an interactive terminal. */
export const terminalHint = (command: string): string => ownerNext(`${command}, at an interactive terminal`);

/** The hint when an owner step waits for an open owner-step pull request. */
export const waitHint = (command: string): string => ownerNext(`merge the open owner-step pull request, then ${command} again`);

/** A message and its hint, as a command prints them. */
export const withHint = (message: string, hint: string): string => `${message}\n${hint}`;

/** A refusal: exit 1, the message and the hint on stderr. */
export function refused(message: string, hint: string): CommandResult {
  return described({ exitCode: 1, stdout: '', stderr: hint === '' ? message : withHint(message, hint) }, message, hint);
}

/**
 * The result with `message` and `hint` as fields that `--json` reads (src/cli.ts). They
 * are not enumerable, so a result compares and spreads as its exit code and output.
 */
function described(result: CommandResult, message: string, hint: string): CommandResult {
  Object.defineProperty(result, 'message', { value: message, enumerable: false });
  if (hint !== '') Object.defineProperty(result, 'hint', { value: hint, enumerable: false });
  return result;
}

/** A usage error: exit 2, the message and the hint on stderr. */
export function usage(message: string, hint: string): CommandResult {
  return described({ exitCode: 2, stdout: '', stderr: hint === '' ? message : withHint(message, hint) }, message, hint);
}

/** The result for a caught `Refusal` (exit 1) or `UsageError` (exit 2). */
export function failure(exitCode: 1 | 2, cause: { reason: string; hint: string }): CommandResult {
  return exitCode === 1 ? refused(cause.reason, cause.hint) : usage(cause.reason, cause.hint);
}

/**
 * The hint for a project file that cannot be used as it is: `fix` says what it needs.
 * A change's `change.yaml`, a loop record, the ledger, a canonical or archived file are
 * the owner's to repair (rules 2 and 4); any other file is the agent's.
 */
export function fileHint(label: string, fix: string): string {
  const change = /^ivk\/changes\/([^/]+)\/change\.yaml$/.exec(label);
  if (change && change[1] !== 'archive') return ownerNext(`repair ${label} (${fix}), then ivk approve ${change[1]}`);
  if (/(^|\/)loop\.yaml$/.test(label)) {
    return ownerNext(`repair ${label} (${fix}): the loop record is written only by ivk loop and ivk block`);
  }
  if (label === 'ivk/ledger.jsonl' || label.startsWith('ivk/intents/') || label.startsWith('ivk/contexts/') || label.startsWith('ivk/changes/archive/')) {
    return ownerNext(`repair ${label} (${fix}): it is written only by ivk archive`);
  }
  return agentNext(`${fix} in ${label}`);
}

/**
 * The edit that resolves each issue code. `hintIssue` (`issue-hints.ts`) gives it to the agent, or to the
 * owner when the file is approved or canonical. The README's issue-code tables show the
 * same text in their Hint column.
 */
export const ISSUE_FIXES: Record<string, string> = {
  'missing-title': 'make the first line `# <Capability>` (an intent) or `# Spec: <capability>` (a spec)',
  'missing-element': 'add the `##` element the message names, with content under it',
  'empty-element': 'write content under the element the message names',
  'duplicate-element': 'merge the two headings of the element into one',
  'duplicate-item': 'rename one of the two items, or merge them into one',
  'unknown-heading': 'rename the heading to one of the elements, or make it an item under one',
  'mislevelled-heading':
    'put the heading at its level and place (`###` for an item, `####` for a scenario), or remove text that no operation or item holds',
  'scenario-in-intent': 'move the scenario and its `GIVEN`, `WHEN` and `THEN` lines to the spec in `specs/<capability>/spec.md`',
  'security-list-missing':
    'write the list the message names as missing, one thing per list line, or delete the other list when the intent makes no security promise',
  'security-list-empty': 'name at least one thing in the list, one per list line, or delete both lists when the intent makes no security promise',
  'security-list-not-a-list': 'write the line as a list item (`- <one asset, file, path or limit>`), or remove it',
  'security-list-open':
    'end the item without "etc.", "and so on" or "…": name each thing on a list line of its own, and put what the promise leaves out under `## What Is Not Protected`',
  'no-outcome': 'add an `### Outcome:` under `## Outcomes`',
  'no-outcome-or-constraint': 'add an `### Outcome:` or a `### Constraint:`',
  'criterion-without-serves': 'add a `Serves: <outcome>` line under the criterion, naming the outcome it serves',
  'unknown-serves': 'name an outcome of the intent on the `Serves:` line, as the intent spells it',
  'serves-other-capability': "name an item of the criterion's own capability, by its name, `O2` or `<capability>#O2`",
  'unknown-constraint': 'name a constraint of the intent, as the intent spells it, or remove the item',
  'outcome-not-served': 'add a criterion with `Serves: <outcome>` for the outcome the message names',
  'constraint-not-covered': 'serve the constraint from a criterion, or list it under `## Constraint Checks` with a `CHECK:` line',
  'criterion-without-scenario': 'add a `#### Scenario:` under the criterion',
  'scenario-not-testable': 'give the scenario a `WHEN` line and a `THEN` line',
  'scenario-without-check': "add a `- CHECK:` line with one command in backticks that runs the scenario's test",
  'constraint-without-check': 'add a `- CHECK:` line with one command in backticks, or `none (<reason>)`',
  'check-malformed': 'write the line as `CHECK:` followed by one command in backticks, or `none (<reason>)`',
  'scenario-check-none': 'give the scenario a command in backticks: `none` is allowed only for a constraint',
  'baseline-without-reason': 'write the reason after `BASELINE:`',
  'baseline-repeated': 'keep one `BASELINE:` line in the item',
  'baseline-misplaced': 'move the `BASELINE:` line into a scenario or a constraint check entry, or remove it',
  'baseline-on-regression': 'remove the `BASELINE:` line: the item is as in the canonical spec, so it counts as a regression',
  'replay-malformed': 'write the line as `REPLAY: none (<reason>)`, or remove it',
  'replay-repeated': 'keep one `REPLAY:` line in the item',
  'replay-misplaced': 'move the `REPLAY:` line into a scenario or a constraint check entry, or remove it',
  'criterion-not-normative': 'say SHALL or MUST in the criterion',
  'then-names-code': 'say in the `THEN` line what a person or another system can observe, without a file name or code',
  'intent-too-long':
    'say each thing once, move how the change is built to `design.md`, or split the change; keep every decision ' +
    'the owner is making in the purpose, the outcomes and the constraints, and ask before cutting words the owner wrote',
  'outcome-not-observable':
    'say what a person or a test would see happen (a command, an output, a number), or answer the finding in the pull request; ' +
    'never quiet it by taking information out of the draft',
  'vague-word':
    'say what someone would measure or see and how much is enough, or answer the finding in the pull request; ' +
    'never quiet it by taking information out of the draft',
  'outcome-after-merge':
    'name a result a check or a person can see hold in the closing pull request, and leave what shows later to the verdict or a later change',
  'zone-path-not-high':
    'set `risk: high` in the `change.yaml` of the draft, or say in the pull request why the change leaves the files of the zone alone',
  'spec-without-intent':
    'remove the spec; if the capability belongs to the change, stop and say so: its intent is added and approved by the owner',
  'delta-item-exists': 'use MODIFIED for an item the canonical file has, or give the new item another name',
  'delta-item-moved': 'correct the change to fit the canonical text an archive changed, then have the owner approve it again',
  'delta-item-missing': 'use ADDED for an item the canonical file lacks, or name it as the canonical file does',
  'delta-removal-without-reason': 'write a `Reason:` line under the removed item',
  'delta-unknown-operation': 'use one of the operations the message lists as the `##` heading',
  'delta-replace-not-allowed': 'use REPLACED only for a prose element; change an item with MODIFIED',
  'delta-empty': 'add an operation with at least one item, or remove the empty operation',
  'empty-item': 'rename the outcome or constraint and write its text, or remove it; in a canonical file, through a change',
  'delta-duplicate-operation': 'merge the two headings of the operation into one',
  'delta-for-new-capability': 'write the complete `intent.md` or `spec.md` instead of `delta.md`: the capability has no canonical file',
  'intent-and-delta': 'keep either the complete file or `delta.md` in the capability folder, not both',
  'reserved-capability-name': 'rename the capability so that no segment is `intent.md`, `delta.md`, `spec.md` or `capability.yaml`',
  'old-format': 'nothing now; the next change to the capability supplies a complete `intent.md` and `spec.md`',
  'delta-against-old-format': 'write a complete `intent.md` and `spec.md` instead of a delta: the canonical intent is old-format',
  'old-format-needs-complete-files': 'supply a complete `intent.md` and `spec.md` for the capability',
  'wrong-format-for-flow': 'write the intent in the intent-driven format, with a spec beside it',
  'earlier-workflow': 'keep what is needed of the text, remove the folder of the change, and start an intent-driven change with ivk new',
  'no-change-yaml': 'start the change with ivk new, or remove the folder',
  'context-file-unreadable': 'give the folder a valid context name and a context.md, through a change: its contexts/<context>/context.md',
  'context-file-invalid': 'write the section or line as the message says; a context file in ivk/contexts changes through a change',
  'context-path-claimed': 'give the path to one context, through a change that alters a context file',
  'capability-twice': 'keep the capability in one place: a change whose place: names it moves it',
  'place-unknown-context': "name a context the project has, or add its context file under the change's contexts/",
  'rule-set-section': 'keep a rule set to "## Intent" and "## Constraints" in its intent and "## Constraint Checks" in its spec; move anything else into a capability',
  'rule-set-empty': 'give the rule set at least one "### Constraint: <name>" under "## Constraints", through a change',
  'rule-name-twice': 'give the rule a name no other rule set uses, through a change; a rule never stands in for another',
  'rule-applies-project': 'take the line "Applies to: every context" out of the project rule set, through a change: every project rule applies everywhere',
  'rule-set-unknown-context': "name a context the project has, or add its context file under the change's contexts/",
  'inherited-constraint-differs': "leave the constraint out of the intent (the rule is inherited), or repeat the rule's text exactly",
  'place-rule-set': 'take the rule set out of place: a rule set lives at its own folder and does not move',
  'place-unknown-capability': "name a canonical capability or one under the change's intents/, or take the entry out",
  'decision-invalid': 'write the decision with "Applies to:", "Chosen:", "Reason:", "Rejected:" and at least one "- CHECK:" line (ivk instructions design)',
  'decision-unknown-context': "name a context the project has, or add its context file under the change's contexts/",
  'decision-twice': 'give the decision a name no other decision of the design and no published record has',
  'decision-not-current': 'name a current decision (ivk decisions), or take the name out',
  'decision-unnamed': 'name the decision under decisions: supersede: in change.yaml; the owner approves the change again',
  'decision-named-unused': 'add "Supersedes: <name>" to the decision that replaces it, or move the name under decisions: remove:',
  'decision-unknown-rule': 'name a rule of a rule set the change adds or alters, or of a canonical rule set, or take the Rule: line out',
  'change-empty': 'write its intent: ivk instructions intent says how, under intents/<capability>/intent.md of the change',
  'force-high-invalid': 'write `force_high` as a list of path patterns relative to the project, each without a leading `/`, a backslash, an empty segment or a `.` or `..` segment',
  'force-high-no-match': 'go on with the work, and name the zone in your report or pull request, so that the owner corrects the pattern if it is a typo; change nothing in `force_high`, and create no file only to make the zone match (a file the task needs there is created as usual). A zone this pull request emptied is a guard finding for the owner',
  'owners-no-value': 'list the owners\' GitHub logins under `owners`, or remove the key (an empty list `[]` names no one on purpose); the owner changes it, with the label owner-step',
  'owners-invalid': 'write `owners` as a list of GitHub logins (letters, digits and single hyphens, at most 39 characters); the owner changes it, with the label owner-step',
  'require-intent-invalid': 'write `require_intent` as true or false, and `intent_exempt` as a list of path patterns relative to the project, each without a leading `/`, a backslash, an empty segment or a `.` or `..` segment',
  'intent-exempt-no-match': 'take the pattern out of `intent_exempt`, or correct it so that it matches a file of the project (a pattern that exempts more needs the owner\'s label owner-step)',
  'risk-policy-invalid': 'give the `risk:` value the message names one the risk policy allows: a class low, standard or high, with `sections` a list of names and `acceptance` never, when-unchecked or always',
  'config-unknown-key': 'rename the key to the known key the message names, or take it out',
  'config-invalid-value': 'give the key a value the message allows',
  'config-not-read': 'nothing now: this version reads no such key; take it out to silence the warning',
  'config-unknown-version': 'set `version` to 1',
  'guidance-unknown-file': 'rename the file to an artefact the folder accepts, or remove it',
  'template-unreadable': 'rename or move the heading the message names so the parser can place it, or remove it',
  'request-invalid': 'give request: the number of an issue of the project\'s repository, or take the key out',
  'change-folder-link': 'put the folder itself there: remove the link and move the change\'s folder to that place',
  'request-twice': 'name another request, or take request: out and say in the issue that the change waits for a person',
  'approver-record-invalid': 'take the hand-written approver: out of change.yaml; only the review-approval job writes it, on the default branch',
  'approver-without-names': 'the owner names `owners` and `approvers` in ivk/config.yaml, or sets the step back to person; until then a person takes the step',
  'approver-is-owner': 'the owner names under `approvers` only the app account of the approver, never a login that is under `owners`',
  'approvers-invalid': 'write `approvers` as a list of GitHub logins, with or without the ending [bot]; the owner changes it, with the label owner-step',
  'policy-record-invalid': 'run ivk verify on the change again; never write policy: by hand',
  'red-unknown': 'set `red:` to `required`, or leave the key out',
  'risk-statement-invalid': 'write each risk statement with capability, from, to and a reason, one per capability',
  'risk-statement-raises': 'set to no higher than from, or take the statement out',
  'risk-statement-moved': 'nothing for the agent: the owner approves the change again, or the statement is corrected before an approval',
  'risk-statement-unknown': 'name a capability that has a canonical intent, or take the statement out',
  'hook-missing': 'run `ivk hooks install`',
  'hook-out-of-date': 'run `ivk hooks install`',
  'readme-missing': 'run `ivk init` and commit the project README it writes',
  'readme-stale': 'run `ivk init` and commit the project README; move a README of your own elsewhere first',
  'readme-format-old': 'run `ivk init` and commit the project README',
  'hooks-disabled': 'take `disableAllHooks` out of the settings file, so the hooks run again',
  'machine-hooks-no-package': "add ivk to the project's packages (devDependencies), so the machine's ivk hands each call to the project's version",
};

/** The edit that resolves an issue code. */
export const fixOf = (code: string) => ISSUE_FIXES[code] ?? 'correct what the message names';
