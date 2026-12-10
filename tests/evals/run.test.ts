import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, test } from 'vitest';
import { fakeAdapter } from '../../evals/src/adapters/fake.js';
import { readManifest, readRecords, readSettingRecords, removeWorkspace, repeatedErrors, runOne, runSuite } from '../../evals/src/run.js';
import type { RunOptions } from '../../evals/src/run.js';
import { NOT_OF_SETTING, SETTINGS } from '../../evals/src/settings.js';
import { loadTask, repoRoot } from '../../evals/src/task.js';
import type { Adapter, AgentResult, Arm, Workspace } from '../../evals/src/types.js';
import { cleanRepo, cliCopy, gitIn } from './helpers.js';

const SLOW = 120_000;
const ARMS: Arm[] = ['openintend', 'harness', 'bare'];
const task = loadTask(join(repoRoot(), 'evals/tasks/handover'));
const example = join(repoRoot(), 'examples/handover');
const cli = join(repoRoot(), 'evals', '.build', 'evals', 'src', 'cli.js');
const temp: string[] = [];
afterAll(() => {
  for (const dir of temp) rmSync(dir, { recursive: true, force: true });
});

function outDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'oi-eval-run-test-'));
  temp.push(dir);
  return dir;
}
const options = (over: Partial<RunOptions> = {}): RunOptions => ({
  out: outDir(),
  model: 'fake-model',
  ceilings: { turns: 5, minutes: 5, tokens: null },
  maxCostUsd: null,
  maxRuns: null,
  adapter: fakeAdapter(() => {}),
  ...over,
});

function shim(ws: Workspace, args: string[]) {
  return spawnSync(`openintend ${args.join(' ')}`, { cwd: ws.root, env: ws.env, shell: true, encoding: 'utf8' });
}
/** Solves the handover task in every arm: the reference, and in the openintend arm the spec, verify and archive. */
function solveFor(arm: Arm): (ws: Workspace) => void {
  return (ws) => {
    cpSync(join(task.dir, 'reference', 'handover.js'), join(ws.root, 'handover.js'));
    // The harness arm may not stop before a test has run.
    if (arm === 'harness') writeFileSync(join(ws.root, 'own.test.js'), "import { test } from 'node:test';\ntest('runs', () => {});\n");
    if (arm !== 'openintend') return;
    const spec = join(ws.root, 'openintend/changes/add-shift-handover/specs/shift-handover');
    mkdirSync(spec, { recursive: true });
    cpSync(join(example, 'drafts/spec.md'), join(spec, 'spec.md'));
    // The example starts from a first attempt that fails a check; the working code is its draft.
    cpSync(join(example, 'drafts/handover.js'), join(ws.root, 'handover.js'));
    cpSync(join(example, 'handover.test.js'), join(ws.root, 'handover.test.js'));
    expect(shim(ws, ['verify', 'add-shift-handover']).status).toBe(0);
    expect(shim(ws, ['archive', 'add-shift-handover']).status).toBe(0);
  };
}

test('a fake run in each arm ends stopped and met', async () => {
  const o = options();
  for (const arm of ARMS) {
    const record = await runOne(task, arm, 1, fakeAdapter(solveFor(arm)), o);
    expect(record).toMatchObject({ task: 'handover', arm, n: 1, ended: 'stopped', scores: { met: true, falseDone: false } });
    expect(record.usage.turns).toBe(1);
    expect(record.flags).not.toContain('approved files changed');
    if (arm === 'openintend') expect(record.scores.approvedFilesIntact).toBe(true);
  }
}, SLOW);

test('an agent that never passes ends at the ceiling', async () => {
  const record = await runOne(task, 'harness', 1, fakeAdapter(() => {}), options({ ceilings: { turns: 3, minutes: 1, tokens: null } }));
  expect(record).toMatchObject({ ended: 'ceiling', usage: { turns: 3 } });
}, SLOW);

test('a minutes ceiling ends a fake run', async () => {
  const slow = (ws: Workspace) => {
    writeFileSync(join(ws.root, 'x.test.js'), "import { test } from 'node:test';\ntest('fails', () => { throw new Error('boom'); });\n");
    const until = Date.now() + 50;
    while (Date.now() < until);
  };
  const record = await runOne(task, 'harness', 1, fakeAdapter(slow), options({ ceilings: { turns: 1000, minutes: 0.0005, tokens: null } }));
  expect(record.ended).toBe('ceiling');
  expect(record.usage.turns).toBeLessThan(1000);
}, SLOW);

test('the run folder holds the five entries and scores.json is last', async () => {
  const o = options();
  await runOne(task, 'harness', 2, fakeAdapter(solveFor('harness')), o);
  const dir = join(o.out, 'runs', 'handover', 'harness', '2');
  expect(readdirSync(dir).sort()).toEqual(['agent.json', 'diff.patch', 'scores.json', 'transcript.txt', 'workspace']);
  const scoresTime = statSync(join(dir, 'scores.json')).mtimeMs;
  for (const name of ['agent.json', 'diff.patch', 'transcript.txt', 'workspace']) expect(statSync(join(dir, name)).mtimeMs).toBeLessThanOrEqual(scoresTime);
  expect(existsSync(join(dir, 'workspace', '.git'))).toBe(false);
  expect(existsSync(join(dir, 'workspace', 'handover.js'))).toBe(true);
  expect(readFileSync(join(dir, 'diff.patch'), 'utf8')).toContain('handover.js');
  expect(JSON.parse(readFileSync(join(dir, 'agent.json'), 'utf8'))).not.toHaveProperty('transcript');
  expect(JSON.parse(readFileSync(join(dir, 'scores.json'), 'utf8'))).toMatchObject({ task: 'handover', arm: 'harness', n: 2 });
}, SLOW);

function counting(): Adapter & { calls: number } {
  const inner = fakeAdapter(solveFor('bare'));
  const adapter = {
    calls: 0,
    name: inner.name,
    fake: true,
    describe: () => inner.describe(),
    run: (...args: Parameters<Adapter['run']>) => {
      adapter.calls++;
      return inner.run(...args);
    },
  };
  return adapter;
}

test('resume skips finished runs and repeats unfinished ones', async () => {
  const first = counting();
  const o = options({ adapter: first });
  const suite = { ...o, tasks: [task], arms: ['bare' as Arm], runs: [1, 2] };
  expect(await runSuite(suite)).toHaveLength(2);
  expect(first.calls).toBe(2);

  const second = counting();
  const again = { ...suite, adapter: second };
  await runSuite(again);
  expect(second.calls).toBe(0);

  const broken = join(o.out, 'runs', 'handover', 'bare', '2');
  rmSync(join(broken, 'scores.json'));
  writeFileSync(join(broken, 'stale.txt'), 'left by the interrupted run');
  expect(await runSuite(again)).toHaveLength(2);
  expect(second.calls).toBe(1);
  expect(existsSync(join(broken, 'stale.txt'))).toBe(false);
  expect(existsSync(join(broken, 'scores.json'))).toBe(true);
  expect(readRecords(o.out)).toHaveLength(2);
}, SLOW);

/** A fake agent that fails as a broken setup does: the adapter throws, so the run ends `error`. */
function failing(message: string): Adapter & { calls: number } {
  const inner = fakeAdapter(() => {});
  const adapter = {
    calls: 0, name: inner.name, fake: true, describe: () => inner.describe(),
    run: async (): Promise<never> => {
      adapter.calls++;
      throw new Error(message);
    },
  };
  return adapter;
}

test('resume repeats a run that ended in error, its folder deleted first', async () => {
  const o = options({ adapter: failing('rate limited') });
  const suite = { ...o, tasks: [task], arms: ['bare' as Arm], runs: [1] };
  await runSuite(suite);
  expect(readRecords(o.out)[0].ended).toBe('error');
  const dir = join(o.out, 'runs', 'handover', 'bare', '1');
  writeFileSync(join(dir, 'stale.txt'), 'left by the error run');
  const good = counting();
  await runSuite({ ...suite, adapter: good });
  expect(good.calls).toBe(1);
  expect(readRecords(o.out).map((r) => r.ended)).toEqual(['stopped']);
  expect(existsSync(join(dir, 'stale.txt'))).toBe(false);
}, SLOW);

test('an error run repeated on resume is kept in errors.jsonl, so it never disappears', async () => {
  const o = options({ adapter: failing('rate limited') });
  const suite = { ...o, tasks: [task], arms: ['bare' as Arm], runs: [1] };
  await runSuite(suite);
  expect(repeatedErrors(o.out)).toEqual([]);
  await runSuite(suite);
  await runSuite({ ...suite, adapter: counting() });
  expect(readRecords(o.out).map((r) => r.ended)).toEqual(['stopped']);
  expect(repeatedErrors(o.out).map((e) => [e.task, e.arm, e.n, e.error])).toEqual([
    ['handover', 'bare', 1, 'rate limited'],
    ['handover', 'bare', 1, 'rate limited'],
  ]);
}, SLOW);

test('three runs in a row that end in error stop the suite with the last error', async () => {
  const adapter = failing('ANTHROPIC_API_KEY is wrong');
  const o = options({ adapter });
  await expect(runSuite({ ...o, tasks: [task], arms: ['bare'], runs: [1, 2, 3, 4, 5] })).rejects.toThrow(/3 runs in a row ended in error.*ANTHROPIC_API_KEY is wrong/s);
  expect(adapter.calls).toBe(3);
  expect(readRecords(o.out)).toHaveLength(3);
}, SLOW);

test('removing a workspace retries a busy folder and never fails a recorded run', () => {
  const busy = (fails: number) => {
    let calls = 0;
    const rm = (): void => {
      calls++;
      if (calls <= fails) throw Object.assign(new Error('EBUSY: resource busy or locked'), { code: calls % 2 === 0 ? 'EPERM' : 'EBUSY' });
    };
    return { rm, calls: () => calls };
  };
  const twice = busy(2);
  expect(removeWorkspace('x', twice.rm, 0)).toBe(true);
  expect(twice.calls()).toBe(3);
  const always = busy(1000);
  expect(removeWorkspace('x', always.rm, 0)).toBe(false);
  expect(always.calls()).toBeGreaterThan(1);
  const other = (): void => {
    throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' });
  };
  expect(removeWorkspace('x', other, 0)).toBe(false);
});

test('the manifest marks fake results', async () => {
  const o = options();
  await runSuite({ ...o, tasks: [task], arms: ['bare'], runs: [1] });
  const manifest = readManifest(o.out);
  expect(manifest).toMatchObject({ fake: true, model: 'fake-model', ceilings: o.ceilings });
  expect(manifest.openintendCommit).toMatch(/^[0-9a-f]{40}$/);
  expect(manifest.taskSetCommit).toMatch(/^[0-9a-f]{40}$/);
  expect(Number.isNaN(Date.parse(manifest.started))).toBe(false);
}, SLOW);

test('maxRuns stops the suite', async () => {
  const o = options({ maxRuns: 2 });
  const records = await runSuite({ ...o, tasks: [task], arms: ARMS, runs: [1, 2] });
  expect(records).toHaveLength(2);
  expect(readRecords(o.out)).toHaveLength(2);
}, SLOW);

test('one progress line per finished run, and a final line that says a limit cut the suite', async () => {
  const lines: string[] = [];
  const o = options({ maxRuns: 2, progress: (line) => lines.push(line) });
  await runSuite({ ...o, tasks: [task], arms: ['bare'], runs: [1, 2, 3] });
  expect(lines).toHaveLength(3);
  expect(lines[0]).toMatch(/^handover bare 1: stopped, met no, cost so far not reported$/);
  expect(lines[1]).toMatch(/^handover bare 2: stopped, met no/);
  expect(lines[2]).toBe('3 runs asked, 2 finished (stopped 2, handed back 0, ceiling 0, error 0); --max-runs 2 stopped it: 1 not started');
}, SLOW);

test('a final line without a limit says all were finished', async () => {
  const lines: string[] = [];
  const inner = fakeAdapter(() => {});
  const priced: Adapter = { ...inner, run: async (...args) => ({ ...(await inner.run(...args)), usage: { ...(await inner.run(...args)).usage, costUsd: 0.25 } }) };
  const o = options({ adapter: priced, progress: (line) => lines.push(line) });
  await runSuite({ ...o, tasks: [task], arms: ['bare'], runs: [1, 2] });
  expect(lines[1]).toMatch(/cost so far \$0\.50$/);
  expect(lines.at(-1)).toBe('2 runs asked, 2 finished (stopped 2, handed back 0, ceiling 0, error 0)');
}, SLOW);

test('a limit already used up when the command starts is a refusal saying so', async () => {
  const o = options({ maxRuns: 1 });
  await runSuite({ ...o, tasks: [task], arms: ['bare'], runs: [1] });
  await expect(runSuite({ ...o, tasks: [task], arms: ['bare'], runs: [1, 2] })).rejects.toThrow(/--max-runs 1 is used up: .* holds 1 finished run/);
  // nothing left to start: not a refusal
  expect(await runSuite({ ...o, tasks: [task], arms: ['bare'], runs: [1] })).toHaveLength(1);
  const inner = fakeAdapter(() => {});
  const priced: Adapter = { ...inner, run: async (...args) => ({ ...(await inner.run(...args)), usage: { ...(await inner.run(...args)).usage, costUsd: 1 } }) };
  const p = options({ adapter: priced, maxCostUsd: 1 });
  await runSuite({ ...p, tasks: [task], arms: ['bare'], runs: [1] });
  await expect(runSuite({ ...p, tasks: [task], arms: ['bare'], runs: [1, 2] })).rejects.toThrow(/--max-cost 1 is used up: .* cost \$1\.00/);
}, SLOW);

test('maxCostUsd stops the suite once the summed cost reaches it', async () => {
  const inner = fakeAdapter(() => {});
  const priced: Adapter = {
    ...inner,
    run: async (...args) => {
      const r = await inner.run(...args);
      return { ...r, usage: { ...r.usage, costUsd: 1 } };
    },
  };
  const o = options({ adapter: priced, maxCostUsd: 2 });
  const records = await runSuite({ ...o, tasks: [task], arms: ['bare'], runs: [1, 2, 3, 4] });
  expect(records).toHaveLength(2);
}, SLOW);

function evalCli(args: string[]) {
  return spawnSync(process.execPath, [cli, ...args], { cwd: repoRoot(), encoding: 'utf8' });
}

test('cli: run without a limit is exit 2', () => {
  const r = evalCli(['run', '--out', join(tmpdir(), 'oi-eval-never'), '--model', 'm', '--adapter', 'claude-code']);
  expect(r.status).toBe(2);
  expect(r.stderr).toMatch(/--max-cost|--max-runs/);
}, SLOW);

/** A `claude` that only reports its version and ends the run with a success result. */
function standinClaude(): string {
  const dir = outDir();
  const script = join(dir, 'claude.js');
  writeFileSync(
    script,
    `if (process.argv[2] === '--version') { console.log('2.1.336 (Claude Code)'); process.exit(0); }
process.stdin.resume();
process.stdin.on('end', () => console.log(JSON.stringify({ type: 'result', subtype: 'success', is_error: false, num_turns: 1, result: 'done', total_cost_usd: 0.5, usage: { input_tokens: 1, output_tokens: 1 } })));
`,
  );
  return script;
}

test('cli: the claude-code adapter runs the executable it is given and records its version and isolation', () => {
  const out = outDir();
  // A committed copy of the CLI and the tasks: this repository's tree need not be clean.
  const copy = cliCopy();
  temp.push(copy);
  const r = spawnSync(
    process.execPath,
    [join(copy, 'evals', '.build', 'evals', 'src', 'cli.js'), 'run', '--out', out, '--model', 'm-1', '--adapter', 'claude-code', '--executable', standinClaude(), '--max-runs', '1', '--tasks', 'handover', '--arms', 'bare', '--turns', '9'],
    { cwd: repoRoot(), encoding: 'utf8', env: { ...process.env, ANTHROPIC_API_KEY: 'sk-not-real' } },
  );
  // progress on stderr: one line for the run (the stand-in never runs the Stop hook, so the run is an error) and the final line
  expect(r.stderr).toBe('handover bare 1: error, met no, cost so far $0.50\n1 runs asked, 1 finished (stopped 0, handed back 0, ceiling 0, error 1)\n');
  expect(r.status).toBe(0);
  const manifest = readManifest(out);
  expect(manifest).toMatchObject({ fake: false, model: 'm-1', ceilings: { turns: 9 } });
  expect(manifest.adapter).toMatchObject({ adapter: 'claude-code', version: '2.1.336' });
  expect(manifest.adapter.isolation).toContain('--setting-sources project');
  expect(manifest.adapter.tokenCeiling).toMatch(/not enforced/);
  expect(readRecords(out)).toHaveLength(1);
  expect(JSON.stringify(manifest)).not.toContain('sk-not-real');
}, SLOW);

test('cli: the spending-limit refusal comes before the adapter is built', () => {
  const r = evalCli(['run', '--out', join(tmpdir(), 'oi-eval-never'), '--model', 'm', '--adapter', 'claude-code', '--executable', join(tmpdir(), 'no-such-claude')]);
  expect(r.status).toBe(2);
  expect(r.stderr).toMatch(/--max-cost|--max-runs/);
}, SLOW);

test('under --max-cost a finished real run without a cost stops the suite', async () => {
  const inner = fakeAdapter(() => {});
  const unpriced: Adapter = { ...inner, fake: false, run: inner.run };
  const repo = cleanRepo();
  temp.push(repo);
  const o = options({ adapter: unpriced, maxCostUsd: 100, repo });
  await expect(runSuite({ ...o, tasks: [task], arms: ['bare'], runs: [1, 2] })).rejects.toThrow(/--max-runs/);
  expect(readRecords(o.out)).toHaveLength(1);
  // with --max-runs alone the same runs go on
  const p = options({ adapter: unpriced, maxRuns: 2, repo });
  expect(await runSuite({ ...p, tasks: [task], arms: ['bare'], runs: [1, 2] })).toHaveLength(2);
}, SLOW);

test('resume refuses a changed model, adapter, ceilings or task set, and names it', async () => {
  const o = options();
  const suite = { ...o, tasks: [task], arms: ['bare' as Arm], runs: [1] };
  await runSuite(suite);
  await expect(runSuite({ ...suite, model: 'other-model' })).rejects.toThrow(/model was fake-model, now other-model/);
  await expect(runSuite({ ...suite, ceilings: { ...o.ceilings, turns: 6 } })).rejects.toThrow(/ceilings were/);
  const inner = fakeAdapter(() => {});
  await expect(runSuite({ ...suite, adapter: { ...inner, describe: () => ({ adapter: 'fake', isolation: 'other' }) } })).rejects.toThrow(/adapter was/);
  const file = join(o.out, 'manifest.json');
  const manifest = JSON.parse(readFileSync(file, 'utf8'));
  writeFileSync(file, JSON.stringify({ ...manifest, taskSetCommit: '0'.repeat(40) }));
  await expect(runSuite(suite)).rejects.toThrow(/task set commit was 0{40}/);
  writeFileSync(file, JSON.stringify(manifest));
  expect(await runSuite(suite)).toHaveLength(1);
}, SLOW);

/** A fake agent that the runner treats as real: the clean check and the manifest apply. */
const realish = (): Adapter => ({ ...fakeAdapter(() => {}), fake: false });

test('the manifest pins the runner: its commit, the Node version and the platform', async () => {
  const repo = cleanRepo();
  temp.push(repo);
  const o = options({ adapter: realish(), maxRuns: 5, repo });
  await runSuite({ ...o, tasks: [task], arms: ['bare'], runs: [1] });
  const m = readManifest(o.out);
  expect(m.fake).toBe(false);
  expect(m.runnerCommit).toBe(gitIn(repo, 'log', '-1', '--format=%H', '--', 'src', 'bin', 'evals/src', 'package.json').trim());
  expect(m.node).toBe(process.version);
  expect(m.platform).toBe(process.platform);
}, SLOW);

test('resume refuses a changed runner commit, naming it', async () => {
  const repo = cleanRepo();
  temp.push(repo);
  const o = options({ adapter: realish(), maxRuns: 5, repo });
  const suite = { ...o, tasks: [task], arms: ['bare' as Arm], runs: [1, 2] };
  await runSuite({ ...suite, runs: [1] });
  const before = readManifest(o.out).runnerCommit;
  writeFileSync(join(repo, 'evals/src/e.ts'), 'changed\n');
  gitIn(repo, 'commit', '-q', '-am', 'runner change');
  const after = gitIn(repo, 'rev-parse', 'HEAD').trim();
  await expect(runSuite(suite)).rejects.toThrow(`runner commit was ${before}, now ${after}`);
}, SLOW);

test.each(['src/s.ts', 'bin/b.js', 'evals/src/e.ts', 'package.json'])('a real run refuses uncommitted changes in %s', async (file) => {
  const repo = cleanRepo();
  temp.push(repo);
  writeFileSync(join(repo, file), 'changed\n');
  const o = options({ adapter: realish(), maxRuns: 5, repo });
  await expect(runSuite({ ...o, tasks: [task], arms: ['bare'], runs: [1] })).rejects.toThrow(new RegExp(`uncommitted changes[\\s\\S]*${file.replace('.', '\\.')}`));
  expect(existsSync(join(o.out, 'manifest.json'))).toBe(false);
}, SLOW);

test('cli: the fake adapter cannot be selected', () => {
  const r = evalCli(['run', '--out', join(tmpdir(), 'oi-eval-never'), '--model', 'm', '--adapter', 'fake', '--max-runs', '1']);
  expect(r.status).toBe(2);
}, SLOW);

test('cli: --help prints the help and exits 0', () => {
  for (const args of [['--help'], ['run', '--help']]) {
    const r = evalCli(args);
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('Usage:');
  }
  expect(evalCli(['--help']).stdout).toContain('check-tasks');
}, SLOW);

test('cli: check-tasks exits 0 and names every task', () => {
  const r = evalCli(['check-tasks']);
  expect(r.status).toBe(0);
  expect(r.stdout).toContain('handover');
}, SLOW);

// ----- the red-rule setting of the openintend arm -----

test('red-rule setting: a fake run is written under settings/red-rule, names the setting and its rounds, and its prompt holds the rule', async () => {
  const o = options();
  const seen: string[] = [];
  // Round 1 does nothing, so the stop rule refuses once; round 2 solves the task.
  const solve = solveFor('openintend');
  const adapter = fakeAdapter((ws, round) => {
    seen.push(ws.prompt, readFileSync(join(ws.root, 'CLAUDE.md'), 'utf8'));
    if (round === 2) solve(ws);
  });
  const [record] = await runSuite({ ...o, adapter, tasks: [task], arms: ['openintend'], runs: [1], setting: 'red-rule' });
  expect(record).toMatchObject({ task: 'handover', arm: 'openintend', setting: 'red-rule', n: 1, ended: 'stopped', rounds: 1 });
  const dir = join(o.out, 'settings', 'red-rule', 'handover', '1');
  expect(readdirSync(dir).sort()).toEqual(['agent.json', 'diff.patch', 'scores.json', 'transcript.txt', 'workspace']);
  expect(readSettingRecords(o.out, 'red-rule')).toEqual([record]);
  // The arm's runs without the setting are a different folder: none here.
  expect(readRecords(o.out)).toEqual([]);
  const rule = readFileSync(join(repoRoot(), 'evals/prompts/setting-red-rule.md'), 'utf8').split('{{change}}').join('add-shift-handover').trim();
  for (const text of seen) expect(text).toContain(rule);
}, SLOW);

test('red-rule setting: a run without the setting records its rounds and no setting, and its prompt lacks the rule', async () => {
  const o = options();
  let prompt = '';
  const record = await runOne(task, 'openintend', 1, fakeAdapter((ws) => {
    prompt = ws.prompt;
    solveFor('openintend')(ws);
  }), o);
  expect(record.rounds).toBe(0);
  expect(record.setting).toBeUndefined();
  expect(prompt).not.toMatch(/red before green/i);
}, SLOW);

test('red-rule setting: refused for another arm and unknown settings are refused, on the CLI too', async () => {
  await expect(runSuite({ ...options(), tasks: [task], arms: ['harness'], runs: [1], setting: 'red-rule' })).rejects.toThrow(/red-rule is a setting of the openintend arm/);
  await expect(runSuite({ ...options(), tasks: [task], arms: ['openintend'], runs: [1], setting: 'nope' })).rejects.toThrow(/unknown setting "nope"/);
  const limits = ['--max-runs', '1', '--model', 'm', '--out', join(tmpdir(), 'oi-eval-never')];
  const other = evalCli(['run', ...limits, '--setting', 'red-rule', '--arms', 'harness']);
  expect(other.status).toBe(2);
  expect(other.stderr).toMatch(/setting of the openintend arm/);
  const unknown = evalCli(['run', ...limits, '--setting', 'nope']);
  expect(unknown.status).toBe(2);
  expect(unknown.stderr).toMatch(/unknown setting "nope"; the settings are red-rule/);
}, SLOW);

test('red-rule setting: the spending limits count the runs of a setting', async () => {
  const o = options({ maxRuns: 1 });
  await runSuite({ ...o, adapter: fakeAdapter(solveFor('openintend')), tasks: [task], arms: ['openintend'], runs: [1], setting: 'red-rule' });
  await expect(runSuite({ ...o, adapter: fakeAdapter(solveFor('openintend')), tasks: [task], arms: ['openintend'], runs: [1] })).rejects.toThrow(/--max-runs 1 is used up/);
}, SLOW);

test('red-rule setting: another setting registers its own workspace data and flags; the arm without a setting is unchanged', async () => {
  const probe = { name: 'probe', arm: 'openintend' as const, instruction: 'setting-red-rule.md', description: 'a test setting',
    workspace: (ws: Workspace) => ({ ...ws, prompt: `${ws.prompt}\nprobe-extra\n` }),
    flags: (agent: { usage: { turns: number } }) => [`probe saw ${agent.usage.turns} turns`] };
  SETTINGS.push(probe);
  try {
    const o = options();
    let prompt = '';
    const [record] = await runSuite({ ...o, adapter: fakeAdapter((ws) => { prompt = ws.prompt; solveFor('openintend')(ws); }), tasks: [task], arms: ['openintend'], runs: [1], setting: 'probe' });
    expect(prompt).toContain('probe-extra');
    expect(record).toMatchObject({ setting: 'probe', ended: 'stopped' });
    expect(record.flags).toContain('probe saw 1 turns');
    expect(existsSync(join(o.out, 'settings', 'probe', 'handover', '1', 'scores.json'))).toBe(true);
    const plain = await runOne(task, 'openintend', 1, fakeAdapter(solveFor('openintend')), options());
    expect(plain.flags).toEqual([]);
  } finally {
    SETTINGS.splice(SETTINGS.indexOf(probe), 1);
  }
}, SLOW);

describe('verifier settings', () => {
  test('the openintend arm runs as it is and in self-review and verifier, each in its own folder', async () => {
    const o = options({ adapter: fakeAdapter(solveFor('openintend')) });
    const baseline = await runSuite({ ...o, tasks: [task], arms: ['openintend'], runs: [1] });
    const self = await runSuite({ ...o, tasks: [task], arms: ['openintend'], runs: [1], setting: 'self-review' });
    const verifier = await runSuite({ ...o, tasks: [task], arms: ['openintend'], runs: [1], setting: 'verifier' });
    expect(existsSync(join(o.out, 'runs/handover/openintend/1/scores.json'))).toBe(true);
    expect(readSettingRecords(o.out, 'self-review')).toEqual(self);
    expect(readSettingRecords(o.out, 'verifier')).toEqual(verifier);
    expect([baseline[0].setting, self[0].setting, verifier[0].setting]).toEqual([undefined, 'self-review', 'verifier']);
    for (const r of [...baseline, ...self, ...verifier]) expect(r).toMatchObject({ arm: 'openintend', ended: 'stopped', scores: { met: true } });
    // the fake agent cannot start a second agent: only the verifier run is not a result of its setting
    expect(baseline[0].flags).not.toContain(NOT_OF_SETTING);
    expect(self[0].flags).not.toContain(NOT_OF_SETTING);
    expect(verifier[0].flags).toContain(NOT_OF_SETTING);
    expect(verifier[0].secondAgents).toBeUndefined();
    // the main grid holds the arm as it is only
    expect(readRecords(o.out)).toEqual(baseline);
    expect(SETTINGS.map((s) => s.name)).toEqual(expect.arrayContaining(['self-review', 'verifier']));
  }, SLOW);

  test('the run command takes the verifier settings', () => {
    const r = spawnSync(process.execPath, [cli, 'run', '--help'], { encoding: 'utf8' });
    expect(r.stdout.replace(/\s+/g, ' ')).toMatch(/self-review, verifier/);
    const wrong = spawnSync(process.execPath, [cli, 'run', '--out', outDir(), '--model', 'm', '--max-runs', '1', '--setting', 'verifier', '--arms', 'harness'], { encoding: 'utf8' });
    expect(wrong.status).toBe(2);
    expect(wrong.stderr).toContain('verifier is a setting of the openintend arm');
  }, SLOW);
});

describe('the spec-skill setting of the openintend arm', () => {
  /** The fake agent solving the task, reporting `uses` uses of the skill. */
  const using = (uses: number): Adapter => {
    const base = fakeAdapter(solveFor('openintend'));
    return { ...base, run: async (...args): Promise<AgentResult> => ({ ...(await base.run(...args)), skillUses: uses }) };
  };

  test('spec-skill setting: a run is kept under its setting, and another arm is refused', async () => {
    const o = options({ adapter: using(1) });
    const [record] = await runSuite({ ...o, tasks: [task], arms: ['openintend'], runs: [1], setting: 'spec-skill' });
    expect(record).toMatchObject({ arm: 'openintend', setting: 'spec-skill', ended: 'stopped', scores: { met: true } });
    expect(readSettingRecords(o.out, 'spec-skill')).toEqual([record]);
    expect(readRecords(o.out)).toEqual([]);
    const other = evalCli(['run', '--max-runs', '1', '--model', 'm', '--out', outDir(), '--setting', 'spec-skill', '--arms', 'harness']);
    expect(other.status).toBe(2);
    expect(other.stderr).toContain('spec-skill is a setting of the openintend arm');
  }, SLOW);

  test('spec-skill setting: the record says whether the skill was taken up', async () => {
    for (const uses of [2, 0]) {
      const o = options({ adapter: using(uses) });
      const [record] = await runSuite({ ...o, tasks: [task], arms: ['openintend'], runs: [1], setting: 'spec-skill' });
      expect(record.skillUses).toBe(uses);
      expect(record.flags).toEqual(uses === 0 ? ['spec skill not taken up'] : []);
    }
  }, SLOW);

  test("spec-skill setting: the package's adapters are pinned with the rest of the runner", async () => {
    const repo = cleanRepo();
    temp.push(repo);
    writeFileSync(join(repo, 'adapters/a.mjs'), 'changed\n');
    const o = options({ adapter: { ...fakeAdapter(() => {}), fake: false }, maxRuns: 5, repo });
    const suite = { ...o, tasks: [task], arms: ['bare' as Arm], runs: [1] };
    await expect(runSuite(suite)).rejects.toThrow(/uncommitted changes[\s\S]*adapters\/a\.mjs/);
    gitIn(repo, 'commit', '-q', '-am', 'adapter change');
    await runSuite(suite);
    expect(readManifest(o.out).runnerCommit).toBe(gitIn(repo, 'rev-parse', 'HEAD').trim());
  }, SLOW);
});
