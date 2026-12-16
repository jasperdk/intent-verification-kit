import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { codex } from './adapter.js';
import { guard } from '../../src/guard/guard.js';
import { REPO } from '../helpers/build.js';
import { cli } from '../helpers/cli.js';
import { project, snapshot } from '../helpers/project.js';
import { addPatch, approvedProject, CODEX_ONLY, codexPatch, read, write } from './helpers.js';
import { OFF, VALID_UNREAD } from './toml-forms.js';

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

// --- codex-adapter-hardening ----------------------------------------------------------

/** A copy of a project, as the base branch of a pull request. */
function copyOf(root: string): string {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'codex-base-')));
  cpSync(root, base, { recursive: true });
  return base;
}

const violations = (base: string, head: string) => guard({ base, head, allowOwnerStep: false }).violations.join('\n');
const HOOKS_REFUSED = /Intent Verification Kit's hooks/;
const PLAIN = /cannot read[^\n]*exactly as Codex[^\n]*plain form/s;

test('a config the reader cannot read is refused and says a plain form can be read', () => {
  const root = approvedProject(CODEX_ONLY);
  const refusal = codexPatch(root, addPatch(codex.CONFIG, VALID_UNREAD));
  expect(refusal).toMatch(HOOKS_REFUSED);
  expect(refusal).toMatch(PLAIN);
  const base = copyOf(root);
  write(root, { [codex.CONFIG]: VALID_UNREAD });
  const found = violations(base, root);
  expect(found).toMatch(/codex pre-tool-use/);
  expect(found).toMatch(PLAIN);
  const status = cli(root, ['hooks', 'status']);
  expect(status.stdout).toMatch(/codex pre-tool-use\s+disabled/);
  expect(status.stdout).toMatch(PLAIN);
});

test('a config Codex reads as off is refused, reported and fails the guard', () => {
  const root = approvedProject(CODEX_ONLY);
  const base = copyOf(root);
  for (const [form, text] of Object.entries(OFF)) {
    rmSync(join(root, codex.CONFIG), { force: true });
    // A carriage return cannot travel in a patch: the patch reader refuses it as a hook failure.
    expect(codexPatch(root, addPatch(codex.CONFIG, text)), form).toMatch(text.includes('\r') ? /hook failing, not a rule/ : HOOKS_REFUSED);
    write(root, { [codex.CONFIG]: text });
    const status = cli(root, ['hooks', 'status']);
    expect(status.stdout, form).toMatch(/codex pre-tool-use\s+disabled/);
    expect(status.stdout, form).toMatch(/codex stop\s+disabled/);
    expect(violations(base, root), form).toMatch(/codex pre-tool-use/);
  }
});

test('the guard reads the Codex settings files of every folder', () => {
  const head = project({}, CODEX_ONLY);
  cli(head, ['hooks', 'install']);
  const base = copyOf(head);
  const added: Array<[string, string]> = [
    ['pkg/.codex/config.toml', '[features]\nhooks = false\n'],
    ['pkg/deep/.codex/hooks.json', '{}\n'],
    ['pkg/.codex/ivk-hook.mjs', '// nothing\n'],
  ];
  for (const [path, text] of added) {
    const branch = copyOf(base);
    write(branch, { [path]: text });
    expect(violations(base, branch), path).toMatch(/codex pre-tool-use/);
  }
  // A subfolder's config that leaves hooks on is no finding.
  const harmless = copyOf(base);
  write(harmless, { 'pkg/.codex/config.toml': 'model = "gpt-5"\n' });
  expect(violations(base, harmless)).not.toMatch(/codex/);
});

/** Run an installed entry's command through the shell in `cwd`, as Codex runs a hook. */
function runEntry(root: string, event: 'PreToolUse' | 'Stop', cwd: string, input: unknown) {
  const hooks = JSON.parse(read(root, codex.HOOKS));
  const command = (hooks.hooks[event] as Array<{ hooks: Array<{ command: string }> }>)
    .flatMap((e) => e.hooks.map((h) => h.command))
    .find((c) => / hook codex /.test(c))!;
  const env = { ...process.env };
  for (const name of ['IVK_CHANGE', 'OPENINTEND_CHANGE', 'IVK_PROJECT_DIR', 'CLAUDE_PROJECT_DIR']) delete env[name];
  const r = spawnSync('sh', ['-c', command], { cwd, input: JSON.stringify(input), env, encoding: 'utf8' });
  return { exitCode: r.status, stderr: r.stderr };
}

test('the same entries work in every clone and below the top of the repository', () => {
  const made = project({}, CODEX_ONLY);
  const first = realpathSync(mkdtempSync(join(tmpdir(), 'codex-clone-')));
  cpSync(made, join(first, 'app'), { recursive: true });
  mkdirSync(join(first, 'node_modules'));
  symlinkSync(REPO, join(first, 'node_modules', 'ivk'));
  expect(spawnSync('git', ['init', '-q'], { cwd: first }).status).toBe(0);
  const app = join(first, 'app');
  expect(cli(app, ['hooks', 'install']).exitCode).toBe(0);
  const text = read(app, codex.HOOKS);
  expect(text).not.toContain(first);
  expect(text).not.toContain(tmpdir());
  const second = realpathSync(mkdtempSync(join(tmpdir(), 'codex-clone-')));
  cpSync(first, second, { recursive: true, verbatimSymlinks: true });
  for (const clone of [first, second]) {
    for (const where of ['app', 'app/src/deep']) {
      const cwd = join(clone, where);
      mkdirSync(cwd, { recursive: true });
      const ledger = where === 'app' ? 'ivk/ledger.jsonl' : '../../ivk/ledger.jsonl';
      const r = runEntry(join(clone, 'app'), 'PreToolUse', cwd, {
        cwd,
        hook_event_name: 'PreToolUse',
        tool_name: 'apply_patch',
        tool_input: { command: addPatch(ledger, '{}\n') },
      });
      expect(r.exitCode, `${clone} ${where}`).toBe(2);
      expect(r.stderr, `${clone} ${where}`).toMatch(/is the ledger/);
    }
  }
});

test('entries of an earlier form are out of date and install replaces them', () => {
  const EARLIER = 'node "$(git rev-parse --show-toplevel)/.codex/ivk-hook.mjs"';
  const TRUST = /Codex skips .*until .*trust.*\/hooks/s;
  for (const prefix of [EARLIER, 'npx ivk']) {
    const root = project({}, CODEX_ONLY);
    cli(root, ['hooks', 'install']);
    const hooks = JSON.parse(read(root, codex.HOOKS));
    hooks.hooks.PreToolUse[0].hooks[0].command = `${prefix} hook codex pre-tool-use`;
    hooks.hooks.Stop[0].hooks[0].command = `${prefix} hook codex stop`;
    writeFileSync(join(root, codex.HOOKS), `${JSON.stringify(hooks, null, 2)}\n`);
    const before = cli(root, ['hooks', 'status']);
    expect(before.stdout, prefix).toMatch(/codex pre-tool-use\s+out of date/);
    expect(before.stdout, prefix).toMatch(/codex stop\s+out of date/);
    const installed = cli(root, ['hooks', 'install']);
    expect(installed.exitCode, prefix).toBe(0);
    expect(installed.stdout, prefix).toMatch(/updated codex pre-tool-use/);
    expect(installed.stdout, prefix).toMatch(TRUST);
    const after = JSON.parse(read(root, codex.HOOKS));
    for (const [event, tail] of [['PreToolUse', 'pre-tool-use'], ['Stop', 'stop']] as const) {
      const command: string = after.hooks[event][0].hooks[0].command;
      expect(command, prefix).toMatch(new RegExp(` hook codex ${tail}$`));
      expect(command, prefix).not.toContain('git rev-parse');
      expect(command.startsWith(`${prefix} `), prefix).toBe(false);
      if (prefix === 'npx ivk') expect(command, prefix).toContain('npx ivk "$@"');
    }
    expect(cli(root, ['hooks', 'status']).stdout, prefix).toMatch(/codex pre-tool-use\s+current/);
  }
});
