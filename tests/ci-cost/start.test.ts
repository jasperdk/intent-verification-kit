import { spawnSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, test, vi } from 'vitest';
import { BIN, REPO } from '../helpers/build.js';
import { flow2Files, project } from '../helpers/project.js';

// These tests start the CLI: on a busy machine a start takes longer than the default 5 s allows.
vi.setConfig({ testTimeout: 60_000 });

/**
 * A module Node loads before the CLI: it records every file of the build the process
 * loads and writes the list, relative to dist/, to the file LOADED_OUT names.
 */
const RECORDER = `import { registerHooks } from 'node:module';
import { writeFileSync } from 'node:fs';
const seen = new Set();
registerHooks({
  load(url, context, next) {
    const at = url.indexOf('/dist/');
    if (url.startsWith('file:') && at !== -1) seen.add(url.slice(at + '/dist/'.length));
    return next(url, context);
  },
});
process.on('exit', () => writeFileSync(process.env.LOADED_OUT, JSON.stringify([...seen].sort())));
`;

function recorder(): { file: string; dir: string } {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-start-')));
  const file = join(dir, 'recorder.mjs');
  writeFileSync(file, RECORDER);
  return { file, dir };
}

/** The files of the build one node process loads: the CLI with these arguments, or a script. */
function loaded(nodeArgs: string[], cwd: string, input = ''): { files: string[]; status: number | null; stderr: string } {
  const { file, dir } = recorder();
  const out = join(dir, 'loaded.json');
  const r = spawnSync('node', ['--import', pathToFileURL(file).href, ...nodeArgs], {
    cwd,
    input,
    encoding: 'utf8',
    env: { ...process.env, LOADED_OUT: out, CLAUDE_PROJECT_DIR: cwd },
  });
  return { files: JSON.parse(readFileSync(out, 'utf8')) as string[], status: r.status, stderr: r.stderr };
}

/** What importing one command's module, and nothing else, loads. */
const ownCode = (command: string, cwd: string) =>
  loaded(['--input-type=module', '-e', `await import(${JSON.stringify(pathToFileURL(join(REPO, 'dist', 'commands', `${command}.js`)).href)});`], cwd).files;

const commandFiles = (files: string[]) => files.filter((f) => f.startsWith('commands/'));

/** What importing every harness adapter loads: commands that read a harness's settings load them as they run. */
const adapterCode = (cwd: string) =>
  loaded(
    [
      '--input-type=module',
      '-e',
      readdirSync(join(REPO, 'adapters'), { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && existsSync(join(REPO, 'adapters', entry.name, 'index.mjs')))
        .map((entry) => `await import(${JSON.stringify(pathToFileURL(join(REPO, 'adapters', entry.name, 'index.mjs')).href)});`)
        .join('\n'),
    ],
    cwd,
  ).files;

test('ci-cost: --version and --help load the code of no command', () => {
  const root = project();
  for (const args of [['--version'], ['--help'], ['gate', '--help']]) {
    const r = loaded([BIN, ...args], root);
    expect(r.status, args.join(' ')).toBe(0);
    expect(r.files, args.join(' ')).toContain('cli.js');
    expect(commandFiles(r.files), args.join(' ')).toEqual([]);
  }
});

test('ci-cost: a command loads the code of no other command', () => {
  const root = project(flow2Files('demo'));
  const start = loaded([BIN, '--version'], root).files;
  const adapters = adapterCode(root);
  const bash = JSON.stringify({ tool_name: 'Bash', tool_input: { command: 'npm test' } });
  const runs: Array<{ command: string; args: string[]; input?: string }> = [
    { command: 'gate', args: ['gate', 'demo', 'intent'] },
    { command: 'status', args: ['status', 'demo'] },
    { command: 'validate', args: ['validate'] },
    { command: 'ledger', args: ['ledger'] },
    { command: 'hook', args: ['hook', 'claude-code', 'pre-tool-use'], input: bash },
  ];
  for (const run of runs) {
    const r = loaded([BIN, ...run.args], root, run.input);
    expect(r.files, run.command).toContain(`commands/${run.command}.js`);
    const own = ownCode(run.command, root);
    // Of the commands' modules, only those the command's own module imports.
    expect(commandFiles(r.files), run.command).toEqual(commandFiles(own));
    const allowed = new Set([...start, ...own, ...adapters]);
    // Loaded by the start and by neither the CLI's own start, the command's module nor the adapters it reads.
    expect(r.files.filter((f) => !allowed.has(f)), run.command).toEqual([]);
  }
});

/** A copy of the built CLI whose module for `command` throws when it is loaded. */
function brokenCopy(command: string): string {
  const copy = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-broken-')));
  mkdirSync(join(copy, 'bin'));
  copyFileSync(BIN, join(copy, 'bin', 'ivk.js'));
  copyFileSync(join(REPO, 'package.json'), join(copy, 'package.json'));
  cpSync(join(REPO, 'dist'), join(copy, 'dist'), { recursive: true });
  cpSync(join(REPO, 'adapters'), join(copy, 'adapters'), { recursive: true });
  symlinkSync(join(REPO, 'node_modules'), join(copy, 'node_modules'), 'dir');
  // It keeps the module's exports, so it links as the real one does, and then throws.
  const module = join(copy, 'dist', 'commands', `${command}.js`);
  copyFileSync(module, join(copy, 'dist', 'commands', `${command}.real.js`));
  writeFileSync(module, `export * from './${command}.real.js';\nthrow new Error('broken on purpose');\n`);
  return copy;
}

test('ci-cost: a hook whose command cannot load refuses the call, exit 2', () => {
  const root = project();
  const input = JSON.stringify({ tool_name: 'Bash', tool_input: { command: 'npm test' } });
  const hook = spawnSync('node', [join(brokenCopy('hook'), 'bin', 'ivk.js'), 'hook', 'claude-code', 'pre-tool-use'], {
    cwd: root,
    input,
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PROJECT_DIR: root },
  });
  expect(hook.status).toBe(2);
  expect(hook.stderr).toMatch(/hook failed while checking this call \(broken on purpose\)/);
  expect(hook.stderr).toMatch(/This is the hook failing, not a rule being broken/);
  // Another command whose code cannot load fails, and is no refusal of the workflow's.
  const gate = spawnSync('node', [join(brokenCopy('gate'), 'bin', 'ivk.js'), 'gate', 'demo', 'intent'], { cwd: root, encoding: 'utf8' });
  expect(gate.status).toBe(1);
  expect(gate.stderr).toContain('broken on purpose');
  expect(gate.stdout).toBe('');
});
