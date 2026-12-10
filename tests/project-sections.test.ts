import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { loadChange } from '../src/change/load.js';
import { runNew } from '../src/commands/new.js';
import { runShow } from '../src/commands/show.js';
import { runValidate } from '../src/commands/validate.js';
import { guidedIntent, stillEmpty } from '../src/guide.js';
import { readPolicy } from '../src/risk-policy.js';
import { intentBrief, intentSummary } from '../src/summary.js';
import { intentTemplate } from '../src/templates.js';
import { flow2Files, INTENT_OK, project, SPEC_OK } from './helpers/project.js';

const NOW = new Date('2026-12-09T10:00:00.000Z');
const POLICY = 'version: 1\ndefault_risk: standard\nrisk:\n  standard:\n    sections: [Intent, Domain Context, Security]\n';
const WITH_SECURITY = `${INTENT_OK}## Security\nTokens never leave the server.\n\nMore detail.\n`;

test('new: the intent includes the project sections of the change\'s class as empty headings', () => {
  const root = project({}, POLICY);
  expect(runNew({ cwd: root, id: 's', capabilities: ['cap'], now: NOW }).exitCode).toBe(0);
  const text = readFileSync(join(root, 'openintend/changes/s/intents/cap/intent.md'), 'utf8');
  expect(text.indexOf('## Security')).toBeGreaterThan(text.indexOf('## Ethical Considerations'));
  // A low change is not required to have it.
  expect(runNew({ cwd: root, id: 'l', risk: 'low', capabilities: ['cap'], now: NOW }).exitCode).toBe(0);
  expect(readFileSync(join(root, 'openintend/changes/l/intents/cap/intent.md'), 'utf8')).not.toContain('## Security');
  // Still empty, so validate names it.
  expect(runValidate({ cwd: root }).stdout).toContain('"## Security" is required at risk "standard" and is empty.');
}, 30_000);

test('new: a project\'s own intent template gets the project sections it lacks', () => {
  const own = '# <capability>\n\n## Intent\n\n## Outcomes\n\n## security\n\nours\n';
  const root = project({ 'openintend/templates/intent.md': own }, POLICY.replace('Security]', 'Security, Privacy]'));
  expect(runNew({ cwd: root, id: 's', capabilities: ['cap'], now: NOW }).exitCode).toBe(0);
  const text = readFileSync(join(root, 'openintend/changes/s/intents/cap/intent.md'), 'utf8');
  expect(text.startsWith('# cap\n')).toBe(true);
  expect(text).toContain('## security\n\nours\n');
  expect(text).not.toContain('## Security\n');
  expect(text).toMatch(/\n## Privacy\n/);
});

test('new, guided: the dialogue does not ask about a project section, and names it as still empty', () => {
  const policy = readPolicy({ standard: { sections: ['Intent', 'Domain Context', 'Security'] } }).policy;
  const answers = { Intent: ['why'], 'Domain Context': ['terms'], Outcomes: [{ name: 'O', answers: ['true'] }] };
  expect(guidedIntent(intentTemplate('cap', ['Security']), answers)).toMatch(/## Security\n/);
  expect(stillEmpty(answers, 'standard', policy)).toEqual(['Security']);
});

test('show: a project section is shown with its text, in the text and the JSON', () => {
  const root = project(flow2Files('c1', { intent: WITH_SECURITY }), POLICY);
  const r = runShow({ cwd: root, name: 'c1' });
  expect(r.stdout).toContain('  Section: Security: Tokens never leave the server.');
  const json = JSON.parse(runShow({ cwd: root, name: 'c1', json: true }).stdout);
  expect(json.capabilities[0].sections).toEqual([{ name: 'Security', text: 'Tokens never leave the server.\n\nMore detail.' }]);
  // A canonical capability too.
  const canonical = project({ 'openintend/intents/cap/intent.md': WITH_SECURITY, 'openintend/intents/cap/spec.md': SPEC_OK }, POLICY);
  expect(runShow({ cwd: canonical, name: 'cap' }).stdout).toContain('  Section: Security: Tokens never leave the server.');
  // Without a policy nothing changes.
  const plain = project(flow2Files('c1', { intent: WITH_SECURITY }));
  expect(runShow({ cwd: plain, name: 'c1' }).stdout).not.toContain('Section:');
  expect(JSON.parse(runShow({ cwd: plain, name: 'c1', json: true }).stdout).capabilities[0].sections).toBeUndefined();
});

test('approve summary: a project section is shown with the outcomes and constraints', () => {
  const root = project(flow2Files('c1', { intent: WITH_SECURITY }), POLICY);
  const summary = intentSummary(loadChange(root, 'c1'), 100).join('\n');
  expect(summary).toContain('  Security\n    Tokens never leave the server. More detail.');
  expect(summary.indexOf('  Security')).toBeGreaterThan(summary.indexOf('  Constraints'));
  expect(intentBrief(loadChange(root, 'c1'), 100).join('\n')).toContain('    Security\n      Tokens never leave the server.');
  const plain = project(flow2Files('c1', { intent: WITH_SECURITY }));
  expect(intentSummary(loadChange(plain, 'c1'), 100).join('\n')).not.toContain('Security');
});
