import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { codex } from './adapter.js';
import { guard } from '../../src/guard/guard.js';
import { cli } from '../helpers/cli.js';
import { project, snapshot } from '../helpers/project.js';
import { CODEX_ONLY, read, write } from './helpers.js';

vi.setConfig({ testTimeout: 30_000 });

const SKILL = '.agents/skills/ivk-spec/SKILL.md';

test('install merges both hooks and keeps the rest', () => {
  const mine = {
    description: 'project hooks',
    hooks: {
      PreToolUse: [{ matcher: '^Bash$', hooks: [{ type: 'command', command: 'echo mine', timeout: 5 }] }],
      SessionStart: [{ matcher: 'startup', hooks: [{ type: 'command', command: 'echo start' }] }],
    },
  };
  const root = project({ [codex.HOOKS]: JSON.stringify(mine, null, 2) }, CODEX_ONLY);
  const r = cli(root, ['hooks', 'install']);
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toMatch(/\.codex\/hooks\.json: added codex pre-tool-use/);
  expect(r.stdout).toMatch(/\.codex\/hooks\.json: added codex stop/);
  const after = JSON.parse(read(root, codex.HOOKS));
  expect(Object.keys(after)).toEqual(['description', 'hooks']);
  expect(Object.keys(after.hooks)).toEqual(['PreToolUse', 'SessionStart', 'Stop']);
  expect(after.hooks.PreToolUse[0]).toEqual(mine.hooks.PreToolUse[0]);
  expect(after.hooks.PreToolUse[1].matcher).toBe('^(Bash|apply_patch)$');
  expect(after.hooks.PreToolUse[1].hooks[0].command).toMatch(/ hook codex pre-tool-use$/);
  expect(after.hooks.SessionStart).toEqual(mine.hooks.SessionStart);
  expect(after.hooks.Stop[0].hooks[0].command).toMatch(/ hook codex stop$/);
  expect(read(root, codex.LAUNCHER_FILE)).toMatch(/hook codex|"codex"/);
  // Codex only: Claude Code's settings are not written.
  expect(read(root, '.claude/settings.json')).toBe('');
});

test('a second install changes nothing', () => {
  const root = project({}, CODEX_ONLY);
  cli(root, ['hooks', 'install']);
  const before = snapshot(root);
  const r = cli(root, ['hooks', 'install']);
  expect(r.exitCode).toBe(0);
  expect(snapshot(root)).toEqual(before);
  expect(r.stdout).toMatch(/\.codex\/hooks\.json: unchanged codex pre-tool-use/);
  expect(r.stdout).toMatch(/\.codex\/hooks\.json: unchanged codex stop/);
});

test('a hooks file that is not an object is left alone', () => {
  for (const text of ['[1, 2]', 'not json', '{"hooks": []}']) {
    const root = project({ [codex.HOOKS]: text }, CODEX_ONLY);
    const r = cli(root, ['hooks', 'install']);
    expect(r.exitCode, text).toBe(2);
    expect(r.stderr, text).toMatch(/\.codex\/hooks\.json/);
    expect(read(root, codex.HOOKS), text).toBe(text);
  }
});

test('status lists the Codex hooks and their state', () => {
  const root = project({}, CODEX_ONLY);
  cli(root, ['hooks', 'install']);
  const ok = cli(root, ['hooks', 'status']);
  expect(ok.exitCode).toBe(0);
  expect(ok.stdout).toMatch(/codex pre-tool-use\s+current\s+\(\.codex\/hooks\.json\)/);
  expect(ok.stdout).toMatch(/codex stop\s+current\s+\(\.codex\/hooks\.json\)/);
  const hooks = JSON.parse(read(root, codex.HOOKS));
  delete hooks.hooks.Stop;
  writeFileSync(join(root, codex.HOOKS), JSON.stringify(hooks, null, 2));
  const missing = cli(root, ['hooks', 'status']);
  expect(missing.exitCode).toBe(1);
  expect(missing.stdout).toMatch(/codex stop\s+missing/);
  cli(root, ['hooks', 'install']);
  write(root, { [codex.CONFIG]: 'model = "x"\n\n[features]\nhooks = false\n' });
  const off = cli(root, ['hooks', 'status']);
  expect(off.exitCode).toBe(1);
  expect(off.stdout).toMatch(/codex pre-tool-use\s+disabled/);
  expect(off.stdout).toMatch(/codex stop\s+disabled/);
});

test('install tells the person about trust when a Codex hook changes', () => {
  const TRUST = /Codex skips .*until .*trust.*\/hooks/s;
  const root = project({}, CODEX_ONLY);
  const added = cli(root, ['hooks', 'install']);
  expect(added.stdout).toMatch(TRUST);
  const hooks = JSON.parse(read(root, codex.HOOKS));
  hooks.hooks.Stop[0].hooks[0].timeout = 1;
  writeFileSync(join(root, codex.HOOKS), JSON.stringify(hooks, null, 2));
  const updated = cli(root, ['hooks', 'install']);
  expect(updated.stdout).toMatch(/updated codex stop/);
  expect(updated.stdout).toMatch(TRUST);
  const unchanged = cli(root, ['hooks', 'install']);
  expect(unchanged.stdout).not.toMatch(TRUST);
});

test('status says it cannot see trust', () => {
  const root = project({}, CODEX_ONLY);
  cli(root, ['hooks', 'install']);
  expect(cli(root, ['hooks', 'status']).stdout).toMatch(/cannot see whether Codex trusts/);
});

test('the launcher refuses without ivk and lets npm ci through', () => {
  const root = project({}, CODEX_ONLY);
  cli(root, ['hooks', 'install']);
  // A copy outside any folder with node_modules, run with an empty PATH: no ivk anywhere.
  const bare = realpathSync(mkdtempSync(join(tmpdir(), 'codex-launcher-')));
  cpSync(join(root, '.codex'), join(bare, '.codex'), { recursive: true });
  const run = (event: string, call: unknown) => {
    const r = spawnSync(process.execPath, [join(bare, codex.LAUNCHER_FILE), 'hook', 'codex', event], {
      cwd: bare,
      input: JSON.stringify(call),
      env: { PATH: '' },
      encoding: 'utf8',
    });
    return { exitCode: r.status, stderr: r.stderr };
  };
  const command = run('pre-tool-use', { cwd: bare, tool_name: 'Bash', tool_input: { command: 'ls' } });
  expect(command.exitCode).toBe(2);
  expect(command.stderr).toMatch(/ivk is not installed here/);
  expect(run('pre-tool-use', { cwd: bare, tool_name: 'apply_patch', tool_input: { command: '*** Begin Patch\n*** End Patch' } }).exitCode).toBe(2);
  expect(run('pre-tool-use', { cwd: bare, tool_name: 'Bash', tool_input: { command: 'npm ci' } }).exitCode).toBe(0);
  expect(run('stop', { cwd: bare }).exitCode).toBe(0);
});

test('the guard reports a weakened Codex hook', () => {
  const head = project({}, CODEX_ONLY);
  cli(head, ['hooks', 'install']);
  const baseOf = () => {
    const base = realpathSync(mkdtempSync(join(tmpdir(), 'codex-base-')));
    cpSync(head, base, { recursive: true });
    return base;
  };
  const base = baseOf();
  const hooks = JSON.parse(readFileSync(join(head, codex.HOOKS), 'utf8'));
  delete hooks.hooks.Stop;
  writeFileSync(join(head, codex.HOOKS), JSON.stringify(hooks, null, 2));
  expect(guard({ base, head, allowOwnerStep: false }).violations.join('\n')).toMatch(/codex stop/);
  cpSync(join(base, codex.HOOKS), join(head, codex.HOOKS));
  write(head, { [codex.CONFIG]: '[features]\nhooks = false\n' });
  expect(guard({ base, head, allowOwnerStep: false }).violations.join('\n')).toMatch(/codex pre-tool-use/);
});

test('skills install writes the Codex skill and status reports it', () => {
  const root = project({}, CODEX_ONLY);
  const missing = cli(root, ['skills', 'status']);
  expect(missing.exitCode).toBe(1);
  expect(missing.stdout).toContain(SKILL);
  expect(missing.stdout).toMatch(/missing/);
  const installed = cli(root, ['skills', 'install']);
  expect(installed.exitCode).toBe(0);
  expect(installed.stdout).toContain(SKILL);
  expect(read(root, SKILL)).toMatch(/^---\nname: ivk-spec\ndescription: "[^\n]+"\n---\n/);
  expect(read(root, SKILL)).toContain('Written by "ivk skills install"');
  const current = cli(root, ['skills', 'status']);
  expect(current.exitCode).toBe(0);
  expect(current.stdout).toMatch(/current/);
});
