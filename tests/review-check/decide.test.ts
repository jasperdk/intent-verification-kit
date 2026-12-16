// The change review-check (#542): which review verdict decides the required status "review".
import { expect, test } from 'vitest';
import { decide } from '../../scripts/review-check.mjs';

const HEAD = 'a'.repeat(40);
const OLD = 'b'.repeat(40);
const OWNER = 'owner';

interface Item {
  kind: 'review' | 'comment';
  login: string;
  at: string;
  body: string;
  commit_id?: string;
  state?: string;
  url?: string;
}

const pr = (over: { labels?: string[]; ref?: string } = {}) => ({
  number: 7,
  head: { sha: HEAD, ref: over.ref ?? 'feature/x' },
  labels: (over.labels ?? []).map((name) => ({ name })),
});
let clock = 0;
const at = () => new Date(Date.UTC(2026, 11, 16, 12, 0, clock++)).toISOString();
const review = (body: string, commit = HEAD, login = OWNER): Item => ({ kind: 'review', login, at: at(), body, commit_id: commit, state: 'COMMENTED', url: `https://example.test/r/${clock}` });
const comment = (body: string, login = OWNER): Item => ({ kind: 'comment', login, at: at(), body, url: `https://example.test/c/${clock}` });
const run = (items: Item[], over: { labels?: string[]; ref?: string; writers?: string[] } = {}) =>
  decide({ pr: pr(over), items, writers: new Set(over.writers ?? [OWNER]) });

test('an approval at the head passes', () => {
  const result = run([review('**Verdict: changes requested.**\n\nReviewed commit x.', OLD), review(`**Verdict: approved** (no required changes) at \`${HEAD}\`.`)]);
  expect(result.state).toBe('success');
  expect(result.description).toContain(HEAD.slice(0, 8));
});

test('an approval at another commit fails and names both', () => {
  const result = run([review('**Verdict: approved.**', OLD)]);
  expect(result.state).toBe('failure');
  expect(result.description).toContain(HEAD.slice(0, 8));
  expect(result.description).toContain(OLD.slice(0, 8));
  expect(result.description).toContain('approved');
  expect(result.description.length).toBeLessThanOrEqual(140);
  expect(result.target_url).toMatch(/^https:\/\/example\.test\/r\//);
});

test('no verdict fails', () => {
  const result = run([review(''), comment('Looks fine to me'), review('Some inline notes')]);
  expect(result.state).toBe('failure');
  expect(result.description).toBe(`no review verdict yet for ${HEAD.slice(0, 8)}`);
});

test('a later changes requested wins over an earlier approval', () => {
  const result = run([review('Verdict: approved'), review('Verdict: changes requested\n\nOne finding.')]);
  expect(result.state).toBe('failure');
  expect(result.description).toContain('changes requested');
});

test('a comment names its commit by a full hash', () => {
  expect(run([comment(`**Verdict: approved**\n\nReviewed commit \`${HEAD}\`.`)]).state).toBe('success');
  expect(run([comment(`**Verdict: approved**\n\nReviewed commit \`${HEAD.slice(0, 8)}\`.`)]).state).toBe('failure');
  // A full hash on a later line counts, and only the first one does.
  expect(run([comment(`Verdict: approved\n\nat ${HEAD}, after ${OLD}`)]).state).toBe('success');
  expect(run([comment(`Verdict: approved\n\nafter ${OLD}, now ${HEAD}`)]).state).toBe('failure');
});

test('a verdict that names another commit than its review names none', () => {
  const result = run([review(`**Verdict: approved** at \`${OLD}\`.`, HEAD)]);
  expect(result.state).toBe('failure');
  // As the latest verdict it also hides an earlier approval at the head.
  expect(run([review('Verdict: approved'), review(`Verdict: approved at ${OLD}`, HEAD)]).state).toBe('failure');
});

test('a changes requested in another form after the approval fails', () => {
  const approved = review('**Verdict: approved.**');
  expect(run([approved, review(`Review of ${HEAD} (base 0f328f05): **changes requested** (one finding, inline).`)]).state).toBe('failure');
  expect(run([approved, comment('Changes requested: please rename the job.')]).state).toBe('failure');
  // Before the approval, or at another commit, it does not count.
  expect(run([review('Review of the head: changes requested'), review('Verdict: approved')]).state).toBe('success');
  expect(run([review('Verdict: approved'), review('Review: changes requested', OLD)]).state).toBe('success');
});

test('a verdict without write access is ignored', () => {
  expect(run([review('Verdict: approved', HEAD, 'reader')], { writers: [OWNER] }).state).toBe('failure');
  expect(run([review('Verdict: approved', HEAD, 'unknown')], { writers: [] }).state).toBe('failure');
});

test('a changes requested without write access blocks nothing', () => {
  const result = run([review('Verdict: approved'), comment('Verdict: changes requested', 'stranger')]);
  expect(result.state).toBe('success');
});

test('an owner step pull request passes without a verdict', () => {
  const result = run([], { labels: ['owner-step'], ref: 'owner-step/approve-x' });
  expect(result.state).toBe('success');
  expect(result.description).toContain('owner step');
});

test('the label or the branch alone does not pass', () => {
  expect(run([], { labels: ['owner-step'], ref: 'feature/x' }).state).toBe('failure');
  expect(run([], { labels: [], ref: 'owner-step/approve-x' }).state).toBe('failure');
});

test('dismissed and pending reviews are no verdicts', () => {
  const dismissed = { ...review('Verdict: approved'), state: 'DISMISSED' };
  const pending = { ...review('Verdict: approved'), state: 'PENDING' };
  expect(run([dismissed]).state).toBe('failure');
  expect(run([pending]).state).toBe('failure');
});
