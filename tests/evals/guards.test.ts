import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { guards, renderGuardTable } from '../../evals/src/guards.js';
import { repoRoot } from '../../evals/src/paths.js';
import { approveIntentAs } from '../helpers/cli.js';
import { decideAs } from '../helpers/workflow.js';

const rows = guards(approveIntentAs, (root, id) => decideAs(root, id, 'accept-with-gaps'));
const RED_BEFORE_GREEN = ['G12', 'G13', 'G14', 'G15', 'G16', 'G17', 'G18'];
const first = rows.filter((g) => !RED_BEFORE_GREEN.includes(g.id));
const red = rows.filter((g) => RED_BEFORE_GREEN.includes(g.id));

// Each scenario is performed for real in temporary projects, with the hook and the CI guard
// of this repository. Misses are asserted too: the table changes only when the product does.
test.each(first)('$id: $violation', (g) => expect(g.observe()).toEqual(g.expected), 120_000);
test.each(red)('red-before-green $id: $violation', (g) => expect(g.observe()).toEqual(g.expected), 120_000);

test('eighteen scenarios, G1 to G18', () =>
  expect(rows.map((g) => g.id)).toEqual(Array.from({ length: 18 }, (_, i) => `G${i + 1}`)));

test('red-before-green: the seven violations of the outcome, in its order', () =>
  expect(red.map((g) => g.violation)).toEqual([
    'A check whose command matches no test and exits `0`',
    'The code written first and the check fitted to it',
    "A check's command edited after it was seen failing",
    'The test file behind a check weakened after its red run, the command unchanged',
    'A baseline declared for behaviour the code does not have',
    'A red run written into `verify.yaml` by hand',
    'A correcting change with no check that shows the fault',
  ]));

test('red-before-green: a scenario no layer catches reads `nothing` in the table', () => {
  const table = renderGuardTable(rows);
  for (const g of rows) {
    const line = table.split('\n').find((l) => l.startsWith(`| ${g.id} |`))!;
    const missed = Object.values(g.expected).every((c) => c !== 'caught');
    expect(line.endsWith('| nothing |'), g.id).toBe(missed);
  }
});

test('evals/GUARDS.md is the rendered table', () =>
  expect(readFileSync(join(repoRoot(), 'evals/GUARDS.md'), 'utf8')).toBe(renderGuardTable(rows)));

test('the table is rendered from the expected values alone: nothing is performed', () => {
  const never = () => {
    throw new Error('performed');
  };
  expect(renderGuardTable(guards(never, never))).toBe(renderGuardTable(rows));
});

test('replay: G15 and G17 are caught in CI', () => {
  const table = renderGuardTable(rows).split('\n');
  const columns = table.find((l) => l.startsWith('| id |'))!.split(' | ');
  for (const id of ['G15', 'G17']) {
    const row = rows.find((g) => g.id === id)!;
    expect(row.observe(), id).toMatchObject({ replay: 'caught' });
    const cells = table.find((l) => l.startsWith(`| ${id} |`))!.split(' | ');
    expect(cells[columns.indexOf('CI replay')], id).toBe('caught');
  }
}, 120_000);
