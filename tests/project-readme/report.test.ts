// project-readme (#497): validate warns about a README that is not current; status names ivk init after a format change.
import { expect, test } from 'vitest';
import { runStatus } from '../../src/commands/status.js';
import { runValidate } from '../../src/commands/validate.js';
import { flow2Files, project, write } from '../helpers/project.js';
import { flat } from '../contexts/fixture.js';
import { README, inFormat, writeCurrent } from './fixture.js';

const warned = (root: string) => {
  const r = runValidate({ cwd: root });
  expect(r.exitCode, r.stdout).toBe(0);
  return r.stdout.split('\n').filter((line) => line.includes('readme-') || line.includes(README));
};

test('validate warns about a stale, a missing and an older-format README and names ivk init', async () => {
  const root = project(flat('search'));
  const missing = warned(root);
  expect(missing.join('\n')).toMatch(/ivk\/README\.md warning readme-missing /);
  expect(missing.join('\n')).toContain('ivk init');

  await writeCurrent(root);
  write(root, flat('orders'));
  const stale = warned(root);
  expect(stale.join('\n')).toMatch(/ivk\/README\.md warning readme-stale /);
  expect(stale.join('\n')).toContain('ivk init');

  write(root, { [README]: inFormat(0) });
  const old = warned(root);
  expect(old.join('\n')).toMatch(/ivk\/README\.md warning readme-format-old /);
  expect(old.join('\n')).toContain('ivk init');
});

test('validate reports nothing about a current README', async () => {
  const root = project(flat('search'));
  await writeCurrent(root);
  expect(warned(root)).toEqual([]);
});

test('status tells the agent to run init when the README has an older format', async () => {
  const root = project({ ...flat('search'), ...flow2Files('c1') });
  write(root, { [README]: inFormat(0) });
  expect(runStatus({ cwd: root, change: 'c1' }).stdout).toContain(
    'README: format 0, this version writes 1. Run ivk init and commit ivk/README.md in this pull request, ' +
      'unless this pull request changes the README format itself.',
  );
  await writeCurrent(root);
  expect(runStatus({ cwd: root, change: 'c1' }).stdout).not.toContain('README:');
});
