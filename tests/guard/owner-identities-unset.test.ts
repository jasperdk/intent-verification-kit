// owner-identities: without owners named, nothing changes. GitHub is a stand-in that fails
// and notes every question, so a question asked shows.
import { chmodSync, existsSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { parse } from 'yaml';
import { runGuard } from '../../src/commands/guard.js';
import { installHooks, WORKFLOW } from '../../src/hooks/installed.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, project } from '../helpers/project.js';
import { commit, PREFIX, repository } from '../untrusted/fixture.js';

vi.setConfig({ testTimeout: 60_000 });

test('owner-identities: without owners the label counts as today', () => {
  const root = repository(flow2Files('demo'), undefined, { hooks: false });
  approveIntentAs(root, 'demo');
  commit(root, 'approve');
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-no-gh-')));
  const asked = join(dir, 'asked');
  writeFileSync(join(dir, 'gh'), `#!/bin/sh\necho "$@" >> '${asked}'\nexit 1\n`);
  chmodSync(join(dir, 'gh'), 0o755);
  const run = (label: string) => {
    const r = runGuard({
      cwd: root,
      base: 'main',
      env: { ...process.env, PATH: `${dir}:${process.env.PATH}`, GITHUB_ACTIONS: '', GUARD_ALLOW_OWNER_STEP: label, GITHUB_REPOSITORY: 'owner/project' },
    });
    return { exitCode: r.exitCode, out: r.stdout };
  };
  const plain = run('0');
  expect(plain.exitCode, plain.out).toBe(1);
  expect(plain.out).toMatch(/error: .*approvals changed/);
  const owner = run('1');
  expect(owner.exitCode, owner.out).toBe(0);
  expect(owner.out).toMatch(/notice: .*approvals changed/);
  expect(existsSync(asked)).toBe(false);
});

test("owner-identities: without owners the workflow is today's", () => {
  const root = project();
  installHooks(root, { command: PREFIX });
  const text = readFileSync(join(root, WORKFLOW), 'utf8');
  expect((parse(text) as { permissions: unknown }).permissions).toEqual({ contents: 'read' });
  expect(text).not.toContain('github.token');
  expect(text).not.toContain('GH_TOKEN');
});
