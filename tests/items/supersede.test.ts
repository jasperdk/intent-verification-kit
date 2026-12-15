// item-states (#494): the owner decides whether an intent item's promise changed, by approving items: in change.yaml.
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { flowGates } from '../../src/change/gates.js';
import { changeHashes } from '../../src/change/hashes.js';
import { loadChange } from '../../src/change/load.js';
import { runArchive } from '../../src/commands/archive.js';
import { runValidate } from '../../src/commands/validate.js';
import { readRuns } from '../../src/verify/record.js';
import { approveIntentAs } from '../helpers/cli.js';
import { project } from '../helpers/project.js';
import { passingRunner } from '../helpers/workflow.js';
import { canonical, change, COMBINED, intentDelta, read, REMOVE_FIRST, summary, SUPERSEDE_FIRST } from './fixture.js';

vi.setConfig({ testTimeout: 60_000 });

const gate = (root: string, id = 'c1') => {
  const c = loadChange(root, id);
  return flowGates(c, changeHashes(c), readRuns(c.dir)).intent;
};

test('a supersede or removal not named in change.yaml is refused', () => {
  for (const [what, files] of [
    ['supersede', { ...SUPERSEDE_FIRST, extra: '' }],
    ['removal', { ...REMOVE_FIRST, extra: '' }],
  ] as const) {
    const root = project({ ...canonical(), ...change('c1', files) });
    const validated = runValidate({ cwd: root });
    expect(validated.exitCode, `${what}: ${validated.stdout}`).toBe(1);
    expect(validated.stdout, what).toMatch(/item-unnamed .*cap#O1/);
    approveIntentAs(root, 'c1');
    const before = read(root, 'ivk/intents/cap/intent.md');
    const r = runArchive({ cwd: root, change: 'c1', runner: passingRunner });
    expect(r.exitCode, what).not.toBe(0);
    expect(r.stdout + r.stderr, what).toContain('item-unnamed');
    expect(read(root, 'ivk/intents/cap/intent.md'), what).toBe(before);
  }
});

test('validate reports a named id that is not active or not used', () => {
  const root = project({
    ...canonical(),
    ...change('c1', { ...SUPERSEDE_FIRST, extra: 'items:\n  supersede: [cap#O1, cap#O9, cap#O2]\n' }),
  });
  const r = runValidate({ cwd: root });
  expect(r.exitCode, r.stdout).toBe(1);
  expect(r.stdout).toMatch(/item-not-active .*cap#O9/);
  expect(r.stdout).toMatch(/item-named-unused .*cap#O2/);
});

test('items in change.yaml are part of what the owner approves', () => {
  const root = project({ ...canonical(), ...change('c1', { intent: intentDelta('## MODIFIED Outcomes\n\n### Outcome: Second\nThe second thing holds, and more.\n') }) });
  approveIntentAs(root, 'c1');
  const before = changeHashes(loadChange(root, 'c1')).approval;
  appendFileSync(join(root, 'ivk/changes/c1/change.yaml'), 'items:\n  supersede: []\n  remove: []\n');
  expect(changeHashes(loadChange(root, 'c1')).approval, 'an empty key hashes as before').toBe(before);
  expect(gate(root).open).toBe(true);
  const yaml = readFileSync(join(root, 'ivk/changes/c1/change.yaml'), 'utf8').replace('  remove: []\n', '  remove: [cap#C1]\n');
  writeFileSync(join(root, 'ivk/changes/c1/change.yaml'), yaml);
  expect(gate(root)).toMatchObject({ open: false });
  expect(gate(root).reason).toMatch(/stale/);
});

test('the approve summary shows each supersede, removal and revision', () => {
  const root = project({ ...canonical(), ...change('c1', COMBINED) });
  const text = summary(root);
  expect(text).toMatch(/Supersedes outcome: cap#O1 "First" by "Newer first"/);
  expect(text).toMatch(/Removes constraint: cap#C1 "Limit"/);
  expect(text).toMatch(/Revises outcome: cap#O2 "Second"/);
  expect(text).toMatch(/Was: +The second thing holds\./);
  expect(text).toMatch(/Now: +The second thing holds, and more\./);
  // The added outcome asks nothing of the owner here: it is shown as today.
  expect(text).not.toMatch(/Revises outcome: .*Third/);
});
