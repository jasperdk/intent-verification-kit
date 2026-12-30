// The change no-temp-leftovers (#610): every ivk command, the scripts and the eval runner
// leave the system temp folder as they found it, on every way out, and sweep ivk's own old
// leftovers. Each test points the temp folder (TMPDIR, TMP, TEMP) of what it runs at an
// empty folder of its own and reads it once the process has ended.
import { spawn, spawnSync } from 'node:child_process';
import {
  chmodSync,
  cpSync,
  existsSync,
  lstatSync,
  lutimesSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, test, vi } from 'vitest';
import { runApprove } from '../src/commands/approve.js';
import { runOverride } from '../src/commands/override.js';
import { sweepTemporaryFolder, TEMP_PREFIXES, temporaryRoots } from '../src/temp.js';
import { approveAndVerify, changeFiles, commitAll, git as jobGit, land, runJob, mainRepo, queue, specOf, writeFile } from './archive-after-merge/fixture.js';
import { BIN, REPO } from './helpers/build.js';
import { approveIntentAs, fakeTerminal } from './helpers/cli.js';
import { WAITING } from './archive/main-green.js';
import { flow2Files, project, write } from './helpers/project.js';
import { repo as publishRepo } from './helpers/remote.js';
import { move, repository as movedRepository, commit as movedCommit } from './full-rename/fixture.js';
import { commit, git, repository } from './untrusted/fixture.js';
import { cleanRepo } from './evals/helpers.js';
import { emptyTemp, left, leftAfter, RUNNER_CONFIG, specWith, withTemp, writeRunner } from './temp-folders/fixture.js';

vi.setConfig({ testTimeout: 180_000 });

const DAY = 24 * 60 * 60 * 1000;
const EVALS = join(REPO, 'evals', '.build', 'evals', 'src');
const EVAL_CLI = join(EVALS, 'cli.js');
const DIST = join(REPO, 'dist');
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Run `command args` in `cwd` with its temp folder in `temp`. */
function run(command: string, args: string[], cwd: string, temp: string, env: NodeJS.ProcessEnv = {}) {
  const r = spawnSync(command, args, { cwd, encoding: 'utf8', env: withTemp(temp, { ...process.env, ...env }), input: '' });
  return { exitCode: r.status, stdout: r.stdout ?? '', stderr: r.stderr ?? '', out: `${r.stdout ?? ''}${r.stderr ?? ''}` };
}
const ivk = (cwd: string, temp: string, ...args: string[]) => run(process.execPath, [BIN, ...args], cwd, temp);

/** Set the modification time of `path` (not following a link) `ms` into the past. */
function age(path: string, ms: number): void {
  const when = (Date.now() - ms) / 1000;
  if (lstatSync(path).isSymbolicLink()) lutimesSync(path, when, when);
  else utimesSync(path, when, when);
}

/** A folder `name` in `temp` with a file in it, last modified `ms` ago. */
function leftover(temp: string, name: string, ms: number): string {
  const path = join(temp, name);
  mkdirSync(path);
  writeFileSync(join(path, 'file'), 'x');
  age(path, ms);
  return path;
}

/** What `temp` holds besides this process's own roots while they are empty (they stay until it exits). */
function leftNow(temp: string): string[] {
  const own = new Set(temporaryRoots().paths);
  return left(temp).filter((name) => {
    const path = join(temp, name);
    return !(own.has(path) && readdirSync(path).length === 0);
  });
}

/** Run `body` with this process's temp folder in `temp`. */
async function inTemp<T>(temp: string, body: () => T | Promise<T>): Promise<T> {
  const names = ['TMPDIR', 'TMP', 'TEMP'] as const;
  const saved = names.map((name) => process.env[name]);
  for (const name of names) process.env[name] = temp;
  try {
    return await body();
  } finally {
    names.forEach((name, i) => {
      if (saved[i] === undefined) delete process.env[name];
      else process.env[name] = saved[i];
    });
  }
}

// ---------------------------------------------------------------------------------------------
// Fixtures

/** A guard repository on branch `work` whose pull request passes; `main` moved on, so the guard checks out its tip too. */
function guardPasses(): string {
  const root = repository();
  write(root, { 'README.md': 'work\n' });
  commit(root, 'work');
  git(root, 'switch', '-q', 'main');
  write(root, { 'NOTES.md': 'main\n' });
  commit(root, 'main moved');
  git(root, 'switch', '-q', 'work');
  return root;
}

/** A guard repository whose pull request touches the ledger: the guard fails it. */
function guardFails(): string {
  const root = repository();
  write(root, { 'ivk/ledger.jsonl': '{"forged":true}\n' });
  commit(root, 'forged');
  return root;
}

/** A pull request that queues a change whose archive breaks a draft: the guard archives it on a copy and gives a notice. */
function guardQueues(): string {
  const repo = mainRepo(WAITING, []);
  approveAndVerify(repo.dir, 'q');
  commitAll(repo.dir, 'verified');
  git(repo.dir, 'switch', '-q', '-c', 'work');
  const r = spawnSync(process.execPath, [BIN, 'archive', 'q', '--queue'], { cwd: repo.dir, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`queue q: ${r.stdout}${r.stderr}`);
  commitAll(repo.dir, 'queue q');
  return repo.dir;
}

/** An override of an approved intent with a spec edit beside it: the guard judges a copy with the spec as on the base. */
function guardOverride(): string {
  const root = repository(flow2Files('c1'), undefined, { prepare: (r) => approveIntentAs(r, 'c1') });
  const intent = join(root, 'ivk/changes/c1/intents/cap/intent.md');
  write(root, {
    'ivk/changes/c1/intents/cap/intent.md': readFileSync(intent, 'utf8').replace('why', 'why, corrected'),
    'ivk/changes/c1/design.md': '# Design\nchanged\n',
  });
  commit(root, 'override');
  return root;
}

/** A pull request that moves the project folder: the guard judges a copy of the head. */
function guardMoves(): string {
  const root = movedRepository();
  move(root);
  movedCommit(root, 'move');
  return root;
}

/** A change `demo` whose checks run the fake runner in `mode`. */
function change(mode: 'pass' | 'fail' | 'hang', checks = 1): string {
  let spec = specWith(mode);
  if (checks > 1) {
    const scenarios = Array.from({ length: checks - 1 }, (_, i) => `#### Scenario: S${i}\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: \`node runner.mjs ${mode} s${i}\`\n`).join('');
    spec = spec.replace('## Constraint Checks', `${scenarios}## Constraint Checks`);
  }
  const root = project(flow2Files('demo', { spec }), RUNNER_CONFIG);
  writeRunner(root);
  approveIntentAs(root, 'demo');
  return root;
}

const GIT_ENV = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null' };
const gitIn = (cwd: string, ...args: string[]) =>
  spawnSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', ...args], { cwd, env: GIT_ENV, encoding: 'utf8' });
const REPLAY_CONFIG = 'version: 1\nverify:\n  test_paths:\n    - "tests/**"\n';
const REPLAY_SPEC =
  '# Spec: cap\n## Criteria\n### Criterion: C\nServes: O\nIt SHALL work.\n' +
  '#### Scenario: S\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: `node tests/s.mjs`\n' +
  '## Constraint Checks\n### Constraint: A\n- CHECK: `node tests/a.mjs`\n';

/**
 * A change `c1` bound to red before green: red recorded on a clean commit, then the code
 * written and committed, so `verify c1 --replay` runs the present checks on the red commit.
 * With `hang`, the present scenario check writes its pid to `$MARKER` and waits.
 */
function replayable(hang = false): string {
  const root = project(
    {
      'code.mjs': 'export const value = 1;\n',
      'tests/s.mjs': "import { value } from '../code.mjs';\nif (value !== 2) process.exit(1);\n",
      'tests/a.mjs': "import { value } from '../code.mjs';\nif (value !== 2) process.exit(1);\n",
      ...flow2Files('c1', { spec: REPLAY_SPEC, extra: 'red: required\n' }),
    },
    REPLAY_CONFIG,
  );
  const commitAllHere = (message: string) => {
    gitIn(root, 'add', '-A');
    gitIn(root, 'commit', '-q', '--allow-empty', '-m', message);
  };
  gitIn(root, 'init', '-q', '-b', 'main');
  commitAllHere('start');
  const red = spawnSync(process.execPath, [BIN, 'verify', 'c1', '--red'], { cwd: root, encoding: 'utf8' });
  expect(red.status, `${red.stdout}${red.stderr}`).toBe(0);
  write(root, { 'code.mjs': 'export const value = 2;\n' });
  commitAllHere('code');
  approveIntentAs(root, 'c1');
  if (hang) write(root, { 'tests/s.mjs': "import { writeFileSync } from 'node:fs';\nwriteFileSync(process.env.MARKER, String(process.pid));\nsetInterval(() => {}, 1000);\n" });
  return root;
}

/** Start `args` of the built CLI; resolves with the child once `ready()` holds. */
async function started(args: string[], cwd: string, temp: string, ready: () => boolean, env: NodeJS.ProcessEnv = {}) {
  const child = spawn(process.execPath, [BIN, ...args], { cwd, env: withTemp(temp, { ...process.env, ...env }), stdio: 'ignore' });
  const ended = new Promise<number | null>((resolve) => child.on('exit', (code, signal) => resolve(signal === null ? code : 128)));
  const deadline = Date.now() + 60_000;
  while (!ready() && child.exitCode === null && Date.now() < deadline) await sleep(50);
  if (!ready()) {
    child.kill('SIGKILL');
    throw new Error(`${args.join(' ')} did not get to its wait`);
  }
  return { child, ended };
}

const exists = (path: string) => {
  try {
    lstatSync(path);
    return true;
  } catch {
    return false;
  }
};

// ---------------------------------------------------------------------------------------------
// A run leaves the temp folder as it found it

describe('a run leaves the temp folder as it found it', () => {
  test('temp: guard passes, fails, moves an item and is misused, and leaves nothing', () => {
    const cases: Array<[string, () => string, string[], number]> = [
      ['passes', guardPasses, ['guard', 'main'], 0],
      ['fails', guardFails, ['guard', 'main'], 1],
      ['moves', guardMoves, ['guard', 'main'], 0],
      ['queues', guardQueues, ['guard', 'main'], 0],
      ['override', guardOverride, ['guard', 'main'], 1],
      ['misused', guardPasses, ['guard', 'no-such-ref'], 2],
    ];
    for (const [name, make, args, code] of cases) {
      const root = make();
      const temp = emptyTemp();
      const r = ivk(root, temp, ...args);
      expect(r.exitCode, `${name}: ${r.out}`).toBe(code);
      // The guard archived the queued change on a copy: its notice names the draft the archive breaks.
      if (name === 'queues') expect(r.out).toContain('queued q:');
      expect(left(temp), name).toEqual([]);
      // Nor a worktree git still lists.
      expect(git(root, 'worktree', 'list').split('\n'), name).toHaveLength(1);
    }
  });

  test('temp: verify passes, fails, reads reports, replays and is misused, and leaves nothing', () => {
    const results = emptyTemp();
    writeFileSync(join(results, 'report.json'), JSON.stringify({ testResults: [] }));
    const cases: Array<[string, () => string, string[], number]> = [
      ['passes', () => change('pass'), ['verify', 'demo'], 0],
      ['fails', () => change('fail'), ['verify', 'demo'], 1],
      ['reads reports', () => change('pass'), ['verify', '--results', results], 0],
      ['replays', () => replayable(), ['verify', 'c1', '--replay'], 0],
      ['misused', () => change('pass'), ['verify', 'no-such-change'], 2],
    ];
    for (const [name, make, args, code] of cases) {
      const root = make();
      const temp = emptyTemp();
      const r = ivk(root, temp, ...args);
      expect(r.exitCode, `${name}: ${r.out}`).toBe(code);
      expect(left(temp), name).toEqual([]);
    }

    // One watcher for the life of the process, however many checks run (#625: 1 for 71).
    const root = change('pass', 71);
    const temp = emptyTemp();
    const script =
      `const temp = await import(${JSON.stringify(pathToFileURL(join(DIST, 'temp.js')).href)});\n` +
      `const { runVerify } = await import(${JSON.stringify(pathToFileURL(join(DIST, 'commands', 'verify.js')).href)});\n` +
      `const r = runVerify({ cwd: ${JSON.stringify(root)}, change: 'demo' });\n` +
      'process.stdout.write(JSON.stringify({ exitCode: r.exitCode, watchers: temp.temporaryRoots().watchersStarted }));\n';
    const r = run(process.execPath, ['--input-type=module', '-e', script], root, temp);
    expect(r.exitCode, r.stderr).toBe(0);
    expect(JSON.parse(r.stdout)).toEqual({ exitCode: 0, watchers: 1 });
    expect(left(temp)).toEqual([]);
  });

  test('temp: a thrown error after the folder was made leaves nothing', () => {
    const root = change('pass');
    const temp = emptyTemp();
    // The runner throws while the check's report folder is held.
    const script =
      `const { runVerify } = await import(${JSON.stringify(pathToFileURL(join(DIST, 'commands', 'verify.js')).href)});\n` +
      `const { readdirSync } = await import('node:fs');\n` +
      `runVerify({ cwd: ${JSON.stringify(root)}, change: 'demo', runner: () => {\n` +
      `  if (readdirSync(${JSON.stringify(temp)}).length === 0) process.exit(9);\n` +
      "  throw new Error('the runner broke');\n" +
      '} });\n';
    const r = run(process.execPath, ['--input-type=module', '-e', script], root, temp);
    expect(r.exitCode).toBe(1);
    expect(r.stderr).toContain('the runner broke');
    expect(left(temp)).toEqual([]);
  });

  test('temp: SIGINT and SIGTERM during verify and guard leave nothing', async () => {
    for (const signal of ['SIGINT', 'SIGTERM'] as const) {
      // verify, waiting in a check.
      const root = change('hang');
      const temp = emptyTemp();
      const v = await started(['verify', 'demo'], root, temp, () => left(temp).length > 0);
      await sleep(300);
      v.child.kill(signal);
      expect(await v.ended, `verify ${signal}`).not.toBe(0);
      expect(await leftAfter(temp), `verify ${signal}`).toEqual([]);

      // guard, waiting in git: the hook git runs after it checks out the base.
      const repo = guardPasses();
      const marker = join(emptyTemp(), 'waiting');
      const hook = join(repo, '.git', 'hooks', 'post-checkout');
      writeFileSync(hook, `#!/bin/sh\ntouch '${marker}'\nsleep 30\n`);
      chmodSync(hook, 0o755);
      const guardTemp = emptyTemp();
      const g = await started(['guard', 'main'], repo, guardTemp, () => existsSync(marker));
      g.child.kill(signal);
      expect(await g.ended, `guard ${signal}`).not.toBe(0);
      expect(await leftAfter(guardTemp, 40_000), `guard ${signal}`).toEqual([]);
    }
  });

  test('temp: a verify killed with SIGKILL is cleaned up by its watcher', async () => {
    const root = replayable(true);
    const marker = join(emptyTemp(), 'pid');
    const temp = emptyTemp();
    const v = await started(['verify', 'c1', '--replay'], root, temp, () => existsSync(marker) && readFileSync(marker, 'utf8') !== '', { MARKER: marker });
    expect(left(temp).some((name) => name.startsWith('ivk-replay-'))).toBe(true);
    v.child.kill('SIGKILL');
    await v.ended;
    expect(await leftAfter(temp)).toEqual([]);
  });

  test("temp: owner steps leave nothing but the copy they print", async () => {
    const approveIn = (r: ReturnType<typeof publishRepo>, temp: string, env: NodeJS.ProcessEnv = {}) =>
      inTemp(temp, () =>
        runApprove({
          cwd: r.root,
          change: 'c1',
          terminal: fakeTerminal(['', '1']),
          defaultName: () => 'Test Reviewer',
          publish: { env: { ...r.env, ...env, TMPDIR: temp, TMP: temp, TEMP: temp } },
        }),
      );

    const published = publishRepo(flow2Files('c1'));
    const temp1 = emptyTemp();
    const r1 = await approveIn(published, temp1);
    expect(r1.exitCode, r1.stderr).toBe(0);
    expect(leftNow(temp1)).toEqual([]);

    const refused = publishRepo(flow2Files('c1'));
    const temp2 = emptyTemp();
    const r2 = await approveIn(refused, temp2, { GH_AUTH_EXIT: '1' });
    expect(r2.exitCode).toBe(1);
    expect(leftNow(temp2)).toEqual([]);

    const stuck = publishRepo(flow2Files('c1'));
    const file = join(stuck.root, 'ivk/changes/c1/change.yaml');
    writeFileSync(join(stuck.base, 'on-create.sh'), `printf '# edited after the step\\n' >> '${file}'\n`);
    const temp3 = emptyTemp();
    const r3 = await approveIn(stuck, temp3);
    expect(r3.exitCode, r3.stderr).toBe(0);
    const entries = leftNow(temp3);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatch(/^ivk-before-/);
    expect(r3.stdout).toContain(join(temp3, entries[0]));
  });

  test('temp: an override that names where intent and spec disagree leaves nothing', async () => {
    const root = project(flow2Files('c1'));
    approveIntentAs(root, 'c1');
    writeFileSync(join(root, 'proposed.md'), readFileSync(join(root, 'ivk/changes/c1/intents/cap/intent.md'), 'utf8').replace('### Outcome: O', '### Outcome: O2'));
    const temp = emptyTemp();
    const terminal = fakeTerminal(['2']);
    const r = await inTemp(temp, () => runOverride({ cwd: root, change: 'c1', file: 'intents/cap/intent.md', from: 'proposed.md', terminal, publish: { noPr: true } }));
    expect(r.exitCode).toBe(1);
    expect(terminal.output()).toContain('served by no criterion');
    expect(leftNow(temp)).toEqual([]);
  });

  test('temp: the archive job and prepublish leave nothing', () => {
    // The job as the workflow runs it: in one step, or in its parts (archive-keeps-main-green).
    const job = (repo: ReturnType<typeof mainRepo>, temp: string) => {
      const r = runJob(repo, { env: { TMPDIR: temp, TMP: temp, TEMP: temp } });
      return { exitCode: r.exitCode, out: r.output };
    };

    // prepublish stopped by a failing step after its folder was made: the package would lack a file.
    // Nothing of its own, nor of the npm and git it starts (npm's compile cache included).
    const dir = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-prepublish-')));
    for (const entry of ['package.json', 'tsconfig.json', 'README.md', 'LICENSE', 'src', 'bin', 'adapters', 'scripts']) cpSync(join(REPO, entry), join(dir, entry), { recursive: true });
    writeFileSync(join(dir, '.gitignore'), 'node_modules\ndist\n');
    symlinkSync(join(REPO, 'node_modules'), join(dir, 'node_modules'), 'junction');
    gitIn(dir, 'init', '-q');
    gitIn(dir, 'add', '-A');
    gitIn(dir, 'commit', '-q', '-m', 'release');
    const t3 = emptyTemp();
    const r3 = run('node', ['scripts/prepublish.mjs'], dir, t3);
    expect(r3.exitCode, r3.out).toBe(1);
    expect(r3.out).toContain('schemas/change.schema.json');
    expect(left(t3)).toEqual([]);

    // A queued change the job archives.
    const archived = mainRepo(changeFiles('a'), ['cap-a']);
    approveAndVerify(archived.dir, 'a');
    commitAll(archived.dir, 'approved and verified');
    jobGit(archived.dir, 'push', '-q', 'origin', 'main');
    land(archived, 'queue-a', [(dir) => queue(dir, 'a')]);
    const t1 = emptyTemp();
    const r1 = job(archived, t1);
    expect(r1.exitCode, r1.out).toBe(0);
    expect(r1.out).toContain('a');
    expect(left(t1)).toEqual([]);

    // One it refuses: after the queuing, a check is no test selection.
    const refused = mainRepo(changeFiles('b'), ['cap-b']);
    approveAndVerify(refused.dir, 'b');
    commitAll(refused.dir, 'approved and verified');
    jobGit(refused.dir, 'push', '-q', 'origin', 'main');
    land(refused, 'queue-b', [(dir) => queue(dir, 'b')]);
    land(refused, 'plain-check', [(dir) => writeFile(dir, 'ivk/changes/b/specs/cap-b/spec.md', specOf('cap-b', { extraCheck: 'true' }))]);
    const t2 = emptyTemp();
    const r2 = job(refused, t2);
    expect(r2.exitCode, r2.out).toBe(1);
    expect(left(t2)).toEqual([]);
  });

  test('temp: every eval runner entry point leaves nothing', () => {
    // check-tasks and guards, through the runner's command line.
    for (const args of [['check-tasks'], ['guards']]) {
      const temp = emptyTemp();
      const r = run(process.execPath, [EVAL_CLI, ...args], REPO, temp);
      expect(r.exitCode, `${args[0]}: ${r.out}`).toBe(0);
      expect(left(temp), args[0]).toEqual([]);
    }

    // run (scored), posthoc and narrow with the fake adapter, and the claude-code adapter against a stub.
    const out = emptyTemp();
    // A narrow run records the commits of a repository: one of its own, so the test also runs outside a git checkout (a replay's tree).
    const repo = cleanRepo();
    const stub = join(emptyTemp(), 'claude.js');
    writeFileSync(stub, "if (process.argv[2] === '--version') { console.log('9.9.9 (Claude Code)'); process.exit(0); }\nprocess.exit(1);\n");
    const url = (file: string) => JSON.stringify(pathToFileURL(join(EVALS, file)).href);
    const script = [
      `const { fakeAdapter } = await import(${url('adapters/fake.js')});`,
      `const { claudeCodeAdapter } = await import(${url('adapters/claude-code.js')});`,
      `const { runOne, sharedTools } = await import(${url('run.js')});`,
      `const { runNarrow } = await import(${url('narrow.js')});`,
      `const { posthoc } = await import(${url('posthoc.js')});`,
      `const { loadTask, repoRoot } = await import(${url('task.js')});`,
      "const { join } = await import('node:path');",
      "const task = loadTask(join(repoRoot(), 'evals/tasks/handover'));",
      `const o = (adapter, out) => ({ out, model: 'fake-model', ceilings: { turns: 2, minutes: 5, tokens: null }, maxCostUsd: null, maxRuns: null, adapter });`,
      `const scored = await runOne(task, 'bare', 1, fakeAdapter(() => {}), o(fakeAdapter(() => {}), ${JSON.stringify(join(out, 'run'))}));`,
      `if (scored.scores === undefined) process.exit(5);`,
      `posthoc(${JSON.stringify(join(out, 'run'))}, [task], sharedTools());`,
      `await runNarrow({ ...o(fakeAdapter(() => {}), ${JSON.stringify(join(out, 'narrow'))}), tasks: [task], only: ['N3'], runs: 1, repo: ${JSON.stringify(repo)} });`,
      "process.env.ANTHROPIC_API_KEY = 'sk-not-real';",
      `const claude = claudeCodeAdapter({ executable: ${JSON.stringify(stub)} });`,
      `await runOne(task, 'bare', 1, claude, o(claude, ${JSON.stringify(join(out, 'claude'))}));`,
      "process.stdout.write('done');",
    ].join('\n');
    const temp = emptyTemp();
    const r = run(process.execPath, ['--input-type=module', '-e', script], REPO, temp);
    expect(r.exitCode, r.out).toBe(0);
    expect(r.stdout).toContain('done');
    expect(left(temp)).toEqual([]);
  });

  test('temp: an eval run stopped by SIGINT or SIGTERM leaves nothing', async () => {
    for (const signal of ['SIGINT', 'SIGTERM'] as const) {
      const marker = join(emptyTemp(), 'waiting');
      const url = (file: string) => JSON.stringify(pathToFileURL(join(EVALS, file)).href);
      const script = [
        `const { fakeAdapter } = await import(${url('adapters/fake.js')});`,
        `const { runOne } = await import(${url('run.js')});`,
        `const { loadTask, repoRoot } = await import(${url('task.js')});`,
        "const { spawnSync } = await import('node:child_process');",
        "const { writeFileSync } = await import('node:fs');",
        "const { join } = await import('node:path');",
        "const task = loadTask(join(repoRoot(), 'evals/tasks/handover'));",
        // The agent waits inside its workspace.
        `const agent = fakeAdapter((ws) => { writeFileSync(${JSON.stringify(marker)}, ws.root); spawnSync('sleep', ['30'], { cwd: ws.root }); });`,
        `await runOne(task, 'bare', 1, agent, { out: ${JSON.stringify(emptyTemp())}, model: 'm', ceilings: { turns: 1, minutes: 5, tokens: null }, maxCostUsd: null, maxRuns: null, adapter: agent });`,
      ].join('\n');
      const temp = emptyTemp();
      const child = spawn(process.execPath, ['--input-type=module', '-e', script], { cwd: REPO, env: withTemp(temp), stdio: 'ignore' });
      const ended = new Promise<number | null>((resolve) => child.on('exit', (code, sig) => resolve(sig === null ? code : 128)));
      const deadline = Date.now() + 60_000;
      while (!existsSync(marker) && child.exitCode === null && Date.now() < deadline) await sleep(50);
      expect(existsSync(marker), signal).toBe(true);
      child.kill(signal);
      expect(await ended, signal).not.toBe(0);
      expect(await leftAfter(temp, 40_000), signal).toEqual([]);
    }
  });

  test('temp: an eval workspace that cannot be removed is named', async () => {
    const { fakeAdapter } = await import('../evals/src/adapters/fake.js');
    const { loadTask, repoRoot } = await import('../evals/src/task.js');
    const { prepareTools, removeTools } = await import('../evals/src/tools.js');
    const { prepareWorkspace } = await import('../evals/src/workspace.js');
    const { runIn } = await import('../evals/src/run.js');
    const task = loadTask(join(repoRoot(), 'evals/tasks/handover'));
    const temp = emptyTemp();
    const out = emptyTemp();
    const busy = () => {
      throw Object.assign(new Error('EBUSY: resource busy or locked'), { code: 'EBUSY' });
    };
    const written: string[] = [];
    const spy = vi.spyOn(process.stderr, 'write').mockImplementation((chunk: string | Uint8Array) => {
      written.push(String(chunk));
      return true;
    });
    let root = '';
    try {
      await inTemp(temp, async () => {
        const tools = prepareTools();
        try {
          const ws = prepareWorkspace(task, 'bare', tools);
          root = ws.root;
          mkdirSync(join(out, 'run'));
          const agent = fakeAdapter(() => {});
          const record = await runIn(join(out, 'run'), task, ws, agent, { out, model: 'm', ceilings: { turns: 1, minutes: 5, tokens: null }, maxCostUsd: null, maxRuns: null, adapter: agent, removeWith: busy }, 1);
          expect(record.task).toBe('handover');
        } finally {
          removeTools(tools);
        }
      });
    } finally {
      spy.mockRestore();
    }
    // The run is recorded.
    expect(existsSync(join(out, 'run', 'scores.json'))).toBe(true);
    // The workspace is the one thing left, and the runner named it.
    expect(existsSync(root)).toBe(true);
    const held = (dir: string): string[] =>
      readdirSync(dir).flatMap((name) => {
        const path = join(dir, name);
        return path === root ? [path] : lstatSync(path).isDirectory() ? held(path) : [path];
      });
    expect(held(temp)).toEqual([root]);
    expect(written.join('')).toContain(root);
    rmSync(root, { recursive: true, force: true });
  });

  test('temp: every file that creates under the temp folder is covered and names it ivk-', () => {
    // Each file that creates under the temp folder, and the test above that covers it.
    const COVERED: Record<string, string> = {
      'src/temp.ts': 'every test: the root and its watcher',
      'src/verify/tree.ts': 'verify, every way out; killed',
      'src/verify/evidence.ts': 'verify, every way out',
      'src/commands/guard.ts': 'the guard, every way out',
      'src/guard/approved.ts': 'the guard, every way out',
      'src/guard/approver.ts': 'the digest at a reviewed commit, every way out, in tests/guard/approver-findings.test.ts',
      'src/guard/move.ts': 'the guard, every way out (moves an item)',
      'src/guard/queued-validate.ts': 'the guard, every way out (a queued change)',
      'src/guard/guard.ts': 'the guard, every way out (an override with companion files)',
      'src/commands/override.ts': 'owner steps (an override)',
      'src/owner-step.ts': 'owner steps',
      'scripts/prepublish.mjs': 'the scripts',
      'scripts/archive-job.mjs': 'the scripts',
      'scripts/ci-scope.mjs': 'the deciding script of CI, in tests/ci-scope.test.ts',
      'scripts/pack.mjs': 'the pack command passes, fails or is stopped, in tests/build-identity.test.ts',
      'evals/src/tools.ts': 'the eval runner, every entry point',
      'evals/src/workspace.ts': 'the eval runner, every entry point',
      'evals/src/task.ts': 'the eval runner, every entry point (check-tasks)',
      'evals/src/guards.ts': 'the eval runner, every entry point (guards)',
      'evals/src/score.ts': 'the eval runner, every entry point (run, scored)',
      'evals/src/posthoc.ts': 'the eval runner, every entry point (posthoc)',
      'evals/src/narrow.ts': 'the eval runner, every entry point (narrow)',
      'evals/src/adapters/claude-code.ts': 'the eval runner, every entry point (claude-code)',
    };
    const CREATES = /\bmkdtemp(?:Sync)?\(|\b(?:makeTemporaryFolder|withTemporaryFolder)\(\s*['"A-Z]/g;
    const files = (dir: string): string[] =>
      readdirSync(join(REPO, dir), { withFileTypes: true }).flatMap((e) => {
        const path = `${dir}/${e.name}`;
        if (e.isDirectory()) return files(path);
        return /\.(?:ts|mts|mjs|js)$/.test(e.name) ? [path] : [];
      });
    const creators = ['src', 'adapters', 'scripts', 'evals/src'].flatMap(files).filter((file) => (readFileSync(join(REPO, file), 'utf8').match(CREATES) ?? []).length > 0);
    expect(creators.sort()).toEqual(Object.keys(COVERED).sort());

    expect(TEMP_PREFIXES.length).toBeGreaterThan(0);
    for (const prefix of TEMP_PREFIXES) expect(prefix).toMatch(/^ivk-[a-z]+-$/);
    expect(TEMP_PREFIXES.some((prefix) => 'ivk-before-'.startsWith(prefix))).toBe(false);

    // Every name chosen there: a string literal, or a constant of the same file.
    const NAMED = /\b(?:mkdtemp(?:Sync)?\(\s*join\([^,()]+(?:\(\))?,\s*|(?:makeTemporaryFolder|withTemporaryFolder)\(\s*)(?:'([^']*)'|([A-Z_]+))/g;
    for (const file of creators) {
      const text = readFileSync(join(REPO, file), 'utf8');
      // `makeTemporaryFolder` itself makes the caller's folder with the caller's prefix, checked at each caller.
      const delegated = (text.match(/mkdtempSync\(join\(rootIn\(tmpdir\(\)\), prefix\)\)/g) ?? []).length;
      const calls = (text.match(CREATES) ?? []).length - delegated;
      const names = [...text.matchAll(NAMED)].map(([, literal, constant]) => {
        if (literal !== undefined) return literal;
        const value = new RegExp(`const ${constant} = '([^']*)'`).exec(text)?.[1];
        expect(value, `${file}: the constant ${constant}`).toBeDefined();
        return value!;
      });
      expect(names, `${file}: every call that creates names its folder`).toHaveLength(calls);
      for (const name of names) {
        if (file === 'src/owner-step.ts' && name === 'ivk-before-') continue;
        expect(TEMP_PREFIXES.some((prefix) => name.startsWith(prefix)), `${file}: ${name}`).toBe(true);
      }
    }
  });

  test('temp: the documentation states the promise and its limit', () => {
    const readme = readFileSync(join(REPO, 'README.md'), 'utf8');
    const page = readFileSync(join(REPO, 'docs', 'temp-folders.md'), 'utf8');
    const index = readFileSync(join(REPO, 'docs', 'README.md'), 'utf8');
    expect(index).toContain('(temp-folders.md)');
    for (const text of [readme, page]) {
      expect(text).toContain('removes what it created in the temp folder');
      expect(text).toContain('`ivk-before-`');
    }
    for (const said of [
      'removes what it created in the temp folder',
      'the one folder left on purpose',
      'never swept',
      'SIGKILL',
      'a machine that stops',
      'will not let go of',
      'until the next sweep',
      'older than 24 hours',
      'owned by the current user',
      'never follows a link',
      '1,000 entries',
      '500 milliseconds',
      'before it creates its first temporary folder',
      'Hooks and commands that create no temporary folder never sweep',
      'touches it',
    ]) {
      expect(page, said).toContain(said);
    }
    for (const prefix of TEMP_PREFIXES) expect(page, prefix).toContain(`\`${prefix}\``);
  });
});

// ---------------------------------------------------------------------------------------------
// ivk sweeps its own old leftovers

describe('ivk sweeps its own old leftovers', () => {
  test('sweep: an old ivk folder is removed', () => {
    const root = guardPasses();
    const clean = ivk(root, emptyTemp(), 'guard', 'main');
    const temp = emptyTemp();
    const old = leftover(temp, 'ivk-guard-old', 2 * DAY);
    const r = ivk(root, temp, 'guard', 'main');
    expect(existsSync(old)).toBe(false);
    expect(left(temp)).toEqual([]);
    expect([r.exitCode, r.stdout, r.stderr]).toEqual([clean.exitCode, clean.stdout, clean.stderr]);
    expect(r.exitCode).toBe(0);
  });

  test('sweep: a fresh folder and the folder of a long run are kept', async () => {
    // A folder an hour old stays.
    const root = guardPasses();
    const temp = emptyTemp();
    const fresh = leftover(temp, 'ivk-guard-fresh', 60 * 60 * 1000);
    expect(ivk(root, temp, 'guard', 'main').exitCode).toBe(0);
    expect(existsSync(fresh)).toBe(true);

    // A verify that holds its tree while the clock moves on: its watcher touches it.
    const change = replayable(true);
    const marker = join(emptyTemp(), 'pid');
    const longTemp = emptyTemp();
    const v = await started(['verify', 'c1', '--replay'], change, longTemp, () => existsSync(marker) && readFileSync(marker, 'utf8') !== '', {
      MARKER: marker,
      IVK_TEMP_TOUCH_MS: '200',
    });
    try {
      const held = left(longTemp);
      expect(held.some((name) => name.startsWith('ivk-replay-'))).toBe(true);
      // More than a day has passed since the run started.
      for (const name of held) age(join(longTemp, name), 2 * DAY);
      await sleep(1_500);
      expect(ivk(root, longTemp, 'guard', 'main').exitCode).toBe(0);
      for (const name of held) expect(existsSync(join(longTemp, name)), name).toBe(true);
    } finally {
      v.child.kill('SIGKILL');
      await v.ended;
    }
    expect(await leftAfter(longTemp)).toEqual([]);
  });

  test("sweep: another user's entry and another prefix are kept", () => {
    const temp = emptyTemp();
    const theirs = leftover(temp, 'ivk-guard-theirs', 2 * DAY);
    // Counted as another user's: the sweep is told the current user is someone else.
    const other = (process.getuid?.() ?? 0) + 1;
    sweepTemporaryFolder(temp, { uid: other });
    expect(existsSync(theirs)).toBe(true);
    rmSync(theirs, { recursive: true });

    const kept = ['openintend-base-x', 'ivk-head-x', 'my-tool-x', 'ivk-test-run-x', 'ivk-tempdir-x'].map((name) => leftover(temp, name, 2 * DAY));
    const mine = leftover(temp, 'ivk-bench-mine', 2 * DAY);
    const result = sweepTemporaryFolder(temp);
    expect(result.removed).toEqual([mine]);
    for (const path of kept) expect(existsSync(path), path).toBe(true);
  });

  test('sweep: a link is not followed', () => {
    const temp = emptyTemp();
    const outside = emptyTemp();
    writeFileSync(join(outside, 'file'), 'keep');
    const link = join(temp, 'ivk-guard-link');
    symlinkSync(outside, link);
    age(link, 2 * DAY);

    const inner = emptyTemp();
    writeFileSync(join(inner, 'file'), 'keep');
    const folder = join(temp, 'ivk-guard-folder');
    mkdirSync(folder);
    symlinkSync(inner, join(folder, 'inner'));
    age(folder, 2 * DAY);

    sweepTemporaryFolder(temp);
    expect(exists(link)).toBe(true);
    expect(readFileSync(join(outside, 'file'), 'utf8')).toBe('keep');
    expect(exists(folder)).toBe(false);
    expect(readFileSync(join(inner, 'file'), 'utf8')).toBe('keep');
  });

  test("sweep: the owner step's copy is never swept", () => {
    const temp = emptyTemp();
    const copy = leftover(temp, 'ivk-before-x', 7 * DAY);
    sweepTemporaryFolder(temp);
    expect(readFileSync(join(copy, 'file'), 'utf8')).toBe('x');
    // A command that sweeps keeps it too.
    const root = guardPasses();
    expect(ivk(root, temp, 'guard', 'main').exitCode).toBe(0);
    expect(left(temp)).toEqual(['ivk-before-x']);
  });

  test('sweep: a failure to remove and a full temp folder do not change the command', () => {
    const root = change('pass');
    const clean = ivk(root, emptyTemp(), 'verify', 'demo');
    expect(clean.exitCode, clean.out).toBe(0);

    const temp = emptyTemp();
    const stuck = leftover(temp, 'ivk-guard-stuck', 2 * DAY);
    const asRoot = process.getuid?.() === 0;
    if (!asRoot) {
      mkdirSync(join(stuck, 'locked'));
      writeFileSync(join(stuck, 'locked', 'file'), 'x');
      chmodSync(join(stuck, 'locked'), 0o500);
      age(stuck, 2 * DAY);
    }
    for (let i = 0; i < 1_200; i++) leftover(temp, `ivk-guard-${String(i).padStart(4, '0')}`, 2 * DAY);
    try {
      const r = ivk(root, temp, 'verify', 'demo');
      expect([r.exitCode, r.stdout.replace(/run \d+/g, 'run N'), r.stderr]).toEqual([clean.exitCode, clean.stdout.replace(/run \d+/g, 'run N'), clean.stderr]);
      // It looked at no more than 1,000 entries: some are left for later runs.
      expect(left(temp).length).toBeGreaterThanOrEqual(201);
      // Later runs take the rest; only what cannot be removed stays.
      for (let i = 0; i < 5 && left(temp).length > (asRoot ? 0 : 1); i++) expect(ivk(root, temp, 'verify', 'demo').exitCode).toBe(0);
      expect(left(temp)).toEqual(asRoot ? [] : ['ivk-guard-stuck']);
      if (!asRoot) expect(Date.now() - lstatSync(stuck).mtimeMs).toBeGreaterThan(DAY);

      // Within its count and its time.
      const many = emptyTemp();
      for (let i = 0; i < 1_500; i++) leftover(many, `ivk-bench-${i}`, 2 * DAY);
      const timed = sweepTemporaryFolder(many, { maxMs: 20 });
      expect(timed.ms).toBeLessThan(20 + 100);
      expect(timed.removed.length).toBeLessThan(1_500);
      const swept = sweepTemporaryFolder(many);
      expect(swept.looked).toBeLessThanOrEqual(1_000);
      expect(swept.ms).toBeLessThan(500 + 100);
    } finally {
      if (!asRoot) chmodSync(join(stuck, 'locked'), 0o700);
    }
  });

  test('sweep: hooks and commands that create no temp folder do not sweep', () => {
    const root = project();
    const temp = emptyTemp();
    const old = leftover(temp, 'ivk-guard-old', 2 * DAY);
    const hook = spawnSync(process.execPath, [BIN, 'hook', 'claude-code', 'pre-tool-use'], {
      cwd: root,
      input: JSON.stringify({ cwd: root, tool_name: 'Bash', tool_input: { command: 'ls' } }),
      encoding: 'utf8',
      env: withTemp(temp, { ...process.env, CLAUDE_PROJECT_DIR: root }),
    });
    expect(hook.status).toBe(0);
    const changed = project(flow2Files('demo'));
    expect(ivk(changed, temp, 'status', 'demo').exitCode).toBe(0);
    expect(ivk(changed, temp, 'validate').exitCode).toBe(0);
    expect(existsSync(old)).toBe(true);
    expect(relative(temp, old)).toBe('ivk-guard-old');
    // A command that creates a temporary folder does sweep it.
    expect(ivk(guardPasses(), temp, 'guard', 'main').exitCode).toBe(0);
    expect(existsSync(old)).toBe(false);
  });
});
