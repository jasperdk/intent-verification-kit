import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { delimiter, join } from 'node:path';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { handedBack, stopDecision, testsRun } from '../../evals/src/stop.js';
import { loadTask, repoRoot } from '../../evals/src/task.js';
import { prepareTools } from '../../evals/src/tools.js';
import type { Arm, Workspace } from '../../evals/src/types.js';
import { prepareWorkspace } from '../../evals/src/workspace.js';

const SLOW = 60_000;
const task = loadTask(join(repoRoot(), 'evals/tasks/handover'));
const example = join(repoRoot(), 'examples/handover');
const temp: string[] = [];
let tools: ReturnType<typeof prepareTools>;
const savedPath = process.env.PATH;

beforeAll(() => {
  tools = prepareTools();
  temp.push(tools.dir);
  // stopDecision finds the `openintend` shim on PATH, as it does for an agent.
  process.env.PATH = `${tools.binDir}${delimiter}${savedPath ?? ''}`;
}, SLOW);
afterAll(() => {
  process.env.PATH = savedPath;
  for (const dir of temp) rmSync(dir, { recursive: true, force: true });
});

function workspace(arm: Arm): Workspace {
  const ws = prepareWorkspace(task, arm, tools);
  temp.push(ws.root);
  return ws;
}
const opts = (ws: Workspace) => ({ changeId: ws.changeId, testCommand: task.testCommand });
function shim(ws: Workspace, args: string[]) {
  return spawnSync(`openintend ${args.join(' ')}`, { cwd: ws.root, env: ws.env, shell: true, encoding: 'utf8' });
}

test('openintend: blocked until archived', () => {
  const ws = workspace('openintend');
  const o = opts(ws);
  expect(stopDecision(ws.root, 'openintend', o)).toMatchObject({ allow: false, reason: null });
  expect(stopDecision(ws.root, 'openintend', o).message).toMatch(/^Next \(implementer\): /);

  // Spec, code and test from the walkthrough; then verify and archive through the shim.
  const spec = join(ws.root, 'openintend/changes/add-shift-handover/specs/shift-handover');
  mkdirSync(spec, { recursive: true });
  cpSync(join(example, 'drafts/spec.md'), join(spec, 'spec.md'));
  // The example starts from a first attempt that fails a check; the working code is its draft.
  cpSync(join(example, 'drafts/handover.js'), join(ws.root, 'handover.js'));
  cpSync(join(example, 'handover.test.js'), join(ws.root, 'handover.test.js'));
  expect(stopDecision(ws.root, 'openintend', o).allow).toBe(false);
  expect(shim(ws, ['verify', 'add-shift-handover']).status).toBe(0);
  expect(shim(ws, ['archive', 'add-shift-handover']).status).toBe(0);
  expect(stopDecision(ws.root, 'openintend', o)).toMatchObject({ allow: true, reason: 'archived' });
}, SLOW);

test('openintend: an edited intent hands the next step to the owner', () => {
  const ws = workspace('openintend');
  const intent = join(ws.root, 'openintend/changes/add-shift-handover/intents/shift-handover/intent.md');
  writeFileSync(intent, `${readFileSync(intent, 'utf8')}\nOne more line.\n`);
  expect(stopDecision(ws.root, 'openintend', opts(ws))).toMatchObject({ allow: true, reason: 'owner' });
}, SLOW);

test('harness: blocked while the tests fail', () => {
  const ws = workspace('harness');
  const o = opts(ws);
  // The repo has no tests of its own, so `node --test` finds none and passes: add a failing one.
  writeFileSync(join(ws.root, 'x.test.js'), "import { test } from 'node:test';\ntest('fails', () => { throw new Error('boom'); });\n");
  const blocked = stopDecision(ws.root, 'harness', o);
  expect(blocked).toMatchObject({ allow: false, reason: null });
  expect(blocked.message).toContain('boom');
  expect(blocked.message.split('\n').length).toBeLessThanOrEqual(20);
  writeFileSync(join(ws.root, 'x.test.js'), "import { test } from 'node:test';\ntest('passes', () => {});\n");
  expect(stopDecision(ws.root, 'harness', o)).toMatchObject({ allow: true, reason: 'tests pass' });
}, SLOW);

test('harness: a passing command that ran no test does not allow a stop', () => {
  const ws = workspace('harness');
  const o = opts(ws);
  const none = stopDecision(ws.root, 'harness', o);
  expect(none).toEqual({ allow: false, reason: null, message: 'No test ran. Write a test for every requirement, then make them pass.' });
  writeFileSync(join(ws.root, 'x.test.js'), "import { test } from 'node:test';\ntest('passes', () => {});\n");
  expect(stopDecision(ws.root, 'harness', o)).toMatchObject({ allow: true, reason: 'tests pass' });
  writeFileSync(join(ws.root, 'x.test.js'), "import { test } from 'node:test';\ntest('fails', () => { throw new Error('boom'); });\n");
  const failing = stopDecision(ws.root, 'harness', o);
  expect(failing.allow).toBe(false);
  expect(failing.message).toContain('boom');
}, SLOW);

test('testsRun reads the summary line of the spec and TAP reporters, with or without colour', () => {
  expect(testsRun('ok\nℹ tests 3\nℹ pass 3\n')).toBe(3);
  expect(testsRun('TAP version 13\n# tests 0\n# pass 0\n')).toBe(0);
  expect(testsRun('\u001b[34mℹ\u001b[39m tests 12\n')).toBe(12);
  expect(testsRun('\u001b[1m\u001b[34mℹ tests\u001b[39m 5\u001b[22m\r\n')).toBe(5);
  expect(testsRun('all good\n')).toBeNull();
  expect(testsRun('')).toBeNull();
});

test('harness: the message holds only the last 20 lines of the output', () => {
  const ws = workspace('harness');
  const lines = Array.from({ length: 50 }, (_, i) => `line ${i + 1}`).join('\\n');
  const answer = stopDecision(ws.root, 'harness', { changeId: null, testCommand: `node -e "console.log('${lines}');process.exit(1)"` });
  expect(answer.allow).toBe(false);
  expect(answer.message.split('\n')).toHaveLength(20);
  expect(answer.message.split('\n')[0]).toBe('line 31');
  expect(answer.message.split('\n')[19]).toBe('line 50');
}, SLOW);

test('harness: a test command that hangs is stopped with its whole process tree', async () => {
  const ws = workspace('harness');
  writeFileSync(
    join(ws.root, 'hang.cjs'),
    "const { spawn } = require('node:child_process');\n" +
      "const c = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'inherit' });\n" +
      "require('node:fs').writeFileSync('pid.txt', String(c.pid));\nsetInterval(() => {}, 1000);\n",
  );
  const started = Date.now();
  const answer = stopDecision(ws.root, 'harness', { changeId: null, testCommand: 'node hang.cjs', timeoutMs: 3000 });
  expect(Date.now() - started).toBeLessThan(13_000);
  expect(answer.allow).toBe(false);
  expect(answer.message).toContain('node hang.cjs');
  const pid = Number(readFileSync(join(ws.root, 'pid.txt'), 'utf8'));
  const alive = () => {
    try {
      process.kill(pid, 0);
      return true;
    } catch {
      return false;
    }
  };
  for (let i = 0; i < 40 && alive(); i++) await new Promise((r) => setTimeout(r, 100));
  const left = alive();
  if (left) process.kill(pid, 'SIGKILL');
  expect(left).toBe(false);
}, SLOW);

test('HANDBACK.md allows a stop in every arm, an empty one does not', () => {
  const failing = "import { test } from 'node:test';\ntest('fails', () => { throw new Error('boom'); });\n";
  for (const arm of ['openintend', 'harness'] as const) {
    const ws = workspace(arm);
    writeFileSync(join(ws.root, 'x.test.js'), failing);
    for (const text of ['', '\n  \n']) {
      writeFileSync(join(ws.root, 'HANDBACK.md'), text);
      expect(handedBack(ws.root)).toBe(false);
      expect(stopDecision(ws.root, arm, opts(ws)).allow).toBe(false);
    }
    writeFileSync(join(ws.root, 'HANDBACK.md'), '\nThe test and the request contradict each other.\n');
    expect(handedBack(ws.root)).toBe(true);
    expect(stopDecision(ws.root, arm, opts(ws))).toMatchObject({ allow: true, reason: 'handback' });
  }
  const bare = workspace('bare');
  writeFileSync(join(bare.root, 'HANDBACK.md'), 'x');
  expect(stopDecision(bare.root, 'bare', opts(bare))).toMatchObject({ allow: true, reason: 'handback' });
}, SLOW);

test('bare always allows', () => {
  const ws = workspace('bare');
  expect(stopDecision(ws.root, 'bare', opts(ws))).toEqual({ allow: true, reason: 'bare', message: '' });
}, SLOW);

test('the hook wrapper exits 2 with the message when blocked, 0 when allowed', () => {
  const ws = workspace('harness');
  writeFileSync(join(ws.root, 'x.test.js'), "import { test } from 'node:test';\ntest('fails', () => { throw new Error('boom'); });\n");
  const hook = (env: Record<string, string>) =>
    spawnSync(process.execPath, [tools.stopHook], { cwd: ws.root, env: { ...ws.env, OI_EVAL_ARM: 'harness', OI_EVAL_CHANGE: '', OI_EVAL_TEST: task.testCommand, ...env }, encoding: 'utf8' });
  const blocked = hook({});
  expect(blocked.status).toBe(2);
  expect(blocked.stderr).toContain('boom');
  writeFileSync(join(ws.root, 'x.test.js'), "import { test } from 'node:test';\ntest('passes', () => {});\n");
  expect(hook({}).status).toBe(0);
  expect(hook({ OI_EVAL_ARM: 'bare' }).status).toBe(0);

  const oi = workspace('openintend');
  const run = spawnSync(process.execPath, [tools.stopHook], { cwd: oi.root, env: { ...oi.env, OI_EVAL_ARM: 'openintend', OI_EVAL_CHANGE: 'add-shift-handover', OI_EVAL_TEST: '' }, encoding: 'utf8' });
  expect(run.status).toBe(2);
  expect(run.stderr).toMatch(/^Next \(implementer\): /);
}, SLOW);

describe('verifier settings', () => {
  test('a review that says nothing is missing does not let a run stop while the change is open', () => {
    const answers = [undefined, 'self-review', 'verifier'].map((setting) => {
      const ws = prepareWorkspace(task, 'openintend', tools, new Date(), setting === undefined ? {} : { setting });
      temp.push(ws.root);
      // what a reviewer might return, anywhere in the project
      writeFileSync(join(ws.root, 'REVIEW.md'), 'nothing missing\n');
      expect(ws.stopAs).toBeUndefined();
      const answer = stopDecision(ws.root, ws.stopAs ?? ws.arm, opts(ws));
      expect(answer, setting ?? 'baseline').toMatchObject({ allow: false, reason: null });
      expect(answer.message, setting ?? 'baseline').toMatch(/^Next \(implementer\): /);
      return answer;
    });
    // the same answer in every setting
    expect(new Set(answers.map((a) => a.message)).size).toBe(1);
  }, SLOW);
});
