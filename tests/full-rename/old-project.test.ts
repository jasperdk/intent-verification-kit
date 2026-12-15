// full-rename: a project of the version before the move keeps its files in openintend/.
// Every command but `hook` and `guard` stops there with one message that says how to move;
// the hook protects the old folder and lets the move be made; following the message gives
// a working project.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { runArchive } from '../../src/commands/archive.js';
import { runVerify } from '../../src/commands/verify.js';
import { buildProgram } from '../../src/cli.js';
import { BIN } from '../helpers/build.js';
import { approveIntentAs, cli } from '../helpers/cli.js';
import { flow2Files, project, snapshot, write } from '../helpers/project.js';
import { passingRunner } from '../helpers/workflow.js';

vi.setConfig({ testTimeout: 120_000 });

const git = (cwd: string, ...args: string[]) =>
  execFileSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', ...args], {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();

/** A text this version installs, as the version before the move wrote it. */
const earlier = (text: string) =>
  text
    .replaceAll('npx --no-install ivk ', 'npx --no-install openintend ')
    .replaceAll('.ivk-pr', '.openintend-pr')
    .replaceAll('<!-- ivk:', '<!-- openintend:')
    .replaceAll('"ivk skills install"', '"openintend skills install"');

/**
 * A project of the version before the move, in a git repository: an archived change, an
 * approved open change `demo`, a ledger, the line of `.gitattributes`, the instructions
 * block and the hooks as that version wrote them, under their old names. With `current`
 * the hooks already run this version.
 */
function oldProject(current = false): string {
  const root = project({ ...flow2Files('done', { capability: 'other' }), ...flow2Files('demo') });
  git(root, 'init', '-q', '-b', 'main');
  approveIntentAs(root, 'done');
  expect(runVerify({ cwd: root, change: 'done', runner: passingRunner }).exitCode).toBe(0);
  expect(runArchive({ cwd: root, change: 'done', runner: passingRunner }).exitCode).toBe(0);
  approveIntentAs(root, 'demo');
  expect(cli(root, ['init']).exitCode).toBe(0);
  expect(cli(root, ['hooks', 'install']).exitCode).toBe(0);
  expect(cli(root, ['skills', 'install']).exitCode).toBe(0);
  write(root, { '.gitattributes': '# ours\nopenintend/** text eol=lf\n' });
  if (!current) {
    write(root, { '.claude/skills/openintend-spec/SKILL.md': earlier(readFileSync(join(root, '.claude/skills/ivk-spec/SKILL.md'), 'utf8')) });
    rmSync(join(root, '.claude/skills/ivk-spec'), { recursive: true });
    for (const path of ['AGENTS.md', '.claude/settings.json']) write(root, { [path]: earlier(readFileSync(join(root, path), 'utf8')) });
    write(root, { '.github/workflows/openintend-guard.yml': earlier(readFileSync(join(root, '.github/workflows/ivk-guard.yml'), 'utf8')) });
    rmSync(join(root, '.github/workflows/ivk-guard.yml'));
  }
  renameSync(join(root, 'ivk'), join(root, 'openintend'));
  git(root, 'add', '-A');
  git(root, 'commit', '-q', '-m', 'an old project');
  return root;
}

/** What the message for an old project names. */
function saysHowToMove(text: string, where: string) {
  for (const part of ['openintend/', 'git mv openintend ivk', '.gitattributes', 'ivk/** text eol=lf', 'ivk hooks install', 'ivk init']) {
    expect(text, `${where}: ${part}`).toContain(part);
  }
}

/** Every command and subcommand of the CLI, by its words. */
function commandNames(): string[] {
  return buildProgram().commands.flatMap((c) => (c.commands.length > 0 ? c.commands.map((s) => `${c.name()} ${s.name()}`) : [c.name()]));
}

const CALLS: string[][] = [
  ['init'], ['init', '--json'], ['new', 'other'], ['validate'], ['validate', '--json'], ['show', 'demo'], ['status'], ['status', 'demo', '--json'],
  ['instructions', 'spec'], ['instructions', 'spec', '--json'], ['verify'], ['verify', 'demo'], ['approve', 'demo'], ['accept', 'demo'],
  ['verdict', 'done', 'met'], ['loop', 'demo'], ['loop', 'demo', '--json'], ['block', 'demo', '--reason', 'x'], ['ledger'], ['ledger', '--check'], ['decisions'],
  ['archive', 'demo'], ['gate', 'demo', 'intent'], ['gate', 'demo', 'intent', '--json'], ['hooks', 'install'], ['hooks', 'status'],
  ['skills', 'install'], ['skills', 'status'], ['override', 'demo', 'intents/cap/intent.md', '--from', '/dev/null'],
];

test('every command stops with the way to move', () => {
  const called = new Set(CALLS.map((args) => (['hooks', 'skills'].includes(args[0]) ? `${args[0]} ${args[1]}` : args[0])));
  expect(commandNames().filter((name) => !called.has(name)).sort()).toEqual(['guard', 'hook']);

  const root = oldProject();
  mkdirSync(join(root, 'sub'));
  const before = snapshot(root);
  for (const cwd of [root, join(root, 'sub')]) {
    for (const args of CALLS) {
      const where = `${args.join(' ')} in ${cwd === root ? 'the project' : 'a subfolder'}`;
      const r = cli(cwd, args);
      expect(r.exitCode, `${where}: ${r.stdout}${r.stderr}`).toBe(2);
      saysHowToMove(r.stderr, where);
      if (args.includes('--json')) saysHowToMove(JSON.parse(r.stdout).error.message + JSON.parse(r.stdout).error.hint, where);
    }
  }
  expect(snapshot(root)).toEqual(before);
});

/** Claude Code's hook, as the installed settings run it, for one event. */
function hook(root: string, input: Record<string, unknown>, env: NodeJS.ProcessEnv = {}) {
  const base: NodeJS.ProcessEnv = { ...process.env, CLAUDE_PROJECT_DIR: root };
  for (const name of Object.keys(base)) if (/^(IVK|OPENINTEND)_/.test(name)) delete base[name];
  const event = input.hook_event_name === 'Stop' ? 'stop' : 'pre-tool-use';
  const r = spawnSync('node', [BIN, 'hook', 'claude-code', event], { cwd: root, env: { ...base, ...env }, input: JSON.stringify({ cwd: root, ...input }), encoding: 'utf8' });
  return { exitCode: r.status, out: r.stdout + r.stderr };
}
const pre = (root: string, tool_name: string, tool_input: Record<string, unknown>) => hook(root, { hook_event_name: 'PreToolUse', tool_name, tool_input });

test('the hook protects the old folder and lets the move be made', () => {
  const root = oldProject(true);
  const ledger = pre(root, 'Edit', { file_path: join(root, 'openintend/ledger.jsonl'), old_string: '', new_string: 'x' });
  expect(ledger.exitCode, ledger.out).toBe(2);
  expect(ledger.out).toMatch(/Rule 4/);
  const intent = pre(root, 'Edit', { file_path: join(root, 'openintend/changes/demo/intents/cap/intent.md'), old_string: 'a', new_string: 'b' });
  expect(intent.exitCode, intent.out).toBe(2);
  expect(pre(root, 'Edit', { file_path: join(root, 'README.md'), old_string: '', new_string: 'x' }).exitCode).toBe(0);
  expect(pre(root, 'Bash', { command: 'git mv openintend ivk' }).exitCode).toBe(0);
  const owner = pre(root, 'Bash', { command: 'ivk approve demo' });
  expect(owner.exitCode).toBe(2);
  expect(owner.out).toMatch(/Rule 1/);

  const stop = hook(root, { hook_event_name: 'Stop' }, { IVK_CHANGE: 'demo' });
  expect(stop.exitCode, stop.out).toBe(0);
  saysHowToMove(stop.out, 'stop');
});

test('following the message gives a working project', () => {
  const root = oldProject();
  const message = cli(root, ['status']).stderr;
  saysHowToMove(message, 'status');

  // The steps of the message, each asked of the hook first.
  const allowed = (tool_name: string, tool_input: Record<string, unknown>) => {
    const r = pre(root, tool_name, tool_input);
    expect(r.exitCode, `${JSON.stringify(tool_input)}: ${r.out}`).toBe(0);
  };
  allowed('Bash', { command: 'git mv openintend ivk' });
  git(root, 'mv', 'openintend', 'ivk');
  const attributes = readFileSync(join(root, '.gitattributes'), 'utf8');
  allowed('Edit', { file_path: join(root, '.gitattributes'), old_string: 'openintend/** text eol=lf', new_string: 'ivk/** text eol=lf' });
  writeFileSync(join(root, '.gitattributes'), attributes.replace('openintend/** text eol=lf', 'ivk/** text eol=lf'));
  for (const args of [['hooks', 'install'], ['init'], ['skills', 'install']]) {
    allowed('Bash', { command: `ivk ${args.join(' ')}` });
    const r = cli(root, args);
    expect(r.exitCode, `${args.join(' ')}: ${r.stdout}${r.stderr}`).toBe(0);
  }

  expect(cli(root, ['validate']).exitCode).toBe(0);
  expect(cli(root, ['gate', 'demo', 'intent']).exitCode).toBe(0);
  const ledger = cli(root, ['ledger', '--check']);
  expect(ledger.exitCode, ledger.stdout).toBe(0);
  expect(ledger.stdout).toContain('ledger: ok');
  const hooks = cli(root, ['hooks', 'status']);
  expect(hooks.exitCode, hooks.stdout).toBe(0);
  expect(existsSync(join(root, '.github/workflows/openintend-guard.yml'))).toBe(false);
  expect(existsSync(join(root, '.github/workflows/ivk-guard.yml'))).toBe(true);
  expect(readFileSync(join(root, '.claude/settings.json'), 'utf8')).not.toMatch(/openintend/);
  expect(readFileSync(join(root, 'AGENTS.md'), 'utf8')).not.toMatch(/openintend/);
  expect(readdirSync(join(root, '.claude/skills'))).toEqual(['ivk-spec']);
  expect(cli(root, ['skills', 'status']).exitCode).toBe(0);
});

test('two project folders are refused', () => {
  const root = oldProject();
  write(root, { 'ivk/config.yaml': 'version: 1\n', 'ivk/ledger.jsonl': '' });
  for (const args of [['status'], ['validate'], ['init']]) {
    const r = cli(root, args);
    expect(r.exitCode, args.join(' ')).toBe(2);
    expect(r.stderr).toMatch(/both ivk\/ and openintend\/.*one of them has to go/s);
  }
});
