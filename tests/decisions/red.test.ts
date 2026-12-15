// decision-records (#467): a decision check that passes at red is recorded with its reason and does not stop the change.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { parse } from 'yaml';
import { runArchive } from '../../src/commands/archive.js';
import { runVerify } from '../../src/commands/verify.js';
import { approveIntentAs } from '../helpers/cli.js';
import { project, write } from '../helpers/project.js';
import { changeWith, decision, read } from './fixture.js';

// These tests make git repositories and start checks for real.
vi.setConfig({ testTimeout: 120_000 });

const C = 'ivk/changes/c1';
const CONFIG = 'version: 1\nverify:\n  test_paths:\n    - "tests/**"\n';
const OLD_CODE = 'export const value = 1;\n';
const NEW_CODE = 'export const value = 2;\n';
const SPEC =
  '# Spec: cap\n## Criteria\n### Criterion: C\nServes: O\nIt SHALL work.\n' +
  '#### Scenario: S\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: `node tests/s.mjs`\n' +
  '## Constraint Checks\n### Constraint: A\n- BASELINE: the code does this already\n- CHECK: `node tests/a.mjs`\n';
const FILES = {
  'code.mjs': OLD_CODE,
  'tests/s.mjs': "import { value } from '../code.mjs';\nif (value !== 2) process.exit(1);\n",
  'tests/a.mjs': 'process.exit(0);\n',
  // The decision's check: the code imports nothing; it holds before and after.
  'tests/d.mjs': "import { readFileSync } from 'node:fs';\nif (readFileSync('code.mjs', 'utf8').includes('import')) process.exit(1);\n",
};

const GIT_ENV = {
  ...process.env,
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_CONFIG_SYSTEM: '/dev/null',
  GIT_AUTHOR_NAME: 'test',
  GIT_AUTHOR_EMAIL: 'test@example.com',
  GIT_COMMITTER_NAME: 'test',
  GIT_COMMITTER_EMAIL: 'test@example.com',
};
const git = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, env: GIT_ENV, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const commit = (root: string, message: string) => {
  git(root, 'add', '-A');
  git(root, 'commit', '-q', '--allow-empty', '-m', message);
};

type Run = Record<string, unknown> & { kind?: string; items?: Array<Record<string, unknown>> };
const runs = (root: string): Run[] => parse(readFileSync(join(root, C, 'verify.yaml'), 'utf8')).runs;

/** A bound change with a new item, a baseline and a decision whose check passes, committed in a git repository. */
function repository(): string {
  const files = changeWith('c1', [decision('Code imports nothing', { checks: ['`node tests/d.mjs`'] })], { extra: 'red: required\n' });
  files[`${C}/specs/cap/spec.md`] = SPEC;
  const root = project({ ...FILES, ...files }, CONFIG);
  git(root, 'init', '-q', '-b', 'main');
  commit(root, 'start');
  return root;
}

function redRun(root: string) {
  const r = runVerify({ cwd: root, change: 'c1', red: true });
  expect(r.exitCode, r.stdout + r.stderr).toBe(0);
  return runs(root).filter((run) => run.kind === 'red').at(-1)!;
}

test('a decision check that passes in a red run is recorded with its reason', () => {
  const root = repository();
  const run = redRun(root);
  expect(run.ok).toBe(true);
  const item = run.items!.find((i) => i.name === 'Code imports nothing');
  expect(item).toMatchObject({ class: 'decision', red: false, reason: 'guards what is built later' });
  expect(run.items!.find((i) => i.name === 'S')).toMatchObject({ class: 'new', red: true });
});

test('a decision check that never failed does not stop the change and the fidelity report shows it', () => {
  const root = repository();
  approveIntentAs(root, 'c1');
  commit(root, 'approve');
  redRun(root);
  commit(root, 'red');
  write(root, { 'code.mjs': NEW_CODE });
  commit(root, 'code');
  const v = runVerify({ cwd: root, change: 'c1' });
  expect(v.exitCode, v.stdout + v.stderr).toBe(0);
  const report = read(root, `${C}/fidelity.md`);
  const section = report.slice(report.indexOf('## Decisions'));
  expect(section).toContain('Code imports nothing');
  expect(section).toContain('passed at red: guards what is built later');
  const r = runArchive({ cwd: root, change: 'c1' });
  expect(r.exitCode, r.stdout + r.stderr).toBe(0);
});

test('replay does not ask a decision check to fail at red', () => {
  const root = repository();
  const red = redRun(root);
  expect(red.items!.some((i) => i.class === 'decision')).toBe(true);
  commit(root, 'red');
  write(root, { 'code.mjs': NEW_CODE });
  commit(root, 'code');
  const r = runVerify({ cwd: root, change: 'c1', replay: true });
  expect(r.exitCode, r.stdout + r.stderr).toBe(0);
  const replay = runs(root).filter((run) => run.kind === 'replay').at(-1)!;
  expect(replay.items!.some((i) => i.class === 'decision' || i.name === 'Code imports nothing')).toBe(false);
});
