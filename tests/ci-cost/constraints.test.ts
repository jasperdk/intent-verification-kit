// ci-cost: what the change leaves alone.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { parse } from 'yaml';
import { REPO } from '../helpers/build.js';

const read = (path: string) => readFileSync(join(REPO, path), 'utf8');

interface Job {
  'runs-on'?: unknown;
  strategy?: { matrix?: Record<string, unknown> };
  steps?: Array<{ run?: string; name?: string }>;
}

test('ci-cost: every job runs on the standard runner and the suite is not split over jobs', () => {
  const folder = join(REPO, '.github/workflows');
  let jobs = 0;
  for (const file of readdirSync(folder).filter((f) => /\.ya?ml$/.test(f))) {
    const workflow = parse(readFileSync(join(folder, file), 'utf8')) as { jobs: Record<string, Job> };
    for (const [name, job] of Object.entries(workflow.jobs)) {
      jobs++;
      expect(job['runs-on'], `${file}: ${name}`).toBe('ubuntu-latest');
    }
  }
  expect(jobs).toBeGreaterThan(0);
  // One job of CI runs the suite, in one step, with no matrix and no shard.
  const ci = parse(read('.github/workflows/ci.yml')) as { jobs: Record<string, Job> };
  const suite = Object.entries(ci.jobs).filter(([, job]) => (job.steps ?? []).some((s) => /^npm test\b/.test(s.run ?? '')));
  expect(suite.map(([name]) => name)).toEqual(['verify']);
  expect(ci.jobs.verify.strategy).toBeUndefined();
  expect(ci.jobs.verify.steps!.filter((s) => /^npm test\b/.test(s.run ?? ''))).toHaveLength(1);
  expect(read('.github/workflows/ci.yml')).not.toMatch(/--shard/);
});

test('ci-cost: the suite is every test file and no run is made narrower', () => {
  // What `npm test` runs: every test file under tests/, with nothing left out.
  const config = read('vitest.config.ts');
  expect(config).toContain("include: ['tests/**/*.test.ts']");
  expect(config).not.toMatch(/\bexclude\s*:/);
  expect(JSON.parse(read('package.json')).scripts.test).toBe('vitest run');
  // What CI's test step runs: the suite without the invariant tests, which the verify step runs, as before.
  const ci = parse(read('.github/workflows/ci.yml')) as { jobs: Record<string, Job> };
  const step = ci.jobs.verify.steps!.find((s) => /^npm test\b/.test(s.run ?? ''))!;
  expect(step.name).toBe('npm test, without the invariant tests');
  expect(step.run).toBe("npm test -- --exclude 'tests/invariants/**' $IVK_CI_TESTS");
});

test('ci-cost: no dependency is added', () => {
  const pkg = JSON.parse(read('package.json')) as { dependencies: Record<string, string>; devDependencies: Record<string, string>; optionalDependencies?: unknown; peerDependencies?: unknown };
  expect(Object.keys(pkg.dependencies).sort()).toEqual(['commander', 'yaml']);
  expect(Object.keys(pkg.devDependencies).sort()).toEqual(['@types/node', 'ajv', 'fast-check', 'typescript', 'vitest']);
  expect(pkg.optionalDependencies).toBeUndefined();
  expect(pkg.peerDependencies).toBeUndefined();
});
