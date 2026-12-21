// A frozen copy of scripts/review-check.mjs as main had it before the change verdict-carries-merge
// (main at 8ac0384c), for tests/review-check/carry.test.ts: without a merge of main since the latest
// verdict, every decision is as it was.

// The required status "review" (change review-check, docs/ci.md#the-review-check).
//
// .github/workflows/review.yml runs this script from the base branch on a push, a label, a
// comment and (through the workflow "Review event") a review. It reads the pull request
// through GitHub's API, never a file of it, and sets the commit status "review" on the head:
// success only when the latest review verdict from an account with write access says approved
// and names the head commit. It needs Node and nothing else.
//
// The limit: verdicts are posted from the owner's own account, whose token agents also use.
// The status stops an accidental merge, not a deliberate one.

import { pathToFileURL } from 'node:url';

export const CONTEXT = 'review';
const WRITE = new Set(['admin', 'maintain', 'write']);
const FULL_HASH = /\b[0-9a-f]{40}\b/;
const OWNER_STEP_LABEL = 'owner-step';
const OWNER_STEP_BRANCH = 'owner-step/';

/** The first non-empty line of a text, as written. */
const rawFirstLine = (body) =>
  String(body ?? '')
    .split(/\r?\n/)
    .find((l) => l.trim() !== '') ?? '';

/** The first non-empty line of a text, without markdown emphasis or code marks. */
function firstLine(body) {
  return rawFirstLine(body).replace(/[*_`]/g, '').trim();
}

/** Whether a code span of the first line holds a verdict phrase: a verdict in code never counts. */
const verdictInCode = (line) => [...line.matchAll(/(`+)([\s\S]*?)\1/g)].some((m) => /\bverdict:/i.test(m[2].replace(/[*_]/g, '')));

/** The columns of a line's indent, a tab to the next multiple of four. */
const indentOf = (line) => [...(line.match(/^[ \t]*/)?.[0] ?? '')].reduce((col, ch) => (ch === '\t' ? col + 4 - (col % 4) : col + 1), 0);

/**
 * Whether the approval phrase of a first line stands in code, read on the line as written: a
 * code span that holds `verdict:`, a backtick before the end of the phrase (a span that closes
 * on a later line, a fence's info string, a phrase split over two spans), a fence of tildes,
 * or an indent of four columns or more (an indented code block). A code span that holds only a
 * hash is no code here. Only an approval is read this way, so a request for changes stays one.
 */
function approvalInCode(body) {
  const line = rawFirstLine(body);
  if (line.includes('\r') || indentOf(line) >= 4 || /^ {0,3}~~~/.test(line) || verdictInCode(line)) return true;
  const plain = line.replace(/(`+)\s*([0-9a-f]{7,40})\s*\1/gi, '$2');
  const phrases = [...plain.matchAll(/\bverdict[*_`\s]*:[*_`\s]*approved\b/gi)];
  if (phrases.length !== 1) return true;
  const [phrase] = phrases;
  return plain.slice(0, phrase.index + phrase[0].length).includes('`');
}

const PHRASE = /\bverdict:\s*(approved|changes\s*requested)\b/gi;
/** A verdict phrase as the check read it before the wider spacing: a request for changes keeps that reading. */
const STRICT_PHRASE = /\bverdict:\s*(approved|changes\s+requested)\b/gi;

/**
 * The commit reference a verdict phrase may follow (change review-verdict-line): "Review of",
 * "Re-review of", "Re-review at" or "Reviewed commit", optionally "commit", a hash, optionally
 * one remark in parentheses, then optionally a full stop, colon or comma. Nothing else.
 */
const REFERENCE = /^(?:review of|re-review of|re-review at|reviewed commit)\s+(?:commit\s+)?[0-9a-f]{7,40}(?:\s*\([^()]*\))?\s*[.:,]?\s*$/i;

/**
 * Whether a first line says "changes requested": "change requested", "changes requested" or
 * "requesting changes" in any case and spacing, or a verdict phrase followed by "?".
 */
const saysChangesRequested = (line) =>
  /\bchanges?\s*requested\b|\brequesting\s*changes\b|\bverdict:\s*(?:approved|changes\s*requested)\s*\?/i.test(line);

/** The same as the check read it before the wider spacing: what may cancel a request for changes. */
const saidChangesRequested = (line) =>
  /\bchanges?\s+requested\b|\brequesting\s+changes\b|\bverdict:\s*(?:approved|changes\s+requested)\s*\?/i.test(line);

/**
 * "approved", "changes requested" or null: what a review's or comment's first line says
 * (change review-verdict-line). The line holds exactly one verdict phrase, at its start or
 * with only a commit reference before it, and does not otherwise say "changes requested".
 * Two phrases, an approval in code, words before the phrase that are no commit reference, or an approval beside
 * "changes requested" are no verdict. A line that starts with "Verdict: changes requested"
 * stays a request for changes whatever follows, as the check read it before, so reading
 * more lines never turns a request for changes into a pass.
 */
export function verdictOf(body) {
  const line = firstLine(body);
  if (/^verdict:\s*changes\s*requested\b/i.test(line)) return 'changes requested';
  const phrases = [...line.matchAll(PHRASE)];
  if (phrases.length === 0) return null;
  // Two phrases are no verdict, except that a phrase only the wider spacing reads never cancels
  // a request for changes: the check read such a line as a request before.
  const onlyRequests = phrases.every((p) => !/approved/i.test(p[1]));
  if (phrases.length > 1 && !(onlyRequests && [...line.matchAll(STRICT_PHRASE)].length <= 1)) return null;
  const [phrase] = phrases;
  const before = line.slice(0, phrase.index);
  if (before !== '' && !REFERENCE.test(before)) return null;
  const verdict = /approved/i.test(phrase[1]) ? 'approved' : 'changes requested';
  if (verdict === 'approved' ? saysChangesRequested(line) : saidChangesRequested(line.slice(0, phrase.index) + line.slice(phrase.index + phrase[0].length))) return null;
  if (verdict === 'approved' && approvalInCode(body)) return null;
  return verdict;
}

/** Whether a first line asks for changes, in any form the check names. */
const asksForChanges = (body) => saysChangesRequested(firstLine(body));

/**
 * The commit an item names: the first full hash of its text; for a review, the commit GitHub
 * recorded, and none when the text names another one.
 */
function commitOf(item) {
  const named = String(item.body ?? '').match(FULL_HASH)?.[0] ?? null;
  if (item.kind === 'review') return named === null || named === item.commit_id ? item.commit_id ?? null : null;
  return named;
}

const short = (sha) => (sha ? sha.slice(0, 8) : 'no commit');

/**
 * The status for a pull request.
 * pr: { head: { sha, ref }, labels: [{ name }] }
 * items: [{ kind: 'review' | 'comment', login, at, body, commit_id?, state?, url? }]
 * writers: the logins with write access.
 */
export function decide({ pr, items, writers }) {
  const head = pr.head.sha;
  const labels = (pr.labels ?? []).map((l) => l.name);
  if (labels.includes(OWNER_STEP_LABEL) && String(pr.head.ref ?? '').startsWith(OWNER_STEP_BRANCH)) {
    return { state: 'success', description: 'owner step: no review verdict needed' };
  }
  const counted = items
    .filter((i) => !(i.kind === 'review' && (i.state === 'DISMISSED' || i.state === 'PENDING')))
    .filter((i) => writers.has(i.login))
    .map((i) => ({ ...i, verdict: verdictOf(i.body), commit: commitOf(i) }))
    .sort((a, b) => String(a.at).localeCompare(String(b.at)));
  const verdicts = counted.filter((i) => i.verdict !== null);
  const latest = verdicts.at(-1);
  if (!latest) return { state: 'failure', description: `no review verdict yet for ${short(head)}` };
  if (latest.verdict !== 'approved' || latest.commit !== head) {
    return {
      state: 'failure',
      description: `no approval at ${short(head)}: latest verdict is ${latest.verdict} at ${short(latest.commit)}`,
      target_url: latest.url,
    };
  }
  const objection = counted.find((i) => i.at > latest.at && asksForChanges(i.body) && (i.commit === head || i.commit === null));
  if (objection) {
    return {
      state: 'failure',
      description: `no approval at ${short(head)}: changes requested after the approval`,
      target_url: objection.url,
    };
  }
  return { state: 'success', description: `approved at ${short(head)}`, target_url: latest.url };
}

/** Every page of a list. */
async function all(api, path) {
  const out = [];
  for (let page = 1; ; page++) {
    const sep = path.includes('?') ? '&' : '?';
    const got = await api('GET', `${path}${sep}per_page=100&page=${page}`);
    if (!Array.isArray(got) || got.length === 0) return out;
    out.push(...got);
    if (got.length < 100) return out;
  }
}

/** The pull request numbers an event asks to decide. */
async function numbers(eventName, event, repo, api) {
  if (eventName === 'pull_request_target') return [event.pull_request.number];
  if (eventName === 'issue_comment') return event.issue?.pull_request ? [event.issue.number] : [];
  if (eventName === 'workflow_run') {
    const listed = (event.workflow_run?.pull_requests ?? []).map((p) => p.number);
    if (listed.length > 0) return listed;
    const sha = event.workflow_run?.head_sha;
    if (!sha) return [];
    const open = await all(api, `/repos/${repo}/pulls?state=open`);
    return open.filter((p) => p.head?.sha === sha).map((p) => p.number);
  }
  return [];
}

/** Decides one pull request and sets its status. An error sets "error" and is thrown on. */
async function decideOne(number, repo, api, log) {
  const pr = await api('GET', `/repos/${repo}/pulls/${number}`);
  const status = (body) => api('POST', `/repos/${repo}/statuses/${pr.head.sha}`, { context: CONTEXT, ...body });
  try {
    const reviews = await all(api, `/repos/${repo}/pulls/${number}/reviews`);
    const comments = await all(api, `/repos/${repo}/issues/${number}/comments`);
    const items = [
      ...reviews.map((r) => ({ kind: 'review', login: r.user?.login, at: r.submitted_at, body: r.body, commit_id: r.commit_id, state: r.state, url: r.html_url })),
      ...comments.map((c) => ({ kind: 'comment', login: c.user?.login, at: c.created_at, body: c.body, url: c.html_url })),
    ];
    const writers = new Set();
    for (const login of new Set(items.map((i) => i.login).filter(Boolean))) {
      try {
        const answer = await api('GET', `/repos/${repo}/collaborators/${encodeURIComponent(login)}/permission`);
        if (WRITE.has(answer?.permission) || WRITE.has(answer?.role_name)) writers.add(login);
      } catch {
        // Not counted: a permission that cannot be read is no write access.
      }
    }
    const result = decide({ pr, items, writers });
    log(`#${number} at ${pr.head.sha}: ${result.state}: ${result.description}`);
    await status(result);
    return result;
  } catch (cause) {
    const reason = cause instanceof Error ? cause.message : String(cause);
    await status({ state: 'error', description: `could not decide: ${reason}`.slice(0, 140) }).catch(() => {});
    throw cause;
  }
}

/** Decides every pull request an event names. */
export async function run({ eventName, event, repo, api, log = () => {} }) {
  const results = [];
  for (const number of await numbers(eventName, event, repo, api)) results.push(await decideOne(number, repo, api, log));
  return results;
}

/** The GitHub REST API with the job's token. */
function githubApi(token, base = 'https://api.github.com') {
  return async (method, path, body) => {
    const response = await fetch(`${base}${path}`, {
      method,
      headers: {
        accept: 'application/vnd.github+json',
        authorization: `Bearer ${token}`,
        'x-github-api-version': '2022-11-28',
        ...(body ? { 'content-type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!response.ok) throw new Error(`${method} ${path}: HTTP ${response.status}`);
    return response.status === 204 ? null : response.json();
  };
}

async function main() {
  const { GITHUB_TOKEN, GITHUB_REPOSITORY, GITHUB_EVENT_NAME, GITHUB_EVENT_PATH, GITHUB_API_URL } = process.env;
  if (!GITHUB_TOKEN || !GITHUB_REPOSITORY || !GITHUB_EVENT_NAME || !GITHUB_EVENT_PATH) {
    console.error('review-check: run me in GitHub Actions (GITHUB_TOKEN, GITHUB_REPOSITORY, GITHUB_EVENT_NAME, GITHUB_EVENT_PATH)');
    process.exit(2);
  }
  const { readFileSync } = await import('node:fs');
  const event = JSON.parse(readFileSync(GITHUB_EVENT_PATH, 'utf8'));
  const results = await run({
    eventName: GITHUB_EVENT_NAME,
    event,
    repo: GITHUB_REPOSITORY,
    api: githubApi(GITHUB_TOKEN, GITHUB_API_URL),
    log: (line) => console.log(line),
  });
  if (results.length === 0) console.log('review-check: no pull request to decide for this event');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((cause) => {
    console.error(`review-check: ${cause instanceof Error ? cause.message : String(cause)}`);
    process.exit(1);
  });
}
