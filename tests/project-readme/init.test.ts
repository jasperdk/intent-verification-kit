// project-readme (#497): ivk init writes the project README and keeps it current.
import { mkdtempSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runInit } from '../../src/commands/init.js';
import { instructionsBlock } from '../../src/process-rules.js';
import { renderReadme } from '../../src/readme/render.js';
import { write } from '../helpers/project.js';
import { flat } from '../contexts/fixture.js';
import { inFormat, read, README } from './fixture.js';

const folder = () => realpathSync(mkdtempSync(join(tmpdir(), 'ivk-readme-')));

test('init creates the README with the other project files', () => {
  const root = folder();
  const r = runInit({ cwd: root });
  expect(r.exitCode, r.stderr).toBe(0);
  expect(r.stdout).toContain(`Created ${README}`);
  expect(read(root, README)).toBe(renderReadme(root));
  expect(read(root, README)).toContain('## Capabilities\n\nNone yet.\n');
});

test('init rewrites a stale README and says so, and leaves a current one', () => {
  const root = folder();
  runInit({ cwd: root });
  // A capability archived since, by an older tool or a merge: the README no longer fits.
  write(root, flat('search'));
  const stale = read(root, README);
  expect(renderReadme(root)).not.toBe(stale);
  const r = runInit({ cwd: root });
  expect(r.stdout).toContain(`Updated ${README}`);
  expect(read(root, README)).toBe(renderReadme(root));
  // An older format is rewritten too: init is the step after an upgrade.
  write(root, { [README]: inFormat(0) });
  expect(runInit({ cwd: root }).stdout).toContain(`Updated ${README}`);
  expect(read(root, README)).toBe(renderReadme(root));
  const again = runInit({ cwd: root });
  expect(again.stdout).not.toContain(README);
  expect(again.stdout).toMatch(/^Nothing to do/);
});

test('init --dry-run and --json list the README', () => {
  const root = folder();
  const dry = runInit({ cwd: root, dryRun: true, json: true });
  const files = (JSON.parse(dry.stdout) as { files: Array<{ path: string; action: string }> }).files;
  expect(files).toContainEqual({ path: README, action: 'create' });
  expect(runInit({ cwd: root, dryRun: true }).stdout).toContain(`Would create ${README}`);
  runInit({ cwd: root });
  write(root, flat('search'));
  expect(runInit({ cwd: root, dryRun: true }).stdout).toContain(`Would update ${README}`);
  expect(read(root, README)).not.toBe(renderReadme(root));
});

test('init leaves a README that ivk did not write', () => {
  const root = folder();
  write(root, { [README]: '# Our notes\nKept by hand.\n' });
  const r = runInit({ cwd: root });
  expect(r.exitCode).toBe(0);
  expect(read(root, README)).toBe('# Our notes\nKept by hand.\n');
  expect(r.stdout).toContain(`${README} was not written by ivk, so it was left as it is`);
});

test('init names the merge=union line when .gitattributes lacks it', () => {
  const root = folder();
  expect(runInit({ cwd: root }).stdout).toContain('    ivk/README.md merge=union');
  const other = folder();
  write(other, { '.gitattributes': 'ivk/** text eol=lf\nivk/README.md merge=union\n' });
  expect(runInit({ cwd: other }).stdout).not.toContain('merge=union');
});

test('the instructions block tells agents to read ivk/README.md', () => {
  const block = instructionsBlock();
  expect(block).toContain('Read `ivk/README.md` before working on a change');
  const root = folder();
  runInit({ cwd: root });
  expect(read(root, 'AGENTS.md')).toContain('Read `ivk/README.md` before working on a change');
});
