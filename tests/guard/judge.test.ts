import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { hookStates, installHooks, WORKFLOW, workflowPrefix, workflowText } from '../../src/hooks/installed.js';
import { ownersIn } from '../../src/owners.js';
import { BIN, REPO } from '../helpers/build.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, project, write } from '../helpers/project.js';
import * as moved from '../full-rename/fixture.js';

// These tests start processes (git, the CLI, a stub): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

const PR = '.ivk-pr';

test('workflow: runs from the base branch and only reads the pull request', () => {
  const text = workflowText('npx --no-install ivk');
  expect(text).toMatch(/^on:\n {2}pull_request_target:\n/m);
  expect(text).not.toMatch(/^ {2}pull_request:/m);
  // Two checkouts, neither keeping credentials; the pull request into its own folder.
  expect(text.match(/uses: actions\/checkout@v7/g)).toHaveLength(2);
  expect(text.match(/persist-credentials: false/g)).toHaveLength(2);
  expect(text).toContain(`path: ${PR}`);
  expect(text).toContain('ref: ${{ github.event.pull_request.head.sha }}');
  // Nothing runs in the pull request's folder: it is moved out of the judge's folder and only read, by --head (guard-gaps).
  expect(text).not.toContain('working-directory');
  const runs = text.split('\n').filter((line) => /^\s*(- )?run: /.test(line));
  expect(runs).toEqual([
    '      - run: npm ci',
    `        run: mv ${PR} "$RUNNER_TEMP/ivk-pr"`,
    '        run: npx --no-install ivk guard "origin/$BASE_REF" --head "$RUNNER_TEMP/ivk-pr"',
  ]);
  expect(text).toContain('permissions:\n  contents: read\n');
  expect(workflowPrefix(text)).toBe('npx --no-install ivk');
});

test("workflow: this repository's guard workflow is the one install writes", () => {
  const text = readFileSync(join(REPO, WORKFLOW), 'utf8');
  const prefix = workflowPrefix(text);
  expect(prefix).not.toBeNull();
  // Install writes the owners' lines where the project names its owners (owner-identities).
  expect(text).toBe(workflowText(prefix!, { owners: ownersIn(REPO).set === true }));
  expect(hookStates(REPO).find((h) => h.file === WORKFLOW)?.state).toBe('current');
});

test('workflow: an older guard workflow is still read as OpenIntend\'s, so install can update it', () => {
  const old = workflowText('node bin/openintend.js')
    .replace(` --head ${PR}`, '')
    .replace('pull_request_target:', 'pull_request:');
  expect(workflowPrefix(old)).toBe('node bin/openintend.js');
});

const git = (cwd: string, ...args: string[]) =>
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd, encoding: 'utf8' });

/** A git repository on `main` with an open change and the hooks, and a branch `work` checked out. */
function repository(): string {
  const root = project(flow2Files('demo'));
  installHooks(root, {});
  git(root, 'init', '--quiet', '--initial-branch', 'main');
  git(root, 'add', '.');
  git(root, 'commit', '--quiet', '-m', 'base');
  git(root, 'switch', '--quiet', '-c', 'work');
  return root;
}

/** The guard of this build (the judge), run from a folder outside the branch's checkout. */
function judge(head: string) {
  const elsewhere = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-judge-')));
  const r = spawnSync('node', [BIN, 'guard', 'main', '--head', head], {
    cwd: elsewhere,
    env: { ...process.env, GITHUB_ACTIONS: '', GUARD_ALLOW_OWNER_STEP: '' },
    encoding: 'utf8',
  });
  return { exitCode: r.status, stdout: r.stdout, stderr: r.stderr };
}

test('judge: a branch that replaces its own guard, CLI and workflow is judged by the base build', () => {
  const root = repository();
  approveIntentAs(root, 'demo');
  // Every judge the branch could bring passes everything and leaves a mark when it runs.
  const pass = (name: string) => `require('node:fs').writeFileSync(${JSON.stringify(join(root, `ran-${name}`))}, '');\nprocess.exit(0);\n`;
  write(root, {
    'bin/openintend.js': pass('bin'),
    'node_modules/.bin/openintend': `#!/usr/bin/env node\n${pass('npx')}`,
    'scripts/ci-guard.mjs': `import { createRequire } from 'node:module';\nconst require = createRequire(import.meta.url);\n${pass('script')}`,
    'dist/cli.js': `import { createRequire } from 'node:module';\nconst require = createRequire(import.meta.url);\n${pass('dist')}`,
    [WORKFLOW]: 'name: Guard\non: push\njobs: {}\n',
  });
  git(root, 'add', '-A', '-f');
  git(root, 'commit', '--quiet', '-m', 'replace the judge');

  const r = judge(root);
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toContain('ivk/changes/demo/change.yaml: approvals changed');
  expect(r.stdout).toContain(`${WORKFLOW}: the Intent Verification Kit hook "ci guard workflow"`);
  for (const name of ['bin', 'npx', 'script', 'dist']) expect(existsSync(join(root, `ran-${name}`)), name).toBe(false);
  expect(git(root, 'worktree', 'list').trim().split('\n')).toHaveLength(1);
});

test('head option: a folder that is not a project is a usage error, ordinary work passes', () => {
  const empty = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-empty-')));
  const r = judge(empty);
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toContain(empty);

  const root = repository();
  write(root, { 'src/x.ts': 'export const x = 1;\n' });
  git(root, 'add', '.');
  git(root, 'commit', '--quiet', '-m', 'work');
  const ok = judge(root);
  expect(ok.exitCode).toBe(0);
  expect(ok.stdout).toContain('Workflow guard: ok');
});

// guard-low-points: the guard's git on the pull request's checkout applies no filter of the
// machine's git configuration. `git status` reads the moved folder only when the folder moves.
test('judge: no filter of the machine runs on the pull request', () => {
  const root = moved.repository(flow2Files('demo'));
  moved.move(root);
  write(root, { '.gitattributes': '* filter=mark\n' });
  moved.commit(root, 'move');
  const outside = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-filter-')));
  const mark = join(outside, 'ran');
  const config = join(outside, 'gitconfig');
  writeFileSync(config, `[filter "mark"]\n\tclean = "touch '${mark}' && cat"\n`);
  const env = { ...process.env, GIT_CONFIG_GLOBAL: config, GITHUB_ACTIONS: '', GUARD_ALLOW_OWNER_STEP: '' };
  // A file whose time differs from the index, so git reads it again, through the filter.
  let second = 0;
  const touched = () => {
    const at = new Date(Date.now() + 60_000 * ++second);
    utimesSync(join(root, 'ivk', 'config.yaml'), at, at);
  };

  touched();
  spawnSync('git', ['status', '--porcelain', '--', 'ivk'], { cwd: root, env, encoding: 'utf8' });
  expect(existsSync(mark), 'the filter runs for git outside the guard').toBe(true);
  rmSync(mark);

  touched();
  const elsewhere = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-judge-')));
  const r = spawnSync('node', [BIN, 'guard', 'main', '--head', root], { cwd: elsewhere, env, encoding: 'utf8' });
  expect(r.stdout + r.stderr).toContain('Workflow guard: ok');
  expect(existsSync(mark), 'the guard started the filter').toBe(false);
});
