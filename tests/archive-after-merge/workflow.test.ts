// The change archive-after-merge (#533): the job that pushes to the default branch runs no
// code of the merged pull request.
import { cpSync, mkdtempSync, readFileSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { parse } from 'yaml';
import { guard } from '../../src/guard/guard.js';
import { project, write } from '../helpers/project.js';
import { REPO } from './fixture.js';

const WORKFLOW = '.github/workflows/archive.yml';
const SCRIPT = 'scripts/archive-job.mjs';
const text = (path: string) => readFileSync(join(REPO, path), 'utf8');

interface Step {
  uses?: string;
  run?: string;
  with?: Record<string, unknown>;
  env?: Record<string, unknown>;
}
interface Job {
  needs?: string | string[];
  permissions?: Record<string, string>;
  steps: Step[];
}

test('the job that pushes runs only the tool from before the merge', () => {
  const workflow = parse(text(WORKFLOW)) as { on: { push: { branches: string[] } }; permissions: Record<string, string>; concurrency: { group: string; 'cancel-in-progress': boolean }; jobs: Record<string, Job> };
  expect(workflow.on.push.branches).toEqual(['main']);
  expect(workflow.permissions).toEqual({ contents: 'read' });
  expect(workflow.concurrency).toEqual({ group: 'archive', 'cancel-in-progress': false });

  const { archive, ...rest } = workflow.jobs;
  // The jobs that push of the follows (archive-follows-main) are tested in tests/archive/workflow.test.ts.
  const others = Object.fromEntries(Object.entries(rest).filter(([name]) => !/^archive_\d+$/.test(name)));
  // The jobs that run the merged code hold no credential: no secret, read-only.
  for (const [name, job] of Object.entries(others)) {
    expect(JSON.stringify(job), name).not.toContain('secrets.');
    // No job here may write; a job that makes the archive commits may also read pull requests (ai-approver).
    const readOnly = /^prepare(_\d+)?$/.test(name) ? [{ contents: 'read' }, { contents: 'read', 'pull-requests': 'read' }] : [{ contents: 'read' }];
    expect(readOnly, name).toContainEqual(job.permissions ?? { contents: 'read' });
  }
  expect(JSON.stringify(others.results)).toContain('npm test');
  expect(JSON.stringify(others.results)).toContain('IVK_TEST_RESULTS');

  // The job with the push credential reads the reports and starts no program of the checkout
  // but the job script: no npm, no build, no test.
  expect([archive.needs].flat()).toContain('results');
  const runs = archive.steps.flatMap((step) => (step.run === undefined ? [] : [step.run]));
  for (const run of runs) expect(run).not.toMatch(/\bnpm\b|\bnpx\b|bin\/ivk\.js|vitest/);
  const job = runs.filter((run) => run.includes('node '));
  expect(job).toHaveLength(1);
  expect(job[0]).toContain(`node ${SCRIPT}`);
  expect(job[0]).toContain('--tools "$RUNNER_TEMP/');
  const checkout = archive.steps.find((step) => step.uses?.startsWith('actions/checkout'));
  expect(checkout?.with).toMatchObject({ 'ssh-key': '${{ secrets.ARCHIVE_DEPLOY_KEY }}', 'fetch-depth': 0 });
  // The commit the reports are of, never main's tip at the time of the push (review of #560): the
  // attempt's tip, which results tested too (archive-follows-main); the push goes to main.
  expect(checkout?.with?.ref).toBe('${{ matrix.tip }}');
  const resultsCheckout = others.results.steps.find((step) => step.uses?.startsWith('actions/checkout'));
  expect(resultsCheckout?.with?.ref).toBe('${{ matrix.tip }}');
  expect((archive as { strategy?: { matrix?: { tip?: unknown } } }).strategy?.matrix?.tip).toEqual(['${{ needs.queued.outputs.tip }}']);
  expect((others.results as { strategy?: { matrix?: { tip?: unknown } } }).strategy?.matrix?.tip).toEqual(['${{ needs.queued.outputs.tip }}']);
  expect(job[0]).toContain('--branch main');
  // Without the secret the job fails at once, and says what the owner sets up.
  const first = archive.steps[0];
  expect(first.run).toContain('ARCHIVE_DEPLOY_KEY');
  expect(first.run).toContain('docs/ci.md');
  expect(first.run).toContain('exit 1');

  // The script finds the pins with git and builds each tool in a folder of its own, from the commit before the queuing merge.
  const script = text(SCRIPT);
  expect(script).not.toMatch(/from '\.\.\/(dist|src)\//);
  expect(script).toContain("'--first-parent'");
  expect(script).toContain('not a merge commit');

  // A pull request that changes or removes the workflow or the script fails the guard.
  for (const path of [WORKFLOW, SCRIPT]) {
    const base = project({ [path]: text(path) });
    const changed = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-head-')));
    cpSync(base, changed, { recursive: true });
    write(changed, { [path]: `${text(path)}\n# changed\n` });
    expect(guard({ base, head: changed }).violations.join('\n'), path).toContain(path);
    const removed = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-head-')));
    cpSync(base, removed, { recursive: true, filter: (from) => !from.endsWith(path.split('/').pop()!) });
    expect(guard({ base, head: removed }).violations.join('\n'), path).toContain(path);
  }
});
