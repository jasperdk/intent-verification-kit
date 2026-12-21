// #616: every command removes the temporary folders it makes, also on a refusal, an error
// and when its process is killed. Each test points the temporary folder (TMPDIR, TMP, TEMP)
// of the command at an empty folder of its own and reads it afterwards.
import { spawn, spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, readdirSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { temporaryRoots } from '../../src/temp.js';
import { BIN } from '../helpers/build.js';

/** A new empty folder to serve as a command's temporary folder. */
export const emptyTemp = (): string => realpathSync(mkdtempSync(join(tmpdir(), 'ivk-tempdir-')));

export const withTemp = (temp: string, env: NodeJS.ProcessEnv = process.env): NodeJS.ProcessEnv => ({ ...env, TMPDIR: temp, TMP: temp, TEMP: temp });

/** What is in `temp`, at any depth below its first level not read. */
export const left = (temp: string): string[] => readdirSync(temp);

/**
 * What is in `temp` after a command ran in this process: as `left`, but without this process's
 * own roots (`src/temp.ts`) while they are empty, as they stay until the process exits.
 */
export function leftInProcess(temp: string): string[] {
  const own = new Set(temporaryRoots().paths);
  return left(temp).filter((name) => {
    const path = join(realpathSync(temp), name);
    return !(own.has(path) && readdirSync(path).length === 0);
  });
}

/** Run the built CLI in `cwd` with its temporary folder in `temp`. */
export function ivk(cwd: string, temp: string, ...args: string[]) {
  const r = spawnSync(process.execPath, [BIN, ...args], { cwd, encoding: 'utf8', env: withTemp(temp) });
  return { exitCode: r.status, out: `${r.stdout}${r.stderr}` };
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Start `command args` with its temporary folder in `temp`, wait until a folder appears in it
 * (the command made one), end it with `signal`, and return once it has ended.
 */
export async function killedWhileHolding(command: string, args: string[], cwd: string, temp: string, signal: NodeJS.Signals, env: NodeJS.ProcessEnv = process.env): Promise<void> {
  const child = spawn(command, args, { cwd, env: withTemp(temp, env), stdio: 'ignore' });
  const ended = new Promise<void>((resolve) => child.on('exit', () => resolve()));
  try {
    const deadline = Date.now() + 50_000;
    while (left(temp).length === 0 && child.exitCode === null && Date.now() < deadline) await sleep(50);
    if (left(temp).length === 0) throw new Error(`${command} ${args.join(' ')} made no temporary folder before it ended`);
    // A moment more, so the command is inside its work (a check started, a copy made).
    await sleep(300);
    child.kill(signal);
    await ended;
  } finally {
    if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
  }
}

/** What is left in `temp` once it is empty or `ms` have passed: the watcher of a killed process needs a moment. */
export async function leftAfter(temp: string, ms = 15_000): Promise<string[]> {
  const deadline = Date.now() + ms;
  while (left(temp).length > 0 && Date.now() < deadline) await sleep(100);
  return left(temp);
}

/**
 * A test runner for `verify.test_runners`: `node runner.mjs <pass|fail|hang> --report=<file>`
 * writes a JUnit report of one test and passes, fails, or waits until it is ended.
 */
export const RUNNER_CONFIG =
  'version: 1\ndefault_risk: standard\nverify:\n  test_runners:\n    - name: fake\n      prefix: node runner.mjs\n' +
  '      report: ["--report={file}"]\n      report_format: junit\n';

export function writeRunner(root: string): void {
  writeFileSync(
    join(root, 'runner.mjs'),
    [
      "import { writeFileSync } from 'node:fs';",
      'const mode = process.argv[2];',
      "const file = process.argv.find((a) => a.startsWith('--report='))?.slice('--report='.length);",
      "const failure = mode === 'fail' ? '<failure message=\"no\"/>' : '';",
      "const xml = `<testsuites><testsuite name=\"s\" tests=\"1\"><testcase classname=\"c\" name=\"t\" file=\"runner.mjs\">${failure}</testcase></testsuite></testsuites>`;",
      "// Long enough for a test to end the run, short enough that a check a run leaves behind ends soon.",
      "if (mode === 'hang') setTimeout(() => {}, 60_000);",
      'else {',
      '  if (file) writeFileSync(file, xml);',
      "  process.exit(mode === 'fail' ? 1 : 0);",
      '}',
      '',
    ].join('\n'),
  );
  chmodSync(join(root, 'runner.mjs'), 0o644);
}

/** A spec for `INTENT_OK` whose two checks are runs of the fake runner in `mode`. */
export const specWith = (mode: 'pass' | 'fail' | 'hang') =>
  '# Spec: cap\n## Criteria\n### Criterion: C\nServes: O\nIt SHALL work.\n' +
  `#### Scenario: S\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: \`node runner.mjs ${mode} s\`\n` +
  `## Constraint Checks\n### Constraint: A\n- CHECK: \`node runner.mjs ${mode} a\`\n`;
