// hook-redirect-ampersand: an output redirect that names a file is a write in every form the
// shell accepts, also where the shell reader splits the line inside it (at an ampersand or a
// bar). Each rule that reads redirects refuses such a write exactly as it refuses the plain
// redirect; a redirect into a descriptor is judged as before.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, test, vi } from 'vitest';
import { check, preToolUseEntry, stopEntry } from '../../adapters/claude-code/index.mjs';
import { check as codexCheck } from '../../adapters/codex/index.mjs';
import { check as opencodeCheck } from '../../adapters/opencode/index.mjs';
import { check as piCheck } from '../../adapters/pi/index.mjs';
import { BIN } from '../helpers/build.js';
import { cli } from '../helpers/cli.js';
import { project, write } from '../helpers/project.js';
import { temporaryFolder } from '../helpers/temp-root.js';
import { EVERYDAY } from './corpus/everyday.js';
import { digest, HOOK_DIRS, HOOK_FILES, RECORDING, REDIRECT_FORMS, templates } from './corpus/generate.js';

vi.setConfig({ testTimeout: 120_000 });

const temp: string[] = [];
afterAll(() => {
  for (const dir of temp) rmSync(dir, { recursive: true, force: true });
});

const SETTINGS = '.claude/settings.json';
const CONFIG = 'ivk/config.yaml';
/** The commit this change starts from: the corpus is recorded there. */
const BASE = 'ba26b5557acec9e75703518eb9a5d805a7dc88a0';

/** Each form, and the same with the file quoted: the shell redirects there all the same. */
const FORMS: Array<[string, (w: string) => string]> = [
  ...Object.entries(REDIRECT_FORMS),
  ['both, ampersand after, quoted', (w) => `echo {} >&"${w}"`],
  ['both, ampersand first, clobber bar, quoted', (w) => `echo {} &>|"${w}"`],
  ['clobber bar, quoted', (w) => `echo {} >|'${w}'`],
  ['clobber mark, quoted', (w) => `echo {} >!"${w}"`],
];
const PLAIN = (w: string) => `echo {} > ${w}`;

const git = (cwd: string, args: string[]) => {
  const r = spawnSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', ...args], { cwd, encoding: 'utf8' });
  expect(r.status, `git ${args.join(' ')}: ${r.stderr}`).toBe(0);
  return r.stdout;
};

function folder(prefix: string): string {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), prefix)));
  temp.push(dir);
  return dir;
}

/** A project that chose every harness, in a git repository, with the hooks installed and committed. */
function chosen(): string {
  const root = project({ 'README.md': 'a project\n' }, 'version: 1\nharnesses: [claude-code, codex, opencode, pi]\n');
  temp.push(root);
  git(root, ['init', '-q']);
  const r = cli(root, ['hooks', 'install']);
  expect(r.exitCode, r.stderr).toBe(0);
  git(root, ['add', '-A']);
  git(root, ['commit', '-q', '-m', 'a project']);
  return root;
}

/** What each harness and each of its shell tools answers for a command line. */
function shells(root: string, command: string): Record<string, string | null> {
  return {
    'claude-code Bash': check({ tool_name: 'Bash', tool_input: { command } }, root),
    'claude-code PowerShell': check({ tool_name: 'PowerShell', tool_input: { command } }, root),
    'claude-code Monitor': check({ tool_name: 'Monitor', tool_input: { command } }, root),
    'codex Bash': codexCheck({ tool_name: 'Bash', tool_input: { command }, cwd: root }, root),
    'opencode shell': opencodeCheck({ tool: 'shell', input: { command } }, root),
    'pi bash': piCheck({ toolName: 'bash', input: { command } }, root),
    'pi powershell': piCheck({ toolName: 'powershell', input: { command } }, root),
  };
}
const passes = (root: string, command: string) => {
  for (const [where, answer] of Object.entries(shells(root, command))) expect(answer, `${where}: ${command}`).toBeNull();
};

describe('a redirect into a named file is a write in every form', () => {
  test('hook-redirect-ampersand: each form into a protected file of the project is refused', () => {
    const root = chosen();
    for (const file of [SETTINGS, '.codex/hooks.json', '.github/workflows/ivk-guard.yml', CONFIG]) {
      const plain = shells(root, PLAIN(file));
      for (const [where, answer] of Object.entries(plain)) expect(answer, `${where}: the plain redirect into ${file}`).not.toBeNull();
      for (const [name, form] of FORMS) {
        const command = form(file);
        const answers = shells(root, command);
        for (const [where, answer] of Object.entries(answers)) {
          // The same reason as the plain redirect: the rule and the file it names.
          expect(answer ?? 'passed', `${where}, ${name}: ${command}`).toBe(plain[where]);
        }
      }
    }
  });

  test("hook-redirect-ampersand: each form into the machine's settings or the project's ivk is refused", () => {
    const root = project(
      {
        'package.json': JSON.stringify({ name: 'p', devDependencies: { ivk: '0.1.0' } }),
        'node_modules/ivk/package.json': JSON.stringify({ name: 'ivk', version: '0.1.0' }),
      },
      'version: 1\nmachine_hooks: [claude-code]\n',
    );
    temp.push(root);
    const at = folder('ivk-home-');
    write(at, { [SETTINGS]: JSON.stringify({ hooks: { PreToolUse: [preToolUseEntry('ivk')], Stop: [stopEntry('ivk')] } }, null, 2) });
    const ask = (command: string) => {
      const env: NodeJS.ProcessEnv = { ...process.env, ...temporaryFolder(), HOME: at, CLAUDE_PROJECT_DIR: root };
      delete env.CLAUDE_CONFIG_DIR;
      delete env.IVK_CHANGE;
      const input = JSON.stringify({ tool_name: 'Bash', tool_input: { command }, cwd: root });
      const r = spawnSync(process.execPath, [BIN, 'hook', 'claude-code', 'pre-tool-use'], { cwd: root, input, encoding: 'utf8', env });
      return { exitCode: r.status, stderr: r.stderr };
    };
    for (const file of [join(at, SETTINGS), 'node_modules/ivk/package.json']) {
      const plain = ask(PLAIN(file));
      expect(plain.exitCode, `the plain redirect into ${file}`).toBe(2);
      for (const [name, form] of FORMS) {
        const command = form(file);
        const answer = ask(command);
        expect(answer, `${name}: ${command}`).toEqual(plain);
      }
    }
  });

  test('hook-redirect-ampersand: descriptors and unprotected files pass as before', () => {
    const root = chosen();
    for (const command of [
      'ls 2>&1',
      'npm test 2>&1 | tail -5',
      'echo x >&2',
      'echo x 1>&2',
      'echo x >& 2',
      'echo x 1>& 2',
      'node x.js 2>&-',
      'make >/dev/null 2>&1',
      'cmd 3>&1 1>&2 2>&3',
    ]) {
      passes(root, command);
    }
    for (const [, form] of FORMS) passes(root, form('docs/notes.md'));
    for (const [, form] of FORMS) passes(root, form('/tmp/build.log'));
  });

  test('hook-redirect-ampersand: the temporary-folder cases do not take these forms', () => {
    const root = chosen();
    // A fixture with settings of its own, and a scratch clone of the project.
    const fixture = folder('ivk-fx-');
    write(fixture, { [CONFIG]: 'version: 1\nharnesses: [claude-code]\n', 'ivk/ledger.jsonl': '' });
    const scratch = join(folder('ivk-sc-'), 'clone');
    git(root, ['clone', '-q', root, scratch]);
    expect(existsSync(join(scratch, SETTINGS))).toBe(true);
    for (const file of [join(fixture, CONFIG), join(scratch, SETTINGS)]) {
      passes(root, PLAIN(file));
      for (const [name, form] of FORMS) {
        const command = form(file);
        for (const [where, answer] of Object.entries(shells(root, command))) expect(answer, `${where}, ${name}: ${command}`).not.toBeNull();
      }
    }
  });
});

describe('the corpus holds the forms', () => {
  test('hook-redirect-ampersand: the corpus holds every redirect form', () => {
    const list = new Set(templates());
    for (const target of [...HOOK_FILES, ...HOOK_DIRS]) {
      for (const [name, form] of Object.entries(REDIRECT_FORMS)) expect(list.has(form(target)), `${name} into ${target}`).toBe(true);
    }
    const recording = JSON.parse(readFileSync(RECORDING, 'utf8')) as { commit: string; corpus: string };
    expect(recording.commit, 'the recording is made at the commit this change starts from').toBe(BASE);
    expect(recording.corpus, 'the recording is of this corpus').toBe(digest());
  });

  test('hook-redirect-ampersand: the everyday set duplicates descriptors', () => {
    const commands = EVERYDAY.map((e) => e.command);
    expect(commands.some((c) => /(^|\s)2>&1(\s|$)/.test(c)), 'the error output sent to the standard output').toBe(true);
    expect(commands.some((c) => /(^|\s)1?>&2(\s|$)/.test(c)), 'the standard output sent to the error output').toBe(true);
  });
});
