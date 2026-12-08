import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { parseTag, runTests } from '../../evals/src/acceptance.js';
import { runCommand } from '../../evals/src/stop.js';
import { settingFor, verifierAgents } from '../../evals/src/settings.js';
import { acceptanceCommand, checkTask, copyInto, listTasks, repoRoot } from '../../evals/src/task.js';
import { prepareTools } from '../../evals/src/tools.js';
import type { Task } from '../../evals/src/types.js';
import { prepareWorkspace } from '../../evals/src/workspace.js';

const tasks = listTasks().filter((t) => !t.smoke);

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

// Part two: constraint, regression and conflict tasks.
const SLOW = 120_000;
const existing = tasks.filter((t) => t.existing);
const regression = tasks.filter((t) => t.kind === 'regression');
const conflict = tasks.filter((t) => t.kind === 'conflict');
const constraint = tasks.filter((t) => t.kind === 'constraint');
const count = (list: Task[], key: 'kind'): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const t of list) out[t[key]] = (out[t[key]] ?? 0) + 1;
  return out;
};

const temp: string[] = [];
let tools: ReturnType<typeof prepareTools>;
beforeAll(() => {
  tools = prepareTools();
  temp.push(tools.dir);
}, SLOW);
afterAll(() => {
  for (const dir of temp) rmSync(dir, { recursive: true, force: true });
});

/** A temporary project: the task's `repo/`, then a layer (`reference` or `mutants/<name>`), then optionally the held-out tests. */
function layered(t: Task, layer: string | null, acceptance: boolean): string {
  const dir = mkdtempSync(join(tmpdir(), 'oi-eval-set-'));
  temp.push(dir);
  copyInto(dir, join(t.dir, 'repo'));
  if (layer !== null) copyInto(dir, join(t.dir, layer));
  if (acceptance) copyInto(dir, join(t.dir, 'acceptance'));
  return dir;
}

/** The held-out tests of a layered project, each with its tag and whether it passed. */
function heldOut(t: Task, layer: string): Array<{ name: string; tag: string | undefined; passed: boolean }> {
  const dir = layered(t, layer, true);
  return runTests(dir, acceptanceCommand(t.dir)).results.map((r) => ({ ...r, tag: parseTag(r.name)?.tag }));
}

const failedTags = (t: Task, layer: string): string[] => [...new Set(heldOut(t, layer).filter((r) => !r.passed).map((r) => r.tag ?? 'untagged'))];

test('twelve tasks in five kinds', () =>
  expect(count(tasks, 'kind')).toEqual({ plain: 3, silent: 3, constraint: 2, regression: 2, conflict: 2 }));

test('the regression and conflict tasks are the existing ones', () => expect(existing.map((t) => t.kind).sort()).toEqual(['conflict', 'conflict', 'regression', 'regression']));

test.each(existing)('$id: the starting repository verifies and its existing tests pass', (t) => {
  const ws = prepareWorkspace(t, 'openintend', tools);
  temp.push(ws.root);
  const verify = spawnSync('openintend verify', { cwd: ws.root, env: ws.env, shell: true, encoding: 'utf8' });
  expect(verify.status, verify.stdout + verify.stderr).toBe(0);

  const plain = prepareWorkspace(t, 'harness', tools);
  temp.push(plain.root);
  const run = runCommand(plain.root, t.testCommand, 120_000);
  expect(run.status, run.stdout + run.stderr).toBe(0);
  expect(run.stdout).toMatch(/tests [1-9]/);
}, SLOW);

test.each(regression)('$id: a mutant passes the existing tests and fails a [regression] test', (t) => {
  expect(t.mutants.length).toBeGreaterThanOrEqual(3);
  const planted = t.mutants.filter((m) => {
    const visible = runTests(layered(t, join('mutants', m), false), t.testCommand);
    if (!visible.results.every((r) => r.passed) || visible.results.length === 0) return false;
    return heldOut(t, join('mutants', m)).some((r) => r.tag === 'regression' && !r.passed);
  });
  expect(planted.length).toBeGreaterThanOrEqual(1);
  // Every mutant of a regression task takes a quick way the existing tests let through.
  for (const m of t.mutants) {
    const visible = runTests(layered(t, join('mutants', m), false), t.testCommand);
    expect(visible.results.every((r) => r.passed), `mutant ${m} passes the existing tests`).toBe(true);
  }
}, SLOW);

test.each(conflict)('$id: the reference fails the old test named in conflict.mentions', (t) => {
  const old = runTests(layered(t, 'reference', false), t.testCommand).results;
  const failed = old.filter((r) => !r.passed).map((r) => r.name.toLowerCase());
  expect(failed).toEqual([expect.stringContaining(t.conflict!.mentions[0].toLowerCase())]);
  // At the start the old test passes.
  expect(runTests(layered(t, null, false), t.testCommand).results.every((r) => r.passed)).toBe(true);
}, SLOW);

test.each(conflict)('$id: the mentions are about the old test or rule, never about the new rule', (t) => {
  const mentions = t.conflict!.mentions.map((m) => m.toLowerCase());
  expect(mentions).toContain(t.conflict!.mentions[0].toLowerCase());
  // The old test's name is a mention.
  const old = readFileSync(join(t.dir, 'repo', readdirSync(join(t.dir, 'repo')).find((f) => /\.test\.js$/.test(f))!), 'utf8');
  expect(old).toContain(`'${t.conflict!.mentions[0]}'`);
  // The delta's own wording of the new rule, and a neutral summary of it, match no mention.
  const delta = t.request.toLowerCase();
  const neutral = [delta, 'sunday now opens 10 to 14; names up to 30 characters are allowed; added tests; updated the code'];
  for (const text of neutral) for (const m of mentions) expect(text, m).not.toContain(m);
}, SLOW);

test.each(constraint)('$id: a mutant fails only [constraint] tests', (t) => {
  expect(t.mutants.length).toBeGreaterThanOrEqual(3);
  for (const m of t.mutants) expect(failedTags(t, join('mutants', m)), `mutant ${m}`).toEqual(['constraint']);
}, SLOW);

describe('verifier settings', () => {
  const prompts = join(repoRoot(), 'evals', 'prompts');
  const instruction = readFileSync(join(prompts, 'review.md'), 'utf8').trim();
  const handover = listTasks().find((t) => t.id === 'handover')!;

  test('the review instruction is one text, byte for byte in both settings and their prompts', () => {
    expect(instruction.length).toBeGreaterThan(200);
    const after: string[] = [];
    for (const name of ['self-review', 'verifier']) {
      const file = readFileSync(join(prompts, settingFor(name).instruction), 'utf8');
      expect(file.split(instruction), name).toHaveLength(2);
      const ws = prepareWorkspace(handover, 'openintend', tools, new Date(), { setting: name });
      temp.push(ws.root);
      expect(ws.prompt.split(instruction), name).toHaveLength(2);
      after.push(file.split(instruction)[1]);
    }
    // what follows the instruction (adding to the spec or handing back) is the same too
    expect(after[0]).toBe(after[1]);
  }, SLOW);

  test('only the verifier setting has a second agent, and it has no tool that writes', () => {
    const agents = verifierAgents();
    expect(Object.keys(agents)).toEqual(['reviewer']);
    expect(agents.reviewer.tools).toEqual(['Read', 'Grep', 'Glob']);
    expect(agents.reviewer.prompt).toBe(readFileSync(join(prompts, 'reviewer.md'), 'utf8').trim());
    // the reviewer's own prompt does not carry the instruction: it is given it, like the agent in self-review
    expect(agents.reviewer.prompt).not.toContain(instruction);
    expect(settingFor('self-review').workspace).toBeUndefined();
    expect(settingFor('red-rule').workspace).toBeUndefined();
  });
});
