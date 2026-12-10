import { cpSync, mkdtempSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { flowGates } from '../../src/change/gates.js';
import { changeHashes } from '../../src/change/hashes.js';
import { loadChange, saveChange } from '../../src/change/load.js';
import { runArchive } from '../../src/commands/archive.js';
import { runGate } from '../../src/commands/gate.js';
import { guard } from '../../src/guard/guard.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, INTENT_OK, project, write } from '../helpers/project.js';
import { makeVerified, passingRunner } from '../helpers/workflow.js';
import { C1, C2, commitAll, deltaProject } from './fixture.js';

const CANON = 'openintend/intents/cap/intent.md';
const intentGate = (root: string, id = 'c1') => {
  const change = loadChange(root, id);
  return flowGates(change, changeHashes(change), []).intent;
};
/** The canonical intent as another archive would leave it. */
const canonical = (root: string, text: string) => write(root, { [CANON]: text });
/** Make the recorded approval look like one recorded before this change: no `bound`. */
function forgetBinding(root: string, id = 'c1') {
  const change = loadChange(root, id);
  for (const approval of change.approvals) delete (approval as { bound?: unknown }).bound;
  saveChange(change);
}
const baseOf = (head: string) => {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'openintend-base-')));
  cpSync(head, base, { recursive: true });
  return base;
};

test('an approval of a delta records the binding of its named items', () => {
  const root = deltaProject(C1);
  approveIntentAs(root, 'c1');
  const [approval] = loadChange(root, 'c1').approvals as Array<{ bound?: Record<string, string | null> }>;
  expect(Object.keys(approval.bound ?? {}).sort()).toEqual(['cap: Outcome "N"', 'cap: Outcome "O"']);
  expect(approval.bound?.['cap: Outcome "N"']).toBeNull();
  expect(approval.bound?.['cap: Outcome "O"']).toMatch(/^[0-9a-f]{64}$/);
});

test('an unrelated archive leaves the intent gate of a delta open', () => {
  const root = deltaProject(C1);
  approveIntentAs(root, 'c1');
  canonical(root, `${INTENT_OK}### Constraint: B\ny\n`);
  expect(intentGate(root)).toMatchObject({ open: true, by: 'test:reviewer' });
  expect(runGate({ cwd: root, change: 'c1', step: 'intent' }).exitCode).toBe(0);
});

test('a change to a section the delta replaces is an unrelated archive', () => {
  const root = deltaProject(C1);
  approveIntentAs(root, 'c1');
  canonical(root, INTENT_OK.replace('## Domain Context\nd\n', '## Domain Context\nother words\n'));
  expect(intentGate(root).open).toBe(true);
});

test('an unrelated archive made by the CLI leaves the gate open and the guard reports nothing', () => {
  const head = deltaProject(C1, C2);
  approveIntentAs(head, 'c1');
  makeVerified(head, 'c2');
  const base = baseOf(head);
  const archived = runArchive({ cwd: head, change: 'c2', runner: passingRunner, now: new Date('2026-12-08T10:00:00Z') });
  expect(archived.stderr).toBe('');
  expect(archived.exitCode).toBe(0);
  expect(intentGate(head).open).toBe(true);
  expect(guard({ base, head }).violations).toEqual([]);
});

test('a named item altered by another archive closes the gate and the reason names it', () => {
  const root = deltaProject(C1);
  approveIntentAs(root, 'c1');
  canonical(root, INTENT_OK.replace('Something is true.', 'Something is still true.'));
  expect(intentGate(root)).toEqual({ open: false, reason: 'canonical changed: cap: Outcome "O" altered by another archive' });
  expect(runGate({ cwd: root, change: 'c1', step: 'intent' }).exitCode).toBe(1);
});

test('a named item removed by another archive closes the gate and the reason names it', () => {
  const root = deltaProject(C1);
  approveIntentAs(root, 'c1');
  canonical(root, INTENT_OK.replace('### Outcome: O\nSomething is true.\n', '### Outcome: P\nSomething is true.\n'));
  expect(intentGate(root)).toEqual({ open: false, reason: 'canonical changed: cap: Outcome "O" removed by another archive' });
});

test('an item added under a name the change adds closes the gate and the reason names it', () => {
  const root = deltaProject(C1);
  approveIntentAs(root, 'c1');
  canonical(root, INTENT_OK.replace('## Constraints', '### Outcome: n\nsomeone else\n## Constraints'));
  expect(intentGate(root)).toEqual({ open: false, reason: 'canonical changed: cap: Outcome "N" added by another archive' });
});

test('the guard reports a gate closed by a named item', () => {
  const head = deltaProject(C1);
  approveIntentAs(head, 'c1');
  const base = baseOf(head);
  canonical(head, INTENT_OK.replace('Something is true.', 'Something is still true.'));
  expect(guard({ base, head }).violations.join('\n')).toContain('c1: the "intent" gate was open and is now closed (canonical changed: cap: Outcome "O"');
});

test('a change with a complete intent is bound to the whole canonical intent as today', () => {
  const root = project({ ...flow2Files('c1'), [CANON]: INTENT_OK });
  approveIntentAs(root, 'c1');
  canonical(root, `${INTENT_OK}### Constraint: B\ny\n`);
  expect(intentGate(root)).toEqual({ open: false, reason: 'canonical changed' });
});

test('an approval current by its base is current, with or without a binding', () => {
  const root = deltaProject(C1);
  approveIntentAs(root, 'c1');
  forgetBinding(root);
  expect(intentGate(root)).toMatchObject({ open: true });
});

test('an approval recorded before this change survives an unrelated archive found in git history', () => {
  const root = deltaProject(C1);
  approveIntentAs(root, 'c1');
  forgetBinding(root);
  commitAll(root, 'approved');
  canonical(root, `${INTENT_OK}### Constraint: B\ny\n`);
  commitAll(root, 'unrelated archive');
  expect(intentGate(root)).toMatchObject({ open: true, by: 'test:reviewer' });
}, 30_000);

test('an approval recorded before this change still closes on a named item found in git history', () => {
  const root = deltaProject(C1);
  approveIntentAs(root, 'c1');
  forgetBinding(root);
  commitAll(root, 'approved');
  canonical(root, INTENT_OK.replace('Something is true.', 'Something is still true.'));
  expect(intentGate(root)).toEqual({ open: false, reason: 'canonical changed: cap: Outcome "O" altered by another archive' });
}, 30_000);

test('an approval recorded before this change stays closed when its base is in no history', () => {
  const root = deltaProject(C1);
  approveIntentAs(root, 'c1');
  forgetBinding(root);
  canonical(root, `${INTENT_OK}### Constraint: B\ny\n`);
  expect(intentGate(root)).toEqual({ open: false, reason: 'canonical changed' });
  commitAll(root, 'only the new canonical');
  expect(intentGate(root)).toEqual({ open: false, reason: 'canonical changed' });
}, 30_000);
