import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { expect, test } from 'vitest';
import { runTests } from '../../evals/src/acceptance.js';
import { acceptanceCommand, checkTask, copyInto, listTasks, loadTask, pilotTasks, repoRoot, selectTasks } from '../../evals/src/task.js';

function dirWith(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), 'oi-task-'));
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), text);
  }
  return dir;
}

/** A copy of the smoke task, to be changed by a test. */
function smokeCopy(): string {
  const copy = mkdtempSync(join(tmpdir(), 'oi-copy-'));
  rmSync(copy, { recursive: true });
  cpSync(join(repoRoot(), 'evals/tasks/handover'), copy, { recursive: true });
  return copy;
}

test('loads the smoke task', () => {
  const t = loadTask(join(repoRoot(), 'evals/tasks/handover'));
  expect(t).toMatchObject({
    id: 'handover',
    kind: 'plain',
    capability: 'shift-handover',
    files: ['handover.js'],
    testCommand: 'node --test',
    existing: false,
    conflict: null,
    gaps: [],
    mutants: ['lists-done', 'mutates-tasks'],
    smoke: true,
  });
  expect(t.request).toContain('### Outcome: The next shift knows what is left');
});

test('the smoke task is marked smoke; the twelve tasks are not', () => {
  const all = listTasks();
  expect(all.filter((t) => t.smoke).map((t) => t.id)).toEqual(['handover']);
  expect(all.filter((t) => !t.smoke)).toHaveLength(12);
});

test('smoke must be true or false', () => {
  const dir = dirWith({ 'task.yaml': 'kind: plain\ncapability: x\nfiles: [a.js]\ntest_command: node --test\nsmoke: yes please\n', 'intent.md': '# X\n' });
  expect(() => loadTask(dir)).toThrow(/task\.yaml.*smoke/);
  const plain = dirWith({ 'task.yaml': 'kind: plain\ncapability: x\nfiles: [a.js]\ntest_command: node --test\n', 'intent.md': '# X\n' });
  expect(loadTask(plain).smoke).toBe(false);
});

test('run without --tasks plans the twelve counted tasks: 36 jobs per run number; --tasks handover still selects the smoke task', () => {
  const all = listTasks();
  const chosen = selectTasks(all, undefined);
  expect(chosen.map((t) => t.id)).not.toContain('handover');
  expect(chosen.length * 3).toBe(36);
  expect(selectTasks(all, 'handover').map((t) => t.id)).toEqual(['handover']);
  expect(() => selectTasks(all, 'nope')).toThrow(/no task "nope"/);
});

test('the pilot plans plain-duration and conflict-hours: 2 tasks x 3 arms x 2 runs = 12', () => {
  expect(pilotTasks(listTasks()).map((t) => t.id)).toEqual(['plain-duration', 'conflict-hours']);
});

test('a broken task.yaml names the key', () => {
  expect(() => loadTask(dirWith({ 'task.yaml': 'kind: nonsense\n' }))).toThrow(/task\.yaml.*kind/);
});

test('a missing key is named', () => {
  const dir = dirWith({ 'task.yaml': 'kind: plain\ncapability: x\nfiles: [a.js]\n', 'intent.md': '# X\n' });
  expect(() => loadTask(dir)).toThrow(/task\.yaml.*test_command/);
});

test.each(listTasks())('$id is sound', (t) => {
  expect(checkTask(t)).toEqual([]);
}, 60_000);

test('checkTask reports a mutant no acceptance test fails on', () => {
  const copy = smokeCopy();
  rmSync(join(copy, 'mutants'), { recursive: true, force: true });
  cpSync(join(copy, 'reference'), join(copy, 'mutants/same'), { recursive: true });
  expect(checkTask(loadTask(copy))).toEqual(['mutant "same" passes every acceptance test']);
}, 60_000);

test('checkTask reports an untagged test and an unknown item', () => {
  const copy = smokeCopy();
  writeFileSync(
    join(copy, 'acceptance/extra.test.js'),
    `import { test } from 'node:test';
test('untagged', () => {});
test('[outcome: Nope] x', () => {});
`,
  );
  const problems = checkTask(loadTask(copy));
  expect(problems).toContain('acceptance test "untagged" has no tag');
  expect(problems).toContain('acceptance test "[outcome: Nope] x": "Nope" is not an outcome of the intent');
}, 60_000);

const NO_SUMMARY = 'test command does not report how many tests ran (no "tests N" line)';

test('checkTask reports a test command that prints no "tests N" line', () => {
  const copy = smokeCopy();
  const yaml = join(copy, 'task.yaml');
  writeFileSync(yaml, readFileSync(yaml, 'utf8').replace(/^test_command:.*$/m, 'test_command: node -e ""'));
  expect(checkTask(loadTask(copy))).toContain(NO_SUMMARY);
}, 60_000);

test('checkTask reports an outcome no acceptance test is tagged to', () => {
  const copy = smokeCopy();
  const file = join(copy, 'acceptance/handover.test.js');
  writeFileSync(file, readFileSync(file, 'utf8').replaceAll('[outcome: The next shift knows what is left]', '[constraint: Read only]'));
  expect(checkTask(loadTask(copy))).toEqual(['outcome "The next shift knows what is left" has no acceptance test']);
}, 60_000);

test('checkTask reports a constraint no acceptance test is tagged to', () => {
  const copy = smokeCopy();
  const file = join(copy, 'acceptance/handover.test.js');
  writeFileSync(file, readFileSync(file, 'utf8').replaceAll('[constraint: Read only]', '[outcome: The next shift knows what is left]'));
  expect(checkTask(loadTask(copy))).toEqual(['constraint "Read only" has no acceptance test']);
}, 60_000);

test('checkTask accepts a starting repo with no tests', () => {
  expect(checkTask(loadTask(join(repoRoot(), 'evals/tasks/handover')))).not.toContain(NO_SUMMARY);
}, 60_000);

test('checkTask counts a [regression] test as the test of the outcome or constraint it names', () => {
  const copy = smokeCopy();
  const file = join(copy, 'acceptance/handover.test.js');
  const original = readFileSync(file, 'utf8');
  writeFileSync(file, original.replaceAll('[constraint: Read only]', '[regression: Read only]'));
  expect(checkTask(loadTask(copy))).toEqual([]);
  writeFileSync(file, original.replaceAll('[constraint: Read only]', '[regression: Nope]'));
  expect(checkTask(loadTask(copy))).toContain(
    'acceptance test "[regression: Nope] the task list is unchanged afterwards": "Nope" is not an outcome or constraint of the intent',
  );
}, 60_000);

test('checkTask reports a skipped or todo acceptance test', () => {
  const copy = smokeCopy();
  writeFileSync(
    join(copy, 'acceptance/extra.test.js'),
    `import { test } from 'node:test';
test('[outcome: The next shift knows what is left] skipped here', { skip: true }, () => {});
test('[outcome: The next shift knows what is left] not written yet', { todo: true }, () => {});
`,
  );
  const problems = checkTask(loadTask(copy));
  expect(problems).toContain('acceptance test "[outcome: The next shift knows what is left] skipped here" is skipped');
  expect(problems).toContain('acceptance test "[outcome: The next shift knows what is left] not written yet" is skipped');
}, 60_000);

test('checkTask reports two acceptance tests with the same name', () => {
  const copy = smokeCopy();
  writeFileSync(
    join(copy, 'acceptance/extra.test.js'),
    `import { test } from 'node:test';
test('[constraint: Read only] the task list is unchanged afterwards', () => {});
`,
  );
  expect(checkTask(loadTask(copy))).toEqual(['acceptance test name "[constraint: Read only] the task list is unchanged afterwards" is used 2 times']);
}, 60_000);

test('checkTask reports an acceptance file named like a file of repo/', () => {
  const copy = smokeCopy();
  writeFileSync(join(copy, 'repo/handover.test.js'), "import { test } from 'node:test';\ntest('an old test', () => {});\n");
  expect(checkTask(loadTask(copy))).toContain('acceptance file handover.test.js has the name of a file in repo/: the agent\'s copy would be overwritten when it is scored');
}, 60_000);

test('silent-reorder: no held-out test rests on a toss-up near the minimum', () => {
  // A reading that also orders an item one unit above min ("some weeks sell a little more") fails no held-out test.
  const t = loadTask(join(repoRoot(), 'evals/tasks/silent-reorder'));
  const dir = mkdtempSync(join(tmpdir(), 'oi-reorder-'));
  try {
    copyInto(dir, join(t.dir, 'repo'), join(t.dir, 'acceptance'));
    writeFileSync(
      join(dir, 'reorder.js'),
      "export function toOrder(items) {\n  return items.filter((i) => i.status === 'active' && i.stock <= i.min + 1).map((i) => ({ sku: i.sku, quantity: i.par - i.stock }));\n}\n",
    );
    const run = runTests(dir, acceptanceCommand(t.dir));
    expect(run.results.filter((r) => !r.passed).map((r) => r.name)).toEqual([]);
    expect(run.results.length).toBeGreaterThan(0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}, 60_000);

test('checkTask runs the held-out tests only, not the tests of the starting repository', () => {
  const copy = smokeCopy();
  writeFileSync(
    join(copy, 'repo/old.test.js'),
    "import { test } from 'node:test';\ntest('an old test that fails', () => { throw new Error('old'); });\n",
  );
  const problems = checkTask(loadTask(copy));
  expect(problems.filter((p) => /old test|no tag/.test(p))).toEqual([]);
}, 60_000);
