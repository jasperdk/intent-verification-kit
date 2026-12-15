// decision-records (#467): a decision can give the reason for a rule of a rule set (inherited-rules).
import { expect, test, vi } from 'vitest';
import { loadChange } from '../../src/change/load.js';
import { runShow } from '../../src/commands/show.js';
import { runValidate } from '../../src/commands/validate.js';
import { intentSummary } from '../../src/summary.js';
import { project } from '../helpers/project.js';
import { makeVerified } from '../helpers/workflow.js';
import { change } from '../contexts/fixture.js';
import { archive, decision, design, read, recordPath } from './fixture.js';

vi.setConfig({ testTimeout: 60_000 });

/** The intent and spec of the project rule set with one rule. */
const RULES_INTENT = '# Rules\n\n## Intent\nWhat holds for the whole project.\n\n## Constraints\n\n### Constraint: One YAML library\nEvery YAML file is read with one library.\n';
const RULES_SPEC = '# Spec: rules\n\n## Constraint Checks\n\n### Constraint: One YAML library\n- CHECK: `check-rule`\n';

/** A change that adds the project rule set and a decision; `rule` is the decision's `Rule:` line. */
const adding = (rule: string) =>
  change('c1', '', {
    'intents/rules/intent.md': RULES_INTENT,
    'specs/rules/spec.md': RULES_SPEC,
    'design.md': design(decision('Parse with yaml', { rule })),
  });

test('a decision that names a rule of the change is listed with the rule', () => {
  const root = project(adding('One YAML library'));
  const summary = intentSummary(loadChange(root, 'c1'), 200).join('\n');
  expect(summary).toContain('Reason given by decision: Parse with yaml');
  makeVerified(root, 'c1');
  archive(root);
  expect(read(root, recordPath('Parse with yaml'))).toContain('\nRule: One YAML library (rules)\n');
  const shown = runShow({ cwd: root, name: 'rules' });
  expect(shown.exitCode, shown.stderr).toBe(0);
  const after = shown.stdout.slice(shown.stdout.indexOf('One YAML library'));
  expect(after).toContain('Reason: decision Parse with yaml');
});

test('validate reports a decision that names an unknown rule', () => {
  const root = project(adding('No such rule'));
  const r = runValidate({ cwd: root });
  expect(r.exitCode, r.stdout).toBe(2);
  expect(r.stdout).toMatch(/decision-unknown-rule .*No such rule/);
});
