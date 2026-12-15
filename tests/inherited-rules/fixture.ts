// Shared files for the tests of the change `inherited-rules` (#466).
import type { Runner } from '../../src/verify/run.js';
import { INTENT_OK, SPEC_OK } from '../helpers/project.js';

export { archiveFolder, change, context, contextFile, copy, flat, inContext, lastLine, read } from '../contexts/fixture.js';

/** A rule: its name, its text and its checks; a check `none (<reason>)` is unchecked. */
export interface RuleText {
  name: string;
  body?: string;
  checks?: string[];
}

const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** The default check of a rule: `check-<its name>`. */
export const checkOf = (name: string) => `check-${slug(name)}`;

const bodyOf = (rule: RuleText) => rule.body ?? `${rule.name} holds.`;
const checkLine = (check: string) => (check.startsWith('none (') ? `- CHECK: ${check}` : `- CHECK: \`${check}\``);

/** The intent of a rule set: a purpose and its rules. */
export function ruleIntent(set: string, rules: RuleText[]): string {
  return `# ${set}\n\n## Intent\nRules that hold for ${set === 'rules' ? 'the project' : set}.\n\n## Constraints\n${rules
    .map((rule) => `### Constraint: ${rule.name}\n${bodyOf(rule)}\n`)
    .join('\n')}`;
}

/** The spec of a rule set: a constraint check entry per rule. */
export function ruleSpec(set: string, rules: RuleText[]): string {
  return `# Spec: ${set}\n\n## Constraint Checks\n${rules
    .map((rule) => `### Constraint: ${rule.name}\n${(rule.checks ?? [checkOf(rule.name)]).map(checkLine).join('\n')}\n`)
    .join('\n')}`;
}

/** The canonical folder of a rule set: `rules` → `ivk/rules`, `rules/<context>` → `ivk/contexts/<context>/rules`. */
export const ruleSetFolder = (set: string) => (set === 'rules' ? 'ivk/rules' : `ivk/contexts/${set.slice('rules/'.length)}/rules`);

/** A canonical rule set. */
export function ruleSet(set: string, rules: RuleText[]): Record<string, string> {
  const folder = ruleSetFolder(set);
  return {
    [`${folder}/intent.md`]: ruleIntent(set, rules),
    [`${folder}/spec.md`]: ruleSpec(set, rules),
    [`${folder}/capability.yaml`]: 'risk: standard\n',
  };
}

/** A rule set as a change holds it, under its `intents/` and `specs/`. */
export function ruleSetInChange(set: string, rules: RuleText[]): Record<string, string> {
  return { [`intents/${set}/intent.md`]: ruleIntent(set, rules), [`specs/${set}/spec.md`]: ruleSpec(set, rules) };
}

/** A capability's own intent and spec in a change, altered from the canonical ones so the change holds it. */
export function ownIntent(capability: string): Record<string, string> {
  return {
    [`intents/${capability}/intent.md`]: INTENT_OK.replace('why', 'why, and more'),
    [`specs/${capability}/spec.md`]: SPEC_OK.replace('# Spec: cap', `# Spec: ${capability}`),
  };
}

/** A runner that records every command it is given and fails those named. */
export function recording(failing: string[] = []): { runner: Runner; calls: string[] } {
  const calls: string[] = [];
  const runner: Runner = (command) => {
    calls.push(command);
    const failed = failing.includes(command);
    return { command, status: failed ? 'failed' : 'passed', exitCode: failed ? 1 : 0, durationMs: 1, tail: '' };
  };
  return { runner, calls };
}

/** The text after the line `Inherited rules` of an output, or `''` when it has none. */
export function inherited(out: string): string {
  const at = out.search(/^Inherited rules\b.*$/m);
  return at < 0 ? '' : out.slice(at);
}

/** How often `text` stands in `out`. */
export const count = (out: string, text: string) => out.split(text).length - 1;
