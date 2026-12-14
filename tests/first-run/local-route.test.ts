// first-run: a project without GitHub can go on.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { runGate } from '../../src/commands/gate.js';
import { flow2Files } from '../helpers/project.js';
import { repo } from '../helpers/remote.js';
import { approve } from './setup.js';

vi.setConfig({ testTimeout: 30_000 });

/** The lines after `from` and before `to` in the output, each without its indent. */
function between(stdout: string, from: string, to: string): string[] {
  const lines = stdout.split('\n');
  const start = lines.findIndex((l) => l.includes(from));
  const end = lines.findIndex((l, i) => i > start && l.includes(to));
  expect(start).toBeGreaterThan(-1);
  expect(end).toBeGreaterThan(start);
  return lines.slice(start + 1, end).map((l) => l.trim()).filter((l) => l !== '');
}

test('without a remote the decision counts in the folder', async () => {
  const r = repo(flow2Files('c1'), { remote: false });
  const result = await approve(r);
  expect(result.exitCode).toBe(0);
  expect(result.out).toContain('The decision already counts in this project folder: the agent can start here. To commit it:');
  const here = between(result.stdout, 'To commit it:', 'For a pull request on GitHub instead:');
  expect(here[0]).toBe('git add -- ivk/changes/c1/change.yaml');
  expect(here).toEqual(['git add -- ivk/changes/c1/change.yaml', "git commit -m 'change: approve c1' -- ivk/changes/c1/change.yaml"]);
  expect(result.stdout.split('For a pull request on GitHub instead:')[1]).toContain('git switch -c owner-step/c1-intent');
  expect(runGate({ cwd: r.root, change: 'c1', step: 'intent' }).exitCode).toBe(0);
});

test('the local commit holds only the named files', async () => {
  const r = repo(flow2Files('c1'), { remote: false });
  const result = await approve(r);
  writeFileSync(join(r.clone, 'README.md'), 'staged meanwhile\n');
  r.git(r.clone, 'add', 'README.md');
  const here = between(result.stdout, 'To commit it:', 'For a pull request on GitHub instead:');
  for (const line of here) execFileSync('/bin/sh', ['-c', line], { cwd: r.clone, env: r.env });
  expect(r.git(r.clone, 'show', '--name-only', '--format=', 'HEAD').split('\n')).toEqual(['ivk/changes/c1/change.yaml']);
  expect(r.git(r.clone, 'diff', '--cached', '--name-only')).toBe('README.md');
});
