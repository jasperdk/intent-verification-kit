// first-run: a public repository is told what lets the guard start (public-repo-policy).
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { runHooksInstall, runHooksStatus } from '../../src/commands/hooks.js';
import { installHooks, WORKFLOW } from '../../src/hooks/installed.js';
import { words } from '../helpers/cli.js';
import { repoFile, section } from '../helpers/docs.js';
import { project } from '../helpers/project.js';

vi.setConfig({ testTimeout: 30_000 });

const SECTION = 'docs/hooks.md#branch-protection-and-the-actions-policy';
const POLICY = /Actions policy/;

test('hooks name the actions policy a public repository needs', () => {
  const brings = JSON.stringify({ name: 'app', devDependencies: { ivk: 'file:vendor/ivk-0.1.0.tgz' } });
  for (const root of [project(), project({ 'package.json': brings })]) {
    const install = runHooksInstall({ cwd: root });
    expect(install.exitCode).toBe(0);
    const status = runHooksStatus({ cwd: root });
    expect(status.exitCode).toBe(0);
    for (const out of [words(install.stdout), words(status.stdout)]) {
      expect(out).toMatch(POLICY);
      expect(out).toContain('pull_request_target');
      expect(out).toContain(WORKFLOW);
      expect(out).toMatch(/a public repository/i);
      expect(out).toMatch(/private repository needs none/i);
      expect(out).toContain('Settings, Actions, Policies');
      expect(out).toContain(SECTION);
    }
    // The note is the same for every project: --json gains no field for it.
    expect(Object.keys(JSON.parse(runHooksStatus({ cwd: root, json: true }).stdout)).sort()).toEqual(['hooks', 'localOnly']);
  }
  // A dry run that would write the workflow names it as well.
  expect(words(runHooksInstall({ cwd: project(), dryRun: true }).stdout)).toMatch(POLICY);
});

test('no guard workflow, no policy note', () => {
  const root = project();
  installHooks(root, {});
  // The note goes with the workflow: there while it is, gone once it is removed.
  expect(runHooksStatus({ cwd: root }).stdout).toMatch(POLICY);
  rmSync(join(root, WORKFLOW));
  const status = runHooksStatus({ cwd: root });
  expect(status.exitCode).toBe(1);
  expect(status.stdout).toMatch(/ci guard workflow\s+missing/);
  expect(status.stdout + status.stderr).not.toMatch(POLICY);
  expect(status.stdout + status.stderr).not.toContain('pull_request_target');
});

test('the hooks page lists the actions policy', () => {
  const page = repoFile('docs/hooks.md');
  const part = section(page, '## Branch protection and the Actions policy');
  const flat = words(part);
  // Beside the branch protection steps.
  expect(flat).toContain('make the `guard` check a required check');
  expect(flat).toMatch(/a public repository/i);
  expect(flat).toMatch(/a private repository needs none/i);
  expect(flat).toContain('`pull_request_target`');
  expect(flat).toContain('Settings, Actions, Policies');
  expect(flat).toContain('POST /repos/{owner}/{repo}/actions/policies');
  const body = /```json\n([\s\S]*?)```/.exec(part)?.[1];
  expect(body).toBeDefined();
  expect(JSON.parse(body!)).toEqual({
    name: 'Guard may use pull_request_target',
    target: 'actions',
    enforcement: 'active',
    conditions: { workflow_path: { include: ['.github/workflows/ivk-guard.yml'], exclude: [] } },
    rules: [{ type: 'restrict_action_events', parameters: { allowed_events: ['pull_request_target'] } }],
  });

  const command = words(repoFile('docs/commands/hooks.md'));
  expect(command).toContain('Actions policy');
  expect(command).toContain('../hooks.md#branch-protection-and-the-actions-policy');

  const readme = repoFile('README.md');
  const limit = words(/^- \*\*The guard binds only as a required check[^\n]*(\n {2}[^\n]*)*/m.exec(readme)?.[0] ?? '');
  expect(limit).toContain('Actions policy');
  expect(limit).toContain('pull_request_target');
  expect(readme.replace(/\n$/, '').split('\n').length).toBeLessThanOrEqual(250);
});
