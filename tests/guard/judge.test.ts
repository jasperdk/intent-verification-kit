import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { hookStates, installHooks, nextWorkflowText, weakened, WORKFLOW, workflowPrefix, workflowText } from '../../src/hooks/installed.js';
import { BIN, REPO } from '../helpers/build.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, project, write } from '../helpers/project.js';

// These tests start processes (git, the CLI, a stub): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

const PR = '.ivk-pr';

test('workflow: runs from the base branch and only reads the pull request', () => {
  const text = workflowText('npx --no-install ivk');
  expect(text).toMatch(/^on:\n {2}pull_request_target:\n/m);
  expect(text).not.toMatch(/^ {2}pull_request:/m);
  // Two checkouts, neither keeping credentials; the pull request into its own folder.
  expect(text.match(/uses: actions\/checkout@v4/g)).toHaveLength(2);
  expect(text.match(/persist-credentials: false/g)).toHaveLength(2);
  expect(text).toContain(`path: ${PR}`);
  expect(text).toContain('ref: ${{ github.event.pull_request.head.sha }}');
  // Nothing runs in the pull request's folder: the only mention of it in a run line is --head.
  expect(text).not.toContain('working-directory');
  const runs = text.split('\n').filter((line) => /^\s*(- )?run: /.test(line));
  expect(runs).toEqual(['      - run: npm ci', `        run: npx --no-install ivk guard "origin/$BASE_REF" --head ${PR}`]);
  expect(text).toContain('permissions:\n  contents: read\n');
  expect(workflowPrefix(text)).toBe('npx --no-install ivk');
});

test("workflow: this repository's guard workflow is the one install writes", () => {
  const text = readFileSync(join(REPO, WORKFLOW), 'utf8');
  const prefix = workflowPrefix(text);
  expect(prefix).not.toBeNull();
  expect(text).toBe(workflowText(prefix!));
  expect(hookStates(REPO).find((h) => h.file === WORKFLOW)?.state).toBe('current');
});

// guard-gaps, first build pull request: the guard learns the text that lets it judge a fork,
// with the pull request read outside the judge's folder, before anything writes it.
test('workflow: the next text, which fetches a fork and reads it outside the judge, is no weakening with the same command', () => {
  const prefix = 'npx --no-install ivk';
  const next = nextWorkflowText(prefix);
  expect(workflowPrefix(next)).toBe(prefix);
  // It keeps the trigger it has, with edited.
  expect(next).toContain('types: [opened, edited, synchronize, reopened, labeled, unlabeled]');
  expect(next).toContain(`run: ${prefix} guard "origin/$BASE_REF" --head "$RUNNER_TEMP/ivk-pr"`);
  // The judge's packages are installed before the pull request is fetched, and it is moved out of the judge's folder before the guard runs.
  const at = (line: string) => next.indexOf(line);
  expect(at('run: npm ci')).toBeLessThan(at('allow-unsafe-pr-checkout: true'));
  expect(at('allow-unsafe-pr-checkout: true')).toBeLessThan(at('run: mv .ivk-pr "$RUNNER_TEMP/ivk-pr"'));
  expect(at('run: mv .ivk-pr "$RUNNER_TEMP/ivk-pr"')).toBeLessThan(at(`--head "$RUNNER_TEMP/ivk-pr"`));
  expect(next.match(/allow-unsafe-pr-checkout/g)).toHaveLength(1);
  expect(next).not.toMatch(/@v4\b|secrets\.|persist-credentials: true/);
  expect(next).toContain('permissions:\n  contents: read\n');
  const files = (text: string) => ({ files: { [WORKFLOW]: text }, prePush: null });
  expect(weakened(files(workflowText(prefix)), files(next))).toEqual([]);
  expect(weakened(files(workflowText(prefix)), files(nextWorkflowText('true')))).toEqual([{ id: 'ci guard workflow', file: WORKFLOW }]);
  expect(weakened(files(workflowText(prefix)), files(next.replace('edited, ', '')))).toEqual([{ id: 'ci guard workflow', file: WORKFLOW }]);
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
  const elsewhere = realpathSync(mkdtempSync(join(tmpdir(), 'openintend-judge-')));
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
  const empty = realpathSync(mkdtempSync(join(tmpdir(), 'openintend-empty-')));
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
