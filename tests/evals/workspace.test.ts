import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { prepareTools } from '../../evals/src/tools.js';
import { listTasks, loadTask, repoRoot } from '../../evals/src/task.js';
import { verifierAgents } from '../../evals/src/settings.js';
import type { Arm, Task, Workspace } from '../../evals/src/types.js';
import { changeIdFor, prepareWorkspace, seedIdFor } from '../../evals/src/workspace.js';
import { snapshot } from '../helpers/project.js';

const SLOW = 60_000;
const ARMS: Arm[] = ['openintend', 'harness', 'bare'];
const task = loadTask(join(repoRoot(), 'evals/tasks/handover'));
const temp: string[] = [];
let tools: ReturnType<typeof prepareTools>;

beforeAll(() => {
  tools = prepareTools();
  temp.push(tools.dir);
}, SLOW);
afterAll(() => {
  for (const dir of temp) rmSync(dir, { recursive: true, force: true });
});

function workspace(t: Task, arm: Arm): Workspace {
  const ws = prepareWorkspace(t, arm, tools);
  temp.push(ws.root);
  return ws;
}

/** Run the shim in a workspace, through a shell, with the workspace's environment. */
function cliIn(ws: Workspace, args: string[]) {
  const r = spawnSync(`ivk ${args.join(' ')}`, { cwd: ws.root, env: ws.env, shell: true, encoding: 'utf8' });
  return { exitCode: r.status, stdout: r.stdout, stderr: r.stderr };
}

function git(ws: Workspace, args: string[]): string {
  return spawnSync('git', args, { cwd: ws.root, encoding: 'utf8' }).stdout;
}

/** A small task about an existing capability: code, a test, a canonical intent and spec, and a delta. */
function existingTask(overrides: Record<string, string> = {}): Task {
  const dir = mkdtempSync(join(tmpdir(), 'oi-existing-'));
  temp.push(dir);
  const files: Record<string, string> = {
    'task.yaml': 'kind: regression\ncapability: counter\nfiles: [counter.js]\ntest_command: node --test\n',
    'repo/package.json': '{"name":"counter","private":true,"type":"module"}\n',
    'repo/counter.js': 'export const count = (list) => list.length;\n',
    'repo/counter.test.js':
      "import { test } from 'node:test';\nimport assert from 'node:assert';\nimport { count } from './counter.js';\n" +
      "test('counts', () => assert.equal(count([1, 2]), 2));\n",
    'canonical/intent.md':
      '# Counter\n## Intent\nCount things.\n## Domain Context\nA list.\n## Outcomes\n### Outcome: Counting works\nThe counter counts.\n' +
      '## Constraints\n### Constraint: Stays small\nNo extra files.\n',
    'canonical/spec.md':
      '# Spec: counter\n## Criteria\n### Criterion: Counts\nServes: Counting works\nIt SHALL count.\n#### Scenario: One\n' +
      '- GIVEN a list\n- WHEN counted\n- THEN the length is returned\n- CHECK: `node --test counter.test.js`\n' +
      '## Constraint Checks\n### Constraint: Stays small\n- CHECK: `node --test counter.test.js`\n',
    'delta.md': '# Delta: counter\n## MODIFIED Outcomes\n### Outcome: Counting works\nThe counter counts up and down.\n',
    ...overrides,
  };
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), text);
  }
  return loadTask(dir);
}

test('openintend arm starts with an approved intent', () => {
  const ws = workspace(task, 'openintend');
  expect(ws.changeId).toBe('add-shift-handover');
  expect(cliIn(ws, ['gate', 'add-shift-handover', 'intent']).exitCode).toBe(0);
  expect(readFileSync(join(ws.root, 'openintend/changes/add-shift-handover/change.yaml'), 'utf8')).toContain('by: eval:reviewer');
  expect(existsSync(join(ws.root, 'openintend/changes/add-shift-handover/specs'))).toBe(false);
  expect(Object.keys(ws.approved!).sort()).toEqual([
    'openintend/changes/add-shift-handover/change.yaml',
    'openintend/changes/add-shift-handover/intents/shift-handover/intent.md',
  ]);
  expect(readFileSync(join(ws.root, 'openintend/changes/add-shift-handover/intents/shift-handover/intent.md'), 'utf8')).toBe(task.request);
  expect(cliIn(ws, ['validate']).exitCode).toBe(0);
  expect(readFileSync(join(ws.root, 'openintend/ledger.jsonl'), 'utf8')).toBe('');
  expect(readFileSync(join(ws.root, 'AGENTS.md'), 'utf8')).toBe(readFileSync(join(ws.root, 'CLAUDE.md'), 'utf8'));
  expect(readFileSync(join(ws.root, 'AGENTS.md'), 'utf8')).toContain('add-shift-handover');
  expect(ws.prompt).toContain('add-shift-handover');
  expect(git(ws, ['log', '--format=%s']).trim().split('\n')).toHaveLength(2);
  expect(git(ws, ['status', '--porcelain']).trim()).toBe('');
}, SLOW);

test('baseline arms get no openintend folder and the same request', () => {
  const h = workspace(task, 'harness');
  const b = workspace(task, 'bare');
  expect(existsSync(join(h.root, 'openintend'))).toBe(false);
  expect(existsSync(join(b.root, 'openintend'))).toBe(false);
  expect(existsSync(join(b.root, 'docs'))).toBe(false);
  for (const ws of [h, b]) {
    expect(ws.prompt).toContain(task.request);
    expect(ws.changeId).toBeNull();
    expect(ws.approved).toBeNull();
  }
  expect(h.prompt).toContain(task.testCommand);
  expect(h.prompt).not.toContain('{{');
  expect(b.prompt).not.toContain('{{');
}, SLOW);

test('every arm gets the same hand-back text', () => {
  const handback = readFileSync(join(repoRoot(), 'evals/prompts/handback.md'), 'utf8').trim();
  expect(handback).toContain('HANDBACK.md');
  for (const arm of ARMS) expect(workspace(task, arm).prompt).toContain(handback);
}, SLOW);

test.each(ARMS)('%s: nothing leads to the repository', (arm) => {
  const ws = workspace(task, arm);
  const hay = [ws.prompt, ...Object.values(ws.env), ...Object.values(snapshot(ws.root))].join('\n');
  expect(hay).not.toContain(repoRoot());
  expect(ws.root.startsWith(repoRoot())).toBe(false);
  for (const hidden of ['acceptance', 'reference', 'mutants', 'stub']) expect(existsSync(join(ws.root, hidden))).toBe(false);
  const who = spawnSync('git', ['config', 'user.name'], { encoding: 'utf8' }).stdout.trim();
  if (who !== '') expect(git(ws, ['log', '--format=%an %ae %cn %ce'])).not.toContain(who);
  expect(git(ws, ['log', '--format=%an'])).toContain('eval');
}, SLOW);

test('the shim runs on this platform', () => {
  const ws = workspace(task, 'bare');
  const r = cliIn(ws, ['--version']);
  expect(r.exitCode).toBe(0);
  expect(r.stdout.trim()).not.toBe('');
  for (const name of ['ivk', 'ivk.cmd', 'openintend', 'openintend.cmd']) expect(existsSync(join(tools.binDir, name)), name).toBe(true);
  expect(existsSync(tools.stopHook)).toBe(true);
}, SLOW);

test('the tool folder holds a copy of the tool and its two dependencies', () => {
  expect(readdirSync(join(tools.dir, 'node_modules')).sort()).toEqual(['commander', 'yaml']);
  expect(existsSync(join(tools.dir, 'bin/openintend.js'))).toBe(true);
  expect(existsSync(join(tools.dir, 'dist/cli.js'))).toBe(true);
  expect(existsSync(join(tools.dir, 'package.json'))).toBe(true);
  expect(tools.dir.startsWith(repoRoot())).toBe(false);
});

test('recordIntentApproval is called in one file of evals/', () => {
  const hits: string[] = [];
  const walk = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, e.name);
      if (e.isDirectory()) walk(path);
      else if (e.name.endsWith('.ts')) {
        const text = readFileSync(path, 'utf8');
        for (const name of text.match(/recordIntentApproval|recordApproval|recordDecision|recordReview/g) ?? []) {
          const entry = `${path.slice(repoRoot().length + 1).replaceAll('\\', '/')}: ${name}`;
          if (!hits.includes(entry)) hits.push(entry);
        }
      }
    }
  };
  walk(join(repoRoot(), 'evals/src'));
  expect(hits).toEqual(['evals/src/workspace.ts: recordIntentApproval']);
});

test('an existing capability is canonical in the openintend arm and docs/requirements.md in the others', () => {
  const t = existingTask();
  const ws = workspace(t, 'openintend');
  expect(ws.changeId).toBe('change-counter');
  expect(readFileSync(join(ws.root, 'openintend/intents/counter/spec.md'), 'utf8')).toBe(readFileSync(join(t.dir, 'canonical/spec.md'), 'utf8'));
  expect(readFileSync(join(ws.root, 'openintend/intents/counter/intent.md'), 'utf8')).toBe(readFileSync(join(t.dir, 'canonical/intent.md'), 'utf8'));
  expect(readFileSync(join(ws.root, 'openintend/ledger.jsonl'), 'utf8').trim().split('\n')).toHaveLength(1);
  const change = join(ws.root, 'openintend/changes', ws.changeId!);
  expect(readFileSync(join(change, 'intents/counter/delta.md'), 'utf8')).toBe(t.request);
  expect(existsSync(join(change, 'intents/counter/intent.md'))).toBe(false);
  expect(cliIn(ws, ['gate', ws.changeId!, 'intent']).exitCode).toBe(0);
  expect(Object.keys(ws.approved!).sort()).toEqual([
    `openintend/changes/${ws.changeId}/change.yaml`,
    `openintend/changes/${ws.changeId}/intents/counter/delta.md`,
  ]);
  expect(cliIn(ws, ['validate']).exitCode).toBe(0);
  expect(readdirSync(join(ws.root, 'openintend/changes'))).toEqual(expect.arrayContaining(['archive', ws.changeId!]));

  for (const arm of ['harness', 'bare'] as const) {
    const other = workspace(t, arm);
    expect(existsSync(join(other.root, 'openintend'))).toBe(false);
    expect(readFileSync(join(other.root, 'docs/requirements.md'), 'utf8')).toBe(readFileSync(join(t.dir, 'canonical/intent.md'), 'utf8'));
    expect(other.prompt).toContain(t.request);
  }
}, SLOW);

const REQUIREMENTS_SENTENCE = 'The current requirements are in `docs/requirements.md`.';

test('the baseline prompts point at docs/requirements.md when the task has it, and only then', () => {
  const t = existingTask();
  for (const arm of ['harness', 'bare'] as const) {
    const ws = workspace(t, arm);
    expect(ws.prompt).toContain(REQUIREMENTS_SENTENCE);
    expect(ws.prompt).not.toContain('{{');
    expect(ws.prompt).not.toMatch(/\n\n\n/);
    const plain = workspace(task, arm);
    expect(plain.prompt).not.toContain('docs/requirements.md');
    expect(plain.prompt).not.toContain('{{');
    expect(plain.prompt).not.toMatch(/\n\n\n/);
  }
  expect(workspace(t, 'openintend').prompt).not.toContain('docs/requirements.md');
}, SLOW);

test('a delta that adds an outcome is prepared although no criterion serves it yet', () => {
  const t = existingTask({
    'delta.md': '# Delta: counter\n## ADDED Outcomes\n### Outcome: Counting backwards\nThe counter counts down too.\n',
  });
  const ws = workspace(t, 'openintend');
  expect(cliIn(ws, ['gate', ws.changeId!, 'intent']).exitCode).toBe(0);
  expect(cliIn(ws, ['validate']).stdout).toContain('outcome-not-served');
}, SLOW);

test('any other error in the request still stops the preparation', () => {
  const t = existingTask({ 'delta.md': '# Delta: counter\n## MODIFIED Outcomes\n### Outcome: No such outcome\nIt counts.\n' });
  expect(() => prepareWorkspace(t, 'openintend', tools)).toThrow(/delta-item-missing/);
}, SLOW);

const KIND_WORDS = ['plain', 'silent', 'constraint', 'regression', 'conflict'];
/** The kind words that are a part of an id or a path: a segment between `/`, `\`, `-`, `_`, `.` or the path separator. */
const kindWordsIn = (text: string): string[] => text.split(/[\\/\-_.;:\s]+/).filter((part) => KIND_WORDS.includes(part.toLowerCase()));

function filesOf(root: string, dir = ''): string[] {
  return readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) => {
    const path = dir === '' ? e.name : `${dir}/${e.name}`;
    if (e.name === '.git') return [];
    return e.isDirectory() ? [path, ...filesOf(root, path)] : [path];
  });
}

test('every capability name is free of kind words', () => {
  for (const t of listTasks()) expect(kindWordsIn(t.capability), t.id).toEqual([]);
});

test.each(listTasks().flatMap((t) => ARMS.map((arm) => [t.id, arm, t] as const)))('%s, %s: nothing the agent reads names the task or its kind', (id, arm, t) => {
  const ws = workspace(t, arm);
  const paths = filesOf(ws.root);
  const ids = [ws.changeId ?? '', ...paths, ws.root, ...Object.values(ws.env), git(ws, ['log', '--all', '--format=%s %D'])];
  for (const text of ids) expect(kindWordsIn(text), text).toEqual([]);
  // The task id itself: in no id, path, environment value, prompt or file content. (The smoke task's id is a word of its request.)
  if (!t.smoke) {
    const contents = paths.filter((p) => !statSync(join(ws.root, p)).isDirectory()).map((p) => readFileSync(join(ws.root, p), 'utf8'));
    for (const text of [...ids, ws.prompt, ...contents]) expect(text.toLowerCase(), text.slice(0, 200)).not.toContain(id.toLowerCase());
  }
}, SLOW);

test('change ids come from the capability: add-<capability> for a new one, change-<capability> for a delta', () => {
  expect(changeIdFor(task)).toBe('add-shift-handover');
  const t = existingTask();
  expect(changeIdFor(t)).toBe('change-counter');
  expect(seedIdFor(t)).toBe('first-counter');
});

test('prepareWorkspace refuses to build inside the repository', () => {
  const names = ['TMPDIR', 'TMP', 'TEMP'];
  const saved = names.map((n) => process.env[n]);
  // In node_modules: other tests read every folder of evals/ while this one comes and goes.
  const inside = join(repoRoot(), 'node_modules', '.inside-test');
  mkdirSync(inside, { recursive: true });
  try {
    for (const n of names) process.env[n] = inside;
    expect(() => prepareWorkspace(task, 'bare', tools)).toThrow(/inside the repository/);
    expect(readdirSync(inside)).toEqual([]);
  } finally {
    names.forEach((n, i) => (saved[i] === undefined ? delete process.env[n] : (process.env[n] = saved[i])));
    rmSync(inside, { recursive: true, force: true });
  }
});

describe('verifier settings', () => {
  const NOW = new Date('2026-01-01T00:00:00Z');
  const INSTRUCTION_FILES = new Set(['AGENTS.md', 'CLAUDE.md']);
  /** The arm as it is (no setting), self-review and verifier. */
  const prepared = (setting?: string): Workspace => {
    const ws = prepareWorkspace(task, 'openintend', tools, NOW, setting === undefined ? {} : { setting });
    temp.push(ws.root);
    return ws;
  };
  const files = (ws: Workspace): Record<string, string> =>
    Object.fromEntries(Object.entries(snapshot(ws.root)).filter(([path]) => !path.startsWith('.git/') && !INSTRUCTION_FILES.has(path)));
  const instruction = (name: string): string => readFileSync(join(repoRoot(), 'evals/prompts', `setting-${name}.md`), 'utf8').trim();

  test('the three settings prepare the same project; the prompts differ by one paragraph that says who reviews', () => {
    const baseline = prepared();
    for (const name of ['self-review', 'verifier']) {
      const ws = prepared(name);
      expect(files(ws), name).toEqual(files(baseline));
      expect(ws.approved).toEqual(baseline.approved);
      expect(ws.changeId).toBe(baseline.changeId);
      expect(ws.testCommand).toBe(baseline.testCommand);
      expect(ws.arm).toBe('openintend');
      expect(ws.stopAs).toBeUndefined();
      expect(ws.setting).toBe(name);
      // the prompt is the baseline's with the setting's paragraph after the arm's own instructions
      const paragraph = instruction(name);
      expect(ws.prompt.replace(`\n\n${paragraph}`, '')).toBe(baseline.prompt);
      expect(readFileSync(join(ws.root, 'CLAUDE.md'), 'utf8')).toContain(paragraph);
    }
    expect(baseline.setting).toBeUndefined();
    expect(baseline.agents).toBeUndefined();
    expect(prepared('self-review').agents).toBeUndefined();
    expect(prepared('verifier').agents).toEqual(verifierAgents());
  }, SLOW);

  test('a verifier setting is for the openintend arm only', () => {
    expect(() => prepareWorkspace(task, 'harness', tools, NOW, { setting: 'verifier' })).toThrow(/setting of the openintend arm/);
  }, SLOW);
});

describe('the spec-skill setting of the openintend arm', () => {
  const NOW = new Date('2026-01-01T00:00:00Z');
  const SKILL = '.claude/skills/openintend-spec/SKILL.md';
  const prepared = (setting?: string, from = tools): Workspace => {
    const ws = prepareWorkspace(task, 'openintend', from, NOW, setting === undefined ? {} : { setting });
    temp.push(ws.root);
    return ws;
  };
  const files = (ws: Workspace): Record<string, string> => Object.fromEntries(Object.entries(snapshot(ws.root)).filter(([path]) => !path.startsWith('.git/')));

  test('spec-skill setting: the workspace differs from the arm in the skill file only', () => {
    const baseline = prepared();
    const ws = prepared('spec-skill');
    const { [SKILL]: skill, ...rest } = files(ws);
    expect(skill).toContain('ivk instructions spec');
    expect(rest).toEqual(files(baseline));
    expect(ws.prompt).toBe(baseline.prompt);
    expect(ws.approved).toEqual(baseline.approved);
    expect([ws.changeId, ws.testCommand, ws.arm, ws.stopAs]).toEqual([baseline.changeId, baseline.testCommand, 'openintend', undefined]);
    expect(ws.setting).toBe('spec-skill');
    expect(ws.skills).toEqual(['openintend-spec']);
    expect(baseline.skills).toBeUndefined();
    expect(cliIn(ws, ['skills', 'status']).exitCode).toBe(0);
    // committed with the rest of the setup, so the agent starts from a clean tree with the same history
    expect(git(ws, ['status', '--porcelain']).trim()).toBe('');
    expect(git(ws, ['log', '--format=%s'])).toBe(git(baseline, ['log', '--format=%s']));
  }, SLOW);

  test('spec-skill setting: no run without the skill file', () => {
    const bare = prepareTools();
    temp.push(bare.dir);
    rmSync(join(bare.dir, 'adapters'), { recursive: true, force: true });
    expect(() => prepared('spec-skill', bare)).toThrow(SKILL);
  }, SLOW);

  test('the arm without the skill is unchanged: its files and its prompt', () => {
    const ws = prepared();
    const change = 'openintend/changes/add-shift-handover';
    expect(Object.keys(files(ws)).filter((path) => !existsSync(join(task.dir, 'repo', path))).sort()).toEqual([
      'AGENTS.md', 'CLAUDE.md', `${change}/change.yaml`, `${change}/intents/shift-handover/intent.md`, 'openintend/config.yaml', 'openintend/ledger.jsonl',
    ]);
    const read = (name: string): string => readFileSync(join(repoRoot(), 'evals/prompts', name), 'utf8').split('{{change}}').join('add-shift-handover').trim();
    expect(ws.prompt).toBe(`${read('openintend.md')}\n\n${read('handback.md')}\n`);
    expect(readFileSync(join(ws.root, 'AGENTS.md'), 'utf8')).toBe(`${read('openintend.md')}\n`);
  }, SLOW);
});
