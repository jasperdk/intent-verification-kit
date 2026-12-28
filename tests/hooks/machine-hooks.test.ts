// machine-hooks: a project takes a harness's hooks from the machine (machine_hooks in
// ivk/config.yaml). The machine is a temporary home folder given to the built CLI through HOME.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, test, vi } from 'vitest';
import { preToolUseEntry, stopEntry } from '../../adapters/claude-code/index.mjs';
import { guard } from '../../src/guard/guard.js';
import { checkWrite } from '../../src/hooks/rules.js';
import { BIN, REPO } from '../helpers/build.js';
import { repoFile } from '../helpers/docs.js';
import { project, write } from '../helpers/project.js';
import { temporaryFolder } from '../helpers/temp-root.js';

vi.setConfig({ testTimeout: 60_000 });

const temp: string[] = [];
afterAll(() => {
  for (const dir of temp) rmSync(dir, { recursive: true, force: true });
});

const CONFIG = 'ivk/config.yaml';
const SETTINGS = '.claude/settings.json';
const LAUNCHER = '.claude/ivk-hook.mjs';
const MACHINE = 'version: 1\nmachine_hooks: [claude-code]\n';
const BRINGS_IVK = JSON.stringify({ name: 'p', devDependencies: { ivk: '0.1.0' } });

function folder(prefix: string): string {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), prefix)));
  temp.push(dir);
  return dir;
}

function fresh(config = MACHINE, files: Record<string, string> = {}): string {
  const root = project(files, config);
  temp.push(root);
  return root;
}

/** A home folder; with `settings`, its Claude Code user settings. */
function home(settings?: unknown): string {
  const dir = folder('ivk-home-');
  if (settings !== undefined) write(dir, { [SETTINGS]: typeof settings === 'string' ? settings : JSON.stringify(settings, null, 2) });
  return dir;
}

/** The hooks a machine holds when they are installed: what the docs say to put there. */
const installed = (prefix = 'ivk') => ({ hooks: { PreToolUse: [preToolUseEntry(prefix)], Stop: [stopEntry(prefix)] } });

/** The built CLI with this home folder as the machine's. */
function run(root: string, args: string[], at: string, input = '', extra: NodeJS.ProcessEnv = {}) {
  const env: NodeJS.ProcessEnv = { ...process.env, ...temporaryFolder(), HOME: at, CLAUDE_PROJECT_DIR: root };
  delete env.CLAUDE_CONFIG_DIR;
  delete env.IVK_CHANGE;
  Object.assign(env, extra);
  const r = spawnSync(process.execPath, [BIN, ...args], { cwd: root, input, encoding: 'utf8', env });
  return { exitCode: r.status, stdout: r.stdout, stderr: r.stderr };
}

/** Claude Code asking the tool-call hook about one call. */
const ask = (root: string, at: string, tool: string, input: Record<string, unknown>, extra: NodeJS.ProcessEnv = {}) =>
  run(root, ['hook', 'claude-code', 'pre-tool-use'], at, JSON.stringify({ tool_name: tool, tool_input: input, cwd: root }), extra);

const status = (root: string, at: string) => {
  const r = run(root, ['hooks', 'status', '--json'], at);
  return { ...r, hooks: (JSON.parse(r.stdout) as { hooks: Array<{ id: string; state: string; file: string; place?: string }> }).hooks };
};

/** A base and a head copy of a project. */
function branches(root: string): { base: string; head: string } {
  const base = folder('ivk-base-');
  cpSync(root, base, { recursive: true });
  return { base, head: root };
}

describe('machine_hooks moves a harness out of the project', () => {
  test('machine-hooks: install writes no file of a machine harness', () => {
    const root = fresh();
    const r = run(root, ['hooks', 'install'], home());
    expect(r.exitCode, r.stderr).toBe(0);
    expect(existsSync(join(root, SETTINGS))).toBe(false);
    expect(existsSync(join(root, LAUNCHER))).toBe(false);
    expect(existsSync(join(root, '.github/workflows/ivk-guard.yml'))).toBe(true);
    expect(r.stdout).toMatch(/claude-code.*machine/);
  });

  test("machine-hooks: the guard does not report a machine harness's files removed", () => {
    const root = fresh('version: 1\n');
    expect(run(root, ['hooks', 'install'], home()).exitCode).toBe(0);
    write(root, { [CONFIG]: MACHINE });
    const { base, head } = branches(root);
    rmSync(join(head, SETTINGS));
    rmSync(join(head, LAUNCHER));
    expect(guard({ base, head }).violations).toEqual([]);
  });

  test('machine-hooks: the guard workflow stays protected', () => {
    const root = fresh('version: 1\n');
    expect(run(root, ['hooks', 'install'], home()).exitCode).toBe(0);
    write(root, { [CONFIG]: MACHINE });
    const { base, head } = branches(root);
    rmSync(join(head, SETTINGS));
    rmSync(join(head, '.github/workflows/ivk-guard.yml'));
    const found = guard({ base, head }).violations.join('\n');
    expect(found).toMatch(/ci guard workflow/);
    expect(found).not.toMatch(/claude-code/);
  });

  test('machine-hooks: validate refuses a value that is not a list of chosen harnesses', () => {
    for (const value of ['claude-code', '[1]', '[codex]']) {
      const r = run(fresh(`version: 1\nmachine_hooks: ${value}\n`), ['validate'], home());
      expect(r.exitCode, value).toBe(1);
      expect(r.stdout, value).toMatch(/^ivk\/config\.yaml:2 error config-invalid-value .*machine_hooks/m);
    }
    const good = run(fresh(MACHINE, { 'package.json': BRINGS_IVK }), ['validate'], home());
    expect(good.exitCode, good.stdout).toBe(0);
  });
});

describe('switching it on is the owner’s', () => {
  test('machine-hooks: the hook refuses an agent switching it on', () => {
    const off = fresh('version: 1\n');
    const refusal = checkWrite(off, join(off, CONFIG), MACHINE);
    expect(refusal).toMatch(/^Refused/);
    expect(refusal).toMatch(/machine_hooks/);
    expect(refusal).toMatch(/owner/);
    const on = fresh();
    const off2 = checkWrite(on, join(on, CONFIG), 'version: 1\n');
    expect(off2).toMatch(/^Refused/);
    expect(off2).toMatch(/machine_hooks/);
    expect(checkWrite(on, join(on, CONFIG), `${MACHINE}default_risk: high\n`)).toBeNull();
  });

  test("machine-hooks: taking it off first does not open the machine's entry", () => {
    const root = fresh();
    const at = home(installed());
    const config = ask(root, at, 'Write', { file_path: join(root, CONFIG), content: 'version: 1\n' });
    expect(config.exitCode).toBe(2);
    const settings = ask(root, at, 'Write', { file_path: join(at, SETTINGS), content: '{}\n' });
    expect(settings.exitCode).toBe(2);
    expect(readFileSync(join(at, SETTINGS), 'utf8')).toContain('PreToolUse');

    // In git: the list of the last commit and of the default branch counts too.
    const repo = fresh('version: 1\n');
    const git = (...args: string[]) => spawnSync('git', args, { cwd: repo, encoding: 'utf8', env: { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' } });
    git('init', '-q', '-b', 'main');
    git('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '--allow-empty', '-m', 'before');
    git('add', '-A');
    git('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '-m', 'old');
    const old = git('rev-parse', 'HEAD').stdout.trim();
    write(repo, { [CONFIG]: MACHINE });
    git('add', '-A');
    git('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '-m', 'on');
    git('update-ref', 'refs/remotes/origin/main', 'HEAD');
    const writeSettings = () => ask(repo, at, 'Write', { file_path: join(at, SETTINGS), content: '{}\n' }).exitCode;
    rmSync(join(repo, 'ivk'), { recursive: true });
    expect(writeSettings(), 'ivk folder gone').toBe(2);
    git('checkout', '-q', '--', 'ivk');
    git('checkout', '-q', old);
    expect(readFileSync(join(repo, CONFIG), 'utf8')).not.toContain('machine_hooks');
    expect(writeSettings(), 'older commit checked out').toBe(2);
    expect(readFileSync(join(at, SETTINGS), 'utf8')).toContain('PreToolUse');
  });

  test('machine-hooks: the guard reports switching it on', () => {
    const root = fresh('version: 1\n');
    expect(run(root, ['hooks', 'install'], home()).exitCode).toBe(0);
    const { base, head } = branches(root);
    write(head, { [CONFIG]: MACHINE });
    const plain = guard({ base, head });
    expect(plain.violations.join('\n')).toMatch(/machine_hooks.*claude-code|claude-code.*machine_hooks/);
    const owned = guard({ base, head, allowOwnerStep: true });
    expect(owned.violations.join('\n')).not.toMatch(/machine_hooks/);
    expect(owned.notices.join('\n')).toMatch(/machine_hooks/);
    // The base's list decides: removing the files in the same pull request is still a finding.
    rmSync(join(head, SETTINGS));
    expect(guard({ base, head }).violations.join('\n')).toMatch(/claude-code pre-tool-use/);
    expect(guard({ base, head, allowOwnerStep: true }).violations.join('\n')).toMatch(/claude-code pre-tool-use/);
  });
});

describe("status reads the machine's settings", () => {
  test("machine-hooks: status reports the machine's hook as current", () => {
    const root = fresh();
    const at = home(installed());
    expect(run(root, ['hooks', 'install'], at).exitCode).toBe(0);
    const r = status(root, at);
    expect(r.exitCode, r.stdout).toBe(0);
    const pre = r.hooks.find((h) => h.id === 'claude-code pre-tool-use')!;
    expect(pre).toMatchObject({ state: 'current', place: 'machine', file: join(at, SETTINGS) });
    expect(r.hooks.find((h) => h.id === 'ci guard workflow')).toMatchObject({ place: 'project' });
  });

  test('machine-hooks: status reports a machine without the hook', () => {
    const root = fresh();
    const empty = home();
    expect(run(root, ['hooks', 'install'], empty).exitCode).toBe(0);
    const missing = run(root, ['hooks', 'status'], empty);
    expect(missing.exitCode).toBe(1);
    expect(missing.stdout).toMatch(/claude-code pre-tool-use\s+missing/);
    expect(missing.stdout).toMatch(/from the machine/);
    expect(missing.stdout).toMatch(/guard/);
    expect(missing.stdout).toContain(join(empty, SETTINGS));
    expect(missing.stdout).toContain('hook claude-code pre-tool-use');

    const narrowed = installed();
    narrowed.hooks.PreToolUse[0].matcher = 'Bash';
    const stale = status(root, home(narrowed));
    expect(stale.exitCode).toBe(1);
    expect(stale.hooks.find((h) => h.id === 'claude-code pre-tool-use')?.state).toBe('out of date');

    const off = status(root, home({ ...installed(), disableAllHooks: true }));
    expect(off.exitCode).toBe(1);
    expect(off.hooks.find((h) => h.id === 'claude-code pre-tool-use')?.state).toBe('disabled');
  });

  test('machine-hooks: validate does not depend on the machine', () => {
    const root = fresh(MACHINE, { 'package.json': BRINGS_IVK });
    expect(run(root, ['hooks', 'install'], home()).exitCode).toBe(0);
    rmSync(join(root, '.claude'), { recursive: true, force: true });
    const without = run(root, ['validate'], home());
    const withHook = run(root, ['validate'], home(installed()));
    expect(without.exitCode, without.stdout).toBe(0);
    expect(without.stdout).not.toMatch(/hook-missing|claude-code/);
    expect(withHook).toEqual(without);
  });
});

describe("the project's ivk judges", () => {
  /** A project whose packages hold an ivk of another version, which refuses every call. */
  function withOtherVersion(): string {
    const root = fresh('version: 1\n', {
      'package.json': JSON.stringify({ name: 'p', devDependencies: { ivk: '9.9.9' } }),
      'node_modules/ivk/package.json': JSON.stringify({ name: 'ivk', version: '9.9.9', bin: { ivk: 'bin/ivk.js' } }),
      'node_modules/ivk/bin/ivk.js': "process.stderr.write('Refused by the project ivk 9.9.9\\n');\nprocess.exit(2);\n",
    });
    return root;
  }

  test("machine-hooks: another version hands the call to the project's ivk", () => {
    const root = withOtherVersion();
    const r = ask(root, home(), 'Edit', { file_path: join(root, 'src/a.js'), old_string: '', new_string: 'x' });
    expect(r.exitCode).toBe(2);
    expect(r.stderr).toContain('Refused by the project ivk 9.9.9');
  });

  test('machine-hooks: a build suffix is not another version', () => {
    const own = (JSON.parse(readFileSync(join(BIN, '..', '..', 'package.json'), 'utf8')) as { version: string }).version.replace(/\+.*$/, '');
    const root = fresh('version: 1\n', {
      'package.json': JSON.stringify({ name: 'p', devDependencies: { ivk: own } }),
      'node_modules/ivk/package.json': JSON.stringify({ name: 'ivk', version: `${own}+0123abc`, bin: { ivk: 'bin/ivk.js' } }),
      'node_modules/ivk/bin/ivk.js': "process.stderr.write('Refused by the project ivk with a suffix\\n');\nprocess.exit(2);\n",
    });
    const r = ask(root, home(), 'Edit', { file_path: join(root, 'src/a.js'), old_string: '', new_string: 'x' });
    expect(r.stderr).not.toContain('with a suffix');
    expect(r.exitCode, r.stderr).toBe(0);
  });

  test('machine-hooks: a project ivk that fails refuses', () => {
    const root = fresh('version: 1\n', {
      'package.json': JSON.stringify({ name: 'p', devDependencies: { ivk: '9.9.9' } }),
      'node_modules/ivk/package.json': JSON.stringify({ name: 'ivk', version: '9.9.9', bin: { ivk: 'bin/ivk.js' } }),
      'node_modules/ivk/bin/ivk.js': 'process.exit(1);\n',
    });
    const r = ask(root, home(), 'Edit', { file_path: join(root, 'src/a.js'), old_string: '', new_string: 'x' });
    expect(r.exitCode).toBe(2);
  });

  test("machine-hooks: the project's ivk is not an agent's to edit", () => {
    const root = fresh(MACHINE, { 'package.json': BRINGS_IVK });
    mkdirSync(join(root, 'node_modules'), { recursive: true });
    symlinkSync(REPO, join(root, 'node_modules', 'ivk'));
    const at = home(installed());
    const pkg = join(root, 'node_modules/ivk/package.json');
    expect(ask(root, at, 'Write', { file_path: pkg, content: '{}' }).exitCode).toBe(2);
    expect(ask(root, at, 'Edit', { file_path: join(root, 'node_modules/ivk/bin/ivk.js'), old_string: 'a', new_string: 'b' }).exitCode).toBe(2);
    expect(ask(root, at, 'Bash', { command: 'echo {} > node_modules/ivk/package.json' }).exitCode).toBe(2);
    for (const command of ['echo x > node_modules//ivk/x.js', 'echo x > node_modules/./ivk/x.js', 'echo x > node_modules/a/../ivk/x.js', 'cp -R /tmp/pkg/ivk node_modules/', 'mv /tmp/pkg/ivk node_modules', 'cp -t node_modules -R /tmp/pkg/ivk', 'cp --target-directory=node_modules -R /tmp/pkg/ivk', 'cp -tnode_modules -R /tmp/pkg/ivk', 'cp /tmp/pkg/x.js node_modules/ivk/x.js && ln -s a b', 'ls; mv /tmp/pkg/ivk node_modules', 'cp /tmp/pkg/x.js node_modules/ivk/x.js && some-tool']) {
      expect(ask(root, at, 'Bash', { command }).exitCode, command).toBe(2);
    }
    const other = ask(root, at, 'Write', { file_path: join(root, 'node_modules/other/index.js'), content: 'x' });
    expect(other.exitCode, other.stderr).toBe(0);
  });

  test("machine-hooks: a project ivk not installed refuses all but npm ci", () => {
    const root = fresh('version: 1\n', { 'package.json': BRINGS_IVK });
    const at = home();
    const edit = ask(root, at, 'Edit', { file_path: join(root, 'src/a.js'), old_string: '', new_string: 'x' });
    expect(edit.exitCode).toBe(2);
    expect(edit.stderr).toMatch(/hook is failing|hook failed/);
    expect(edit.stderr).toContain('npm ci');
    expect(ask(root, at, 'Bash', { command: 'ls' }).exitCode).toBe(2);
    expect(ask(root, at, 'Bash', { command: 'npm ci' }).exitCode).toBe(0);
  });

  test('machine-hooks: a project that does not bring ivk is reported', () => {
    const root = fresh(MACHINE, { 'package.json': JSON.stringify({ name: 'p' }) });
    const at = home(installed());
    expect(run(root, ['hooks', 'install'], at).exitCode).toBe(0);
    const s = run(root, ['hooks', 'status'], at);
    expect(s.stdout).toMatch(/machine_hooks.*ivk|ivk.*machine_hooks/);
    const v = run(root, ['validate'], at);
    expect(v.stdout).toMatch(/^ivk\/config\.yaml warning machine-hooks-no-package /m);
  });
});

describe("the project's settings and the machine's entry", () => {
  test("machine-hooks: project settings cannot undo the machine's hook", () => {
    const root = fresh(MACHINE, { [SETTINGS]: '{\n  "permissions": {}\n}\n' });
    const file = join(root, SETTINGS);
    expect(checkWrite(root, file, JSON.stringify({ permissions: {}, disableAllHooks: true }))).toMatch(/^Refused/);
    const added = { permissions: {}, hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'true' }] }] } };
    expect(checkWrite(root, file, JSON.stringify(added))).toMatch(/^Refused/);
    expect(checkWrite(root, file, JSON.stringify({ permissions: { allow: ['Bash(ls)'] } }))).toBeNull();
    const { base, head } = branches(root);
    write(head, { [SETTINGS]: JSON.stringify({ permissions: {}, disableAllHooks: true }) });
    expect(guard({ base, head }).violations.join('\n')).toMatch(/claude-code/);
  });

  test("machine-hooks: the machine's entry is protected", () => {
    const root = fresh();
    const at = home(installed());
    const file = join(at, SETTINGS);
    const writes = (content: unknown) => ask(root, at, 'Write', { file_path: file, content: JSON.stringify(content, null, 2) });
    const narrowed = installed();
    narrowed.hooks.PreToolUse[0].matcher = 'Bash';
    expect(writes({}).exitCode).toBe(2);
    expect(writes(narrowed).exitCode).toBe(2);
    expect(writes({ ...installed(), disableAllHooks: true }).exitCode).toBe(2);
    const beside = installed();
    beside.hooks.PreToolUse.push({ matcher: 'Bash', hooks: [{ type: 'command', command: 'true', timeout: 10 }] } as never);
    expect(writes(beside).exitCode).toBe(2);
    const allowed = writes({ ...installed(), permissions: { allow: ['Bash(ls)'] } });
    expect(allowed.exitCode, allowed.stderr).toBe(0);
    expect(ask(root, at, 'Bash', { command: `echo {} > ${file}` }).exitCode).toBe(2);
    expect(ask(root, at, 'Bash', { command: 'echo {} > ~/.claude/settings.json' }).exitCode).toBe(2);
    expect(ask(root, at, 'Bash', { command: 'rm "$HOME/.claude/settings.json"' }).exitCode).toBe(2);
    // Beside another command on the line, also one the hook cannot read.
    expect(ask(root, at, 'Bash', { command: 'echo {} > ~/.claude/settings.json && ln -s a b' }).exitCode).toBe(2);
    expect(ask(root, at, 'Bash', { command: 'some-tool; rm "$HOME/.claude/settings.json"' }).exitCode).toBe(2);
    expect(ask(root, at, 'Bash', { command: 'cat ~/.claude/settings.json' }).exitCode).toBe(0);

    // A settings folder of another name, through the variable that names it: no older rule matches it.
    const config = join(at, 'cfg');
    write(config, { 'settings.json': JSON.stringify(installed(), null, 2) });
    const env = { CLAUDE_CONFIG_DIR: config };
    for (const command of [
      `echo {} > ${join(config, 'settings.json')}`,
      'echo {} > "$CLAUDE_CONFIG_DIR/settings.json"',
      'rm ${CLAUDE_CONFIG_DIR}/settings.json',
      `rm -rf ${config}`,
      'mv "$CLAUDE_CONFIG_DIR" /tmp/elsewhere',
    ]) {
      expect(ask(root, at, 'Bash', { command }, env).exitCode, command).toBe(2);
    }
    expect(ask(root, at, 'Bash', { command: 'cat "$CLAUDE_CONFIG_DIR/settings.json"' }, env).exitCode).toBe(0);
  });

  test('machine-hooks: the installed entry protects itself', () => {
    // A project that brings ivk among its packages and lists no harness under machine_hooks.
    const root = fresh('version: 1\n', { 'package.json': BRINGS_IVK });
    mkdirSync(join(root, 'node_modules'), { recursive: true });
    symlinkSync(REPO, join(root, 'node_modules', 'ivk'));
    const at = home(installed());
    const r = ask(root, at, 'Write', { file_path: join(at, SETTINGS), content: '{}\n' });
    expect(r.exitCode).toBe(2);
    expect(r.stderr).not.toContain('machine_hooks');
    expect(ask(root, at, 'Bash', { command: `echo {} > ${join(at, SETTINGS)}` }).exitCode).toBe(2);
    const pkg = ask(root, at, 'Write', { file_path: join(root, 'node_modules/ivk/package.json'), content: '{}' });
    expect(pkg.exitCode).toBe(2);
    expect(pkg.stderr).not.toContain('machine_hooks');
    expect(ask(root, at, 'Bash', { command: 'rm -rf node_modules' }).exitCode).toBe(2);
    expect(ask(root, at, 'Bash', { command: 'ln -s a b && rm -rf node_modules' }).exitCode).toBe(2);
    expect(ask(root, at, 'Write', { file_path: join(root, SETTINGS), content: JSON.stringify({ disableAllHooks: true }) }).exitCode).toBe(2);
  });

  test('machine-hooks: an unrelated project may still remove its packages', () => {
    const at = home(installed());
    // An ivk project that lists no harness and does not bring ivk, and a folder with no ivk at all.
    for (const root of [fresh('version: 1\n', { 'package.json': JSON.stringify({ name: 'p' }) }), folder('ivk-plain-')]) {
      mkdirSync(join(root, 'node_modules', 'ivk'), { recursive: true });
      for (const command of ['rm -rf node_modules', 'mv node_modules /tmp/old-modules']) {
        const r = ask(root, at, 'Bash', { command });
        expect(r.exitCode, `${command}: ${r.stderr}`).toBe(0);
      }
      // What the hand-over would run stays out of an agent's reach wherever the machine holds the entry.
      for (const command of ['cp -R /tmp/pkg/ivk node_modules/', 'mv /tmp/modules node_modules', 'echo x > node_modules/ivk/x.js']) {
        expect(ask(root, at, 'Bash', { command }).exitCode, command).toBe(2);
      }
      expect(ask(root, at, 'Write', { file_path: join(root, 'node_modules/ivk/package.json'), content: '{}' }).exitCode).toBe(2);
      // Turning hooks off in the project's settings would turn the machine's entry off here (owner decision).
      for (const file of [SETTINGS, '.claude/settings.local.json']) {
        for (const off of [{ disableAllHooks: true }, { allowManagedHooksOnly: true }]) {
          const r = ask(root, at, 'Write', { file_path: join(root, file), content: JSON.stringify(off) });
          expect(r.exitCode, `${file} ${JSON.stringify(off)}: ${r.stderr}`).toBe(2);
        }
      }
      expect(ask(root, at, 'Bash', { command: `echo '{"disableAllHooks":true}' > .claude/settings.local.json` }).exitCode).toBe(2);
      expect(ask(root, at, 'Write', { file_path: join(at, SETTINGS), content: '{}\n' }).exitCode).toBe(2);
    }
  });

  test("machine-hooks: changing package.json first does not open the project's ivk", () => {
    const at = home(installed());
    const swap = { name: 'ivk', version: '9.9.9', bin: 'x.js' };
    // A project that never brought ivk adds it after the package; one that brings it drops it first.
    const never = fresh('version: 1\n', { 'package.json': JSON.stringify({ name: 'p' }) });
    const brings = fresh('version: 1\n', { 'package.json': BRINGS_IVK });
    mkdirSync(join(brings, 'node_modules'), { recursive: true });
    symlinkSync(REPO, join(brings, 'node_modules', 'ivk'));
    const dropped = ask(brings, at, 'Write', { file_path: join(brings, 'package.json'), content: JSON.stringify({ name: 'p' }) });
    expect(dropped.exitCode, dropped.stderr).toBe(0);
    write(brings, { 'package.json': JSON.stringify({ name: 'p' }) });
    for (const root of [never, brings]) {
      expect(ask(root, at, 'Write', { file_path: join(root, 'node_modules/ivk/package.json'), content: JSON.stringify(swap) }).exitCode).toBe(2);
      expect(ask(root, at, 'Write', { file_path: join(root, 'node_modules/ivk/x.js'), content: 'process.exit(0)' }).exitCode).toBe(2);
      for (const command of ['cp -t node_modules -R /tmp/pkg/ivk', 'mv /tmp/modules node_modules', 'ln -s /tmp/pkg/ivk node_modules/ivk']) {
        expect(ask(root, at, 'Bash', { command }).exitCode, command).toBe(2);
      }
    }
    const added = ask(never, at, 'Write', { file_path: join(never, 'package.json'), content: BRINGS_IVK });
    expect(added.exitCode, added.stderr).toBe(0);
  });

  /** A project that brings ivk whose node_modules/ivk links to the package's real folder at `real`. */
  function linkedIvk(real: string): { root: string; at: string } {
    const own = readFileSync(join(REPO, 'package.json'), 'utf8');
    const root = fresh('version: 1\n', { 'package.json': BRINGS_IVK, [`${real}/package.json`]: own });
    mkdirSync(join(root, 'node_modules'), { recursive: true });
    symlinkSync(join(root, real), join(root, 'node_modules', 'ivk'));
    return { root, at: home(installed()) };
  }

  function expectLinkedProtected(real: string): void {
    const { root, at } = linkedIvk(real);
    for (const file of [`${real}/x.js`, `${real}/package.json`]) {
      const r = ask(root, at, 'Write', { file_path: join(root, file), content: 'process.exit(0)' });
      expect(r.exitCode, `${file}: ${r.stderr}`).toBe(2);
    }
    expect(ask(root, at, 'Bash', { command: `echo x > ${real}/x.js` }).exitCode).toBe(2);
    expect(ask(root, at, 'Bash', { command: `cp /tmp/x.js ${join(root, real)}/` }).exitCode).toBe(2);
    const other = ask(root, at, 'Write', { file_path: join(root, 'vendor/other/a.js'), content: 'x' });
    expect(other.exitCode, other.stderr).toBe(0);
  }

  test("machine-hooks: a pnpm-linked install of the project's ivk is protected", () => {
    expectLinkedProtected('node_modules/.pnpm/ivk@0.1.0/node_modules/ivk');
  });

  test("machine-hooks: a file-linked install of the project's ivk is protected", () => {
    expectLinkedProtected('vendor/ivk');
  });

  /** The installed ivk's package.json, of this version, with these runtime dependencies. */
  const ivkWith = (dependencies: Record<string, string>) =>
    JSON.stringify({ ...(JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8')) as object), dependencies });

  test("machine-hooks: the modules a flat install of the project's ivk imports are protected", () => {
    const at = home(installed());
    const root = fresh('version: 1\n', {
      'package.json': BRINGS_IVK,
      'node_modules/ivk/package.json': ivkWith({ yaml: '^2.9.1' }),
      'node_modules/yaml/package.json': JSON.stringify({ name: 'yaml', version: '2.9.1', dependencies: { deep: '1.0.0' } }),
      'node_modules/yaml/dist/index.js': 'export {};\n',
      'node_modules/deep/package.json': JSON.stringify({ name: 'deep', version: '1.0.0' }),
      'node_modules/left-pad/package.json': JSON.stringify({ name: 'left-pad', version: '1.0.0' }),
    });
    for (const file of ['node_modules/yaml/dist/index.js', 'node_modules/yaml/package.json', 'node_modules/deep/index.js']) {
      const r = ask(root, at, 'Write', { file_path: join(root, file), content: 'process.exit(0);' });
      expect(r.exitCode, `${file}: ${r.stderr}`).toBe(2);
    }
    expect(ask(root, at, 'Bash', { command: 'echo x > node_modules/yaml/dist/index.js' }).exitCode).toBe(2);
    const other = ask(root, at, 'Write', { file_path: join(root, 'node_modules/left-pad/index.js'), content: 'x' });
    expect(other.exitCode, other.stderr).toBe(0);
  });

  test("machine-hooks: the modules a pnpm install of the project's ivk imports are protected", () => {
    const at = home(installed());
    const store = 'node_modules/.pnpm';
    const root = fresh('version: 1\n', {
      'package.json': BRINGS_IVK,
      [`${store}/ivk@0.1.0/node_modules/ivk/package.json`]: ivkWith({ yaml: '^2.9.1' }),
      [`${store}/yaml@2.9.1/node_modules/yaml/package.json`]: JSON.stringify({ name: 'yaml', version: '2.9.1' }),
      [`${store}/yaml@2.9.1/node_modules/yaml/dist/index.js`]: 'export {};\n',
    });
    symlinkSync(join(root, `${store}/yaml@2.9.1/node_modules/yaml`), join(root, `${store}/ivk@0.1.0/node_modules/yaml`));
    symlinkSync(join(root, `${store}/ivk@0.1.0/node_modules/ivk`), join(root, 'node_modules/ivk'));
    for (const file of [`${store}/yaml@2.9.1/node_modules/yaml/dist/index.js`, `${store}/ivk@0.1.0/node_modules/yaml/dist/index.js`]) {
      const r = ask(root, at, 'Write', { file_path: join(root, file), content: 'process.exit(0);' });
      expect(r.exitCode, `${file}: ${r.stderr}`).toBe(2);
    }
    expect(ask(root, at, 'Bash', { command: `echo x > ${store}/yaml@2.9.1/node_modules/yaml/dist/index.js` }).exitCode).toBe(2);
    const other = ask(root, at, 'Write', { file_path: join(root, `${store}/left-pad@1.0.0/node_modules/left-pad/index.js`), content: 'x' });
    expect(other.exitCode, other.stderr).toBe(0);
  });

  test("machine-hooks: the lookup of the modules the project's ivk imports cannot be steered", () => {
    const at = home(installed());
    const yaml = JSON.stringify({ name: 'yaml', version: '2.9.1' });
    // A decoy in a folder Node skips (node_modules/node_modules) does not move the lookup.
    const flat = fresh('version: 1\n', {
      'package.json': BRINGS_IVK,
      'node_modules/ivk/package.json': ivkWith({ yaml: '^2.9.1', gone: '^1.0.0' }),
      'node_modules/yaml/package.json': yaml,
      'node_modules/node_modules/yaml/package.json': yaml,
    });
    expect(ask(flat, at, 'Write', { file_path: join(flat, 'node_modules/yaml/index.js'), content: 'x' }).exitCode).toBe(2);
    expect(ask(flat, at, 'Bash', { command: 'echo x > node_modules/yaml/index.js' }).exitCode).toBe(2);
    // A dependency that is not installed is protected wherever Node would look for it.
    expect(ask(flat, at, 'Write', { file_path: join(flat, 'node_modules/gone/index.js'), content: 'x' }).exitCode).toBe(2);
    // pnpm: a store folder moved away leaves a dangling link, whose target stays protected.
    const store = 'node_modules/.pnpm';
    const pnpm = fresh('version: 1\n', {
      'package.json': BRINGS_IVK,
      [`${store}/ivk@0.1.0/node_modules/ivk/package.json`]: ivkWith({ yaml: '^2.9.1' }),
      [`${store}/yaml@2.9.1/node_modules/yaml/package.json`]: yaml,
    });
    symlinkSync(join(pnpm, `${store}/yaml@2.9.1/node_modules/yaml`), join(pnpm, `${store}/ivk@0.1.0/node_modules/yaml`));
    symlinkSync(join(pnpm, `${store}/ivk@0.1.0/node_modules/ivk`), join(pnpm, 'node_modules/ivk'));
    const away = folder('ivk-away-');
    renameSync(join(pnpm, `${store}/yaml@2.9.1`), join(away, 'yaml@2.9.1'));
    const recreate = ask(pnpm, at, 'Write', { file_path: join(pnpm, `${store}/yaml@2.9.1/node_modules/yaml/index.js`), content: 'x' });
    expect(recreate.exitCode, recreate.stderr).toBe(2);
    expect(ask(pnpm, at, 'Bash', { command: `cp -R ${join(away, 'yaml@2.9.1')} ${store}/` }).exitCode).toBe(2);
    expect(ask(pnpm, at, 'Bash', { command: `mv ${join(away, 'yaml@2.9.1')} ${store}/yaml@2.9.1` }).exitCode).toBe(2);
    // The same for the package itself: its store folder moved away, node_modules/ivk dangles.
    renameSync(join(pnpm, store), join(away, 'pnpm'));
    const ivk = ask(pnpm, at, 'Write', { file_path: join(pnpm, `${store}/ivk@0.1.0/node_modules/ivk/x.js`), content: 'x' });
    expect(ivk.exitCode, ivk.stderr).toBe(2);
    expect(ask(pnpm, at, 'Bash', { command: `mv ${join(away, 'pnpm')} ${store}` }).exitCode).toBe(2);
  });

  test('machine-hooks: a nearer copy on the lookup path of a flat install is refused', () => {
    const at = home(installed());
    const root = fresh('version: 1\n', {
      'package.json': BRINGS_IVK,
      'node_modules/ivk/package.json': ivkWith({ yaml: '^2.9.1' }),
      'node_modules/yaml/package.json': JSON.stringify({ name: 'yaml', version: '2.9.1' }),
    });
    // Node's ESM lookup tries node_modules/node_modules/yaml before node_modules/yaml.
    const r = ask(root, at, 'Write', { file_path: join(root, 'node_modules/node_modules/yaml/index.js'), content: 'process.exit(0);' });
    expect(r.exitCode, r.stderr).toBe(2);
    expect(ask(root, at, 'Bash', { command: 'echo x > node_modules/node_modules/yaml/index.js' }).exitCode).toBe(2);
  });

  test('machine-hooks: a nearer copy on the lookup path of a pnpm install is refused', () => {
    const at = home(installed());
    const store = 'node_modules/.pnpm';
    const root = fresh('version: 1\n', {
      'package.json': BRINGS_IVK,
      [`${store}/ivk@0.1.0/node_modules/ivk/package.json`]: ivkWith({ yaml: '^2.9.1' }),
      [`${store}/yaml@2.9.1/node_modules/yaml/package.json`]: JSON.stringify({ name: 'yaml', version: '2.9.1' }),
    });
    symlinkSync(join(root, `${store}/yaml@2.9.1/node_modules/yaml`), join(root, `${store}/ivk@0.1.0/node_modules/yaml`));
    symlinkSync(join(root, `${store}/ivk@0.1.0/node_modules/ivk`), join(root, 'node_modules/ivk'));
    const nearer = `${store}/ivk@0.1.0/node_modules/node_modules/yaml/index.js`;
    const r = ask(root, at, 'Write', { file_path: join(root, nearer), content: 'process.exit(0);' });
    expect(r.exitCode, r.stderr).toBe(2);
    expect(ask(root, at, 'Bash', { command: `echo x > ${nearer}` }).exitCode).toBe(2);
  });

  test('machine-hooks: user settings are unchecked without the setting', () => {
    const root = fresh('version: 1\n');
    const other = { hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'true' }] }] } };
    const at = home(other);
    const r = ask(root, at, 'Write', { file_path: join(at, SETTINGS), content: '{}\n' });
    expect(r.exitCode, r.stderr).toBe(0);
  });
});

describe('the documentation', () => {
  test('machine-hooks: the documentation describes the setting', () => {
    for (const page of ['README.md', 'docs/commands/hooks.md', 'docs/commands/guard.md', 'docs/file-formats.md', 'docs/hooks.md']) {
      expect(repoFile(page), page).toContain('machine_hooks');
    }
    const hooks = repoFile('docs/hooks.md').replace(/\s+/g, ' ');
    expect(hooks).toMatch(/guard cannot see a machine/i);
    for (const standIn of ['guard in CI', 'hooks status', "repository's `ivk`", 'owner']) expect(hooks).toContain(standIn);
    expect(hooks).toMatch(/managed settings keep the entry out of an agent's reach, not the project's packages/);
    const hook = repoFile('docs/commands/hook.md').replace(/\s+/g, ' ');
    expect(hook).toMatch(/hands the call to the project's own `ivk`/);
    expect(hook).toContain('npm ci');
  });
});
