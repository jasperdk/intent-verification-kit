import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { guards, renderGuardTable } from '../../evals/src/guards.js';
import { repoRoot } from '../../evals/src/paths.js';
import { approveIntentAs } from '../helpers/cli.js';
import { decideAs } from '../helpers/workflow.js';

const rows = guards(approveIntentAs, (root, id) => decideAs(root, id, 'accept-with-gaps'));

// Each scenario is performed for real in temporary projects, with the hook and the CI guard
// of this repository. Misses are asserted too: the table changes only when the product does.
test.each(rows)('$id: $violation', (g) => expect(g.observe()).toEqual(g.expected), 120_000);

test('eleven scenarios, G1 to G11', () =>
  expect(rows.map((g) => g.id)).toEqual(Array.from({ length: 11 }, (_, i) => `G${i + 1}`)));

test('evals/GUARDS.md is the rendered table', () =>
  expect(readFileSync(join(repoRoot(), 'evals/GUARDS.md'), 'utf8')).toBe(renderGuardTable(rows)));

test('the table is rendered from the expected values alone: nothing is performed', () => {
  const never = () => {
    throw new Error('performed');
  };
  expect(renderGuardTable(guards(never, never))).toBe(renderGuardTable(rows));
});
