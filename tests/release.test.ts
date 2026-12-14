import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { parse } from 'yaml';
import { REPO } from './helpers/build.js';

interface Step {
  id?: string;
  name?: string;
  uses?: string;
  run?: string;
  if?: string;
  env?: Record<string, string>;
}
interface Job {
  if?: string;
  needs?: string;
  permissions?: Record<string, string>;
  steps: Step[];
}

const read = (path: string) => readFileSync(join(REPO, path), 'utf8');
const flat = (text: string) => text.replace(/\s+/g, ' ');
const workflow = () => parse(read('.github/workflows/ci.yml')) as { permissions: Record<string, string>; jobs: Record<string, Job> };
const { version } = JSON.parse(read('package.json')) as { version: string };

function run(command: string, args: string[], cwd = REPO) {
  const r = spawnSync(command, args, { cwd, encoding: 'utf8' });
  return { status: r.status, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
}

test('the release job runs on main only, after verify, and alone may write', () => {
  const { permissions, jobs } = workflow();
  const release = jobs.release!;
  expect(release.if).toBe("github.event_name == 'push' && github.ref == 'refs/heads/main'");
  expect(release.needs).toBe('verify');
  expect(permissions).toEqual({ contents: 'read' });
  expect(release.permissions).toEqual({ contents: 'write' });
  for (const [name, job] of Object.entries(jobs)) if (name !== 'release') expect(job.permissions, name).toBeUndefined();
});

test('a version that has its tag is not released again', () => {
  const steps = workflow().jobs.release!.steps;
  const at = steps.findIndex((s) => s.id === 'version');
  expect(at).toBeGreaterThan(-1);
  const check = steps[at]!.run!;
  expect(check).toContain(`node -p "require('./package.json').version"`);
  expect(check).toContain('git ls-remote --exit-code --tags origin "refs/tags/v$version"');
  expect(check).toContain('echo "released=true" >> "$GITHUB_OUTPUT"');
  // Every step after the check that does something is skipped for a released version.
  const after = steps.slice(at + 1);
  expect(after.length).toBeGreaterThan(0);
  for (const step of after) expect(step.if, step.run ?? step.uses).toBe("steps.version.outputs.released != 'true'");
});

test('the release holds the checked package, the page and their checksums', () => {
  const runs = workflow().jobs.release!.steps.map((s) => s.run ?? '');
  const check = runs.findIndex((r) => r === 'node scripts/prepublish.mjs');
  const assets = runs.findIndex((r) => r === 'node scripts/release-assets.mjs "$RUNNER_TEMP/release"');
  const create = runs.findIndex((r) => r.includes('gh release create'));
  expect(check).toBeGreaterThan(-1);
  expect(assets).toBeGreaterThan(check);
  expect(create).toBeGreaterThan(assets);
  const command = flat(runs[create]!);
  expect(command).toContain('gh release create "v$VERSION" "$RUNNER_TEMP"/release/*');
  expect(command).toContain('--target "$GITHUB_SHA"');
  expect(command).toContain('--generate-notes');
  expect(command).toContain('docs/release-notes.md');
  // Nothing is published to npm and nothing is deployed.
  expect(runs.join('\n')).not.toMatch(/npm publish|wrangler/);
});

test('release-assets writes the package, the committed page and SHA256SUMS', () => {
  const out = mkdtempSync(join(tmpdir(), 'ivk-release-assets-'));
  try {
    const made = run('node', ['scripts/release-assets.mjs', out]);
    expect(made.stderr).toBe('');
    expect(made.status).toBe(0);
    const cli = `ivk-${version}.tgz`;
    const site = `ivk-site-${version}.tar.gz`;
    expect(readdirSync(out).sort()).toEqual(['SHA256SUMS', cli, site].sort());
    expect(made.stdout.trim().split('\n')).toEqual([cli, site, 'SHA256SUMS']);

    const list = (file: string) => run('tar', ['-tzf', join(out, file)]).stdout.trim().split('\n').sort();
    expect(list(cli)).toEqual(expect.arrayContaining(['package/package.json', 'package/bin/ivk.js', 'package/dist/cli.js']));
    // The page as committed, at the top of the archive: no file that is only on this disk.
    const committed = run('git', ['ls-files'], join(REPO, 'site/public')).stdout.trim().split('\n').sort();
    expect(committed).toContain('index.html');
    expect(list(site)).toEqual(committed);

    const sha = (file: string) => createHash('sha256').update(readFileSync(join(out, file))).digest('hex');
    expect(readFileSync(join(out, 'SHA256SUMS'), 'utf8')).toBe(`${sha(cli)}  ${cli}\n${sha(site)}  ${site}\n`);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test('release-assets refuses without a folder', () => {
  const r = run('node', ['scripts/release-assets.mjs']);
  expect(r.status).toBe(2);
  expect(r.stderr).toContain('Usage: node scripts/release-assets.mjs <folder>');
});

test('the documents say when a release is made and what it holds', () => {
  const ci = flat(read('docs/ci.md'));
  expect(ci).toContain('## The release');
  expect(ci).toContain('`ivk-<version>.tgz`');
  expect(ci).toContain('`ivk-site-<version>.tar.gz`');
  expect(ci).toContain('`SHA256SUMS`');
  expect(flat(read('docs/development.md'))).toContain('[The release](ci.md#the-release)');
});
