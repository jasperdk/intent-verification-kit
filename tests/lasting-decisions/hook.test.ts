import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { loadChange, saveChange } from '../../src/change/load.js';
import { runValidate } from '../../src/commands/validate.js';
import { checkWrite } from '../../src/hooks/rules.js';
import { approveIntentAs } from '../helpers/cli.js';
import { project, write } from '../helpers/project.js';
import { decideAs } from '../helpers/workflow.js';
import { archived, canonicalOf, commitAll, deltaChange, gatesOf, H, INTENT, INTENT_FILE, M, projectWith, read, ready, SPEC, U } from './setup.js';

// Each test makes projects, some with git and a remote.
vi.setConfig({ testTimeout: 60_000 });

const DELTA = 'openintend/changes/h/intents/cap/delta.md';
const refusal = (root: string, path = DELTA) => checkWrite(root, join(root, path), 'x');
const move = (root: string, from: string, to: string) => write(root, { [INTENT_FILE]: read(root, INTENT_FILE).replace(from, to) });
/** Make the approval look like one recorded before approvals held their named items. */
function forget(root: string) {
  const change = loadChange(root, 'h');
  for (const approval of change.approvals) delete (approval as { bound?: unknown }).bound;
  saveChange(change);
}

test('once a moved item closed the gate the agent may correct the intents, again and again', () => {
  const root = projectWith(H, M);
  approveIntentAs(root, 'h');
  expect(refusal(root)).toMatch(/Rule 2/);
  archived(root, 'm');
  expect(refusal(root)).toBeNull();
  write(root, { [DELTA]: read(root, DELTA).replace('Something else is true.', 'Something else is always true.') });
  // The delta is no longer what was approved; the moved item is still why the gate is closed.
  expect(gatesOf(root, 'h').intent).toEqual({ open: false, reason: 'stale' });
  expect(refusal(root)).toBeNull();
  expect(refusal(root, 'openintend/changes/h/intents/cap2/intent.md')).toBeNull();
});

test('change.yaml stays protected, the gate stays closed, and an approval closes the door again', () => {
  const root = projectWith(H, M);
  approveIntentAs(root, 'h');
  archived(root, 'm');
  expect(refusal(root)).toBeNull();
  expect(refusal(root, 'openintend/changes/h/change.yaml')).toMatch(/Rule 2/);
  write(root, { [DELTA]: `${read(root, DELTA)}\n` });
  expect(gatesOf(root, 'h').intent.open).toBe(false);
  approveIntentAs(root, 'h');
  expect(gatesOf(root, 'h').intent.open).toBe(true);
  expect(refusal(root)).toMatch(/Rule 2/);
});

test('what validate finds in a moved intent is the agent\'s to correct, and the owner\'s before it moved', () => {
  const root = projectWith(H);
  approveIntentAs(root, 'h');
  const next = () => {
    const r = runValidate({ cwd: root, json: true });
    const file = (JSON.parse(r.stdout) as { files: Array<{ path: string; issues: Array<{ hint: string }> }> }).files.find((f) => f.path === DELTA);
    return file!.issues.map((issue) => issue.hint).join(' ');
  };
  write(root, { [DELTA]: `${read(root, DELTA)}## MODIFIED Constraints\n### Constraint: None such\nx\n` });
  expect(next()).toContain('Next (owner)');
  move(root, 'Something is true.', 'Something is always true.');
  expect(next()).toContain('Next (agent)');
  expect(next()).not.toContain('Next (owner)');
});

test('an agent cannot open the door with an edit: only what was approved counts', () => {
  // The unrelated constraint A moved. The approved delta never named it; the delta on disk now does.
  const root = projectWith(H, M);
  approveIntentAs(root, 'h');
  commitAll(root, 'approved');
  move(root, 'It reads well.', 'It reads very well.');
  write(root, { [DELTA]: `${read(root, DELTA)}## MODIFIED Constraints\n### Constraint: A\nIt reads.\n` });
  expect(refusal(root)).toMatch(/Rule 2/);
  // The same for an approval recorded without its named items: they are read from the approved text in git.
  forget(root);
  expect(refusal(root)).toMatch(/Rule 2/);
  // A capability the approved change did not have opens nothing either.
  write(root, { 'openintend/changes/h/intents/cap2/intent.md': INTENT });
  expect(refusal(root)).toMatch(/Rule 2/);
  // The named item itself does.
  move(root, 'Something is true.', 'Something is always true.');
  expect(refusal(root)).toBeNull();
});

test('a gate that is open, or closed for another reason, keeps the intents protected', () => {
  // Open, also after an unrelated archive.
  const open = projectWith(H, U, M);
  approveIntentAs(open, 'h');
  archived(open, 'u');
  expect(gatesOf(open, 'h').intent.open).toBe(true);
  expect(refusal(open)).toMatch(/Rule 2/);
  // Edited, with nothing moved.
  write(open, { [DELTA]: `${read(open, DELTA)}\n` });
  expect(gatesOf(open, 'h').intent).toEqual({ open: false, reason: 'stale' });
  expect(refusal(open)).toMatch(/Rule 2/);
  // Sent back by the person, even when an item moved as well.
  const back = projectWith(H, M);
  ready(back, 'h', false);
  decideAs(back, 'h', 'revise-intent', 'wrong');
  move(back, 'Something is true.', 'Something is always true.');
  expect(gatesOf(back, 'h').intent).toEqual({ open: false, reason: 'superseded by revise-intent' });
  expect(refusal(back)).toMatch(/Rule 2/);
  // Control: the same move without that answer lets the agent correct the intent.
  move(open, 'Something is true.', 'Something is always true.');
  expect(refusal(open)).toBeNull();
});

test('an older approval opens the door only when the history it was made on is there', () => {
  const root = projectWith(H);
  approveIntentAs(root, 'h');
  forget(root);
  commitAll(root, 'approved');
  move(root, 'Something is true.', 'Something is always true.');
  expect(refusal(root)).toBeNull();

  const without = projectWith(H);
  approveIntentAs(without, 'h');
  forget(without);
  move(without, 'Something is true.', 'Something is always true.');
  commitAll(without, 'only the text after it moved');
  expect(gatesOf(without, 'h').intent).toEqual({ open: false, reason: 'canonical changed' });
  expect(refusal(without)).toMatch(/Rule 2/);
});

test('a change with a complete intent may be corrected when its canonical intent moved', () => {
  const dir = 'openintend/changes/h';
  const { [`${dir}/intents/cap/delta.md`]: _i, [`${dir}/specs/cap/delta.md`]: _s, ...rest } = H;
  const root = project({ ...canonicalOf('cap'), ...rest, [`${dir}/intents/cap/intent.md`]: INTENT, [`${dir}/specs/cap/spec.md`]: SPEC });
  approveIntentAs(root, 'h');
  commitAll(root, 'approved');
  expect(refusal(root, `${dir}/intents/cap/intent.md`)).toMatch(/Rule 2/);
  move(root, 'Something is true.', 'Something is always true.');
  expect(refusal(root, `${dir}/intents/cap/intent.md`)).toBeNull();
});

test('a change whose files cannot be read keeps its intents protected', () => {
  const root = projectWith(H, deltaChange('z', { intent: '## ADDED Outcomes\n### Outcome: Z\nz\n' }));
  approveIntentAs(root, 'h');
  move(root, 'Something is true.', 'Something is always true.');
  expect(refusal(root)).toBeNull();
  const yaml = 'openintend/changes/h/change.yaml';
  const text = read(root, yaml);
  write(root, { [yaml]: `${text}loop: 7\n` });
  expect(refusal(root)).toMatch(/Rule 2/);
  write(root, { [yaml]: text.replace(/'cap: Outcome "O"': [0-9a-f]+/, 'cap-Outcome-O: 7') });
  expect(refusal(root)).toMatch(/Rule 2/);
});
