// first-run: a public repository is told what lets the guard start (public-repo-policy).
import { readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runHooksInstall, runHooksStatus } from '../../src/commands/hooks.js';
import { installHooks, WORKFLOW } from '../../src/hooks/installed.js';
import { words } from '../helpers/cli.js';
import { project } from '../helpers/project.js';

const REPO = join(import.meta.dirname, '..', '..');
const SECTION = 'docs/hooks.md#allow-the-guard-in-a-public-repository';
const POLICY = /Actions policy/;

function expectNote(out: string): void {
  expect(out).toMatch(POLICY);
  expect(out).toContain('pull_request_target');
  expect(out).toContain(WORKFLOW);
  expect(out).toMatch(/public repository/);
  expect(out).toMatch(/private repository needs none/);
  expect(out).toMatch(/Settings > Actions > Policies/);
  expect(out).toContain(SECTION);
}

test('hooks name the actions policy a public repository needs', () => {
  const root = project();
  const install = runHooksInstall({ cwd: root });
  expect(install.exitCode).toBe(0);
  expectNote(words(install.stdout));
  const status = runHooksStatus({ cwd: root });
  expect(status.exitCode).toBe(0);
  expectNote(words(status.stdout));
});

test('no guard workflow, no policy note', () => {
  const root = project();
  installHooks(root, {});
  // The note follows the workflow: there while it is, gone once it is removed.
  expect(runHooksStatus({ cwd: root }).stdout).toMatch(POLICY);
  rmSync(join(root, WORKFLOW));
  const status = runHooksStatus({ cwd: root });
  expect(status.exitCode).toBe(1);
  expect(status.stdout).toMatch(/ci guard workflow\s+missing/);
  expect(status.stdout + status.stderr).not.toMatch(POLICY);
});

test('the hooks page lists the actions policy', () => {
  const page = readFileSync(join(REPO, 'docs', 'hooks.md'), 'utf8');

  // Beside the branch protection steps: a bullet of their list that links the section.
  const steps = page.slice(page.indexOf('branch\nprotection for the default branch'), page.indexOf('The workflow runs on'));
  expect(steps).toMatch(/make the `guard` check a required check/);
  expect(words(steps)).toMatch(/public repository.*Actions policy.*\(#allow-the-guard-in-a-public-repository\)/);

  const start = page.indexOf('## Allow the guard in a public repository');
  expect(start).toBeGreaterThan(-1);
  const section = page.slice(start, page.indexOf('\n## ', start + 1));
  const text = words(section);
  expect(text).toMatch(/private repository/);
  expect(text).toMatch(/startup_failure/);
  expect(text).toMatch(/Settings.*Actions.*Policies/);
  expect(text).toContain('POST /repos/{owner}/{repo}/actions/policies');

  // The body of the policy that works, as issue #574 gives it.
  const body = /```json\n([\s\S]*?)```/.exec(section);
  expect(body).not.toBeNull();
  expect(JSON.parse(body![1]!)).toEqual({
    name: 'Guard may use pull_request_target',
    target: 'actions',
    enforcement: 'active',
    conditions: { workflow_path: { include: [WORKFLOW], exclude: [] } },
    rules: [{ type: 'restrict_action_events', parameters: { allowed_events: ['pull_request_target'] } }],
  });

  const command = words(readFileSync(join(REPO, 'docs', 'commands', 'hooks.md'), 'utf8'));
  expect(command).toMatch(/Actions policy/);
  expect(command).toContain(SECTION.replace('docs/', '../'));

  const readme = readFileSync(join(REPO, 'README.md'), 'utf8');
  const limit = readme.slice(readme.indexOf('- **The guard binds only as a required check'));
  expect(words(limit.slice(0, limit.indexOf('\n- **')))).toMatch(/public repository.*Actions policy/);
  expect(readme.split('\n').filter((l, i, all) => i < all.length - 1 || l !== '').length).toBeLessThanOrEqual(250);
});
