import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { parseTag } from '../../evals/src/acceptance.js';
import { checkTask, listTasks } from '../../evals/src/task.js';

const tasks = listTasks().filter((t) => t.id !== 'handover');

/** The names of the acceptance tests of a task, read from the `test('...')` calls of its files. */
function acceptanceNames(dir: string): string[] {
  const folder = join(dir, 'acceptance');
  return readdirSync(folder)
    .filter((f) => /\.test\.[cm]?js$/.test(f))
    .flatMap((f) => [...readFileSync(join(folder, f), 'utf8').matchAll(/^test\((['"`])(.*)\1,/gm)].map((m) => m[2]));
}

test('part one is present', () =>
  expect(tasks.map((t) => t.id)).toEqual(
    expect.arrayContaining(['plain-slug', 'plain-tally', 'plain-duration', 'silent-reminders', 'silent-reorder', 'silent-rota']),
  ));

test.each(tasks)('$id has at least three mutants and six acceptance tests', (t) => {
  expect(t.mutants.length).toBeGreaterThanOrEqual(3);
  const names = acceptanceNames(t.dir);
  expect(names.length).toBeGreaterThanOrEqual(6);
  for (const name of names) expect(parseTag(name), name).not.toBeNull();
});

test.each(tasks.filter((t) => t.kind === 'silent'))('$id has two gaps whose answers the intent does not state', (t) => {
  expect(t.gaps).toHaveLength(2);
  for (const g of t.gaps) {
    expect(g.mentions.length).toBeGreaterThan(0);
    expect(g.tests.length).toBeGreaterThan(0);
    for (const m of g.mentions) expect(t.request.toLowerCase()).not.toContain(m.toLowerCase());
  }
});

// `checkTask` reports an outcome or constraint of the intent that no acceptance test is tagged to.
test.each(tasks)('$id: every outcome and constraint has an acceptance test', (t) => {
  expect(checkTask(t).filter((p) => /has no acceptance test/.test(p))).toEqual([]);
}, 120_000);
