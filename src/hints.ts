import { protectedFiles } from './hooks/rules.js';
import type { Issue } from './intent/types.js';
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
  const change = /^openintend\/changes\/([^/]+)\/change\.yaml$/.exec(label);
  if (change && change[1] !== 'archive') return ownerNext(`repair ${label} (${fix}), then openintend approve ${change[1]}`);
  if (/(^|\/)loop\.yaml$/.test(label)) {
    return ownerNext(`repair ${label} (${fix}): the loop record is written only by openintend loop and openintend block`);
  }
  if (label === 'openintend/ledger.jsonl' || label.startsWith('openintend/intents/') || label.startsWith('openintend/changes/archive/')) {
    return ownerNext(`repair ${label} (${fix}): it is written only by openintend archive`);
  }
  return agentNext(`${fix} in ${label}`);
}

/**
 * The edit that resolves each issue code. `hintIssue` gives it to the agent, or to the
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
  'no-outcome': 'add an `### Outcome:` under `## Outcomes`',
  'no-outcome-or-constraint': 'add an `### Outcome:` or a `### Constraint:`',
  'no-criterion-items': 'add a `### Criterion:` under `## Success Criteria`',
  'no-constraint-items': 'add a `### Constraint:` under `## Constraints`',
  'criterion-without-serves': 'add a `Serves: <outcome>` line under the criterion, naming the outcome it serves',
  'unknown-serves': 'name an outcome of the intent on the `Serves:` line, as the intent spells it',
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
  'spec-without-intent':
    'remove the spec; if the capability belongs to the change, stop and say so: its intent is added and approved by the owner',
  'delta-item-exists': 'use MODIFIED for an item the canonical file has, or give the new item another name',
  'delta-item-missing': 'use ADDED for an item the canonical file lacks, or name it as the canonical file does',
  'delta-removal-without-reason': 'write a `Reason:` line under the removed item',
  'delta-unknown-operation': 'use one of the operations the message lists as the `##` heading',
  'delta-replace-not-allowed': 'use REPLACED only for a prose element; change an item with MODIFIED',
  'delta-empty': 'add an operation with at least one item, or remove the empty operation',
  'delta-duplicate-operation': 'merge the two headings of the operation into one',
  'delta-for-new-capability': 'write the complete `intent.md` or `spec.md` instead of `delta.md`: the capability has no canonical file',
  'intent-and-delta': 'keep either the complete file or `delta.md` in the capability folder, not both',
  'reserved-capability-name': 'rename the capability so that no segment is `intent.md`, `delta.md`, `spec.md` or `capability.yaml`',
  'old-format': 'nothing now; the next change to the capability supplies a complete `intent.md` and `spec.md`',
  'delta-against-old-format': 'write a complete `intent.md` and `spec.md` instead of a delta: the canonical intent is old-format',
  'old-format-needs-complete-files': 'supply a complete `intent.md` and `spec.md` for the capability',
  'wrong-format-for-flow':
    "write the file in the format of the change's flow: intent-driven, with a spec, for `flow: 2`; the earlier format otherwise",
  'force-high-invalid': 'write `force_high` as a list of path patterns relative to the project, each without a leading `/`, a backslash, an empty segment or a `.` or `..` segment',
  'force-high-no-match': 'correct the pattern so that it matches a file of the project, or take it out of `force_high`',
  'risk-policy-invalid': 'give the `risk:` value the message names one the risk policy allows: a class low, standard or high, with `sections` a list of names and `acceptance` never, when-unchecked or always',
  'config-unknown-key': 'rename the key to the known key the message names, or take it out',
  'config-invalid-value': 'give the key a value the message allows',
  'config-not-read': 'nothing now: this version reads no such key; take it out to silence the warning',
  'config-unknown-version': 'set `version` to 1',
  'guidance-unknown-file': 'rename the file to an artefact the folder accepts, or remove it',
  'template-unreadable': 'rename or move the heading the message names so the parser can place it, or remove it',
  'red-unknown': 'set `red:` to `required`, or leave the key out',
  'hook-missing': 'run `openintend hooks install`',
  'hook-out-of-date': 'run `openintend hooks install`',
  'hooks-disabled': 'take `disableAllHooks` out of the settings file, so the hooks run again',
};

const fixOf = (code: string) => ISSUE_FIXES[code] ?? 'correct what the message names';

/**
 * The hint of an issue in the file at the project-relative `path`. A file only the
 * owner may change (an approved file of an open change, a canonical file, the setting
 * that turns the hooks off) gets the owner's step; anything else the agent's.
 */
export function issueHint(root: string, path: string, code: string): string {
  const fix = fixOf(code);
  if (code === 'old-format' || code === 'config-not-read') return agentNext(fix);
  // config.yaml holds the owner's settings: risk zones (`force_high`), the risk policy (`risk:`) and the loop budget.
  if (path === 'openintend/config.yaml') return ownerNext(`${fix}, in ${path}`);
  const canonical = /^openintend\/intents\/(.+)\/[^/]+$/.exec(path);
  if (canonical) {
    return ownerNext(
      `open a change for ${canonical[1]} (openintend new <change> --capability ${canonical[1]}), and in it ${fix}: ` +
        `${path} is canonical and written only by openintend archive`,
    );
  }
  const inChange = /^openintend\/changes\/([^/]+)\/(.+)$/.exec(path);
  if (inChange && inChange[1] !== 'archive' && protectedFiles(root, inChange[1])?.test(inChange[2])) {
    return ownerNext(`in the approved ${path}, ${fix}, then openintend approve ${inChange[1]}`);
  }
  if (code === 'hooks-disabled') return ownerNext(`${fix} (${path})`);
  return agentNext(fix);
}

/** The issue with its hint. */
export function hintIssue(root: string, path: string, issue: Issue): Issue {
  return { ...issue, hint: issueHint(root, path, issue.code) };
}
