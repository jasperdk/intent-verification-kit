// The change review-check (#542): which pull request an event decides, and where the status lands.
import { expect, test } from 'vitest';
import { run } from '../../scripts/review-check.mjs';

const REPO = 'owner/repo';
const HEAD = 'c'.repeat(40);
const OLD = 'd'.repeat(40);

interface Pull {
  number: number;
  head: { sha: string; ref: string };
  labels: { name: string }[];
}

/** A fake GitHub: answers the calls the script makes and records the statuses it sets. */
function github(pulls: Pull[], reviews: Record<number, unknown[]> = {}, comments: Record<number, unknown[]> = {}, ofCommit: Record<string, { number: number; state: string }[]> = {}) {
  const statuses: { sha: string; body: Record<string, string> }[] = [];
  const calls: string[] = [];
  const page = (path: string, all: unknown[]) => (new URL(path, 'https://x').searchParams.get('page') ?? '1') === '1' ? all : [];
  const api = async (method: string, path: string, body?: Record<string, string>) => {
    calls.push(`${method} ${path}`);
    const prefix = `/repos/${REPO}`;
    if (!path.startsWith(prefix)) throw new Error(`unexpected ${path}`);
    const rest = path.slice(prefix.length);
    let m: RegExpMatchArray | null;
    if (method === 'POST' && (m = rest.match(/^\/statuses\/([0-9a-f]{40})$/))) {
      statuses.push({ sha: m[1], body: body! });
      return {};
    }
    if ((m = rest.match(/^\/pulls\/(\d+)$/))) return pulls.find((p) => p.number === Number(m![1]));
    if ((m = rest.match(/^\/pulls\/(\d+)\/reviews\?/))) return page(rest, reviews[Number(m[1])] ?? []);
    if ((m = rest.match(/^\/issues\/(\d+)\/comments\?/))) return page(rest, comments[Number(m[1])] ?? []);
    if (rest.startsWith('/pulls?')) return page(rest, pulls.filter((p) => (p as { state?: string }).state !== 'closed'));
    if ((m = rest.match(/^\/commits\/([0-9a-f]{40})\/pulls$/))) return ofCommit[m[1]] ?? [];
    if ((m = rest.match(/^\/collaborators\/([^/]+)\/permission$/))) return { permission: m[1] === 'owner' ? 'admin' : 'read' };
    throw new Error(`unexpected ${method} ${path}`);
  };
  return { api, statuses, calls };
}

const approval = (sha: string) => ({ user: { login: 'owner' }, body: '**Verdict: approved.**', commit_id: sha, state: 'COMMENTED', submitted_at: '2026-12-16T12:00:00Z', html_url: 'https://example.test/r/1' });

test('the status is set on the head the API gives now', async () => {
  const fake = github([{ number: 7, head: { sha: HEAD, ref: 'feature/x' }, labels: [] }], { 7: [approval(OLD)] });
  // The event still names the older head; the pull request has moved on.
  const event = { pull_request: { number: 7, head: { sha: OLD } } };
  await run({ eventName: 'pull_request_target', event, repo: REPO, api: fake.api });
  expect(fake.statuses).toHaveLength(1);
  expect(fake.statuses[0].sha).toBe(HEAD);
  expect(fake.statuses[0].body).toMatchObject({ context: 'review', state: 'failure' });

  const later = github([{ number: 7, head: { sha: HEAD, ref: 'feature/x' }, labels: [] }], { 7: [approval(HEAD)] });
  await run({ eventName: 'issue_comment', event: { issue: { number: 7, pull_request: {} } }, repo: REPO, api: later.api });
  expect(later.statuses).toEqual([{ sha: HEAD, body: expect.objectContaining({ context: 'review', state: 'success' }) }]);
});

test('a review event of a fork finds its pull request by head', async () => {
  const fake = github(
    [
      { number: 7, head: { sha: OLD, ref: 'feature/x' }, labels: [] },
      { number: 9, head: { sha: HEAD, ref: 'fork-branch' }, labels: [] },
    ],
    { 9: [approval(HEAD)] },
  );
  const event = { workflow_run: { pull_requests: [], head_sha: HEAD } };
  await run({ eventName: 'workflow_run', event, repo: REPO, api: fake.api });
  expect(fake.statuses).toEqual([{ sha: HEAD, body: expect.objectContaining({ context: 'review', state: 'success' }) }]);

  // A same-repository pull request is named by the event itself.
  const named = github([{ number: 7, head: { sha: HEAD, ref: 'feature/x' }, labels: [] }], { 7: [approval(HEAD)] });
  await run({ eventName: 'workflow_run', event: { workflow_run: { pull_requests: [{ number: 7 }], head_sha: HEAD } }, repo: REPO, api: named.api });
  expect(named.statuses.map((s) => s.sha)).toEqual([HEAD]);
  expect(named.calls.some((c) => c.includes('/pulls?'))).toBe(false);
});

test('a comment on an issue decides nothing', async () => {
  const fake = github([]);
  await run({ eventName: 'issue_comment', event: { issue: { number: 3 } }, repo: REPO, api: fake.api });
  expect(fake.statuses).toEqual([]);
  expect(fake.calls).toEqual([]);
});

test('a pull request that cannot be read sets an error and fails', async () => {
  const statuses: string[] = [];
  const api = async (method: string, path: string) => {
    if (method === 'POST') {
      statuses.push(path);
      return {};
    }
    if (path.endsWith('/pulls/7')) return { number: 7, head: { sha: HEAD, ref: 'x' }, labels: [] };
    throw new Error('HTTP 502');
  };
  await expect(run({ eventName: 'pull_request_target', event: { pull_request: { number: 7 } }, repo: REPO, api })).rejects.toThrow('HTTP 502');
  expect(statuses).toEqual([`/repos/${REPO}/statuses/${HEAD}`]);
});

// Named by the canonical spec of review-check until the change review-trigger is archived, which
// drops this scenario: GitHub Actions has no commit_comment event, but the script still decides
// one, and the archive job checks every canonical check on main before it archives.
test('a comment on a commit decides the open pull requests that hold it', async () => {
  const FORK = 'e'.repeat(40);
  const pulls = [
    { number: 7, state: 'open', head: { sha: HEAD, ref: 'feature/x' }, labels: [] },
    { number: 8, state: 'closed', head: { sha: OLD, ref: 'feature/old' }, labels: [] },
    { number: 9, state: 'open', head: { sha: FORK, ref: 'fork-branch' }, labels: [] },
  ];
  const ofCommit = { [HEAD]: [{ number: 7, state: 'open' }], [OLD]: [{ number: 8, state: 'closed' }] };
  const decided = async (sha: string) => {
    const fake = github(pulls, { 7: [approval(HEAD)], 9: [approval(FORK)] }, {}, ofCommit);
    await run({ eventName: 'commit_comment', event: { comment: { commit_id: sha } }, repo: REPO, api: fake.api });
    return fake.statuses.map((s) => s.sha);
  };
  // The open pull request GitHub gives for the commit.
  expect(await decided(HEAD)).toEqual([HEAD]);
  // A commit only a closed pull request holds decides nothing.
  expect(await decided(OLD)).toEqual([]);
  // A fork's head, which GitHub gives no pull request for, is found among the open ones.
  expect(await decided(FORK)).toEqual([FORK]);
});
