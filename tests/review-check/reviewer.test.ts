// The change reviewer-verdict (#783): a named reviewer's verdict counts without write access,
// also as a comment on a commit of the pull request, never on a pull request it opened or has a
// commit in. Every scenario runs the check's script through run() against a fake GitHub.
import { expect, test } from 'vitest';
import * as present from '../../scripts/review-check.mjs';
import * as before from './readers/reviewer-before.mjs';
import { Graph, github, type Options, type PullRequest, REPO } from './fake-github.js';

const REVIEWER = 'proofworks-reviewer[bot]';
const FILES = { 'README.md': 'readme', 'docs/x.md': 'docs', 'src/a.ts': 'a', 'ivk/config.yaml': 'version: 1\nforce_high:\n  - "src/guard/**"\n' };

const s8 = (sha: string) => sha.slice(0, 8);
let clock = 0;
const at = () => new Date(Date.UTC(2026, 11, 26, 12, 0, clock++)).toISOString();
const review = (login: string, body: string, sha: string) => ({ user: { login }, body, commit_id: sha, state: 'COMMENTED', submitted_at: at(), html_url: 'https://example.test/r' });
const comment = (login: string, body: string) => ({ user: { login }, body, created_at: at(), html_url: 'https://example.test/c' });
const onCommit = (login: string, body: string, sha: string) => ({ user: { login }, body, commit_id: sha, created_at: at(), html_url: 'https://example.test/cc' });
const APPROVED = '**Verdict: approved.**';
const CHANGES = 'Verdict: changes requested';

/** A base commit on main, the pull request's commit R, and main moved on to D. */
function scene(salt = '') {
  const g = new Graph(salt);
  const base = g.branch('main', g.root(FILES));
  const r = g.child(base, { 'src/a.ts': 'a, reviewed' });
  const d = g.branch('main', g.child(base, { 'docs/x.md': 'docs, newer' }));
  return { g, base, r, d };
}

interface Case {
  g: Graph;
  head: string;
  reviews?: unknown[];
  comments?: unknown[];
  options?: Options;
  pr?: Partial<PullRequest>;
  /** The variable's text; null leaves it out, as a run without the variable. */
  reviewers?: string | null;
  reader?: { run: (input: Record<string, unknown>) => Promise<unknown> };
}

async function decide({ g, head, reviews = [], comments = [], options = {}, pr = {}, reviewers = REVIEWER, reader = present }: Case) {
  const fake = github(g, { head, ...pr }, reviews, comments, options);
  const log: string[] = [];
  const input: Record<string, unknown> = { eventName: 'pull_request_target', event: { pull_request: { number: 7 } }, repo: REPO, api: fake.api, log: (l: string) => log.push(l) };
  if (reviewers !== null) input.reviewers = reviewers;
  await reader.run(input);
  expect(fake.statuses).toHaveLength(1);
  expect(fake.statuses[0].sha).toBe(head);
  return { ...fake.statuses[0].body, log, calls: fake.calls };
}

test("a named reviewer's approval at the head passes", async () => {
  const { g, r } = scene();
  const got = await decide({ g, head: r, reviews: [review(REVIEWER, APPROVED, r)] });
  expect(got.state).toBe('success');
  // The same text from a login nobody named counts for nothing.
  expect((await decide({ g, head: r, reviews: [review('someone-else', APPROVED, r)] })).state).toBe('failure');
});

test("a named reviewer's request for changes after an approval fails", async () => {
  const { g, r } = scene();
  const got = await decide({ g, head: r, reviews: [review('owner', APPROVED, r)], comments: [comment(REVIEWER, `${CHANGES} at ${r}`)] });
  expect(got.state).toBe('failure');
  expect(got.description).toContain('changes requested');
});

test("a named reviewer's approval carries over a clean merge of main", async () => {
  const { g, r, d } = scene();
  const head = g.merge([r, d]);
  const got = await decide({ g, head, reviews: [review(REVIEWER, APPROVED, r)] });
  expect(got.state).toBe('success');
  expect(got.description).toContain(`approved at ${s8(r)}, carried to ${s8(head)}`);
});

test('a named reviewer is found in any case', async () => {
  const { g, r } = scene();
  const got = await decide({ g, head: r, reviews: [review(REVIEWER, APPROVED, r)], reviewers: 'Proofworks-Reviewer[BOT]' });
  expect(got.state).toBe('success');
});

test('a value that does not read names nobody', async () => {
  expect(present.reviewersOf(REVIEWER)).toEqual({ names: [REVIEWER], problem: null });
  expect(present.reviewersOf('')).toEqual({ names: [], problem: null });
  expect(present.reviewersOf('  \n ')).toEqual({ names: [], problem: null });
  const { g, r } = scene();
  for (const value of [`${REVIEWER};other`, 'https://github.com/reviewer', '-reviewer', 'reviewer-', 're--viewer', `${REVIEWER}, [bot]`, '@reviewer', 'reviewer[app]']) {
    const read = present.reviewersOf(value);
    expect(read.names, value).toEqual([]);
    expect(read.problem, value).toEqual(expect.any(String));
    const got = await decide({ g, head: r, reviews: [review(REVIEWER, APPROVED, r)], reviewers: `${value} ${REVIEWER}` });
    expect(got.state, value).toBe('failure');
  }
});

test('the names are separated by commas or white space', () => {
  expect(present.reviewersOf(`alice, ${REVIEWER}  bob`).names).toEqual(['alice', REVIEWER, 'bob']);
  expect(present.reviewersOf('Alice,\tBOB,\n').names).toEqual(['alice', 'bob']);
});

test('with no reviewer named every decision and call is as before', async () => {
  const { g, r, d } = scene('same');
  const merged = g.merge([r, d]);
  const own = g.child(r, { 'src/a.ts': 'a, after' });
  const cases: Omit<Case, 'reviewers' | 'reader'>[] = [
    { g, head: r },
    { g, head: r, reviews: [review('owner', APPROVED, r)] },
    { g, head: r, reviews: [review(REVIEWER, APPROVED, r)] },
    { g, head: r, reviews: [review('owner', APPROVED, r)], comments: [comment('owner', `${CHANGES} ${r}`)] },
    { g, head: r, reviews: [review('owner', APPROVED, r)], comments: [comment(REVIEWER, `${CHANGES} ${r}`)] },
    { g, head: merged, reviews: [review('owner', APPROVED, r)] },
    { g, head: own, reviews: [review('owner', APPROVED, r)] },
    { g, head: r, options: { commitComments: { [r]: [onCommit(REVIEWER, APPROVED, r), onCommit('owner', APPROVED, r)] } } },
    { g, head: r, pr: { user: REVIEWER }, reviews: [review('owner', APPROVED, r)] },
    { g, head: r, pr: { labels: ['owner-step'], ref: 'owner-step/approve-x' } },
  ];
  for (const [i, c] of cases.entries()) {
    const then = await decide({ ...c, reviewers: null, reader: before as Case['reader'] });
    for (const reviewers of [null, '', ' \n ']) {
      const now = await decide({ ...c, reviewers });
      expect({ state: now.state, description: now.description, calls: now.calls }, `case ${i}`).toEqual({ state: then.state, description: then.description, calls: then.calls });
    }
  }
});

test("a named reviewer's comment on the head commit approves it", async () => {
  const { g, r } = scene();
  const got = await decide({ g, head: r, options: { commitComments: { [r]: [onCommit(REVIEWER, APPROVED, r)] } } });
  expect(got.state).toBe('success');
  expect(got.description).toBe(`approved at ${s8(r)} by reviewer ${REVIEWER}`);
});

test('a commit comment by anyone but a named reviewer counts for nothing', async () => {
  const { g, r } = scene();
  const others = await decide({ g, head: r, options: { commitComments: { [r]: [onCommit('owner', APPROVED, r), onCommit('someone-else', APPROVED, r)] } } });
  expect(others.state).toBe('failure');
  // The named reviewer's own comment there does count.
  const mine = await decide({ g, head: r, options: { commitComments: { [r]: [onCommit('owner', APPROVED, r), onCommit(REVIEWER, APPROVED, r)] } } });
  expect(mine.state).toBe('success');
});

test('a commit comment whose text names another commit names none', async () => {
  const { g, r, d } = scene();
  const other = await decide({ g, head: r, options: { commitComments: { [r]: [onCommit(REVIEWER, `${APPROVED} Reviewed commit ${d}.`, r)] } } });
  expect(other.state).toBe('failure');
  expect(other.description).toContain('no commit');
  const same = await decide({ g, head: r, options: { commitComments: { [r]: [onCommit(REVIEWER, `${APPROVED} Reviewed commit ${r}.`, r)] } } });
  expect(same.state).toBe('success');
});

test('a commit comment on an older commit is no approval at the head', async () => {
  const { g, r } = scene();
  const head = g.child(r, { 'src/a.ts': 'a, changed after the review' });
  const got = await decide({ g, head, options: { commitComments: { [r]: [onCommit(REVIEWER, APPROVED, r)] } } });
  expect(got.state).toBe('failure');
  expect(got.description).toContain(`latest verdict is approved at ${s8(r)}`);
});

test("a commit comment's approval carries over a clean merge of main", async () => {
  const { g, r, d } = scene();
  const head = g.merge([r, d]);
  const got = await decide({ g, head, options: { commitComments: { [r]: [onCommit(REVIEWER, APPROVED, r)] } } });
  expect(got.state).toBe('success');
  expect(got.description).toContain(`approved at ${s8(r)}, carried to ${s8(head)}`);
});

test('a commit comment asking for changes after the approval fails', async () => {
  const { g, r } = scene();
  const approval = review(REVIEWER, APPROVED, r);
  expect((await decide({ g, head: r, reviews: [approval] })).state).toBe('success');
  const got = await decide({ g, head: r, reviews: [approval], options: { commitComments: { [r]: [onCommit(REVIEWER, CHANGES, r)] } } });
  expect(got.state).toBe('failure');
  expect(got.description).toContain('changes requested');
});

test("a named reviewer's verdict on a pull request it opened counts for nothing", async () => {
  const { g, r } = scene();
  const items = { reviews: [review(REVIEWER, APPROVED, r)], options: { commitComments: { [r]: [onCommit(REVIEWER, APPROVED, r)] } } };
  expect((await decide({ g, head: r, ...items, pr: { user: 'proofworks-worker[bot]' } })).state).toBe('success');
  expect((await decide({ g, head: r, ...items, pr: { user: REVIEWER } })).state).toBe('failure');
  expect((await decide({ g, head: r, ...items, pr: { user: 'Proofworks-Reviewer[bot]' } })).state).toBe('failure');
});

test("a named reviewer's verdict on a pull request it has a commit in counts for nothing", async () => {
  const { g, r } = scene();
  const head = g.child(r, { 'docs/x.md': 'docs, fixed' });
  const at = (logins: Options['logins']) => ({
    g,
    head,
    reviews: [review(REVIEWER, APPROVED, head)],
    options: { logins, commitComments: { [head]: [onCommit(REVIEWER, APPROVED, head)] } },
  });
  expect((await decide(at({ [r]: { author: 'proofworks-worker[bot]', committer: 'web-flow' } }))).state).toBe('success');
  expect((await decide(at({ [r]: { author: REVIEWER, committer: 'proofworks-worker[bot]' } }))).state).toBe('failure');
  expect((await decide(at({ [r]: { author: 'proofworks-worker[bot]', committer: REVIEWER } }))).state).toBe('failure');
  // Only the commit comment, as on a locked conversation.
  const onlyComment = { ...at({ [head]: { author: REVIEWER } }), reviews: [] };
  expect((await decide(onlyComment)).state).toBe('failure');
});

test('a named reviewer counts for nothing when the commits cannot all be read', async () => {
  const { g, r } = scene();
  const head = g.child(r, { 'docs/x.md': 'docs, fixed' });
  const items = { reviews: [review(REVIEWER, APPROVED, head)] };
  expect((await decide({ g, head, ...items })).state).toBe('success');
  const failed = await decide({ g, head, ...items, options: { fail: (path) => path.includes('/pulls/7/commits') } });
  expect(failed.state).toBe('failure');
  const short = await decide({ g, head, ...items, options: { listed: 1 } });
  expect(short.state).toBe('failure');
});

test('an account with write access counts as before beside a named reviewer', async () => {
  const { g, r } = scene();
  const got = await decide({ g, head: r, pr: { user: 'owner' }, reviews: [review('owner', APPROVED, r)], options: { logins: { [r]: { author: 'owner', committer: 'owner' } } } });
  expect(got.state).toBe('success');
  expect(got.description).toBe(`approved at ${s8(r)}`);
});

test('the description names the reviewer whose verdict decided', async () => {
  const { g, r, d } = scene();
  const atHead = await decide({ g, head: r, reviews: [review(REVIEWER, APPROVED, r)] });
  expect(atHead.description).toBe(`approved at ${s8(r)} by reviewer ${REVIEWER}`);
  const head = g.merge([r, d]);
  const carried = await decide({ g, head, reviews: [review(REVIEWER, APPROVED, r)] });
  expect(carried.description).toBe(`approved at ${s8(r)}, carried to ${s8(head)} over 1 merge of main by reviewer ${REVIEWER}`);
  const changes = await decide({ g, head: r, reviews: [review(REVIEWER, CHANGES, r)] });
  expect(changes.state).toBe('failure');
  expect(changes.description).toBe(`no approval at ${s8(r)}: latest verdict is changes requested at ${s8(r)} by reviewer ${REVIEWER}`);
  // A first line that asks for changes without a verdict phrase, after the owner's approval.
  const objection = await decide({ g, head: r, reviews: [review('owner', APPROVED, r)], options: { commitComments: { [r]: [onCommit(REVIEWER, 'The changes requested in round 1 still stand.', r)] } } });
  expect(objection.description).toBe(`no approval at ${s8(r)}: changes requested after the approval by reviewer ${REVIEWER}`);
});

test('the log says how each login counted', async () => {
  const { g, r } = scene();
  const head = g.child(r, { 'docs/x.md': 'docs, fixed' });
  const got = await decide({
    g,
    head,
    reviewers: `${REVIEWER}, other-reviewer[bot]`,
    reviews: [review('owner', APPROVED, head), review(REVIEWER, APPROVED, head)],
    comments: [comment('other-reviewer[bot]', APPROVED), comment('someone-else', APPROVED)],
    options: { logins: { [r]: { author: 'other-reviewer[bot]' } } },
  });
  const log = got.log.join('\n');
  expect(log).toContain(`#7: named reviewers: ${REVIEWER}, other-reviewer[bot]`);
  expect(log).toContain('#7: owner: counted: write access');
  expect(log).toContain(`#7: ${REVIEWER}: counted: named reviewer`);
  expect(log).toContain(`#7: other-reviewer[bot]: not counted: named reviewer that wrote commit ${s8(r)}`);
  expect(log).toContain('#7: someone-else: not counted: no write access and not a named reviewer');

  const opened = await decide({ g, head, pr: { user: REVIEWER }, reviews: [review(REVIEWER, APPROVED, head)] });
  expect(opened.log.join('\n')).toContain(`#7: ${REVIEWER}: not counted: named reviewer that opened the pull request`);
  const unread = await decide({ g, head, reviews: [review(REVIEWER, APPROVED, head)], options: { listed: 0 } });
  expect(unread.log.join('\n')).toContain(`#7: ${REVIEWER}: not counted: named reviewer; the commits of the pull request could not all be read`);
  const bad = await decide({ g, head, reviewers: 'a;b', reviews: [review(REVIEWER, APPROVED, head)] });
  expect(bad.log.join('\n')).toMatch(/#7: named reviewers: none \(.*does not read as a login\)/);
  const none = await decide({ g, head, reviewers: '', reviews: [] });
  expect(none.log.join('\n')).not.toContain('named reviewers');
});

// The change review-trigger (#813): GitHub has no workflow event for a comment on a commit, so the
// reviewer causes an event the workflow has, a label change.
test("a label change picks up a named reviewer's commit comment", async () => {
  const { g, r } = scene();
  const labelled = async (commitComments: Options['commitComments']) => {
    const fake = github(g, { head: r, labels: ['review-posted'] }, [], [], { commitComments });
    await present.run({ eventName: 'pull_request_target', event: { action: 'labeled', label: { name: 'review-posted' }, pull_request: { number: 7 } }, repo: REPO, api: fake.api, reviewers: REVIEWER });
    expect(fake.statuses.map((s) => s.sha)).toEqual([r]);
    return fake.statuses[0].body;
  };
  expect((await labelled({ [r]: [onCommit(REVIEWER, APPROVED, r)] })).state).toBe('success');
  // The label itself counts for nothing.
  expect((await labelled({})).state).toBe('failure');
});
