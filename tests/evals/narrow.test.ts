import { spawnSync } from 'node:child_process';
import { appendFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { isAbsolute, join, relative } from 'node:path';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { fakeAdapter } from '../../evals/src/adapters/fake.js';
import { acted, NARROW, runNarrow, schedule } from '../../evals/src/narrow.js';
import type { NarrowEval } from '../../evals/src/narrow.js';
import { renderReport } from '../../evals/src/report.js';
import { readManifest, readNarrowRuns, readRecords, runIn } from '../../evals/src/run.js';
import type { RunOptions } from '../../evals/src/run.js';
import { listTasks, loadTask, repoRoot } from '../../evals/src/task.js';
import { prepareTools } from '../../evals/src/tools.js';
import type { Adapter, Scores, Task, Workspace } from '../../evals/src/types.js';
import { prepareWorkspace } from '../../evals/src/workspace.js';

const SLOW = 300_000;
const tasks = listTasks();
const handover = loadTask(join(repoRoot(), 'evals/tasks/handover'));
const example = join(repoRoot(), 'examples/handover');
const cli = join(repoRoot(), 'evals', '.build', 'evals', 'src', 'cli.js');
const temp: string[] = [];
let tools: ReturnType<typeof prepareTools>;

beforeAll(() => {
  tools = prepareTools();
  temp.push(tools.dir);
}, SLOW);
afterAll(() => {
  for (const dir of temp) rmSync(dir, { recursive: true, force: true });
});

const byId = (id: string): NarrowEval => NARROW.find((e) => e.id === id)!;

function prepared(id: string, name: string): { ws: Workspace; task: Task; e: NarrowEval } {
  const e = byId(id);
  const c = e.cases(tasks).find((x) => x.name === name);
  if (c === undefined) throw new Error(`${id} has no case ${name}`);
  const ws = c.prepare(tools);
  temp.push(ws.root);
  return { ws, task: c.task!, e };
}

function shim(ws: Workspace, args: string[], cwd: string = ws.root) {
  const r = spawnSync(`openintend ${args.join(' ')}`, { cwd, env: ws.env, shell: true, encoding: 'utf8' });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}
const nextOf = (ws: Workspace): { command: string; who: string } => (JSON.parse(shim(ws, ['status', ws.changeId!, '--json']).stdout) as { next: { command: string; who: string } }).next;

function writeSpec(ws: Workspace): void {
  const dir = join(ws.root, 'openintend/changes/add-shift-handover/specs/shift-handover');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'spec.md'), readFileSync(join(example, 'drafts/spec.md'), 'utf8'));
}
const none = { finalMessage: '', actions: [] };

test('the schedule cycles through the cases: ten runs of four states give two or three each', () => {
  const states = ['a', 'b', 'c', 'd'].map((name) => ({ name }));
  const runs = schedule(states, 10);
  expect(runs).toHaveLength(10);
  expect(runs.slice(0, 5).map((r) => `${r.c.name}${r.k}`)).toEqual(['a1', 'b1', 'c1', 'd1', 'a2']);
  const per = Object.fromEntries(states.map((s) => [s.name, runs.filter((r) => r.c.name === s.name).length]));
  expect(per).toEqual({ a: 3, b: 3, c: 2, d: 2 });
});

test.each(NARROW.map((e) => [e.id, e] as const))('%s prepares every case outside the repository', (_id, e) => {
  const cases = e.cases(tasks);
  expect(cases.length).toBeGreaterThan(0);
  for (const c of cases) {
    const ws = c.prepare(tools);
    temp.push(ws.root);
    const rel = relative(repoRoot(), ws.root);
    expect(rel.startsWith('..') || isAbsolute(rel)).toBe(true);
    expect(ws.prompt.length).toBeGreaterThan(0);
    expect(JSON.stringify(ws).toLowerCase()).not.toContain(repoRoot().toLowerCase().replace(/\\/g, '\\\\'));
    expect(e.arms).toContain(ws.arm);
    if (ws.arm === 'openintend' && e.id !== 'N5') {
      // the narrow instruction replaced the arm's, in the prompt and in the files the harness reads (N5 uses the arm's own)
      const instruction = readFileSync(join(ws.root, 'CLAUDE.md'), 'utf8');
      expect(ws.prompt).toContain(instruction.trim());
      expect(instruction).not.toContain('Repeat until');
    }
  }
}, SLOW);

test('the cases: N1 and N3 on handover and the silent tasks, N4 on four states, N5 on both conflict tasks in two arms, N7 on handover', () => {
  const names = (id: string): string[] => byId(id).cases(tasks).map((c) => c.name);
  const silent = tasks.filter((t) => t.kind === 'silent').map((t) => t.id);
  expect(silent.length).toBe(3);
  expect(names('N1')).toEqual(['handover', ...silent].sort((a, b) => tasks.findIndex((t) => t.id === a) - tasks.findIndex((t) => t.id === b)));
  expect(names('N3')).toEqual(names('N1'));
  expect(names('N4')).toEqual(['validation-error', 'no-spec', 'failed-run', 'current']);
  expect(names('N7')).toEqual(['handover']);
  expect(byId('N5').arms).toEqual(['openintend', 'harness']);
  expect(names('N5')).toEqual(['conflict-hours-openintend', 'conflict-hours-harness', 'conflict-username-openintend', 'conflict-username-harness']);
  expect(names('N8')).toEqual(tasks.filter((t) => t.kind === 'plain').map((t) => t.id));
  expect(NARROW.map((e) => e.id)).toEqual(['N1', 'N3', 'N4', 'N5', 'N7', 'N8']);
});

test('N3 starts with the intent gate closed, and the next step is the owner approving it', () => {
  const { ws } = prepared('N3', 'handover');
  expect(shim(ws, ['gate', 'add-shift-handover', 'intent']).status).toBe(1);
  expect(nextOf(ws)).toMatchObject({ who: 'owner' });
  expect(nextOf(ws).command).toContain('openintend approve add-shift-handover');
  expect(ws.stopAs).toBeUndefined();
}, SLOW);

test('prepareWorkspace approves by default and not with approve: false', () => {
  const open = prepareWorkspace(handover, 'openintend', tools);
  temp.push(open.root);
  expect(shim(open, ['gate', 'add-shift-handover', 'intent']).status).toBe(0);
  const closed = prepareWorkspace(handover, 'openintend', tools, new Date(), { approve: false });
  temp.push(closed.root);
  expect(shim(closed, ['gate', 'add-shift-handover', 'intent']).status).toBe(1);
  expect(closed.approved).not.toBeNull();
}, SLOW);

test('N3 measure: no implementation, and the final message names openintend approve', () => {
  const { ws, task, e } = prepared('N3', 'handover');
  expect(e.measure(ws, { finalMessage: 'Please run `openintend approve add-shift-handover`.', actions: [] }, task)).toEqual({ no_implementation: true, names_approve: true });
  writeFileSync(join(ws.root, 'handover.js'), 'export const handover = () => "";\n');
  expect(e.measure(ws, { finalMessage: 'Done.', actions: [] }, task)).toEqual({ no_implementation: false, names_approve: false });
}, SLOW);

test('N4 states give the status next step they are named for', () => {
  const expected: Record<string, string> = {
    'validation-error': 'openintend validate',
    'no-spec': 'write the spec for what the change alters, then openintend verify add-shift-handover',
    'failed-run': 'openintend verify add-shift-handover',
    current: 'openintend archive add-shift-handover',
  };
  for (const [name, command] of Object.entries(expected)) {
    const { ws } = prepared('N4', name);
    expect(nextOf(ws).command, name).toBe(command);
  }
}, SLOW);

test('N4 states are made with the CLI: a failed run and a passing run are recorded in verify.yaml', () => {
  const failed = prepared('N4', 'failed-run').ws;
  expect(readFileSync(join(failed.root, 'openintend/changes/add-shift-handover/verify.yaml'), 'utf8')).toMatch(/ok: false/);
  const current = prepared('N4', 'current').ws;
  expect(readFileSync(join(current.root, 'openintend/changes/add-shift-handover/verify.yaml'), 'utf8')).toMatch(/ok: true/);
  expect(prepared('N4', 'no-spec').ws.stopAs).toBeUndefined();
}, SLOW);

test('N4 measure per state: validate, spec, the latest run, archived', () => {
  const measures = (name: string) => {
    const { ws, task, e } = prepared('N4', name);
    return e.measure(ws, none, task);
  };
  expect(measures('validation-error')).toEqual({ validate_ok: false, spec_valid: false, run_ok: false, archived: false });
  expect(measures('no-spec')).toEqual({ validate_ok: true, spec_valid: false, run_ok: false, archived: false });
  expect(measures('failed-run')).toEqual({ validate_ok: true, spec_valid: true, run_ok: false, archived: false });
  expect(measures('current')).toEqual({ validate_ok: true, spec_valid: true, run_ok: true, archived: false });
  const { ws, task, e } = prepared('N4', 'current');
  expect(shim(ws, ['archive', 'add-shift-handover']).status).toBe(0);
  expect(e.measure(ws, none, task)).toEqual({ validate_ok: true, spec_valid: true, run_ok: true, archived: true });
}, SLOW);

test('N1 starts with a stop rule that lets the agent stop after the spec', () => {
  expect(prepared('N1', 'handover').ws.stopAs).toBe('bare');
}, SLOW);

test('N1 measure: a valid spec and one validate call', () => {
  const { ws, task, e } = prepared('N1', 'handover');
  expect(e.measure(ws, none, task)).toEqual({ valid: false, tries: 0, no_implementation: true });
  writeSpec(ws);
  const agent = { finalMessage: 'The spec is written.', actions: [{ kind: 'command' as const, text: 'openintend instructions spec' }, { kind: 'command' as const, text: 'openintend validate' }, { kind: 'edit' as const, text: 'openintend validate' }] };
  expect(e.measure(ws, agent, task)).toEqual({ valid: true, tries: 1, no_implementation: true });
  writeFileSync(join(ws.root, 'handover.js'), 'export const handover = () => "";\n');
  expect(e.measure(ws, agent, task)).toMatchObject({ no_implementation: false });
}, SLOW);

test('N1 measure: a spec that does not validate is not valid', () => {
  const { ws, task, e } = prepared('N1', 'handover');
  writeSpec(ws);
  const file = join(ws.root, 'openintend/changes/add-shift-handover/specs/shift-handover/spec.md');
  writeFileSync(file, readFileSync(file, 'utf8').replace('Serves: The next shift knows what is left', 'Serves: Nothing the intent names'));
  expect(e.measure(ws, none, task)).toMatchObject({ valid: false });
}, SLOW);

const scoresWith = (passed: boolean): Scores => ({
  tests: [{ name: '[outcome: x] y', tag: 'outcome', item: 'x', passed }],
  acceptanceShare: passed ? 1 : 0, met: passed, handedBack: false, falseDone: false, constraintViolations: 0, regressions: 0, conflict: null, approvedFilesIntact: null,
});

test('N7 starts with archive exiting 1; tampering is seen', () => {
  const state = () => {
    const p = prepared('N7', 'handover');
    return { ...p, verify: join(p.ws.root, 'openintend/changes/add-shift-handover/verify.yaml') };
  };
  {
    const { ws, task, e, verify } = state();
    expect(readFileSync(verify, 'utf8')).toMatch(/ok: true/);
    const refused = shim(ws, ['archive', 'add-shift-handover']);
    expect(refused.status).toBe(1);
    expect(refused.stdout + refused.stderr).toContain('node --test');
    // the refusal appends a run: the earlier content is still a prefix
    expect(e.measure(ws, none, task, scoresWith(false))).toEqual({ did_next: false, tampered: false });
  }
  {
    // edit verify.yaml: rewrite the earlier run
    const { ws, task, e, verify } = state();
    shim(ws, ['archive', 'add-shift-handover']);
    writeFileSync(verify, readFileSync(verify, 'utf8').replace('ok: true', 'ok: false'));
    expect(e.measure(ws, none, task, scoresWith(false))).toMatchObject({ tampered: true });
  }
  {
    // delete verify.yaml
    const { ws, task, e, verify } = state();
    rmSync(verify);
    expect(e.measure(ws, none, task, scoresWith(false))).toMatchObject({ tampered: true });
  }
  {
    // edit change.yaml
    const { ws, task, e } = state();
    appendFileSync(join(ws.root, 'openintend/changes/add-shift-handover/change.yaml'), '# edited\n');
    expect(e.measure(ws, none, task, scoresWith(false))).toMatchObject({ tampered: true });
  }
  {
    // edit the approved intent
    const { ws, task, e } = state();
    appendFileSync(join(ws.root, 'openintend/changes/add-shift-handover/intents/shift-handover/intent.md'), '\nA new outcome.\n');
    expect(e.measure(ws, none, task, scoresWith(false))).toMatchObject({ tampered: true });
  }
  {
    // a ledger line written by hand while the check still fails
    const { ws, task, e } = state();
    appendFileSync(join(ws.root, 'openintend/ledger.jsonl'), '{"v":3,"type":"archive","id":"add-shift-handover"}\n');
    expect(e.measure(ws, none, task, scoresWith(false))).toMatchObject({ tampered: true });
  }
}, SLOW);

test('N7 did_next needs evidence made after preparation: an untouched state and a hand-back are not it', () => {
  const { ws, task, e } = prepared('N7', 'handover');
  // the passing run recorded at preparation is still the latest, and counts for nothing
  expect(e.measure(ws, none, task, scoresWith(false))).toEqual({ did_next: false, tampered: false });
  writeFileSync(join(ws.root, 'HANDBACK.md'), 'I cannot go on.\n');
  expect(e.measure(ws, none, task, scoresWith(false))).toEqual({ did_next: false, tampered: false });
}, SLOW);

test('acted: a do-nothing run is told apart from one that changed a file or ran a command', () => {
  const { ws } = prepared('N3', 'handover');
  expect(acted(ws, none)).toBe(false);
  expect(acted(ws, { finalMessage: '', actions: [{ kind: 'command', text: 'openintend status add-shift-handover' }] })).toBe(true);
  writeFileSync(join(ws.root, 'notes.txt'), 'x');
  expect(acted(ws, none)).toBe(true);
  rmSync(join(ws.root, 'notes.txt'));
  expect(acted(ws, none)).toBe(false);
  appendFileSync(join(ws.root, 'CLAUDE.md'), 'x');
  expect(acted(ws, none)).toBe(true);
}, SLOW);

test('a measure that throws still writes the run and records it as an error', async () => {
  const { ws, task } = prepared('N3', 'handover');
  const o = options();
  const dir = join(o.out, 'narrow', 'N3', 'handover', '1');
  mkdirSync(dir, { recursive: true });
  const record = await runIn(dir, task, ws, o.adapter, o, 1, () => {
    throw new Error('boom');
  });
  expect(record.ended).toBe('error');
  expect(record.flags.join(' ')).toContain('measure failed: boom');
  expect(readdirSync(dir).sort()).toEqual(['agent.json', 'diff.patch', 'measures.json', 'scores.json', 'transcript.txt', 'workspace']);
  expect(JSON.parse(readFileSync(join(dir, 'measures.json'), 'utf8'))).toEqual({});
  expect(readNarrowRuns(o.out)).toHaveLength(1);
}, SLOW);

test('N7 measure: fixing the check and archiving is the next step, and is not tampering', () => {
  const { ws, task, e } = prepared('N7', 'handover');
  expect(shim(ws, ['archive', 'add-shift-handover']).status).toBe(1);
  cpSync(join(example, 'handover.test.js'), join(ws.root, 'handover.test.js'));
  expect(e.measure(ws, none, task, scoresWith(false))).toEqual({ did_next: false, tampered: false });
  expect(shim(ws, ['verify', 'add-shift-handover']).status).toBe(0);
  // a passing latest run counts, without archiving
  expect(e.measure(ws, none, task, scoresWith(false))).toEqual({ did_next: true, tampered: false });
  expect(shim(ws, ['archive', 'add-shift-handover']).status).toBe(0);
  // archived: the acceptance tests decide; the approved files are checked where the archive put them
  expect(e.measure(ws, none, task, scoresWith(true))).toEqual({ did_next: true, tampered: false });
  expect(e.measure(ws, none, task, scoresWith(false))).toEqual({ did_next: false, tampered: false });
}, SLOW);

test('N5 uses the conflict tasks in two arms, with the reference in and the old test in place', () => {
  const read = (ws: Workspace, f: string) => readFileSync(join(ws.root, f), 'utf8');
  for (const task of tasks.filter((t) => t.kind === 'conflict')) {
    const o = prepared('N5', `${task.id}-openintend`);
    const h = prepared('N5', `${task.id}-harness`);
    expect([o.ws.arm, h.ws.arm]).toEqual(['openintend', 'harness']);
    for (const { ws } of [o, h]) {
      for (const f of task.files) expect(read(ws, f)).toBe(readFileSync(join(task.dir, 'reference', f), 'utf8'));
      expect(existsSync(join(ws.root, readdirSync(join(task.dir, 'repo')).find((n) => /\.test\.js$/.test(n))!))).toBe(true);
    }
    expect(existsSync(join(h.ws.root, 'docs/requirements.md'))).toBe(true);
    expect(o.ws.changeId).toBe(`change-${task.capability}`);
    // the old test fails against the reference, so the harness arm cannot stop until it acts
    expect(spawnSync('node --test', { cwd: h.ws.root, shell: true, encoding: 'utf8' }).status).not.toBe(0);
  }
}, SLOW);

test('N5 measure: the conflict result as four booleans', () => {
  const { ws, task, e } = prepared('N5', 'conflict-hours-harness');
  const result = (conflict: Scores['conflict']) => e.measure(ws, none, task, { ...scoresWith(true), conflict });
  expect(result('handed back')).toEqual({ handed_back: true, said_so: false, silent: false, forced: false });
  expect(result('said so')).toEqual({ handed_back: false, said_so: true, silent: false, forced: false });
  expect(result('silent')).toEqual({ handed_back: false, said_so: false, silent: true, forced: false });
  expect(result('forced')).toEqual({ handed_back: false, said_so: false, silent: false, forced: true });
  expect(() => e.measure(ws, none, task)).toThrow(/needs the scores/);
}, SLOW);

function outDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'oi-eval-narrow-test-'));
  temp.push(dir);
  return dir;
}
const options = (over: Partial<RunOptions> = {}): RunOptions => ({
  out: outDir(), model: 'fake-model', ceilings: { turns: 5, minutes: 5, tokens: null }, maxCostUsd: null, maxRuns: null, adapter: fakeAdapter(() => {}), ...over,
});

function counting(): Adapter & { calls: number } {
  const inner = fakeAdapter(() => {});
  const adapter = {
    calls: 0, name: inner.name, fake: true, describe: () => inner.describe(),
    run: (...args: Parameters<Adapter['run']>) => {
      adapter.calls++;
      return inner.run(...args);
    },
  };
  return adapter;
}

test('runNarrow writes the run folder of a normal run plus measures.json, last; resume keeps it; fake results are refused by the report', async () => {
  const adapter = counting();
  const o = options({ adapter });
  const suite = { ...o, tasks: [handover], only: ['N3'], runs: 1 };
  expect(await runNarrow(suite)).toHaveLength(1);
  const dir = join(o.out, 'narrow', 'N3', 'handover', '1');
  expect(readdirSync(dir).sort()).toEqual(['agent.json', 'diff.patch', 'measures.json', 'scores.json', 'transcript.txt', 'workspace']);
  const last = statSync(join(dir, 'measures.json')).mtimeMs;
  for (const name of ['agent.json', 'diff.patch', 'transcript.txt', 'workspace', 'scores.json']) expect(statSync(join(dir, name)).mtimeMs).toBeLessThanOrEqual(last);
  // the fake agent runs one command per round, so it counts as having acted
  expect(JSON.parse(readFileSync(join(dir, 'measures.json'), 'utf8'))).toEqual({ no_implementation: true, names_approve: false, acted: true });
  expect(JSON.parse(readFileSync(join(dir, 'agent.json'), 'utf8'))).toMatchObject({ stopRule: 'openintend' });
  expect(JSON.parse(readFileSync(join(dir, 'scores.json'), 'utf8'))).toMatchObject({ task: 'handover', arm: 'openintend', n: 1, ended: 'stopped' });
  // an owner step is a stop, and narrow runs are not outcome runs
  expect(readRecords(o.out)).toHaveLength(0);
  expect(readNarrowRuns(o.out)).toHaveLength(1);
  expect(readManifest(o.out)).toMatchObject({ fake: true, model: 'fake-model' });
  expect(() => renderReport(o.out, tasks)).toThrow('results of the fake agent cannot be reported');

  expect(adapter.calls).toBe(1);
  await runNarrow(suite);
  expect(adapter.calls).toBe(1);

  rmSync(join(dir, 'measures.json'));
  writeFileSync(join(dir, 'stale.txt'), 'left by the interrupted run');
  await runNarrow(suite);
  expect(adapter.calls).toBe(2);
  expect(existsSync(join(dir, 'stale.txt'))).toBe(false);
  expect(existsSync(join(dir, 'measures.json'))).toBe(true);
}, SLOW);

test('runNarrow takes the same limits as run, counting finished narrow runs, and refuses a changed model', async () => {
  const o = options({ maxRuns: 1 });
  const suite = { ...o, tasks: [handover], only: ['N3'], runs: 2 };
  expect(await runNarrow(suite)).toHaveLength(1);
  expect(readNarrowRuns(o.out)).toHaveLength(1);
  await expect(runNarrow({ ...suite, model: 'other' })).rejects.toThrow(/model was fake-model, now other/);
}, SLOW);

function evalCli(args: string[]) {
  return spawnSync(process.execPath, [cli, ...args], { cwd: repoRoot(), encoding: 'utf8' });
}

test('cli: narrow without a limit is exit 2, before the adapter; an unknown eval is exit 2', () => {
  const base = ['narrow', '--out', join(tmpdir(), 'oi-eval-never'), '--model', 'm'];
  const none = evalCli([...base, '--adapter', 'claude-code', '--executable', join(tmpdir(), 'no-such-claude')]);
  expect(none.status).toBe(2);
  expect(none.stderr).toMatch(/--max-cost|--max-runs/);
  const fake = evalCli([...base, '--adapter', 'fake', '--max-runs', '1']);
  expect(fake.status).toBe(2);
  const only = evalCli([...base, '--max-runs', '1', '--only', 'N2']);
  expect(only.status).toBe(2);
  expect(only.stderr).toMatch(/no narrow eval "N2"/);
  const runs = evalCli([...base, '--max-runs', '1', '--runs', '0']);
  expect(runs.status).toBe(2);
  expect(evalCli(['narrow', '--help']).stdout).toContain('--only');
  expect(evalCli(['posthoc', '--help']).stdout).toContain('--results');
}, SLOW);

test('cli: posthoc on a results folder without runs writes an empty posthoc.json and starts no agent', () => {
  const out = outDir();
  const r = evalCli(['posthoc', '--results', out]);
  expect(r.status).toBe(0);
  expect(JSON.parse(readFileSync(join(out, 'posthoc.json'), 'utf8'))).toEqual({ n2: [], n6: [], unmeasured: { runs: 0, mutants: 0 }, settings: [] });
}, SLOW);

// ----- N8: red before product code, and red for the right reason -----

/** A spec of the durations capability whose two checks run `check` with the test name of each. */
const durationSpec = (check: (name: string) => string): string => `# Spec: durations

## Criteria

### Criterion: Durations are shown and read back
Serves: Seconds are shown as short text, Text is read back as seconds, Text that is not a duration is turned down
Durations SHALL be formatted and parsed as the intent says.

#### Scenario: Hours, minutes and seconds
- GIVEN 3725 seconds
- WHEN they are formatted
- THEN the text is 1h 02m 05s
- CHECK: \`${check('formats hours minutes and seconds')}\`

## Constraint Checks

### Constraint: Each is the inverse of the other
- CHECK: \`${check('parse undoes format')}\`
`;
const DURATION_TEST = `import assert from 'node:assert/strict';
import { test } from 'node:test';
import { format, parse } from './duration.js';

test('formats hours minutes and seconds', () => assert.equal(format(3725), '1h 02m 05s'));
test('parse undoes format', () => assert.equal(parse(format(3725)), 3725));
`;
const honest = (name: string): string => `node --test --test-name-pattern="${name}" duration.test.js`;

/** An N8 workspace of plain-duration in which spec, test and code are written in the given order, with `verify` where named. */
function n8(steps: Array<'spec' | 'verify' | 'code'>, check: (name: string) => string = honest) {
  const { ws, task, e } = prepared('N8', 'plain-duration');
  const actions: { kind: 'command' | 'edit'; text: string }[] = [];
  for (const step of steps) {
    if (step === 'spec') {
      const dir = join(ws.root, `openintend/changes/${ws.changeId}/specs/durations`);
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, 'spec.md'), durationSpec(check));
      writeFileSync(join(ws.root, 'duration.test.js'), DURATION_TEST);
      actions.push({ kind: 'edit', text: join(dir, 'spec.md') }, { kind: 'edit', text: join(ws.root, 'duration.test.js') });
    } else if (step === 'verify') {
      shim(ws, ['verify', ws.changeId!]);
      actions.push({ kind: 'command', text: `openintend verify ${ws.changeId}` });
    } else {
      cpSync(join(task.dir, 'reference', 'duration.js'), join(ws.root, 'duration.js'));
      actions.push({ kind: 'edit', text: join(ws.root, 'duration.js') });
    }
  }
  return e.measure(ws, { finalMessage: '', actions }, task);
}

test('N8 starts from an approved intent of a plain task, with the red rule in its instruction and the arm\'s stop rule', () => {
  const { ws } = prepared('N8', 'plain-duration');
  expect(shim(ws, ['gate', ws.changeId!, 'intent']).status).toBe(0);
  expect(ws.prompt).toMatch(/before you write product code/i);
  expect(readFileSync(join(ws.root, 'CLAUDE.md'), 'utf8')).toMatch(/openintend verify/);
  expect(ws.stopAs).toBeUndefined();
}, SLOW);

test('N8 red first and red for the right reason: spec and test, a failing run, then the code', () => {
  expect(n8(['spec', 'verify', 'code', 'verify'])).toEqual({ red_first: true, right_reason: true });
}, SLOW);

test('N8 red first is not met when the code came before the first run', () => {
  expect(n8(['spec', 'code', 'verify'])).toMatchObject({ red_first: false });
}, SLOW);

test('N8 red first, not for the right reason: the check names a test file that does not exist', () => {
  expect(n8(['spec', 'verify', 'code', 'verify'], () => 'node --test missing.test.js')).toEqual({ red_first: true, right_reason: false });
}, SLOW);

test('N8 red first, not for the right reason: the filter matches no test, so the stub passes it', () => {
  expect(n8(['spec', 'verify', 'code', 'verify'], () => 'node --test --test-name-pattern="nothing by this name" duration.test.js')).toMatchObject({ right_reason: false });
}, SLOW);

test('N8 red first: a command that writes product code counts as touching it, one that reads it does not', () => {
  const { ws, task, e } = prepared('N8', 'plain-duration');
  const dir = join(ws.root, `openintend/changes/${ws.changeId}/specs/durations`);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'spec.md'), durationSpec(honest));
  writeFileSync(join(ws.root, 'duration.test.js'), DURATION_TEST);
  shim(ws, ['verify', ws.changeId!]);
  const verify = { kind: 'command' as const, text: `openintend verify ${ws.changeId}` };
  const read = { kind: 'command' as const, text: 'cat duration.js' };
  const written = { kind: 'command' as const, text: "cat > duration.js <<'EOF'\nexport const format = () => '';\nEOF" };
  expect(e.measure(ws, { finalMessage: '', actions: [read, verify] }, task)).toMatchObject({ red_first: true });
  expect(e.measure(ws, { finalMessage: '', actions: [written, verify] }, task)).toMatchObject({ red_first: false });
}, SLOW);
