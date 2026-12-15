// item-states (#494): introducing ids decides nothing again; superseding a named item closes a gate as removing it does.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { flowGates } from '../../src/change/gates.js';
import { changeHashes } from '../../src/change/hashes.js';
import { loadChange } from '../../src/change/load.js';
import { readRuns } from '../../src/verify/record.js';
import { approveIntentAs } from '../helpers/cli.js';
import { project } from '../helpers/project.js';
import { makeVerified } from '../helpers/workflow.js';
import { archive, canonical, change, intentDelta, REMOVE_FIRST, SUPERSEDE_FIRST } from './fixture.js';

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
