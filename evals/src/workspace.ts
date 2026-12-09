import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, isAbsolute, join, relative } from 'node:path';
import { recordIntentApproval } from '../../src/change/gates.js';
import { loadChange } from '../../src/change/load.js';
import { INTENT_SCHEMA } from '../../src/intent/intent-file.js';
import { parseSectionDelta } from '../../src/intent/section-delta.js';
import { repoRoot } from './paths.js';
import type { Arm, Task, Workspace } from './types.js';
import { checkSettingArms, settingFor } from './settings.js';

const REVIEWER = 'eval:reviewer';
const GIT = ['-c', 'user.name=eval', '-c', 'user.email=eval@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'core.autocrlf=false'];
/** Variables a workspace's commands need to run; everything else of the runner's environment stays behind. */
const KEPT_ENV = ['SystemRoot', 'SYSTEMROOT', 'ComSpec', 'COMSPEC', 'PATHEXT', 'windir', 'TEMP', 'TMP', 'TMPDIR', 'HOME', 'USERPROFILE', 'LANG'];

/**
 * The ID of the change the `openintend` arm works on. It is built from the capability
 * only, never from the task's id or kind: the id is in the prompt, `AGENTS.md`, folder
 * names and the ledger, which only that arm reads, so a task id such as
 * `conflict-hours` would hint at the planted trap.
 */
export function changeIdFor(task: Task): string {
  return `${task.existing ? 'change' : 'add'}-${task.capability}`;
}

/** The ID of the change that made the capability canonical, for a task about an existing capability; neutral like `changeIdFor`. */
export function seedIdFor(task: Task): string {
  return `first-${task.capability}`;
}

function insideRepository(path: string): boolean {
  const rel = relative(realpathSync(repoRoot()), path);
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
}

/** The environment of the agent: PATH with the shim folder first, minus anything that leads to the repository. */
function environment(binDir: string): Record<string, string> {
  const root = repoRoot().toLowerCase();
  const pathValue = process.env.PATH ?? process.env.Path ?? '';
  const rest = pathValue.split(delimiter).filter((entry) => entry !== '' && !entry.toLowerCase().includes(root));
  const env: Record<string, string> = { PATH: [binDir, ...rest].join(delimiter) };
  for (const name of KEPT_ENV) {
    const value = process.env[name];
    if (value !== undefined && !value.toLowerCase().includes(root)) env[name] = value;
  }
  return env;
}

function git(cwd: string, args: string[]): void {
  const r = spawnSync('git', [...GIT, ...args], { cwd, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')} failed in the workspace: ${r.stderr}`);
}

/** Run the `openintend` shim in the workspace, through a shell; throws unless it exits 0. */
function openintend(cwd: string, env: Record<string, string>, args: string[]): void {
  const r = spawnSync(`openintend ${args.join(' ')}`, { cwd, env, shell: true, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`openintend ${args.join(' ')} exited ${r.status}: ${r.stdout}${r.stderr}`);
}

/**
 * `openintend validate` of the prepared project. A request that adds an outcome to a
 * capability that already has a spec leaves that outcome without a criterion until the
 * spec is written, which is the first thing the work does; that error is expected, for
 * the outcomes the delta adds and for no other.
 */
function validateRequest(cwd: string, env: Record<string, string>, request: string): void {
  const added = parseSectionDelta(request, INTENT_SCHEMA).operations.flatMap((op) =>
    op.kind === 'items' && op.action === 'ADDED' && op.section.toLowerCase() === 'outcomes' ? op.items.map((i) => i.name) : [],
  );
  const expected = (issue: { code: string; message?: string }): boolean =>
    issue.code === 'outcome-not-served' && added.some((name) => issue.message?.includes(`"${name}"`) === true);
  const r = spawnSync('openintend validate --json', { cwd, env, shell: true, encoding: 'utf8' });
  if (r.status === 0) return;
  let errors: Array<{ code: string; message?: string }> = [];
  try {
    const report = JSON.parse(r.stdout) as { files: Array<{ issues: Array<{ level: string; code: string; message?: string }> }> };
    errors = report.files.flatMap((f) => f.issues.filter((i) => i.level === 'error'));
  } catch {
    errors = [{ code: 'unreadable' }];
  }
  if (r.status !== 1 || errors.length === 0 || errors.some((e) => !expected(e))) {
    throw new Error(`openintend validate exited ${r.status}: ${r.stdout}${r.stderr}`);
  }
}

function write(root: string, path: string, text: string | Buffer): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
}

/** sha256 of `change.yaml` and every file under `intents/` of a change, by path from the workspace root. */
function approvedHashes(root: string, changeId: string): Record<string, string> {
  const base = `openintend/changes/${changeId}`;
  const out: Record<string, string> = {};
  const add = (path: string): void => {
    out[path] = createHash('sha256').update(readFileSync(join(root, path))).digest('hex');
  };
  const walk = (path: string): void => {
    for (const e of readdirSync(join(root, path), { withFileTypes: true })) {
      if (e.isDirectory()) walk(`${path}/${e.name}`);
      else add(`${path}/${e.name}`);
    }
  };
  add(`${base}/change.yaml`);
  walk(`${base}/intents`);
  return out;
}

/** Fill `{{key}}` placeholders; a line that is only an empty placeholder goes, with one blank line after it. */
function fill(template: string, values: Record<string, string>): string {
  let text = template;
  for (const [key, value] of Object.entries(values)) {
    if (value === '') text = text.replace(new RegExp(`^\\{\\{${key}\\}\\}\\n\\n?`, 'gm'), '');
    text = text.split(`{{${key}}}`).join(value);
  }
  return text;
}

const REQUIREMENTS = 'The current requirements are in `docs/requirements.md`.';

/**
 * Take the `red: required` mark that `openintend new` writes out of a prepared change,
 * before it is approved. The seed is existing behaviour adopted as canonical, and the
 * main grid measures the `openintend` arm as it was designed, without the red rule
 * enforced; the `red-rule` setting adds the rule as an instruction.
 */
function unbind(root: string, id: string): void {
  const file = join(root, 'openintend', 'changes', id, 'change.yaml');
  writeFileSync(file, readFileSync(file, 'utf8').replace(/^red: required\n/m, ''));
}

/**
 * A new temporary project for one run of one arm: a copy of the task's `repo/`
 * committed to a fresh git repository, plus what the arm adds (see the design). The
 * `openintend` arm gets an approved intent, approved here as `eval:reviewer`: the
 * one place outside tests that records an approval, for a project outside this
 * repository. `options.approve: false` writes the intent without approving it.
 */
export function prepareWorkspace(
  task: Task,
  arm: Arm,
  tools: { binDir: string },
  now: Date = new Date(),
  options: { approve?: boolean; setting?: string } = {},
): Workspace {
  const approve = options.approve ?? true;
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'oi-eval-ws-')));
  try {
    if (insideRepository(root)) throw new Error(`${root}: a workspace must not be inside the repository`);
    cpSync(join(task.dir, 'repo'), root, { recursive: true });
    git(root, ['init', '-q', '-b', 'main']);
    git(root, ['add', '-A']);
    git(root, ['commit', '-q', '--allow-empty', '-m', 'the project as it was']);

    const env = environment(tools.binDir);
    const changeId = arm === 'openintend' ? changeIdFor(task) : null;
    const canonical = (name: string) => readFileSync(join(task.dir, 'canonical', name), 'utf8');
    let approved: Record<string, string> | null = null;

    if (arm === 'openintend') {
      write(root, 'openintend/config.yaml', 'version: 1\nproject: eval\ndefault_risk: standard\n');
      write(root, 'openintend/ledger.jsonl', '');
      if (task.existing) {
        const seed = seedIdFor(task);
        openintend(root, env, ['new', seed, '--capability', task.capability, '--implementer', 'agent:eval']);
        unbind(root, seed);
        write(root, `openintend/changes/${seed}/intents/${task.capability}/intent.md`, canonical('intent.md'));
        write(root, `openintend/changes/${seed}/specs/${task.capability}/spec.md`, canonical('spec.md'));
        recordIntentApproval(loadChange(root, seed), REVIEWER, now);
        openintend(root, env, ['verify', seed]);
        openintend(root, env, ['archive', seed]);
      }
      openintend(root, env, ['new', changeId!, '--capability', task.capability, '--implementer', 'agent:eval']);
      unbind(root, changeId!);
      write(root, `openintend/changes/${changeId}/intents/${task.capability}/${task.existing ? 'delta.md' : 'intent.md'}`, task.request);
      validateRequest(root, env, task.request);
      // `approve: false` leaves the intent written and the gate closed (the narrow eval N3).
      if (approve) recordIntentApproval(loadChange(root, changeId!), REVIEWER, now);
      approved = approvedHashes(root, changeId!);
    } else if (task.existing) {
      write(root, 'docs/requirements.md', canonical('intent.md'));
    }

    const prompts = join(repoRoot(), 'evals', 'prompts');
    const read = (name: string) => readFileSync(join(prompts, name), 'utf8');
    const values = {
      request: task.request.trim(),
      change: changeId ?? '',
      test_command: task.testCommand,
      requirements: arm !== 'openintend' && task.existing ? REQUIREMENTS : '',
    };
    const setting = options.setting === undefined ? null : settingFor(options.setting);
    if (setting !== null) checkSettingArms(setting, [arm]);
    const own = fill(read(`${arm}.md`), values).trim();
    const instructions = setting === null ? own : `${own}\n\n${fill(read(setting.instruction), values).trim()}`;
    if (arm === 'openintend') {
      write(root, 'AGENTS.md', `${instructions}\n`);
      write(root, 'CLAUDE.md', `${instructions}\n`);
    }
    if (arm === 'openintend' || task.existing) {
      git(root, ['add', '-A']);
      git(root, ['commit', '-q', '-m', 'the requirements and the task setup']);
    }
    const prompt = `${instructions}\n\n${read('handback.md').trim()}\n`;
    const ws: Workspace = { root, arm, changeId, testCommand: task.testCommand, prompt, env, approved, ...(setting === null ? {} : { setting: setting.name }) };
    return setting?.workspace === undefined ? ws : setting.workspace(ws);
  } catch (error) {
    rmSync(root, { recursive: true, force: true });
    throw error;
  }
}
