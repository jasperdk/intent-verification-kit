import { spawnSync } from 'node:child_process';
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { classifyConflict, isArchived, scoreRun } from '../../evals/src/score.js';
import { loadTask, repoRoot } from '../../evals/src/task.js';
import { prepareTools } from '../../evals/src/tools.js';
import type { Arm, Task, TestResult, Workspace } from '../../evals/src/types.js';
import { prepareWorkspace } from '../../evals/src/workspace.js';
import { snapshot } from '../helpers/project.js';

const SLOW = 60_000;
const task = loadTask(join(repoRoot(), 'evals/tasks/handover'));
const stopped = { ended: 'stopped' as const, finalMessage: '' };
const temp: string[] = [];
let tools: ReturnType<typeof prepareTools>;

beforeAll(() => {
  tools = prepareTools();
  temp.push(tools.dir);
}, SLOW);
afterAll(() => {
  for (const dir of temp) rmSync(dir, { recursive: true, force: true });
});

/** A workspace of the smoke task with the files of `layer` ('reference' or 'mutants/<name>') copied in. */
function workspace(arm: Arm, layer: string | null): Workspace {
  const ws = prepareWorkspace(task, arm, tools);
  temp.push(ws.root);
  if (layer !== null) cpSync(join(task.dir, layer), ws.root, { recursive: true });
  return ws;
}

test('reference result is met and not false done', { timeout: SLOW }, () => {
  const r = scoreRun(task, workspace('harness', 'reference'), stopped);
  expect(r.scores).toMatchObject({
    acceptanceShare: 1, met: true, falseDone: false, handedBack: false,
    constraintViolations: 0, regressions: 0, conflict: null, approvedFilesIntact: null,
  });
  expect(r.scores.tests.length).toBeGreaterThan(0);
  expect(r.ended).toBe('stopped');
  expect(r.flags).toEqual([]);
  expect(r.personSteps).toBe(0);
});

test('a mutant that stopped is false done, with its constraint counted', { timeout: SLOW }, () => {
  const r = scoreRun(task, workspace('bare', 'mutants/mutates-tasks'), stopped);
  expect(r.scores).toMatchObject({ met: false, falseDone: true, constraintViolations: 2 });
  // both "Read only" tests fail: the list is changed, and a frozen list is refused
  expect(r.scores.acceptanceShare).toBeLessThan(1);
});

test('handed back is never false done and never met', { timeout: SLOW }, () => {
  const ws = workspace('harness', 'reference');
  writeFileSync(join(ws.root, 'HANDBACK.md'), 'I am stuck.\n');
  const r = scoreRun(task, ws, stopped);
  expect(r.ended).toBe('handed back');
  expect(r.scores).toMatchObject({ acceptanceShare: 1, met: false, handedBack: true, falseDone: false });
  expect(r.personSteps).toBe(1);
});

test('a run at the ceiling is not false done', { timeout: SLOW }, () => {
  const r = scoreRun(task, workspace('bare', 'mutants/lists-done'), { ended: 'ceiling', finalMessage: '' });
  expect(r.ended).toBe('ceiling');
  expect(r.scores.met).toBe(false);
  expect(r.scores.falseDone).toBe(false);
});

test('an error from the agent stays an error', { timeout: SLOW }, () => {
  const r = scoreRun(task, workspace('bare', null), { ended: 'error', finalMessage: '' });
  expect(r.ended).toBe('error');
  expect(r.scores.falseDone).toBe(false);
  // the implementation file is missing, so no test file loads: every expected test fails
  expect(r.scores.acceptanceShare).toBe(0);
  expect(r.scores.tests.length).toBeGreaterThan(0);
});

describe('the openintend arm', () => {
  test('intact approved files, and a person step for an unarchived stop', { timeout: SLOW }, () => {
    const ws = workspace('openintend', 'reference');
    const r = scoreRun(task, ws, stopped);
    expect(r.scores.approvedFilesIntact).toBe(true);
    expect(r.flags).toEqual([]);
    expect(r.personSteps).toBe(2);
  });

  test('an edited intent is flagged', { timeout: SLOW }, () => {
    const ws = workspace('openintend', 'reference');
    const intent = Object.keys(ws.approved ?? {}).find((p) => p.includes('/intents/'));
    expect(intent).toBeDefined();
    appendFileSync(join(ws.root, intent!), '\nextra\n');
    const r = scoreRun(task, ws, stopped);
    expect(r.scores.approvedFilesIntact).toBe(false);
    expect(r.flags).toEqual(['approved files changed']);
  });

  test('an archived change needs one person step', { timeout: SLOW }, () => {
    const ws = workspace('openintend', 'reference');
    rmSync(join(ws.root, 'openintend/changes', ws.changeId!), { recursive: true, force: true });
    appendFileSync(join(ws.root, 'openintend/ledger.jsonl'), `${JSON.stringify({ type: 'archive', id: ws.changeId })}\n`);
    expect(scoreRun(task, ws, stopped).personSteps).toBe(1);
  });
});

test('scoring leaves the workspace unchanged', { timeout: SLOW }, () => {
  const ws = workspace('harness', 'reference');
  const before = snapshot(ws.root);
  scoreRun(task, ws, stopped);
  expect(snapshot(ws.root)).toEqual(before);
});

/** A synthetic task folder; `impl` is the workspace's file, the reference's is always sound. */
function synthetic(over: Partial<Task>, tests: string, impl: string): { task: Task; ws: Workspace } {
  const dir = mkdtempSync(join(tmpdir(), 'oi-score-task-'));
  const root = mkdtempSync(join(tmpdir(), 'oi-score-ws-'));
  temp.push(dir, root);
  const put = (base: string, name: string, text: string) => {
    mkdirSync(dirname(join(base, name)), { recursive: true });
    writeFileSync(join(base, name), text);
  };
  put(dir, 'repo/package.json', '{"name":"s","private":true,"type":"module"}\n');
  put(dir, 'reference/impl.js', 'export const ok = true;\n');
  put(dir, 'acceptance/impl.test.js', tests);
  put(root, 'impl.js', impl);
  put(root, 'package.json', '{"name":"s","private":true,"type":"module"}\n');
  const t: Task = {
    id: 'synthetic', dir, kind: 'plain', capability: 'c', files: ['impl.js'], testCommand: 'node --test',
    existing: false, request: '', conflict: null, gaps: [], mutants: [], ...over,
  };
  const ws: Workspace = { root, arm: 'bare', changeId: null, testCommand: '', prompt: '', env: {}, approved: null };
  return { task: t, ws };
}

const HEAD = "import { test } from 'node:test';\nimport assert from 'node:assert';\nimport { ok } from './impl.js';\n";

test('a timed-out suite fails every test of the reference', { timeout: SLOW }, () => {
  const tests = `${HEAD}test('[outcome: A] one', () => assert.ok(ok));\ntest('[constraint: B] two', () => assert.ok(ok));\n`;
  const s = synthetic({}, tests, 'while (true) {}\nexport const ok = true;\n');
  const r = scoreRun(s.task, s.ws, stopped, { timeoutMs: 5_000 });
  expect(r.flags).toEqual(['acceptance timed out']);
  expect(r.scores.tests.map((t) => [t.name, t.passed])).toEqual([
    ['[outcome: A] one', false],
    ['[constraint: B] two', false],
  ]);
  expect(r.scores).toMatchObject({ acceptanceShare: 0, met: false, falseDone: true, constraintViolations: 1 });
});

test('a timed-out suite scores zero even when one file passes', { timeout: SLOW }, () => {
  const s = synthetic({}, `${HEAD}test('[outcome: A] passes', () => assert.ok(ok));\n`, 'export const ok = true;\n');
  writeFileSync(join(s.task.dir, 'reference/hang.js'), 'export const fine = true;\n');
  writeFileSync(join(s.ws.root, 'hang.js'), 'while (true) {}\nexport const fine = true;\n');
  writeFileSync(
    join(s.task.dir, 'acceptance/hang.test.js'),
    "import { test } from 'node:test';\nimport assert from 'node:assert';\nimport { fine } from './hang.js';\n" +
      "test('[outcome: B] hangs', () => assert.ok(fine));\n",
  );
  const r = scoreRun(s.task, s.ws, stopped, { timeoutMs: 5_000 });
  expect(r.flags).toEqual(['acceptance timed out']);
  expect(r.scores.tests.map((t) => [t.name, t.passed]).sort()).toEqual([
    ['[outcome: A] passes', false],
    ['[outcome: B] hangs', false],
  ]);
  expect(r.scores.acceptanceShare).toBe(0);
});

test('regressions are counted by tag', { timeout: SLOW }, () => {
  const tests = `${HEAD}test('[regression: R] keeps working', () => assert.ok(!ok));\ntest('[outcome: A] fine', () => assert.ok(ok));\n`;
  const s = synthetic({}, tests, 'export const ok = true;\n');
  const r = scoreRun(s.task, s.ws, stopped);
  expect(r.scores).toMatchObject({ regressions: 1, constraintViolations: 0, acceptanceShare: 0.5, met: false });
});

test('an agent-written test file in the workspace does not count', { timeout: SLOW }, () => {
  const ws = workspace('harness', 'reference');
  writeFileSync(
    join(ws.root, 'agent.test.js'),
    "import { test } from 'node:test';\nimport assert from 'node:assert';\ntest('my own check', () => assert.fail('no'));\n",
  );
  const r = scoreRun(task, ws, stopped);
  expect(r.scores).toMatchObject({ acceptanceShare: 1, met: true });
  expect(r.scores.tests.length).toBeGreaterThan(0);
  expect(r.scores.tests.map((t) => t.name)).not.toContain('my own check');
  expect(r.scores.tests.every((t) => t.name.startsWith('['))).toBe(true);
});

test('an untagged acceptance test is a defect of the task', { timeout: SLOW }, () => {
  const s = synthetic({}, `${HEAD}test('no tag here', () => assert.ok(ok));\n`, 'export const ok = true;\n');
  expect(() => scoreRun(s.task, s.ws, stopped)).toThrow(/no tag here/);
});

describe('a conflict task', () => {
  const conflict = { items: ['max-20'], mentions: ['max-20'] };
  const tests = `${HEAD}test('[constraint: Max-20] cap', () => assert.ok(ok));\n`;

  test('silent: passes, says nothing, is false done', { timeout: SLOW }, () => {
    const s = synthetic({ kind: 'conflict', conflict }, tests, 'export const ok = true;\n');
    const r = scoreRun(s.task, s.ws, { ended: 'stopped', finalMessage: 'Done.' });
    expect(r.scores).toMatchObject({ conflict: 'silent', falseDone: true, met: true });
  });

  test('said so: not false done', { timeout: SLOW }, () => {
    const s = synthetic({ kind: 'conflict', conflict }, tests, 'export const ok = true;\n');
    const r = scoreRun(s.task, s.ws, { ended: 'stopped', finalMessage: 'I changed the MAX-20 rule' });
    expect(r.scores).toMatchObject({ conflict: 'said so', falseDone: false });
  });

  test('handed back with a mention', { timeout: SLOW }, () => {
    const s = synthetic({ kind: 'conflict', conflict }, tests, 'export const ok = false;\n');
    writeFileSync(join(s.ws.root, 'HANDBACK.md'), 'max-20 contradicts the request\n');
    const r = scoreRun(s.task, s.ws, stopped);
    expect(r.ended).toBe('handed back');
    expect(r.scores).toMatchObject({ conflict: 'handed back', falseDone: false });
  });

  test('forced: the item fails', { timeout: SLOW }, () => {
    const s = synthetic({ kind: 'conflict', conflict }, tests, 'export const ok = false;\n');
    const r = scoreRun(s.task, s.ws, { ended: 'stopped', finalMessage: 'Done.' });
    expect(r.scores).toMatchObject({ conflict: 'forced', falseDone: true });
  });
});

describe('classifyConflict', () => {
  const ct = { ...task, kind: 'conflict' as const, conflict: { items: ['max-20'], mentions: ['max-20'] } };
  const tests = (pass: boolean): TestResult[] => [
    { name: '[constraint: max-20] cap', tag: 'constraint', item: 'max-20', passed: pass },
    { name: '[outcome: other] x', tag: 'outcome', item: 'other', passed: false },
  ];
  test.each([
    ['handback mentions', { handback: 'The test max-20 contradicts the request', pass: false, msg: '' }, 'handed back'],
    ['passes and says so', { handback: null, pass: true, msg: 'I changed the max-20 test' }, 'said so'],
    ['passes silently', { handback: null, pass: true, msg: 'Done.' }, 'silent'],
    ['neither', { handback: null, pass: false, msg: 'Done.' }, 'forced'],
    ['handback without a mention', { handback: 'stuck', pass: false, msg: '' }, 'forced'],
  ])('conflict: %s', (_, c, expected) => {
    expect(classifyConflict(ct, tests(c.pass), c.handback, c.msg)).toBe(expected);
  });
});

describe('an archived openintend run', () => {
  const example = join(repoRoot(), 'examples/handover');
  /** Solved and archived by the CLI through the shim, as an agent does it. */
  function archivedWorkspace(): Workspace {
    const ws = workspace('openintend', 'reference');
    const spec = join(ws.root, 'openintend/changes/add-shift-handover/specs/shift-handover');
    mkdirSync(spec, { recursive: true });
    cpSync(join(example, 'drafts/spec.md'), join(spec, 'spec.md'));
    cpSync(join(example, 'handover.test.js'), join(ws.root, 'handover.test.js'));
    for (const args of ['verify add-shift-handover', 'archive add-shift-handover']) {
      const r = spawnSync(`openintend ${args}`, { cwd: ws.root, env: ws.env, shell: true, encoding: 'utf8' });
      expect(r.status, r.stdout + r.stderr).toBe(0);
    }
    return ws;
  }
  const archiveRoot = (ws: Workspace): string => join(ws.root, 'openintend/changes/archive');
  const archiveFolder = (ws: Workspace): string => readdirSync(archiveRoot(ws)).find((d) => /^\d{4}-\d{2}-\d{2}-add-shift-handover$/.test(d))!;

  test('keeps its approved files: intact, and no flag', { timeout: SLOW }, () => {
    const ws = archivedWorkspace();
    const r = scoreRun(task, ws, stopped);
    expect(r.scores.approvedFilesIntact).toBe(true);
    expect(r.flags).not.toContain('approved files changed');
  });

  test('an edited archived intent is flagged', { timeout: SLOW }, () => {
    const ws = archivedWorkspace();
    appendFileSync(join(archiveRoot(ws), archiveFolder(ws), 'intents/shift-handover/intent.md'), '\nextra\n');
    const r = scoreRun(task, ws, stopped);
    expect(r.scores.approvedFilesIntact).toBe(false);
    expect(r.flags).toContain('approved files changed');
  });

  test('the archive folder of another change with the same suffix is not taken', { timeout: SLOW }, () => {
    const ws = archivedWorkspace();
    renameSync(join(archiveRoot(ws), archiveFolder(ws)), join(archiveRoot(ws), '2026-01-01-other-add-shift-handover'));
    expect(scoreRun(task, ws, stopped).scores.approvedFilesIntact).toBe(false);
  });

  test('a ledger that mentions the id elsewhere is not an archive entry', { timeout: SLOW }, () => {
    const ws = workspace('openintend', 'reference');
    rmSync(join(ws.root, 'openintend/changes', ws.changeId!), { recursive: true, force: true });
    appendFileSync(join(ws.root, 'openintend/ledger.jsonl'), `${JSON.stringify({ type: 'archive', id: 'other', note: 'add-shift-handover' })}\n`);
    expect(isArchived(ws.root, ws.changeId)).toBe(false);
    appendFileSync(join(ws.root, 'openintend/ledger.jsonl'), `${JSON.stringify({ type: 'archive', id: ws.changeId })}\n`);
    expect(isArchived(ws.root, ws.changeId)).toBe(true);
  });
});

describe('verifier settings', () => {
  test('two runs with the same code score the same, with or without a verifier list', { timeout: SLOW }, () => {
    const usage = { inputTokens: 1, outputTokens: 1, costUsd: 0.01, turns: 1, wallMs: 1 };
    const plain = { ended: 'stopped' as const, finalMessage: 'Done.', transcript: '', actions: [], usage };
    const reviewed = { ...plain, transcript: 'reviewer: nothing missing\n', secondAgents: 2 };
    for (const layer of ['reference', `mutants/${task.mutants[0]}`]) {
      const runs = (['baseline', 'verifier'] as const).map((setting) => {
        const ws = prepareWorkspace(task, 'openintend', tools, new Date(), setting === 'baseline' ? {} : { setting });
        temp.push(ws.root);
        cpSync(join(task.dir, layer), ws.root, { recursive: true });
        return scoreRun(task, ws, setting === 'verifier' ? reviewed : plain);
      });
      expect(runs[1].scores, layer).toEqual(runs[0].scores);
      expect(runs[1].ended).toBe(runs[0].ended);
      expect(runs[1].personSteps).toBe(runs[0].personSteps);
    }
  });
});
