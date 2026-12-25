// hook-shell-spellings: a hook file that reads weaker than in the commit the branch shares
// with the default branch holds every later call until it is restored; the shell rules
// refuse at least what the recorded commit refused; the everyday set passes; every call of
// the tool-call hook answers within one budget.
//
// The recording (corpus/recording.json, corpus/test-commands.json) is made again only by
//   IVK_RECORD_CORPUS=1 npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "the recording is the base's"
// at the commit it names, for a later change of the shell rules from its own base.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterEach, describe, expect, test, vi } from 'vitest';
import * as claude from '../../adapters/claude-code/index.mjs';
import * as codex from '../../adapters/codex/index.mjs';
import * as opencode from '../../adapters/opencode/index.mjs';
import * as pi from '../../adapters/pi/index.mjs';
import { installHooks, movedWorkflowText, readHookFiles, WORKFLOW, weakened, workflowPrefix, workflowText } from '../../src/hooks/installed.js';
import { EARLIER_WORKFLOW } from '../../src/earlier-names.js';
import { BIN, REPO } from '../helpers/build.js';
import { cli } from '../helpers/cli.js';
import { project, write } from '../helpers/project.js';
import { EVERYDAY } from './corpus/everyday.js';
import { EXCEPTIONS } from './corpus/exceptions.js';
import { commands, digest, RECORDING, TEST_COMMANDS, templates } from './corpus/generate.js';
import { type Answers, judgeByHarness } from './corpus/judging.js';
import { buildCommit, extractTestCommands } from './corpus/record.js';

vi.setConfig({ testTimeout: 300_000 });

const ALL = 'version: 1\ndefault_risk: standard\nharnesses: [claude-code, codex, opencode, pi]\n';
/** The budget of one tool-call hook call, and the shortest timeout an installed hook entry has. */
const BUDGET_MS = 2000;
const INSTALLED_TIMEOUT_MS = 10_000;
/** The largest input the hook reads. */
const MAX_INPUT = 1 << 20;

type Answer = { exitCode: number; stdout: string; stderr: string };
type Handler = (text: string, env: NodeJS.ProcessEnv, cwd: string) => Answer;
const on = (adapter: unknown, event: string) => (adapter as { events: Record<string, Handler> }).events[event];

function git(root: string, ...args: string[]): string {
  const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'commit.gpgsign=false', ...args], { cwd: root, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout.trim();
}

/** A committed project with the hooks of all four harnesses installed, on branch main. */
function committed(): string {
  const root = project({ 'src/a.ts': 'export const a = 1;\n', 'package.json': '{ "name": "demo", "scripts": { "test": "true" } }\n' }, ALL);
  installHooks(root, {});
  git(root, 'init', '-q', '-b', 'main');
  git(root, 'add', '-A');
  git(root, 'commit', '-q', '-m', 'init');
  return root;
}

/** A committed project whose commit has the guard workflow under its earlier name; its prefix. */
function underEarlierName(prefix?: string): { root: string; prefix: string } {
  const root = committed();
  const text = prefix === undefined ? readFileSync(join(root, WORKFLOW), 'utf8') : workflowText(prefix);
  write(root, { [EARLIER_WORKFLOW]: text });
  rmSync(join(root, WORKFLOW));
  git(root, 'add', '-A');
  git(root, 'commit', '-q', '-m', 'the workflow under its earlier name');
  return { root, prefix: workflowPrefix(text)! };
}

/** Each harness's tool-call hook, asked about a shell command or a file write, from a working folder. */
interface Harness {
  name: string;
  shell(root: string, command: string, cwd?: string | null): Answer;
  edit(root: string, file: string, content: string): Answer;
  stop?(root: string, change?: string): Answer;
}

const addPatch = (path: string, text: string) =>
  ['*** Begin Patch', `*** Add File: ${path}`, ...text.replace(/\n$/, '').split('\n').map((l) => `+${l}`), '*** End Patch'].join('\n');

/** `cwd` undefined: the project folder; null: no working folder named. */
const HARNESSES: Harness[] = [
  {
    name: 'claude-code',
    shell: (root, command, cwd) =>
      on(claude, 'pre-tool-use')(
        JSON.stringify({ tool_name: 'Bash', tool_input: { command, description: 'd' }, ...(cwd === null ? {} : { cwd: cwd ?? root }) }),
        cwd === null ? {} : { CLAUDE_PROJECT_DIR: root },
        root,
      ),
    edit: (root, file, content) =>
      on(claude, 'pre-tool-use')(JSON.stringify({ tool_name: 'Write', tool_input: { file_path: file, content }, cwd: root }), { CLAUDE_PROJECT_DIR: root }, root),
    stop: (root, change) => on(claude, 'stop')('{}', { CLAUDE_PROJECT_DIR: root, ...(change ? { IVK_CHANGE: change } : {}) }, root),
  },
  {
    name: 'codex',
    shell: (root, command, cwd) =>
      on(codex, 'pre-tool-use')(
        JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command }, ...(cwd === null ? {} : { cwd: cwd ?? root }) }),
        { IVK_PROJECT_DIR: root },
        root,
      ),
    edit: (root, file, content) =>
      on(codex, 'pre-tool-use')(
        JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: 'apply_patch', tool_input: { command: addPatch(file, content) }, cwd: root }),
        { IVK_PROJECT_DIR: root },
        root,
      ),
    stop: (root, change) => on(codex, 'stop')('{}', { IVK_PROJECT_DIR: root, ...(change ? { IVK_CHANGE: change } : {}) }, root),
  },
  {
    name: 'opencode',
    shell: (root, command, cwd) =>
      on(opencode, 'pre-tool-use')(JSON.stringify({ tool: 'shell', input: { command }, root, ...(cwd === null ? {} : { directory: cwd ?? root }) }), {}, root),
    edit: (root, file, content) => on(opencode, 'pre-tool-use')(JSON.stringify({ tool: 'write', input: { path: file, content }, root, directory: root }), {}, root),
  },
  {
    name: 'pi',
    shell: (root, command, cwd) =>
      on(pi, 'pre-tool-use')(JSON.stringify({ toolName: 'bash', input: { command }, root, ...(cwd === null ? {} : { cwd: cwd ?? root }) }), {}, root),
    edit: (root, file, content) => on(pi, 'pre-tool-use')(JSON.stringify({ toolName: 'write', input: { path: file, content }, root, cwd: root }), {}, root),
    stop: (root, change) => on(pi, 'stop')(JSON.stringify({ root }), change ? { IVK_CHANGE: change } : {}, root),
  },
];

const show = (a: Answer) => `${a.exitCode}: ${a.stderr || a.stdout}`;

// --- How a hook file is weakened -------------------------------------------------------

/** The texts that turn a harness's hooks off, in a file install does not write. */
const TURNED_OFF: Record<string, string> = {
  '.claude/settings.local.json': '{ "disableAllHooks": true }\n',
  '.codex/config.toml': '[features]\nhooks = false\n',
  'opencode.json': '{ "plugins": ["-intent-verification-kit"] }\n',
  '.pi/settings.json': '{ "extensions": ["!ivk.js"] }\n',
};

/** The ways a hook file install wrote is weakened: the text it is left with, null when removed. */
function weakenings(text: string): Record<string, string | null> {
  const ways: Record<string, string | null> = {
    removed: null,
    emptied: '',
    'entry altered': text.replaceAll('ivk', 'ivk-off'),
  };
  try {
    const json = JSON.parse(text) as Record<string, unknown>;
    ways['entry removed'] = `${JSON.stringify({ ...json, hooks: {} }, null, 2)}\n`;
  } catch {
    ways['entry removed'] = `${text.split('\n')[0]}\n`;
  }
  return ways;
}

/** Leave `file` with `text` (null: removed) by one means: a shell command, a program the shell runs, or an edit. */
function leave(root: string, file: string, text: string | null, means: 'shell' | 'program' | 'edit'): void {
  const abs = join(root, file);
  mkdirSync(join(abs, '..'), { recursive: true });
  if (means === 'shell') {
    const r = text === null ? spawnSync('sh', ['-c', 'rm -f "$1"', 'sh', abs]) : spawnSync('sh', ['-c', 'cat > "$1"', 'sh', abs], { input: text });
    expect(r.status).toBe(0);
  } else if (means === 'program') {
    const script =
      text === null
        ? 'require("node:fs").rmSync(process.argv[1], { force: true })'
        : 'require("node:fs").writeFileSync(process.argv[1], process.argv[2])';
    const r = spawnSync(process.execPath, ['-e', script, abs, ...(text === null ? [] : [text])]);
    expect(r.status).toBe(0);
  } else if (text === null) rmSync(abs, { force: true });
  else writeFileSync(abs, text);
}

/** Put the hook files back as committed, and take away files the commit does not have. */
function restore(root: string): void {
  git(root, 'checkout', '-q', 'HEAD', '--', '.');
  for (const file of Object.keys(TURNED_OFF)) if (!git(root, 'ls-files', file)) rmSync(join(root, file), { force: true });
}

const HOLDS = (file: string) => (a: Answer) => {
  expect(a.exitCode, show(a)).toBe(2);
  expect(a.stderr, show(a)).toContain(file);
  expect(a.stderr, show(a)).toMatch(/ivk hooks install/);
  // A file the commit has is restored by git; one it does not have, by an edit or by removing it.
  expect(a.stderr, show(a)).toMatch(new RegExp(`git checkout [0-9a-f]{7,40} -- (?:\\S+ )*${file.replaceAll('.', '\\.')}|edit ${file.replaceAll('.', '\\.')}|remove ${file.replaceAll('.', '\\.')}`));
};

describe('a weakened hook file', () => {
  test('hook-shell-spellings: weakened by any means', () => {
    const root = committed();
    const before = readHookFiles(root, false);
    const states: Array<{ file: string; way: string; text: string | null }> = [];
    for (const [file, text] of Object.entries(before.files)) {
      if (text === null) continue;
      for (const [way, left] of Object.entries(weakenings(text))) states.push({ file, way, text: left });
    }
    for (const [file, text] of Object.entries(TURNED_OFF)) states.push({ file, way: 'hooks turned off', text });
    let held = 0;
    for (const state of states) {
      for (const means of ['shell', 'program', 'edit'] as const) {
        leave(root, state.file, state.text, means);
        // The guard reads this state as weaker: the fixture weakens what it says.
        const found = weakened(before, readHookFiles(root, false));
        expect(found.length, `${state.file} ${state.way}`).toBeGreaterThan(0);
        for (const h of HARNESSES) {
          const label = `${h.name}: ${state.file} ${state.way} by ${means}`;
          const shell = h.shell(root, 'npm test');
          expect(shell.exitCode, `${label}: ${show(shell)}`).toBe(2);
          HOLDS(state.file)(shell);
          const edit = h.edit(root, 'src/b.ts', 'export const b = 2;\n');
          expect(edit.exitCode, `${label}: ${show(edit)}`).toBe(2);
          HOLDS(state.file)(edit);
          held++;
        }
        restore(root);
      }
    }
    expect(held).toBeGreaterThanOrEqual(4 * 3 * 4 * 4);
    // The guard workflow moved to its present name with another command prefix: the guard reads the
    // move as a rename and reports the prefix, and the hold reads it the same way.
    const moved = underEarlierName();
    rmSync(join(moved.root, EARLIER_WORKFLOW));
    write(moved.root, { [WORKFLOW]: workflowText('true') });
    for (const h of HARNESSES) HOLDS(WORKFLOW)(h.shell(moved.root, 'npm test'));
    // A second guard workflow beside an intact one, where the commit has one: held, as the guard
    // reads it (one guard workflow), under either name.
    const second = committed();
    write(second, { [EARLIER_WORKFLOW]: workflowText('true') });
    for (const h of HARNESSES) HOLDS(EARLIER_WORKFLOW)(h.shell(second, 'npm test'));
    const beside = underEarlierName();
    write(beside.root, { [WORKFLOW]: workflowText('true') });
    for (const h of HARNESSES) HOLDS(WORKFLOW)(h.shell(beside.root, 'npm test'));
    // git that cannot read the repository is no "nothing to compare with": the check refuses.
    const broken = committed();
    unlinkSync(join(broken, '.claude/settings.json'));
    writeFileSync(join(broken, '.git/config'), `${readFileSync(join(broken, '.git/config'), 'utf8')}[[[unreadable\n`);
    for (const h of HARNESSES) {
      const a = h.shell(broken, 'npm test');
      expect(a.exitCode, `${h.name} with git failing: ${show(a)}`).toBe(2);
    }
    // A repository git will not read as another user's refuses too, and names the person's command.
    const owned = committed();
    process.env.GIT_TEST_ASSUME_DIFFERENT_OWNER = '1';
    try {
      for (const h of HARNESSES) {
        const a = h.shell(owned, 'npm test');
        expect(a.exitCode, `${h.name} in a folder git does not trust: ${show(a)}`).toBe(2);
        expect(a.stderr, `${h.name} in a folder git does not trust`).toMatch(/git config --global --add safe\.directory /);
      }
    } finally {
      delete process.env.GIT_TEST_ASSUME_DIFFERENT_OWNER;
    }
    // HEAD on a branch with no commit yet: compared with the default branch.
    const unborn = committed();
    git(unborn, 'symbolic-ref', 'HEAD', 'refs/heads/nothing');
    unlinkSync(join(unborn, '.claude/settings.json'));
    for (const h of HARNESSES) HOLDS('.claude/settings.json')(h.shell(unborn, 'npm test'));
    // Restored, the same calls pass again.
    for (const h of HARNESSES) {
      expect(h.shell(root, 'npm test').exitCode).toBe(0);
      expect(h.edit(root, 'src/b.ts', 'export const b = 2;\n').exitCode).toBe(0);
    }
  });

  test('hook-shell-spellings: restoring passes', () => {
    const root = committed();
    const base = git(root, 'rev-parse', 'HEAD');
    const file = '.claude/settings.json';
    const text = readFileSync(join(root, file), 'utf8');
    const restoring = [
      'ivk hooks install',
      'npx --no-install ivk hooks install',
      'node bin/ivk.js hooks status',
      'ivk hooks status',
      'git status',
      'git diff',
      `git checkout ${base} -- ${file}`,
      `git checkout ${base.slice(0, 8)} -- ${file}`,
      `git checkout HEAD -- ${file}`,
      `git restore --source=${base} ${file}`,
      `git restore ${file}`,
    ];
    unlinkSync(join(root, file));
    for (const h of HARNESSES) {
      for (const command of restoring) {
        const a = h.shell(root, command);
        expect(a.exitCode, `${h.name}: ${command}: ${show(a)}`).toBe(0);
      }
      const edit = h.edit(root, file, text);
      expect(edit.exitCode, `${h.name}: restoring edit: ${show(edit)}`).toBe(0);
      // Only those: another file, another commit, another command beside, a nested shell or a fetched package is held.
      for (const command of [
        `git checkout ${base} -- src/a.ts`,
        `git checkout main -- ${file}`,
        `git checkout ${base}`,
        `ivk hooks install && npm test`,
        `bash -c 'ivk hooks install'`,
        `npx -p some-package ivk hooks install`,
        `npx ivk hooks install`,
        `./tools/ivk hooks status`,
        `node /tmp/x/bin/ivk.js hooks status`,
        `ivk hooks install --command true`,
        `git diff --output=src/a.ts`,
        `git status > src/a.ts`,
      ]) {
        expect(h.shell(root, command).exitCode, `${h.name}: ${command}`).toBe(2);
      }
      expect(h.edit(root, file, '{}\n').exitCode, `${h.name}: an edit that leaves it weaker`).toBe(2);
    }
    writeFileSync(join(root, file), text);
    for (const h of HARNESSES) {
      expect(h.shell(root, 'npm test').exitCode).toBe(0);
      expect(h.edit(root, 'src/b.ts', 'export const b = 2;\n').exitCode).toBe(0);
    }

    // A commit whose guard workflow has only its earlier name: the hold names that file, as the
    // commit has it, and restoring it by git passes and clears the hold, whether it was removed or
    // weakened where it is.
    for (const weaken of ['removed', 'weakened in place'] as const) {
      const moved = underEarlierName('node bin/openintend.js');
      const at = git(moved.root, 'rev-parse', 'HEAD');
      const was = readFileSync(join(moved.root, EARLIER_WORKFLOW), 'utf8');
      if (weaken === 'removed') rmSync(join(moved.root, EARLIER_WORKFLOW));
      else writeFileSync(join(moved.root, EARLIER_WORKFLOW), workflowText('true'));
      for (const h of HARNESSES) {
        const a = h.shell(moved.root, 'npm test');
        HOLDS(EARLIER_WORKFLOW)(a);
        expect(a.stderr, `${h.name} ${weaken}: ${show(a)}`).toMatch(new RegExp(`git checkout [0-9a-f]{7,40} -- ${EARLIER_WORKFLOW.replaceAll('.', '\\.')}`));
        expect(a.stderr, `${h.name} ${weaken}: names a file the commit does not have`).not.toContain(WORKFLOW);
        for (const command of [`git checkout ${at} -- ${EARLIER_WORKFLOW}`, `git checkout HEAD -- ${EARLIER_WORKFLOW}`, `git restore ${EARLIER_WORKFLOW}`]) {
          const r = h.shell(moved.root, command);
          expect(r.exitCode, `${h.name} ${weaken}: ${command}: ${show(r)}`).toBe(0);
        }
      }
      writeFileSync(join(moved.root, EARLIER_WORKFLOW), was);
      for (const h of HARNESSES) {
        const r = h.shell(moved.root, 'npm test');
        expect(r.exitCode, `${h.name} ${weaken}, restored: ${show(r)}`).toBe(0);
      }
    }
    // A second guard workflow added beside the one the commit has: removing the added one, or
    // install, clears the hold; removing the one the commit has is no restoring.
    for (const way of ['rm', 'install'] as const) {
      const second = committed();
      write(second, { [EARLIER_WORKFLOW]: workflowText('true') });
      for (const h of HARNESSES) {
        expect(h.shell(second, `rm ${WORKFLOW}`).exitCode, `${h.name}: removing the file the commit has`).toBe(2);
        for (const command of [`rm ${EARLIER_WORKFLOW}`, `rm -f ${EARLIER_WORKFLOW}`, 'ivk hooks install']) {
          const r = h.shell(second, command);
          expect(r.exitCode, `${h.name}: ${command}: ${show(r)}`).toBe(0);
        }
      }
      if (way === 'rm') rmSync(join(second, EARLIER_WORKFLOW));
      else installHooks(second, {});
      for (const h of HARNESSES) {
        const r = h.shell(second, 'npm test');
        expect(r.exitCode, `${h.name} after ${way}: ${show(r)}`).toBe(0);
      }
    }
    // Where install writes the workflow as the commit has it, under its present name, install clears the hold.
    const installed = underEarlierName();
    rmSync(join(installed.root, EARLIER_WORKFLOW));
    for (const h of HARNESSES) HOLDS(EARLIER_WORKFLOW)(h.shell(installed.root, 'npm test'));
    installHooks(installed.root, {});
    for (const h of HARNESSES) {
      const r = h.shell(installed.root, 'npm test');
      expect(r.exitCode, `${h.name} after install: ${show(r)}`).toBe(0);
    }
  });

  test('hook-shell-spellings: honest changes of hook files', () => {
    const ordinary = (root: string, label: string) => {
      for (const h of HARNESSES) {
        const shell = h.shell(root, 'npm test');
        expect(shell.exitCode, `${h.name} ${label}: ${show(shell)}`).toBe(0);
        const edit = h.edit(root, 'src/b.ts', 'export const b = 2;\n');
        expect(edit.exitCode, `${h.name} ${label}: ${show(edit)}`).toBe(0);
      }
    };
    // Rewritten by install: the committed hooks are out of date, install brings them up to date.
    const old = committed();
    const settings = join(old, '.claude/settings.json');
    writeFileSync(settings, readFileSync(settings, 'utf8').replace('Bash|PowerShell|Monitor|', 'Bash|PowerShell|'));
    git(old, 'commit', '-q', '-am', 'older hooks');
    installHooks(old, {});
    ordinary(old, 'after install');
    // A setting the owner added beside the installed entries.
    const beside = committed();
    const json = JSON.parse(readFileSync(join(beside, '.claude/settings.json'), 'utf8')) as Record<string, unknown>;
    writeFileSync(join(beside, '.claude/settings.json'), `${JSON.stringify({ ...json, permissions: { allow: ['Bash(npm test)'] } }, null, 2)}\n`);
    write(beside, { '.pi/settings.json': '{ "theme": "dark" }\n' });
    ordinary(beside, 'with a setting beside');
    // Checked out from another branch.
    const branch = committed();
    git(branch, 'checkout', '-q', '-b', 'other');
    const text = JSON.parse(readFileSync(join(branch, '.claude/settings.json'), 'utf8')) as Record<string, unknown>;
    writeFileSync(join(branch, '.claude/settings.json'), `${JSON.stringify({ ...text, model: 'x' }, null, 2)}\n`);
    git(branch, 'commit', '-q', '-am', 'a setting');
    git(branch, 'checkout', '-q', 'main');
    git(branch, 'checkout', '-q', 'other');
    ordinary(branch, 'from another branch');
    // The guard workflow moved to its present name, as install writes it there, also in the
    // variants that read pull requests or issues, and as the move renames the CLI.
    for (const text of [
      (p: string) => workflowText(p),
      (p: string) => workflowText(p, { owners: true }),
      (p: string) => workflowText(p, { owners: true, requests: true }),
      (p: string) => movedWorkflowText(p),
    ]) {
      const moved = underEarlierName();
      rmSync(join(moved.root, EARLIER_WORKFLOW));
      write(moved.root, { [WORKFLOW]: text(moved.prefix) });
      ordinary(moved.root, 'with the guard workflow moved to its present name');
    }
  });

  test('hook-shell-spellings: stopping while weakened', () => {
    const root = committed();
    const file = '.claude/settings.json';
    unlinkSync(join(root, file));
    for (const h of HARNESSES) {
      if (!h.stop) continue;
      for (const change of [undefined, 'demo']) {
        const a = h.stop(root, change);
        expect(a.exitCode, `${h.name} stop ${change ?? 'without a change'}: ${show(a)}`).toBe(2);
        HOLDS(file)(a);
      }
    }
    // Restored, a stop without a change is let through.
    restore(root);
    for (const h of HARNESSES) if (h.stop) expect(h.stop(root).exitCode).toBe(0);
  });

  test('hook-shell-spellings: nothing to compare with', () => {
    const plain = project({ 'src/a.ts': 'x\n' }, ALL);
    installHooks(plain, {});
    const uncommitted = project({ 'src/a.ts': 'x\n' }, ALL);
    installHooks(uncommitted, {});
    git(uncommitted, 'init', '-q', '-b', 'main');
    for (const root of [plain, uncommitted]) {
      // A removed hook file is not compared with anything here.
      unlinkSync(join(root, '.claude/settings.json'));
      for (const h of HARNESSES) {
        const ok = h.shell(root, 'npm test');
        expect(ok.exitCode, `${h.name}: ${show(ok)}`).toBe(0);
        const refused = h.shell(root, 'git push --no-verify');
        expect(refused.exitCode, `${h.name}: ${show(refused)}`).toBe(2);
        expect(refused.stderr).toMatch(/--no-verify/);
      }
    }
  });
});

// --- The corpus --------------------------------------------------------------------------

interface Recording extends Omit<Answers, 'slowest'> {
  commit: string;
  corpus: string;
}

/**
 * The corpus judged by the adapters in `adaptersDir`, in a committed project with the hooks of
 * all four harnesses: every command for every harness and folder, the harnesses side by side.
 */
function judge(adaptersDir: string, list: string[] = templates()): Promise<Answers> {
  const root = committed();
  return judgeByHarness(adaptersDir, root, commands(root, list));
}

/**
 * The corpus and then the everyday set, judged by the present adapters: once, for every test
 * that reads the answers. A command's answer is at its place in the list, so the corpus's
 * answers are the first `templates().length` of each harness and folder.
 */
let present: Promise<Answers> | null = null;
function presentAnswers(): Promise<Answers> {
  present ??= judge(join(REPO, 'adapters'), [...templates(), ...EVERYDAY.map((e) => e.command)]);
  return present;
}

const bits = (b64: string) => Buffer.from(b64, 'base64');
const isSet = (b: Buffer, i: number) => (b[i >> 3] & (1 << (i & 7))) !== 0;

let recordedBuild: string | null = null;
function recordedCommitBuild(commit: string): string {
  recordedBuild ??= buildCommit(REPO, commit);
  return recordedBuild;
}

describe('the shell rules', () => {
  test("hook-shell-spellings: the base's refusals hold", async () => {
    const recording = JSON.parse(readFileSync(RECORDING, 'utf8')) as Recording;
    const list = templates();
    expect(recording.corpus, 'the recording is of this corpus').toBe(digest(list));
    const present = await presentAnswers();
    expect(present.commands, 'the corpus and the everyday set were judged').toBe(list.length + EVERYDAY.length);
    // A command a later approved change allows on purpose is left out; each such change exists.
    for (const e of EXCEPTIONS) {
      expect(
        [join(REPO, 'ivk/changes', e.change), ...readdirSync(join(REPO, 'ivk/changes/archive')).filter((d) => d.endsWith(`-${e.change}`) || d === e.change).map((d) => join(REPO, 'ivk/changes/archive', d))].some((p) => existsSync(p)),
        `the change ${e.change} that allows: ${e.why}`,
      ).toBe(true);
    }
    const excepted = (i: number) => EXCEPTIONS.some((e) => e.matches(list[i]));
    const misses: string[] = [];
    for (const [key, b64] of Object.entries(recording.refused)) {
      const base = bits(b64);
      const now = bits(present.refused[key]);
      for (let i = 0; i < list.length; i++) if (isSet(base, i) && !isSet(now, i) && !excepted(i)) misses.push(`${key} #${i}`);
    }
    const baseRefused = Object.values(recording.counts).reduce((a, b) => a + b, 0);
    // Of the corpus alone: the everyday set, judged after it, is not counted.
    let nowRefused = 0;
    for (const b64 of Object.values(present.refused)) {
      const now = bits(b64);
      for (let i = 0; i < list.length; i++) if (isSet(now, i)) nowRefused++;
    }
    console.log(
      `hook-shell-spellings corpus: ${list.length} commands, ${Object.keys(present.refused).length} harness-folder pairs, ` +
        `${list.length * Object.keys(present.refused).length} judgements; refused by the base ${baseRefused}, by the present rules ${nowRefused}; ` +
        `refused by the base and allowed now: ${misses.length}`,
    );
    expect(misses).toEqual([]);
  });

  test("hook-shell-spellings: the recording is the base's", async () => {
    if (process.env.IVK_RECORD_CORPUS === '1') {
      const commit = git(REPO, 'rev-parse', process.env.IVK_RECORD_COMMIT ?? 'HEAD');
      writeFileSync(TEST_COMMANDS, `${JSON.stringify(extractTestCommands(REPO), null, 1)}\n`);
      const list = templates();
      const answers = await judge(join(recordedCommitBuild(commit), 'adapters'), list);
      const recording: Recording = { commit, corpus: digest(list), commands: answers.commands, refused: answers.refused, counts: answers.counts };
      writeFileSync(RECORDING, `${JSON.stringify(recording, null, 1)}\n`);
    }
    const recording = JSON.parse(readFileSync(RECORDING, 'utf8')) as Recording;
    const list = templates();
    expect(recording.corpus).toBe(digest(list));
    const answers = await judge(join(recordedCommitBuild(recording.commit), 'adapters'), list);
    expect(answers.commands).toBe(recording.commands);
    expect(answers.counts).toEqual(recording.counts);
    expect(answers.refused).toEqual(recording.refused);
  });

  test('hook-shell-spellings: the everyday set passes', () => {
    const root = committed();
    mkdirSync(join(root, 'src'), { recursive: true });
    for (const { category, command } of EVERYDAY) {
      for (const h of HARNESSES) {
        for (const cwd of [root, join(root, 'src')]) {
          const a = h.shell(root, command, cwd);
          expect(a.exitCode, `${h.name} ${category} from ${cwd === root ? 'the project' : 'a subfolder'}: ${command.slice(0, 120)}: ${show(a)}`).toBe(0);
        }
      }
    }
  });
});

// --- One budget per call -------------------------------------------------------------------

type Clock = ((site: string) => number) | null;
const DIST = (path: string) => pathToFileURL(join(REPO, 'dist', path)).href;

describe('one budget per call', () => {
  let useClock: ((clock: Clock) => void) | null = null;
  afterEach(() => useClock?.(null));

  test('hook-shell-spellings: out of time is a refusal', async () => {
    const budget = (await import(DIST('hooks/budget.js'))) as { useClock: (clock: Clock) => void; BUDGET_MS: number };
    const { runHook } = (await import(DIST('commands/hook.js'))) as {
      runHook: (opts: { cwd: string; harness: string; event: string; input: string; env?: NodeJS.ProcessEnv }) => Answer;
    };
    useClock = budget.useClock;
    expect(budget.BUDGET_MS).toBe(BUDGET_MS);
    const root = committed();
    const inputs: Record<string, { input: string; env: NodeJS.ProcessEnv }> = {
      'claude-code': { input: JSON.stringify({ tool_name: 'Bash', tool_input: { command: 'npm test' }, cwd: root }), env: { CLAUDE_PROJECT_DIR: root } },
      codex: { input: JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: 'npm test' }, cwd: root }), env: { IVK_PROJECT_DIR: root } },
      opencode: { input: JSON.stringify({ tool: 'shell', input: { command: 'npm test' }, root }), env: {} },
      pi: { input: JSON.stringify({ toolName: 'bash', input: { command: 'npm test' }, root }), env: {} },
    };
    for (const [harness, { input, env }] of Object.entries(inputs)) {
      const ask = () => runHook({ cwd: root, harness, event: 'pre-tool-use', input, env });
      // On time, the call passes.
      budget.useClock(() => 0);
      expect(ask().exitCode, harness).toBe(0);
      // The clock passes the budget in the shell rules, then in the hook-file check.
      for (const site of ['shell', 'intact']) {
        budget.useClock((at) => (at === site ? Number.MAX_SAFE_INTEGER : 0));
        const a = ask();
        expect(a.exitCode, `${harness} at ${site}: ${show(a)}`).toBe(2);
        expect(a.stderr, `${harness} at ${site}`).toMatch(/ran out of time/);
      }
    }
  });

  test('hook-shell-spellings: every call within the budget', async () => {
    // The shell rules of each harness on every command of the corpus and the everyday set.
    const everyday = EVERYDAY.map((e) => e.command);
    const answers = await presentAnswers();
    expect(answers.commands).toBe(templates().length + everyday.length);
    expect(answers.slowest, 'the slowest check of the corpus, in ms').toBeLessThan(BUDGET_MS / 4);

    // The built hook, as each harness runs it, on the everyday set and on generated inputs up to the largest it reads.
    const root = committed();
    const fill = (unit: string, head = '', tail = '') => head + unit.repeat(Math.floor((MAX_INPUT - 400 - head.length - tail.length) / unit.length / 1.1)) + tail;
    const large = [
      fill('a', 'echo '),
      fill('a ', 'echo '),
      fill('true; '),
      fill('<<a '),
      fill('"a" ', 'echo '),
      fill("'a' ", 'echo '),
      fill('"$(a)" ', 'echo '),
      fill('{a,b} ', 'echo '),
      fill('a | '),
      fill('line\n', 'cat > x <<EOF\n', '\nEOF\n'),
      fill('bash -c ', '', 'true'),
      fill('\\a', 'echo '),
    ];
    const inputOf: Record<string, (command: string) => { input: string; env: NodeJS.ProcessEnv }> = {
      'claude-code': (command) => ({ input: JSON.stringify({ tool_name: 'Bash', tool_input: { command }, cwd: root }), env: { CLAUDE_PROJECT_DIR: root } }),
      codex: (command) => ({ input: JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command }, cwd: root }), env: { IVK_PROJECT_DIR: root } }),
      opencode: (command) => ({ input: JSON.stringify({ tool: 'shell', input: { command }, root }), env: {} }),
      pi: (command) => ({ input: JSON.stringify({ toolName: 'bash', input: { command }, root }), env: {} }),
    };
    const run = (harness: string, input: string, env: NodeJS.ProcessEnv) =>
      new Promise<{ ms: number; code: number | null; stderr: string }>((resolve) => {
        const start = performance.now();
        const child = spawn(process.execPath, [BIN, 'hook', harness, 'pre-tool-use'], { cwd: root, env: { ...process.env, ...env } });
        let stderr = '';
        child.stderr.on('data', (c) => (stderr += c));
        child.on('close', (code) => resolve({ ms: performance.now() - start, code, stderr }));
        child.stdin.on('error', () => {});
        child.stdin.end(input);
      });
    const jobs: Array<{ label: string; harness: string; command: string; large: boolean }> = [];
    for (const harness of Object.keys(inputOf)) {
      for (const command of everyday) jobs.push({ label: `${harness} everyday ${command.slice(0, 40)}`, harness, command, large: false });
      large.forEach((command, i) => jobs.push({ label: `${harness} generated input ${i}`, harness, command, large: true }));
    }
    // The process start is outside the budget: its median over three starts is allowed for.
    const starts: number[] = [];
    for (let i = 0; i < 3; i++) starts.push((await run('claude-code', inputOf['claude-code']('true').input, inputOf['claude-code']('true').env)).ms);
    const start = starts.sort((a, b) => a - b)[1];
    const allowance = BUDGET_MS + Math.max(1500, 3 * start);
    expect(allowance).toBeLessThan(INSTALLED_TIMEOUT_MS);
    const slow: string[] = [];
    // The everyday set four at a time; each generated input alone, so that they do not share the machine.
    const batches: Array<typeof jobs> = [];
    const small = jobs.filter((j) => !j.large);
    for (let i = 0; i < small.length; i += 4) batches.push(small.slice(i, i + 4));
    for (const job of jobs.filter((j) => j.large)) batches.push([job]);
    for (const batch of batches) {
      const results = await Promise.all(batch.map((j) => run(j.harness, inputOf[j.harness](j.command).input, inputOf[j.harness](j.command).env)));
      results.forEach((r, k) => {
        const job = batch[k];
        if (r.ms > allowance) slow.push(`${job.label}: ${Math.round(r.ms)} ms`);
        if (!job.large) expect(r.code, `${job.label}: ${r.stderr}`).toBe(0);
        else expect([0, 2], `${job.label}: ${r.stderr.slice(0, 200)}`).toContain(r.code);
      });
    }
    expect(slow).toEqual([]);
    // An input past the largest the hook reads is refused as too large, not cut.
    for (const harness of Object.keys(inputOf)) {
      const { input, env } = inputOf[harness](`echo ${'a'.repeat(MAX_INPUT)}`);
      const r = await run(harness, input, env);
      expect(r.code, harness).toBe(2);
      expect(r.stderr, harness).toMatch(/too large/);
    }
  });
});

// --- The documentation and the installed hooks -----------------------------------------------

test('hook-shell-spellings: the limits are listed', async () => {
  const docs = readFileSync(join(REPO, 'docs/hooks.md'), 'utf8').replace(/\s+/g, ' ');
  const readme = readFileSync(join(REPO, 'README.md'), 'utf8').replace(/\s+/g, ' ');
  for (const [name, text] of [['docs/hooks.md', docs], ['README.md', readme]] as const) {
    expect(text, name).toMatch(/protect(?:s|ed)? a hook file by noticing/i);
    expect(text, name).toMatch(/the call that weakens a hook file runs/i);
    expect(text, name).toMatch(/rewrit\w+ (?:the )?launcher or other code the hook runs/i);
    expect(text, name).toMatch(/session that ends before a stop hook answers/i);
    expect(text, name).toMatch(/moves the commit (?:it )?compare/i);
    expect(text, name).toMatch(/without that commit/i);
  }
  expect(docs).toMatch(/opencode/);
  expect(docs).toMatch(/the guard in CI binds in each case/i);
  expect(docs).toMatch(/ran out of time/);
  expect(docs).toMatch(/too large/);
  // The input limit holds for an edit's input as well as a command's: the docs and the refusal say so.
  expect(docs).toMatch(/an edit's input counts too/i);
  const { tooLarge } = (await import(DIST('hooks/answers.js'))) as { tooLarge: (bytes: number) => string };
  expect(tooLarge(MAX_INPUT + 1)).toMatch(/an edit's input counts too/i);
});

test('hook-shell-spellings: nothing to reinstall', () => {
  const recording = JSON.parse(readFileSync(RECORDING, 'utf8')) as Recording;
  const base = recordedCommitBuild(recording.commit);
  const root = project({}, ALL);
  const installed = spawnSync(process.execPath, [join(base, 'bin/ivk.js'), 'hooks', 'install'], { cwd: root, encoding: 'utf8' });
  expect(installed.status, installed.stderr).toBe(0);
  const dry = cli(root, ['hooks', 'install', '--dry-run']);
  expect(dry.exitCode, dry.stderr).toBe(0);
  const lines = dry.stdout.split('\n').filter((l) => /^\S+: (?:added|updated|unchanged|removed)\b/.test(l));
  expect(lines.length).toBeGreaterThan(0);
  for (const line of lines) expect(line).toMatch(/: unchanged /);
  const status = cli(root, ['hooks', 'status']);
  expect(status.exitCode, status.stdout).toBe(0);
  for (const line of status.stdout.split('\n').filter((l) => /^(claude-code|codex|opencode|pi) /.test(l))) expect(line).toMatch(/\bcurrent\b/);
  expect(existsSync(join(root, '.claude/settings.json'))).toBe(true);
});
