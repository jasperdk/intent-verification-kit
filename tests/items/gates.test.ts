// item-states (#494): introducing ids decides nothing again; superseding a named item closes a gate as removing it does.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { flowGates } from '../../src/change/gates.js';
import { changeHashes } from '../../src/change/hashes.js';
import { loadChange } from '../../src/change/load.js';
import { runGate } from '../../src/commands/gate.js';
import { runStatus } from '../../src/commands/status.js';
import { readRuns } from '../../src/verify/record.js';
import { approveIntentAs } from '../helpers/cli.js';
import { project, write } from '../helpers/project.js';
import { makeVerified } from '../helpers/workflow.js';
import { archive, canonical, change, intentDelta, REMOVE_FIRST, specDelta, SUPERSEDE_FIRST } from './fixture.js';

vi.setConfig({ testTimeout: 60_000 });

const gate = (root: string, id: string) => {
  const c = loadChange(root, id);
  return flowGates(c, changeHashes(c), readRuns(c.dir)).intent;
};

test('an archive that writes items.yaml closes no unrelated gate', () => {
  const root = project({
    ...canonical(),
    ...change('c1', REMOVE_FIRST),
    ...change('c2', { intent: intentDelta('## MODIFIED Outcomes\n\n### Outcome: Second\nThe second thing holds, and more.\n') }),
  });
  approveIntentAs(root, 'c2');
  expect(gate(root, 'c2').open).toBe(true);
  makeVerified(root, 'c1');
  archive(root, 'c1');
  expect(existsSync(join(root, 'ivk/intents/cap/items.yaml'))).toBe(true);
  expect(gate(root, 'c2').open, gate(root, 'c2').reason).toBe(true);
});

test('superseding an item another change names closes its gate', () => {
  const root = project({
    ...canonical(),
    ...change('c1', SUPERSEDE_FIRST),
    ...change('c2', { intent: intentDelta('## MODIFIED Outcomes\n\n### Outcome: First\nThe first thing holds, and more.\n') }),
  });
  approveIntentAs(root, 'c2');
  makeVerified(root, 'c1');
  archive(root, 'c1');
  const closed = gate(root, 'c2');
  expect(closed.open).toBe(false);
  expect(closed.reason).toMatch(/canonical changed/);
});

// item-states-hardening (#521): a supersede closes the gate of a change bound to the item, also under the same name and text.
const supersedeSecond = (text: string) =>
  change('c2', {
    intent: intentDelta(`## MODIFIED Outcomes\n\n### Outcome: Second\nSupersedes: O2\n${text}\n`),
    spec: specDelta(
      '## MODIFIED Criteria\n\n### Criterion: Second works\nServes: Second\nIt SHALL do the second.\n\n#### Scenario: S2\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: `check-2`\n',
    ),
    extra: 'items:\n  supersede: [cap#O2]\n',
  });

const approvedOnSecond = () =>
  change('c1', { intent: intentDelta('## MODIFIED Outcomes\n\n### Outcome: Second\nThe second thing holds, and more.\n') });

test('a supersede under the same name and text closes the gate of a change that names the item', () => {
  const root = project({ ...canonical(), ...approvedOnSecond(), ...supersedeSecond('The second thing holds.') });
  approveIntentAs(root, 'c1');
  expect(gate(root, 'c1').open).toBe(true);
  makeVerified(root, 'c2');
  archive(root, 'c2');
  const closed = gate(root, 'c1');
  expect(closed.open).toBe(false);
  expect(closed.reason).toContain('canonical changed: cap: Outcome "Second" superseded by O3');
  const g = runGate({ cwd: root, change: 'c1', step: 'intent' });
  expect(g.exitCode).toBe(1);
  expect(g.stdout + g.stderr).toContain('superseded by O3');
  expect(runStatus({ cwd: root, change: 'c1' }).stdout).toContain('cap: Outcome "Second" superseded by O3');
});

test('a supersede under another text names its successor in the gate reason', () => {
  const root = project({ ...canonical(), ...approvedOnSecond(), ...supersedeSecond('The second thing holds, in another way.') });
  approveIntentAs(root, 'c1');
  makeVerified(root, 'c2');
  archive(root, 'c2');
  const closed = gate(root, 'c1');
  expect(closed.open).toBe(false);
  expect(closed.reason).toContain('cap: Outcome "Second" superseded by O3');
  expect(closed.reason).not.toContain('"Second" altered');
});

test("an ADDED item under a superseded item's name keeps its gate open", () => {
  // c0 supersedes Second (O2) with "Second, revised" (O3); c1 then adds an outcome named Second again.
  const c0 = change('c0', {
    intent: intentDelta('## MODIFIED Outcomes\n\n### Outcome: Second, revised\nSupersedes: O2\nThe second thing holds, revised.\n'),
    spec: specDelta(
      '## MODIFIED Criteria\n\n### Criterion: Second works\nServes: "Second, revised"\nIt SHALL do the second.\n\n#### Scenario: S2\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: `check-2`\n',
    ),
    extra: 'items:\n  supersede: [cap#O2]\n',
  });
  const c1 = change('c1', {
    intent: intentDelta('## ADDED Outcomes\n\n### Outcome: Second\nA new second thing holds.\n'),
    spec: specDelta(
      '## ADDED Criteria\n\n### Criterion: New second works\nServes: Second\nIt SHALL do the new second.\n\n#### Scenario: S4\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: `check-4`\n',
    ),
  });
  const root = project({ ...canonical(), ...c0 });
  makeVerified(root, 'c0');
  archive(root, 'c0');
  write(root, c1);
  approveIntentAs(root, 'c1');
  const g = gate(root, 'c1');
  expect(g.open, g.reason).toBe(true);
});
