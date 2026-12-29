// The change review-check (#542): the workflows that set the required status "review" run only
// the base branch's script, hold one write right, and are documented with the owner's one step.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { parse } from 'yaml';
import { inZone, zonesIn } from '../../src/guard/zones.js';
import { REPO } from '../helpers/build.js';

const WORKFLOW = '.github/workflows/review.yml';
const EVENT_WORKFLOW = '.github/workflows/review-event.yml';
const SCRIPT = 'scripts/review-check.mjs';
const text = (path: string) => readFileSync(join(REPO, path), 'utf8');

interface Step {
  uses?: string;
  run?: string;
  with?: Record<string, unknown>;
  env?: Record<string, unknown>;
}
interface Job {
  'timeout-minutes'?: number;
  permissions?: unknown;
  steps: Step[];
}
interface Workflow {
  name: string;
  on: Record<string, { types?: string[]; workflows?: string[] } | null>;
  permissions: unknown;
  concurrency?: { group: string; 'cancel-in-progress': boolean };
  jobs: Record<string, Job>;
}
const workflow = () => parse(text(WORKFLOW)) as Workflow;
const eventWorkflow = () => parse(text(EVENT_WORKFLOW)) as Workflow;
const onlyJob = (w: Workflow) => {
  const jobs = Object.values(w.jobs);
  expect(jobs).toHaveLength(1);
  return jobs[0];
};

test('the review check runs on pushes, reviews, comments and labels', () => {
  const on = workflow().on;
  // GitHub Actions has no event for a comment on a commit (change review-trigger, #813): a named
  // reviewer's verdict there is read at the pull request's next event, a label change included.
  expect(Object.keys(on).sort()).toEqual(['issue_comment', 'pull_request_target', 'workflow_run']);
  expect(on.pull_request_target!.types).toEqual(expect.arrayContaining(['opened', 'reopened', 'synchronize', 'edited', 'labeled', 'unlabeled']));
  expect(on.issue_comment!.types).toEqual(expect.arrayContaining(['created', 'edited', 'deleted']));
  // A review starts the review event workflow; its end starts the check from the base branch.
  const events = eventWorkflow();
  expect(on.workflow_run!.workflows).toEqual([events.name]);
  expect(on.workflow_run!.types).toEqual(['completed']);
  expect(Object.keys(events.on)).toEqual(['pull_request_review']);
  expect(events.on.pull_request_review!.types).toEqual(expect.arrayContaining(['submitted', 'edited', 'dismissed']));
  // Runs for one pull request wait for each other, so the last event's run writes last.
  expect(workflow().concurrency?.['cancel-in-progress']).toBe(false);
  expect(workflow().concurrency?.group).toContain('github.event.pull_request.number');
  expect(workflow().concurrency?.group).toContain('github.event.issue.number');
  expect(workflow().concurrency?.group).not.toContain('commit_id');
});

test('the review check runs only base branch code with one write right', () => {
  const w = workflow();
  // No event that takes the workflow from the pull request.
  for (const event of ['pull_request', 'pull_request_review', 'pull_request_review_comment', 'push', 'workflow_dispatch']) {
    expect(Object.keys(w.on)).not.toContain(event);
  }
  expect(w.permissions).toEqual({ contents: 'read', 'pull-requests': 'read', statuses: 'write' });
  const job = onlyJob(w);
  expect(job.permissions).toBeUndefined();
  const checkouts = job.steps.filter((s) => s.uses?.startsWith('actions/checkout'));
  expect(checkouts).toHaveLength(1);
  const checkout = checkouts[0].with ?? {};
  // The base branch's copy (the default ref of these events), only the script, no credential kept.
  expect(checkout.ref).toBeUndefined();
  expect(checkout.repository).toBeUndefined();
  expect(checkout['persist-credentials']).toBe(false);
  expect(String(checkout['sparse-checkout']).trim()).toBe(SCRIPT);
  expect(JSON.stringify(w)).not.toMatch(/head\.sha|head_sha|head\.ref|secrets\./);
  const runs = job.steps.flatMap((s) => (s.run === undefined ? [] : [s.run.trim()]));
  expect(runs).toEqual([`node ${SCRIPT}`]);
  const env = job.steps.find((s) => s.run !== undefined)!.env ?? {};
  expect(env.GITHUB_TOKEN).toBe('${{ github.token }}');
  // The script reads only the event and the API, never a file of the pull request.
  const script = text(SCRIPT);
  expect(script).not.toMatch(/child_process|from '\.\.\/(dist|src)\//);
});

test('the review event workflow holds no right', () => {
  const w = eventWorkflow();
  expect(w.permissions).toEqual({});
  const job = onlyJob(w);
  expect(job.permissions ?? {}).toEqual({});
  expect(JSON.stringify(w)).not.toContain('secrets.');
  for (const step of job.steps) {
    expect(step.uses).toBeUndefined();
    expect(step.run?.trim()).toMatch(/^echo /);
    // The review's own text is never put into the shell.
    expect(step.run).not.toContain('${{');
  }
});

test('the review check installs nothing and stops within two minutes', () => {
  const job = onlyJob(workflow());
  expect(job['timeout-minutes']).toBeLessThanOrEqual(2);
  const all = JSON.stringify(job.steps);
  expect(all).not.toMatch(/\bnpm\b|\bnpx\b|yarn|pnpm|cache/);
  expect(job.steps.filter((s) => s.run !== undefined)).toHaveLength(1);
  expect(onlyJob(eventWorkflow())['timeout-minutes']).toBeLessThanOrEqual(1);
});

test("the review check's files are a zone", () => {
  const { patterns, issues } = zonesIn(REPO);
  expect(issues).toEqual([]);
  for (const path of [WORKFLOW, EVENT_WORKFLOW, SCRIPT]) expect(inZone(patterns, path), path).toBeDefined();
  expect(patterns).toContain(SCRIPT);
});

test("the documentation names the owner's one step", () => {
  const ci = text('docs/ci.md');
  const section = ci.slice(ci.indexOf('## The review check'));
  expect(section.startsWith('## The review check')).toBe(true);
  const flat = section.replace(/\s+/g, ' ');
  expect(flat).toContain('`Verdict: approved`');
  expect(flat).toContain('`Verdict: changes requested`');
  expect(flat).toContain('add `review` as a required status check in the `Main` ruleset');
  expect(flat).toContain('stops an accidental merge, not a deliberate one');
  expect(flat).toContain('`owner-step/`');
  expect(text('README.md')).toContain('docs/ci.md#the-review-check');
  expect(text('CLAUDE.md').replace(/\s+/g, ' ')).toContain('`review` check');
});

test('the CLI and its dependencies are untouched by the review check', () => {
  const pkg = JSON.parse(text('package.json')) as { files: string[]; dependencies: Record<string, string> };
  expect(Object.keys(pkg.dependencies).sort()).toEqual(['commander', 'yaml']);
  expect(pkg.files.some((f) => f === 'scripts' || f.startsWith('scripts/'))).toBe(false);
  const walk = (dir: string): string[] =>
    readdirSync(join(REPO, dir)).flatMap((name) => {
      const path = `${dir}/${name}`;
      return statSync(join(REPO, path)).isDirectory() ? walk(path) : [path];
    });
  for (const dir of ['src', 'adapters', 'bin'].filter((d) => existsSync(join(REPO, d)))) {
    for (const path of walk(dir)) expect(text(path), path).not.toMatch(/review-check|review\.yml|review-event/);
  }
});

test('a review written as the instructions say passes the check', async () => {
  const { decide } = await import('../../scripts/review-check.mjs');
  const rules = text('CLAUDE.md');
  const example = rules.match(/```text\n\s*(\*\*Verdict: approved\.\*\*[^\n]*)\n/)?.[1];
  expect(example).toBeDefined();
  const sha = example!.match(/\b[0-9a-f]{40}\b/)![0];
  const at = (body: string) =>
    decide({
      pr: { head: { sha, ref: 'feature/x' }, labels: [] },
      items: [{ kind: 'review', login: 'reviewer', at: '2026-12-16T12:00:00Z', body, commit_id: sha, state: 'COMMENTED' }],
      writers: new Set(['reviewer']),
    }).state;
  expect(at(example!)).toBe('success');
  // The form with the commit first, which the instructions show as an approval too, passes.
  const later = rules.match(/`(Re-review at [^`]*\*\*Verdict: approved\.\*\*)`/)?.[1];
  expect(later).toBeDefined();
  expect(at(later!)).toBe('success');
});

// The change review-verdict-line (#596).
test('the documentation reads a verdict at the start or after the commit reference', async () => {
  const { decide } = await import('../../scripts/review-check.mjs');
  const ci = text('docs/ci.md');
  const rules = text('CLAUDE.md');
  const sections = {
    'docs/ci.md': ci.slice(ci.indexOf('## The review check'), ci.indexOf('## The archive job')),
    'CLAUDE.md': rules.slice(rules.indexOf('**Writing a review verdict**')).split('\n## ')[0],
  };
  const example = 'Re-review at 1c67f66f. **Verdict: approved.**';
  for (const [path, section] of Object.entries(sections)) {
    const flat = section.replace(/\s+/g, ' ');
    expect(flat, path).toContain('straight after a commit reference');
    expect(flat, path).not.toContain('anywhere in the first line');
    expect(flat, path).toContain(`\`${example}\` is an approval`);
    expect(flat, path).toMatch(/[Ss]tart the first line with the verdict/);
    expect(flat, path).not.toContain('is not read as a verdict');
    expect(flat, path).not.toContain('is no verdict at all');
  }
  const sha = 'd'.repeat(40);
  const state = decide({
    pr: { head: { sha, ref: 'feature/x' }, labels: [] },
    items: [{ kind: 'review', login: 'reviewer', at: '2026-12-19T12:00:00Z', body: example, commit_id: sha, state: 'COMMENTED' }],
    writers: new Set(['reviewer']),
  }).state;
  expect(state).toBe('success');
});

// The change changes-requested-hyphen (#690).
test('the documentation reads changes requested joined by hyphens or dashes', async () => {
  const { decide } = await import('../../scripts/review-check.mjs');
  const ci = text('docs/ci.md');
  const rules = text('CLAUDE.md');
  const sections = {
    'docs/ci.md': ci.slice(ci.indexOf('## The review check'), ci.indexOf('## The archive job')),
    'CLAUDE.md': rules.slice(rules.indexOf('**Writing a review verdict**')).split('\n## ')[0],
  };
  const example = '`Verdict: changes-requested`';
  for (const [path, section] of Object.entries(sections)) {
    const flat = section.replace(/\s+/g, ' ');
    expect(flat, path).toContain('joined by hyphens or dashes');
    expect(flat, path).toContain(`${example} is a request for changes`);
    expect(flat, path).toContain("an approval's first line never mentions a request for changes in any form");
  }
  const sha = 'd'.repeat(40);
  const items = [
    { kind: 'review', login: 'reviewer', at: '2026-12-19T12:00:00Z', body: '**Verdict: approved.**', commit_id: sha, state: 'COMMENTED' },
    { kind: 'review', login: 'reviewer', at: '2026-12-19T12:01:00Z', body: example, commit_id: sha, state: 'COMMENTED' },
  ];
  expect(decide({ pr: { head: { sha, ref: 'feature/x' }, labels: [] }, items, writers: new Set(['reviewer']) }).state).toBe('failure');
});

// The change verdict-carries-merge (#709).
test('no other workflow reads the review check', () => {
  const dir = '.github/workflows';
  const others = readdirSync(join(REPO, dir)).filter((name) => /\.ya?ml$/.test(name) && ![WORKFLOW, EVENT_WORKFLOW].includes(`${dir}/${name}`));
  expect(others.length).toBeGreaterThan(0);
  for (const name of others) {
    const source = text(`${dir}/${name}`);
    // No step runs the check's script, names its status, or reads a carry.
    expect(source, name).not.toMatch(/review-check|carried|\bcarry\b/i);
    const parsed = parse(source) as Workflow;
    for (const job of Object.values(parsed.jobs ?? {})) {
      for (const step of job.steps ?? []) {
        const all = JSON.stringify(step);
        expect(all, name).not.toMatch(/statuses|context\W+review\b|'review'|"review"/);
      }
      expect(JSON.stringify(job), name).not.toMatch(/needs\W+(?:decide|review)\b/);
    }
  }
  // The review workflow runs only the check's script and gives nothing on to another job.
  const own = workflow();
  expect(Object.keys(own.jobs)).toEqual(['decide']);
  expect(JSON.stringify(own)).not.toMatch(/outputs|upload-artifact|GITHUB_OUTPUT/);
});

test('the documentation says when a verdict carries', () => {
  const ci = text('docs/ci.md');
  const rules = text('CLAUDE.md');
  const pages = {
    'docs/ci.md': ci.slice(ci.indexOf('## The review check'), ci.indexOf('## The archive job')),
    'README.md': text('README.md'),
    'CLAUDE.md': rules.slice(rules.indexOf('## Commits and pull requests')),
  };
  for (const [path, page] of Object.entries(pages)) {
    const flat = page.replace(/\s+/g, ' ');
    expect(flat, path).toContain('carries over a clean merge of `main` and nothing else');
    expect(flat, path).toContain('a rebase never carries');
    expect(flat, path).toContain('a merge of `main` pushed with a fix needs a new verdict');
    expect(flat, path).toContain('CI, not a reviewer, judged the code with `main`');
  }
  // The CI page gives the whole rule.
  const flat = pages['docs/ci.md'].replace(/\s+/g, ' ');
  for (const phrase of ['no file changed on both sides', 'zone', 'more than 20 commits', 'not carried:', 'carried to']) expect(flat).toContain(phrase);
  // The agents' rules no longer say that every push needs a new review.
  expect(pages['CLAUDE.md'].replace(/\s+/g, ' ')).not.toContain('A push after an approval, including a rebase, needs a new review;');
});

// The change reviewer-verdict (#783).
test('the review check takes the reviewers from a repository variable', () => {
  const w = workflow();
  const job = onlyJob(w);
  const env = job.steps.find((s) => s.run !== undefined)!.env ?? {};
  expect(env).toEqual({ GITHUB_TOKEN: '${{ github.token }}', IVK_REVIEWERS: '${{ vars.IVK_REVIEWERS }}' });
  // The variable is the one source of names: no other variable, input or file names a reviewer.
  const source = text(WORKFLOW);
  expect(source.match(/\bvars\./g)).toHaveLength(1);
  expect(source).not.toMatch(/inputs\.|github\.event\.[a-z_.]*reviewer/i);
  const script = text(SCRIPT);
  expect(script).toContain('process.env.IVK_REVIEWERS');
  expect(script).not.toMatch(/readFileSync\([^)]*(config|reviewer)/i);
  // The rights stay as they were.
  expect(w.permissions).toEqual({ contents: 'read', 'pull-requests': 'read', statuses: 'write' });
});

const reviewSection = () => {
  const ci = text('docs/ci.md');
  return ci.slice(ci.indexOf('## The review check'), ci.indexOf('## The archive job')).replace(/\s+/g, ' ');
};

test('the documentation names what the factory provides for a reviewer', () => {
  const flat = reviewSection();
  for (const phrase of [
    'a GitHub identity of its own',
    'whose credential no worker holds',
    'the repository variable `IVK_REVIEWERS`',
    'a comment on the head commit',
    'locked',
    'nothing in this repository provides',
    'adds the marker label',
    'opened the pull request',
    'author or committer',
  ]) {
    expect(flat, phrase).toContain(phrase);
  }
});

test('the documentation says what a passing review check proves', () => {
  const ci = text('docs/ci.md');
  const pages = {
    'docs/ci.md': reviewSection(),
    'README.md': text('README.md').replace(/\s+/g, ' '),
    'CLAUDE.md': text('CLAUDE.md').replace(/\s+/g, ' '),
    [SCRIPT]: text(SCRIPT).replace(/\s+/g, ' '),
    [WORKFLOW]: text(WORKFLOW).replace(/\s+/g, ' '),
  };
  for (const [path, page] of Object.entries(pages)) {
    expect(page, path).not.toMatch(/verdicts? (?:here )?(?:is |are )?posted from the owner's (?:own )?account/i);
    expect(page, path).not.toMatch(/Reviews are posted from the owner's account/);
  }
  expect(ci).toBeTruthy();
  const flat = pages['docs/ci.md'];
  for (const phrase of [
    'an account with write access or by a named reviewer that did not write the pull request',
    'only as far as the factory keeps',
    'merging, the `owner-step` label and every owner step stay the owner',
  ]) {
    expect(flat, phrase).toContain(phrase);
  }
  for (const path of ['README.md', 'CLAUDE.md']) expect(pages[path], path).toContain('named reviewer');
});

// The change review-trigger (#813).
test('the documentation says when a verdict on a commit counts', () => {
  const flat = reviewSection();
  for (const phrase of [
    'GitHub has no workflow event for a comment on a commit',
    "the pull request's next push, label change, comment or review",
    'a marker label',
    'never `owner-step`',
    'the label grants nothing',
  ]) {
    expect(flat, phrase).toContain(phrase);
  }
  for (const [path, page] of Object.entries({ 'docs/ci.md': flat, 'CLAUDE.md': text('CLAUDE.md'), 'README.md': text('README.md') })) {
    expect(page, path).not.toContain('commit_comment');
  }
  const rules = text('CLAUDE.md').replace(/\s+/g, ' ');
  expect(rules).toContain('adds a marker label to the pull request');
});
