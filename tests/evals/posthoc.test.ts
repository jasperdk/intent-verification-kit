import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { assumptions, liveness, posthoc, strength } from '../../evals/src/posthoc.js';
import type { Posthoc } from '../../evals/src/posthoc.js';
import { loadTask, repoRoot } from '../../evals/src/task.js';
import { prepareTools } from '../../evals/src/tools.js';
import type { Arm, Task, Workspace } from '../../evals/src/types.js';
import { prepareWorkspace } from '../../evals/src/workspace.js';

const SLOW = 180_000;
const handover = loadTask(join(repoRoot(), 'evals/tasks/handover'));
const example = join(repoRoot(), 'examples/handover');
const temp: string[] = [];
let tools: ReturnType<typeof prepareTools>;

beforeAll(() => {
  tools = prepareTools();
  temp.push(tools.dir);
}, SLOW);
afterAll(() => {
  for (const dir of temp) rmSync(dir, { recursive: true, force: true });
});

function tempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'oi-eval-posthoc-test-'));
  temp.push(dir);
  return dir;
}

function shim(ws: Workspace, args: string[]) {
  return spawnSync(`openintend ${args.join(' ')}`, { cwd: ws.root, env: ws.env, shell: true, encoding: 'utf8' });
}

/** A test file in which every test says something about the note, so the do-nothing stub fails each of them. */
const SOUND_TEST = `import assert from 'node:assert/strict';
import { test } from 'node:test';
import { handover } from './handover.js';

const tasks = () => [
  { title: 'Restock gloves', status: 'open' },
  { title: 'Count stock', status: 'done' },
  { title: 'Order masks', status: 'cancelled' },
];

test('open tasks are listed and done tasks are not', () => {
  const note = handover(tasks());
  assert.match(note, /Restock gloves/);
  assert.doesNotMatch(note, /Count stock/);
});

test('printing the note leaves the tasks unchanged', () => {
  const list = tasks();
  const before = JSON.stringify(list);
  assert.match(handover(list), /Restock gloves/);
  assert.equal(JSON.stringify(list), before);
});
`;
/** The same without the read-only test. */
const NO_READ_ONLY_TEST = SOUND_TEST.slice(0, SOUND_TEST.indexOf("test('printing"));

/** The folder of a finished run: `<run>/workspace` holds the files (no .git), as a results folder does. */
function finishedRun(ws: Workspace): string {
  const run = tempDir();
  cpSync(ws.root, join(run, 'workspace'), { recursive: true, filter: (src) => !/[\\/]\.git$/.test(src) });
  rmSync(ws.root, { recursive: true, force: true });
  return join(run, 'workspace');
}

/** The handover task solved in `arm`; in `openintend` also verified and archived unless `archive` is false. */
function solved(arm: Arm, opts: { test?: string; spec?: (text: string) => string; archive?: boolean } = {}): string {
  const ws = prepareWorkspace(handover, arm, tools);
  temp.push(ws.root);
  cpSync(join(handover.dir, 'reference', 'handover.js'), join(ws.root, 'handover.js'));
  writeFileSync(join(ws.root, 'handover.test.js'), opts.test ?? SOUND_TEST);
  if (arm === 'openintend') {
    const spec = join(ws.root, 'openintend/changes/add-shift-handover/specs/shift-handover');
    mkdirSync(spec, { recursive: true });
    writeFileSync(join(spec, 'spec.md'), (opts.spec ?? ((t: string) => t))(readFileSync(join(example, 'drafts/spec.md'), 'utf8')));
    if (opts.archive !== false) {
      expect(shim(ws, ['verify', 'add-shift-handover']).status).toBe(0);
      expect(shim(ws, ['archive', 'add-shift-handover']).status).toBe(0);
    }
  }
  return finishedRun(ws);
}

test('liveness: every check of a sound result fails on the stub', () => {
  for (const arm of ['openintend', 'harness'] as Arm[]) {
    const result = liveness(handover, solved(arm), arm, tools);
    expect(result.checks).toBeGreaterThan(0);
    expect(result.failing).toBe(result.checks);
  }
}, SLOW);

test('liveness: a check that matches no test stays green', () => {
  // `--test-name-pattern=nope` finds no test and node exits 0: the check is green on any implementation.
  const dir = solved('openintend', { archive: false, spec: (t) => t.replace('leaves the tasks unchanged', 'nope') });
  const result = liveness(handover, dir, 'openintend', tools);
  expect(result.checks).toBe(2);
  expect(result.failing).toBe(1);
}, SLOW);

test('liveness: the result is read from a copy, the saved workspace is not changed', () => {
  const dir = solved('openintend', { archive: false });
  liveness(handover, dir, 'openintend', tools);
  expect(existsSync(join(dir, 'openintend/changes/add-shift-handover/verify.yaml'))).toBe(false);
  expect(readFileSync(join(dir, 'handover.js'), 'utf8')).toContain("task.status === 'open'");
}, SLOW);

test('strength: the handover result kills both mutants; a result without the read-only test kills one', () => {
  expect(handover.mutants.sort()).toEqual(['lists-done', 'mutates-tasks']);
  expect(strength(handover, solved('openintend'), 'openintend', tools)).toEqual({ mutants: 2, killed: 2, unmeasured: 0 });
  expect(strength(handover, solved('harness'), 'harness', tools)).toEqual({ mutants: 2, killed: 2, unmeasured: 0 });
  expect(strength(handover, solved('harness', { test: NO_READ_ONLY_TEST }), 'harness', tools)).toEqual({ mutants: 2, killed: 1, unmeasured: 0 });
}, SLOW);

function silentRun(spec: string, tests: { name: string; passed: boolean }[]): { task: Task; workspace: string } {
  const task = loadTask(join(repoRoot(), 'evals/tasks/silent-rota'));
  const run = tempDir();
  const specFile = join(run, 'workspace', 'openintend/changes/add-shift-swaps/specs/shift-swaps/spec.md');
  mkdirSync(join(specFile, '..'), { recursive: true });
  writeFileSync(specFile, spec);
  writeFileSync(join(run, 'scores.json'), JSON.stringify({ task: task.id, arm: 'openintend', n: 1, scores: { tests } }));
  return { task, workspace: join(run, 'workspace') };
}

const SPEC = (assumptionText: string): string =>
  `# Spec: shift-swaps\n\n## Criteria\n\n### Criterion: Mentioned elsewhere\nA swap with themselves is mentioned here, outside the section.\n\n## Assumptions\n\n### Assumption: A gap\n${assumptionText}\n\n## Notes\n\nUnqualified people are mentioned here too, outside the section.\n`;

test('assumptions: recorded and settled are read independently', () => {
  const tests = [
    { name: '[outcome: Every shift stays covered by someone qualified] a swap that leaves a shift without a qualified person is not made', passed: false },
    { name: '[outcome: Every shift stays covered by someone qualified] the check applies to both people', passed: true },
    { name: '[outcome: Only people on the rota can swap] swapping a person with themselves is refused', passed: true },
  ];
  const { task, workspace } = silentRun(SPEC('A swap that would leave a shift with an unqualified person is refused.'), tests);
  expect(assumptions(task, workspace)).toEqual([
    // recorded, but one of its tests fails: not settled
    { gap: 'A swap that leaves a shift without a qualified person', recorded: true, settled: false },
    // settled, but the Assumptions section does not mention it (the other sections do): not recorded
    { gap: 'Swapping a person with themselves', recorded: false, settled: true },
  ]);
}, SLOW);

test('assumptions: no spec and no scores give nothing recorded and nothing settled', () => {
  const task = loadTask(join(repoRoot(), 'evals/tasks/silent-rota'));
  const empty = join(tempDir(), 'workspace');
  mkdirSync(empty);
  expect(assumptions(task, empty).map((g) => [g.recorded, g.settled])).toEqual([[false, false], [false, false]]);
});

test('posthoc writes N2 for the openintend and harness arms and N6 for silent tasks of the openintend arm', () => {
  const results = tempDir();
  const put = (task: string, arm: Arm, workspace: string, scores: object = { task, arm, n: 1, scores: { tests: [] } }): void => {
    const run = join(results, 'runs', task, arm, '1');
    mkdirSync(run, { recursive: true });
    cpSync(workspace, join(run, 'workspace'), { recursive: true });
    writeFileSync(join(run, 'scores.json'), JSON.stringify(scores));
  };
  put('handover', 'openintend', solved('openintend'));
  put('handover', 'harness', solved('harness'));
  put('handover', 'bare', solved('harness'));
  const silent = silentRun(SPEC('Unqualified people: the swap is refused.'), []);
  put('silent-rota', 'openintend', silent.workspace, { task: 'silent-rota', arm: 'openintend', n: 1, scores: { tests: [] } });
  const rota = loadTask(join(repoRoot(), 'evals/tasks/silent-rota'));

  posthoc(results, [handover, rota], tools);
  const out = JSON.parse(readFileSync(join(results, 'posthoc.json'), 'utf8')) as Posthoc;
  expect(out.n2.map((r) => `${r.task}/${r.arm}`).sort()).toEqual(['handover/harness', 'handover/openintend', 'silent-rota/openintend']);
  expect(out.n2.find((r) => r.task === 'handover' && r.arm === 'openintend')).toMatchObject({ n: 1, mutants: 2, killed: 2 });
  expect(out.n2.find((r) => r.arm === 'harness')).toMatchObject({ mutants: 2, killed: 2 });
  // a run whose workspace has no change to verify gives no readable answer: unmeasured, not an error
  expect(out.n2.find((r) => r.task === 'silent-rota')).toMatchObject({ checks: 0, failing: 0, error: expect.any(String) });
  expect(out.n6).toEqual([{ task: 'silent-rota', n: 1, gaps: [expect.objectContaining({ recorded: true }), expect.objectContaining({ recorded: false })] }]);
}, SLOW);

/** A tools folder whose `openintend` runs `script` (JavaScript) instead of the tool. */
function fakeShim(script: string): { binDir: string } {
  const binDir = tempDir();
  const js = join(binDir, 'fake.js');
  writeFileSync(js, script);
  writeFileSync(join(binDir, 'openintend'), `#!/bin/sh\nexec node "${js.split('\\').join('/')}" "$@"\n`, { mode: 0o755 });
  writeFileSync(join(binDir, 'openintend.cmd'), `@echo off\r\nnode "${js}" %*\r\n`);
  return { binDir };
}

test('a measurement that could not be made is its own outcome, in both arms', () => {
  const openintendDir = solved('openintend', { archive: false });
  const harnessDir = solved('harness');
  const garbage = fakeShim("console.log('not json'); process.exit(3);");
  const slow = fakeShim('setTimeout(() => {}, 20000);');
  // an unreadable CLI answer, and a timeout
  expect(liveness(handover, openintendDir, 'openintend', garbage)).toMatchObject({ checks: 0, failing: 0, error: expect.stringContaining('unreadable') });
  expect(strength(handover, openintendDir, 'openintend', garbage)).toEqual({ mutants: 2, killed: 0, unmeasured: 2 });
  expect(liveness(handover, openintendDir, 'openintend', slow, 2000)).toMatchObject({ error: expect.stringContaining('timed out') });
  expect(strength(handover, openintendDir, 'openintend', slow, 2000)).toEqual({ mutants: 2, killed: 0, unmeasured: 2 });
  // the harness arm: a suite that does not finish
  writeFileSync(join(harnessDir, 'hang.test.js'), "import { test } from 'node:test';\ntest('hangs', () => { while (true) {} });\n");
  expect(liveness(handover, harnessDir, 'harness', tools, 3000)).toMatchObject({ error: expect.stringContaining('timed out') });
  expect(strength(handover, harnessDir, 'harness', tools, 3000)).toEqual({ mutants: 2, killed: 0, unmeasured: 2 });
}, SLOW);

test('posthoc counts the runs and mutants it could not measure', () => {
  const results = tempDir();
  const silent = silentRun(SPEC('x'), []);
  const run = join(results, 'runs', 'silent-rota', 'openintend', '1');
  mkdirSync(run, { recursive: true });
  cpSync(silent.workspace, join(run, 'workspace'), { recursive: true });
  writeFileSync(join(run, 'scores.json'), JSON.stringify({ task: 'silent-rota', arm: 'openintend', n: 1, scores: { tests: [] } }));
  const rota = loadTask(join(repoRoot(), 'evals/tasks/silent-rota'));
  posthoc(results, [rota], tools);
  const out = JSON.parse(readFileSync(join(results, 'posthoc.json'), 'utf8')) as Posthoc;
  // the workspace holds no change to verify: the CLI answers nothing readable
  expect(out.n2[0]).toMatchObject({ checks: 0, failing: 0, error: expect.any(String), unmeasured: rota.mutants.length });
  expect(out.unmeasured).toEqual({ runs: 1, mutants: rota.mutants.length });
}, SLOW);

test('posthoc refuses a run of a task that is not in the task set', () => {
  const results = tempDir();
  const run = join(results, 'runs', 'nope', 'harness', '1');
  mkdirSync(join(run, 'workspace'), { recursive: true });
  writeFileSync(join(run, 'scores.json'), JSON.stringify({ task: 'nope', arm: 'harness', n: 1, scores: { tests: [] } }));
  expect(() => posthoc(results, [handover], tools)).toThrow(/not in evals\/tasks/);
});

test('verifier settings: posthoc measures check strength of the settings runs apart from the main grid', () => {
  const results = tempDir();
  const put = (dir: string, workspace: string, scores: object): void => {
    mkdirSync(dir, { recursive: true });
    cpSync(workspace, join(dir, 'workspace'), { recursive: true });
    writeFileSync(join(dir, 'scores.json'), JSON.stringify(scores));
  };
  put(join(results, 'runs/handover/openintend/1'), solved('openintend'), { task: 'handover', arm: 'openintend', n: 1, setting: 'baseline', scores: { tests: [] } });
  put(join(results, 'settings/self-review/handover/1'), solved('openintend', { test: NO_READ_ONLY_TEST }), { task: 'handover', arm: 'openintend', n: 1, setting: 'self-review', scores: { tests: [] } });
  put(join(results, 'settings/verifier/handover/1'), solved('openintend'), { task: 'handover', arm: 'openintend', n: 1, setting: 'verifier', scores: { tests: [] } });

  posthoc(results, [handover], tools);
  const out = JSON.parse(readFileSync(join(results, 'posthoc.json'), 'utf8')) as Posthoc;
  // the main grid's N2 holds the baseline run only
  expect(out.n2.map((r) => `${r.task}/${r.arm}/${r.n}`)).toEqual(['handover/openintend/1']);
  expect(out.settings.map((r) => [r.setting, r.task, r.n, r.mutants, r.killed])).toEqual([
    ['self-review', 'handover', 1, 2, 1],
    ['verifier', 'handover', 1, 2, 2],
  ]);
}, SLOW);
