import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { loadChange } from '../src/change/load.js';
import { runNew } from '../src/commands/new.js';
import { repoFile } from './helpers/docs.js';
import { project } from './helpers/project.js';
import { advanceMain, repo, type Repo } from './helpers/remote.js';

// new-default-risk: `ivk new` without --risk writes the class from default_risk on the default
// branch, as the checkout's git has it, and the checkout's only where there is no default branch.

const CONFIG = 'ivk/config.yaml';
const NOW = new Date('2026-12-26T10:00:00Z');
const withDefault = (risk: string) => `version: 1\ndefault_risk: ${risk}\n`;
const create = (root: string, id: string, risk?: string) => runNew({ cwd: root, id, risk, now: NOW });
const written = (root: string, id: string) => readFileSync(join(root, 'ivk/changes', id, 'change.yaml'), 'utf8');

/** A clone on a branch of its own whose config names another `default_risk` than the default branch's. */
function branchWith(r: Repo, risk: string): void {
  r.git(r.clone, 'checkout', '-q', '-B', 'work');
  writeFileSync(join(r.root, CONFIG), withDefault(risk));
}

test('new-default-risk: new writes the class of the default branch', () => {
  const r = repo({ [CONFIG]: withDefault('standard') });

  // A checkout that raises default_risk, and one that lowers it: the default branch's is written.
  for (const [id, mine] of [['raised', 'high'], ['lowered', 'low']] as const) {
    branchWith(r, mine);
    expect(create(r.root, id).exitCode).toBe(0);
    expect(written(r.root, id)).toContain('risk: "standard"');
    expect(loadChange(r.root, id).risk).toBe('standard');
  }

  // The same in a committed config, and where the project is a folder of the repository.
  r.git(r.clone, 'commit', '-qam', 'my own default');
  expect(create(r.root, 'committed').exitCode).toBe(0);
  expect(written(r.root, 'committed')).toContain('risk: "standard"');

  const nested = repo({ [CONFIG]: withDefault('high') }, { folder: 'tools/kit' });
  branchWith(nested, 'low');
  expect(create(nested.root, 'nested').exitCode).toBe(0);
  expect(written(nested.root, 'nested')).toContain('risk: "high"');
});

test('new-default-risk: the class is still written into change.yaml', () => {
  const r = repo({ [CONFIG]: withDefault('high') });
  branchWith(r, 'standard');
  expect(create(r.root, 'c1').exitCode).toBe(0);
  // Declared, so the owner reads it when approving, and a later default moves nothing.
  expect(written(r.root, 'c1')).toMatch(/^risk: "high"$/m);
  expect(loadChange(r.root, 'c1').riskDeclared).not.toBe(false);
});

test('new-default-risk: --risk is written as typed', () => {
  const r = repo({ [CONFIG]: withDefault('standard') });
  branchWith(r, 'high');
  for (const risk of ['low', 'standard', 'high']) {
    expect(create(r.root, `typed-${risk}`, risk).exitCode).toBe(0);
    expect(written(r.root, `typed-${risk}`)).toContain(`risk: "${risk}"`);
  }
});

test('new-default-risk: without a default branch the checkout decides', () => {
  // No git repository at all, and a repository without a remote.
  const plain = project({}, withDefault('low'));
  expect(create(plain, 'c1').exitCode).toBe(0);
  expect(written(plain, 'c1')).toContain('risk: "low"');

  const local = repo({ [CONFIG]: withDefault('standard') }, { remote: false });
  writeFileSync(join(local.root, CONFIG), withDefault('high'));
  expect(create(local.root, 'c1').exitCode).toBe(0);
  expect(written(local.root, 'c1')).toContain('risk: "high"');
});

test('new-default-risk: the default branch is read as the checkout has it', () => {
  const r = repo({ [CONFIG]: withDefault('standard') });
  advanceMain(r, { [CONFIG]: withDefault('high') });
  branchWith(r, 'low');

  // Nothing is fetched: the copy this checkout holds still says standard.
  expect(create(r.root, 'stale').exitCode).toBe(0);
  expect(written(r.root, 'stale')).toContain('risk: "standard"');

  r.git(r.clone, 'fetch', '-q', 'origin');
  expect(create(r.root, 'fetched').exitCode).toBe(0);
  expect(written(r.root, 'fetched')).toContain('risk: "high"');
});

test('new-default-risk: a default branch that names no class reads standard', () => {
  // The key left out of the default branch's config.
  const omitted = repo({ [CONFIG]: 'version: 1\n' });
  branchWith(omitted, 'high');
  expect(create(omitted.root, 'c1').exitCode).toBe(0);
  expect(written(omitted.root, 'c1')).toContain('risk: "standard"');

  // No config on the default branch at all: the checkout's own is one the branch added.
  const r = repo({});
  r.git(r.clone, 'rm', '-q', CONFIG);
  r.git(r.clone, 'commit', '-qm', 'no config');
  r.git(r.clone, 'push', '-q', 'origin', 'main');
  branchWith(r, 'high');
  expect(create(r.root, 'c1').exitCode).toBe(0);
  expect(written(r.root, 'c1')).toContain('risk: "standard"');
});

test('new-default-risk: an unreadable class on the default branch refuses', () => {
  const r = repo({ [CONFIG]: withDefault('urgent') });
  branchWith(r, 'high');

  const refused = create(r.root, 'c1');
  expect(refused.exitCode).toBe(2);
  expect(refused.stderr).toContain('default_risk');
  expect(refused.stderr).toContain('default branch');
  expect(refused.stderr).toContain('--risk');
  expect(existsSync(join(r.root, 'ivk/changes/c1'))).toBe(false);

  // A class given by hand needs no default.
  expect(create(r.root, 'c1', 'high').exitCode).toBe(0);
  expect(written(r.root, 'c1')).toContain('risk: "high"');

  // A config on the default branch that is no YAML, or no mapping, does not read either.
  for (const [id, broken] of [['no-yaml', 'version: 1\ndefault_risk: [high\n'], ['no-mapping', '- default_risk: high\n']] as const) {
    const b = repo({ [CONFIG]: broken });
    branchWith(b, 'high');
    const out = create(b.root, id);
    expect(out.exitCode).toBe(2);
    expect(out.stderr).toContain('default branch');
    expect(out.stderr).toContain('--risk');
    expect(existsSync(join(b.root, 'ivk/changes', id))).toBe(false);
  }
});

test('new-default-risk: the page says which default_risk', () => {
  const page = repoFile('docs/commands/new.md').replace(/\s+/g, ' ');
  expect(page).toMatch(/`default_risk` on the default branch/);
  expect(page).toMatch(/as the checkout's git has it/);
  expect(page).toMatch(/where there is no default branch/);
  const formats = repoFile('docs/file-formats.md').replace(/\s+/g, ' ');
  expect(formats).toMatch(/`ivk new`[^|]*default branch/);
});
