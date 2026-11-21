import { mkdtempSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { runInstructions } from '../../src/commands/instructions.js';
import { ARTEFACTS, instructionsFor, intentTemplate } from '../../src/templates.js';
import { cli } from '../helpers/cli.js';
import { project, snapshot } from '../helpers/project.js';

const OPERATIONS = [
  'ADDED Criteria',
  'MODIFIED Criteria',
  'REMOVED Criteria',
  'ADDED Constraints',
  'MODIFIED Constraints',
  'REMOVED Constraints',
  'REPLACED',
];

describe('instructions prints guidance and the template for an artefact', () => {
  test.each(ARTEFACTS)('%s prints its template', (artefact) => {
    const root = project();
    const r = runInstructions({ cwd: root, artefact });
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toContain(instructionsFor(artefact).template);
    expect(r.stdout).toContain(instructionsFor(artefact).purpose);
    expect(r.stdout).toContain('A good one contains:');
    expect(r.stdout).toContain('Rules:');
    expect(r.stdout).toContain('Template:');
  });

  test('the intent template is the one `new` writes', () => {
    expect(instructionsFor('intent').template).toBe(intentTemplate('<capability>'));
  });

  test('delta names every operation and every delta issue code', () => {
    const r = runInstructions({ cwd: project(), artefact: 'delta' });
    expect(r.exitCode).toBe(0);
    for (const op of OPERATIONS) expect(r.stdout).toContain(op);
    const rules = instructionsFor('delta').rules.join('\n');
    for (const op of OPERATIONS) expect(rules).toContain(op);
    for (const code of [
      'delta-item-exists',
      'delta-item-missing',
      'delta-removal-without-reason',
      'delta-unknown-operation',
      'delta-replace-not-allowed',
      'delta-empty',
      'delta-duplicate-operation',
      'delta-for-new-capability',
      'intent-and-delta',
    ]) {
      expect(rules).toContain(code);
    }
  });

  test('fidelity rules say every row must be addressed before either acceptance', () => {
    const rules = instructionsFor('fidelity').rules.join('\n');
    expect(rules).toMatch(/not addressed.*neither "accept" nor "accept-deviation"/);
    expect(rules).toMatch(/partial.*unmet.*"accept-deviation".*reason/);
  });

  test('an unknown artefact is a usage error that lists the artefacts', () => {
    const r = runInstructions({ cwd: project(), artefact: 'plan' });
    expect(r.exitCode).toBe(2);
    expect(r.stderr).toContain('intent, delta, design, tasks, fidelity');
  });

  test('outside a project is a usage error', () => {
    const dir = realpathSync(mkdtempSync(join(tmpdir(), 'not-a-project-')));
    expect(runInstructions({ cwd: dir, artefact: 'intent' }).exitCode).toBe(2);
  });

  test('--json prints the instructions object with keys in order', () => {
    const r = runInstructions({ cwd: project(), artefact: 'design', json: true });
    expect(r.exitCode).toBe(0);
    const value = JSON.parse(r.stdout);
    expect(Object.keys(value)).toEqual(['artefact', 'purpose', 'contains', 'rules', 'template']);
    expect(value).toEqual(instructionsFor('design'));
  });

  test('writes nothing', () => {
    const root = project();
    const before = snapshot(root);
    for (const artefact of ARTEFACTS) runInstructions({ cwd: root, artefact });
    expect(snapshot(root)).toEqual(before);
  });

  test('the built binary prints the delta instructions', () => {
    const r = cli(project(), ['instructions', 'delta']);
    expect(r.exitCode).toBe(0);
    expect(r.stdout).toContain('REMOVED Constraints');
  });
});
