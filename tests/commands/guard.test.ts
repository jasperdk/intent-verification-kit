import { execFileSync, spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { BIN } from '../helpers/build.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, project } from '../helpers/project.js';

// These tests start processes (git, the CLI, a stub): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

const git = (cwd: string, ...args: string[]) =>
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd, encoding: 'utf8' });

function guard(root: string, env: Record<string, string> = {}) {
  const r = spawnSync('node', [BIN, 'guard', 'main'], {
    cwd: root,
    env: { ...process.env, GITHUB_ACTIONS: '', GUARD_ALLOW_OWNER_STEP: '', ...env },
    encoding: 'utf8',
  });
  return { exitCode: r.status, stdout: r.stdout, stderr: r.stderr };
}

/** A git repository on `main` with an open change, and a branch `work` checked out. */
function repository(): string {
  const root = project(flow2Files('demo'));
  git(root, 'init', '--quiet', '--initial-branch', 'main');
  git(root, 'add', '.');
  git(root, 'commit', '--quiet', '-m', 'base');
  git(root, 'switch', '--quiet', '-c', 'work');
  return root;
}

test('a branch that records an approval is reported, and leaves no worktree behind', () => {
  const root = repository();
  approveIntentAs(root, 'demo');
  const r = guard(root);
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toContain('openintend/changes/demo/change.yaml: approvals changed');
  expect(git(root, 'worktree', 'list').trim().split('\n')).toHaveLength(1);
});

test('with GUARD_ALLOW_OWNER_STEP=1 the finding is a notice and the guard passes', () => {
  const root = repository();
  approveIntentAs(root, 'demo');
  const r = guard(root, { GUARD_ALLOW_OWNER_STEP: '1' });
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toContain('notice: openintend/changes/demo/change.yaml: approvals changed');
});

test('ordinary work passes', () => {
  const root = repository();
  const r = guard(root);
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toContain('Workflow guard: ok');
});

test('a base that cannot be checked out exits 2', () => {
  const root = repository();
  const r = spawnSync('node', [BIN, 'guard', 'no-such-ref'], { cwd: root, encoding: 'utf8' });
  expect(r.status).toBe(2);
  expect(r.stderr).toContain('no-such-ref');
});

test('a branch that changes a file in a zone is reported naming the zone; the owner label makes it a notice', () => {
  const root = project(
    { ...flow2Files('demo'), 'src/guard/a.ts': 'a\n' },
    'version: 1\ndefault_risk: standard\nforce_high:\n  - "src/guard/**"\n',
  );
  git(root, 'init', '--quiet', '--initial-branch', 'main');
  git(root, 'add', '.');
  git(root, 'commit', '--quiet', '-m', 'base');
  git(root, 'switch', '--quiet', '-c', 'work');
  writeFileSync(join(root, 'src/guard/a.ts'), 'edited\n');
  const r = guard(root);
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toContain('error: src/guard/a.ts: in the zone "src/guard/**"');
  const owner = guard(root, { GUARD_ALLOW_OWNER_STEP: '1' });
  expect(owner.exitCode).toBe(0);
  expect(owner.stdout).toContain('notice: src/guard/a.ts: in the zone "src/guard/**"');
});
