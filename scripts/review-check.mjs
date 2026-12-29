// The required status "review" (change review-check, docs/ci.md#the-review-check).
//
// .github/workflows/review.yml runs this script from the base branch on a push, a label, a
// comment and (through the workflow "Review event") a review. It reads the pull request
// through GitHub's API, never a file of it, and sets the commit status "review" on the head:
// success only when the latest review verdict from an account with write access, or from a named
// reviewer that did not write the pull request (change reviewer-verdict), says approved and names
// the head commit, or a commit the head carries (change verdict-carries-merge): the head differs
// from it only by clean merges of the default branch. The named reviewers are the repository
// variable IVK_REVIEWERS; a named reviewer may also post its verdict as a comment on a commit of
// the pull request. It needs Node and nothing else.
//
// The limit: the check reads who posted a text, never who held the credential. A passing status
// is a proof of review only as far as the factory keeps the reviewer's credential, and any token
// with write access, from the workers. Merging and every owner step stay the owner's.

import { pathToFileURL } from 'node:url';

export const CONTEXT = 'review';
const WRITE = new Set(['admin', 'maintain', 'write']);
const FULL_HASH = /\b[0-9a-f]{40}\b/;
const OWNER_STEP_LABEL = 'owner-step';
const OWNER_STEP_BRANCH = 'owner-step/';

/** A GitHub login: letters, digits and single hyphens, not at either end; an app's ends in `[bot]`. */
const LOGIN = /^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9]))*(?:\[bot\])?$/i;
const lower = (login) => String(login ?? '').toLowerCase();

/**
 * The named reviewers of the repository variable IVK_REVIEWERS (change reviewer-verdict): GitHub
 * logins separated by commas or white space, in lower case. A value with any part that is no
 * login names nobody: { names: [], problem }.
 */
export function reviewersOf(text) {
  const parts = String(text ?? '').split(/[\s,]+/).filter((part) => part !== '');
  const bad = parts.find((part) => !LOGIN.test(part));
  if (bad !== undefined) return { names: [], problem: `${JSON.stringify(bad)} does not read as a login` };
  return { names: [...new Set(parts.map(lower))], problem: null };
}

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

/**
 * Between the two words of "changes requested": any run of spacing, hyphens and dashes, mixed
 * or not, or nothing (change changes-requested-hyphen). A dash is any Unicode dash punctuation
 * character (general category Pd).
 */
const JOIN = String.raw`[\s\p{Pd}]*`;
const PHRASE = new RegExp(String.raw`\bverdict:\s*(approved|changes${JOIN}requested)\b`, 'giu');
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
 * "requesting changes" in any case, the two words joined by any run of spacing, hyphens and
 * dashes or by nothing, or a verdict phrase followed by "?".
 */
const SAYS = new RegExp(String.raw`\bchanges?${JOIN}requested\b|\brequesting${JOIN}changes\b|\bverdict:\s*(?:approved|changes${JOIN}requested)\s*\?`, 'iu');
const saysChangesRequested = (line) => SAYS.test(line);

/**
 * The same as the check read it before the wider spacing and the joined forms: what may cancel a
 * request for changes, so that a line the check read as a request for changes stays one.
 */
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
  if (new RegExp(String.raw`^verdict:\s*changes${JOIN}requested\b`, 'iu').test(line)) return 'changes requested';
  const phrases = [...line.matchAll(PHRASE)];
  if (phrases.length === 0) return null;
  // Two phrases are no verdict, except that a phrase only the wider spacing or a joined form reads
  // never cancels a request for changes: the check read such a line as a request before.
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
 * The commit an item names: the first full hash of its text; for a review or a comment on a
 * commit, the commit GitHub recorded, and none when the text names another one.
 */
function commitOf(item) {
  const named = String(item.body ?? '').match(FULL_HASH)?.[0] ?? null;
  if (item.kind === 'review' || item.kind === 'commit') return named === null || named === item.commit_id ? item.commit_id ?? null : null;
  return named;
}

const short = (sha) => (sha ? sha.slice(0, 8) : 'no commit');

/** A description within GitHub's 140 characters. */
const fit = (text) => {
  if (text.length <= 140) return text;
  let out = '';
  for (const char of text) {
    if (out.length + char.length > 139) break;
    out += char;
  }
  return `${out}…`;
};

/**
 * How an item counts (change reviewer-verdict): 'reviewer' for a named reviewer counted for the
 * pull request, 'writer' for an account with write access that is not named, or null. A comment
 * on a commit counts only from a named reviewer; a named reviewer excluded from the pull request
 * counts for nothing, write access or not.
 */
function roleOf(item, { writers, reviewers, excluded }) {
  const login = lower(item.login);
  if (reviewers.has(login)) return 'reviewer';
  if (excluded.has(login) || item.kind === 'commit') return null;
  return writers.has(item.login) ? 'writer' : null;
}

/**
 * The review items that count, oldest first, or null for an owner step's pull request, which
 * needs no verdict.
 */
function countedOf({ pr, items, writers, reviewers = new Set(), excluded = new Set() }) {
  const labels = (pr.labels ?? []).map((l) => l.name);
  if (labels.includes(OWNER_STEP_LABEL) && String(pr.head.ref ?? '').startsWith(OWNER_STEP_BRANCH)) return null;
  return items
    .filter((i) => !(i.kind === 'review' && (i.state === 'DISMISSED' || i.state === 'PENDING')))
    .map((i) => ({ ...i, by: roleOf(i, { writers, reviewers, excluded }) }))
    .filter((i) => i.by !== null)
    .map((i) => ({ ...i, verdict: verdictOf(i.body), commit: commitOf(i) }))
    .sort((a, b) => String(a.at).localeCompare(String(b.at)));
}

/**
 * The commit a carry is asked for (change verdict-carries-merge): the latest verdict's, when
 * it names a commit other than the head. Null otherwise: the check then decides as before.
 */
export function carryAsked({ pr, items, writers, reviewers, excluded }) {
  const counted = countedOf({ pr, items, writers, reviewers, excluded });
  const latest = counted?.filter((i) => i.verdict !== null).at(-1);
  return latest?.commit && latest.commit !== pr.head.sha ? latest.commit : null;
}

/**
 * The status for a pull request.
 * pr: { head: { sha, ref }, labels: [{ name }] }
 * items: [{ kind: 'review' | 'comment', login, at, body, commit_id?, state?, url? }]
 * writers: the logins with write access.
 * reviewers, excluded: the named reviewers counted for this pull request, and those it excludes,
 * in lower case (change reviewer-verdict); none when left out.
 * carry: what carryOf() answered for the commit carryAsked() names, if it named one.
 */
export function decide({ pr, items, writers, reviewers, excluded, carry }) {
  const head = pr.head.sha;
  const counted = countedOf({ pr, items, writers, reviewers, excluded });
  if (counted === null) return { state: 'success', description: 'owner step: no review verdict needed' };
  const verdicts = counted.filter((i) => i.verdict !== null);
  const latest = verdicts.at(-1);
  if (!latest) return { state: 'failure', description: `no review verdict yet for ${short(head)}` };
  // A carried verdict counts at the head in every rule: its commit and the merges after it are the head's.
  const carried = carry?.carried === true && carry.from === latest.commit && carry.to === head;
  const atHead = new Set([head, ...(carried ? [carry.from, ...carry.merges.map((m) => m.merge)] : [])]);
  if (latest.verdict !== 'approved' || !atHead.has(latest.commit)) {
    let description = `no approval at ${short(head)}: latest verdict is ${latest.verdict} at ${short(latest.commit)}`;
    if (carried) description += `, carried to ${short(head)}`;
    else if (carry && carry.from === latest.commit) description += `; not carried: ${carry.reason}`;
    return { state: 'failure', description: fit(description + byReviewer(latest)), target_url: latest.url };
  }
  const objection = counted.find((i) => i.at > latest.at && asksForChanges(i.body) && (atHead.has(i.commit) || i.commit === null));
  if (objection) {
    return {
      state: 'failure',
      description: fit(`no approval at ${short(head)}: changes requested after the approval${byReviewer(objection)}`),
      target_url: objection.url,
    };
  }
  if (latest.commit !== head) {
    const n = carry.merges.length;
    return {
      state: 'success',
      description: fit(`approved at ${short(latest.commit)}, carried to ${short(head)} over ${n} merge${n === 1 ? '' : 's'} of ${carry.branch}${byReviewer(latest)}`),
      target_url: latest.url,
    };
  }
  return { state: 'success', description: fit(`approved at ${short(head)}${byReviewer(latest)}`), target_url: latest.url };
}

/** The end of a description when a named reviewer's text decided it (change reviewer-verdict). */
const byReviewer = (item) => (item.by === 'reviewer' ? ` by reviewer ${item.login}` : '');

// The carry (change verdict-carries-merge). A verdict at R counts at the head when the head
// differs from R only by clean merges of the default branch. Only commits, their parents and
// their trees as GitHub's API gives them decide it, and the zones of the default branch.

const SHA = /^[0-9a-f]{40}$/;
/** The most commits a carry walks: those reachable from the head and not from R or the default branch. */
export const CARRY_BOUND = 20;
const CONFIG_PATH = 'ivk/config.yaml';

/** A reason the head does not carry R. */
class NoCarry extends Error {}
/** A carry that cannot be decided: it carries nothing. */
class Doubt extends Error {}

const sure = (ok, what) => {
  if (!ok) throw new Doubt(what);
};
const fullSha = (value, what) => {
  sure(typeof value === 'string' && SHA.test(value), `no commit for ${what}`);
  return value;
};

/**
 * A reason with every control character written as `\xNN`: the paths it names are the pull
 * request author's, and the reason goes into the job's log and the status description.
 */
const escapeControls = (text) => String(text).replace(/[\x00-\x1f\x7f-\x9f]/g, (c) => `\\x${c.charCodeAt(0).toString(16).padStart(2, '0')}`);

/**
 * Whether the head of a pull request carries the verdict at commit `from`. Never throws:
 * { carried: true, from, to, branch, merges: [{ merge, main }] } or { carried: false, from, reason }.
 */
export async function carryOf({ repo, api, pr, from }) {
  try {
    return await walk({ repo, api, pr, from });
  } catch (cause) {
    if (cause instanceof NoCarry) return { carried: false, from, reason: escapeControls(cause.message) };
    const what = cause instanceof Error ? cause.message : String(cause);
    return { carried: false, from, reason: escapeControls(`could not be decided: ${what}`) };
  }
}

async function walk({ repo, api, pr, from }) {
  const head = fullSha(pr?.head?.sha, 'the head');
  fullSha(from, 'the verdict');
  const branch = (await api('GET', `/repos/${repo}`))?.default_branch;
  sure(typeof branch === 'string' && branch !== '', 'no default branch');
  if (pr.base?.ref !== branch) throw new NoCarry('base is not the default branch');
  const tip = fullSha((await api('GET', `/repos/${repo}/branches/${encodeURIComponent(branch)}`))?.commit?.sha, 'the default branch');

  const history = (await api('GET', `/repos/${repo}/compare/${from}...${head}`))?.status;
  sure(['ahead', 'behind', 'diverged', 'identical'].includes(history), 'no history');
  if (history !== 'ahead') throw new NoCarry(`${short(from)} is not in the head's history`);

  const commits = new Map();
  const commit = async (sha) => {
    if (!commits.has(sha)) {
      const got = await api('GET', `/repos/${repo}/git/commits/${sha}`);
      sure(got?.sha === sha && Array.isArray(got.parents), `no commit ${short(sha)}`);
      commits.set(sha, { parents: got.parents.map((p) => fullSha(p?.sha, short(sha))), tree: fullSha(got.tree?.sha, short(sha)) });
    }
    return commits.get(sha);
  };
  const onMain = new Map();
  /** Whether a commit is reachable from the default branch's head now. */
  const ofMain = async (sha) => {
    if (!onMain.has(sha)) {
      const status = (await api('GET', `/repos/${repo}/compare/${sha}...${tip}`))?.status;
      sure(['ahead', 'behind', 'diverged', 'identical'].includes(status), `no history of ${short(sha)}`);
      onMain.set(sha, status === 'ahead' || status === 'identical');
    }
    return onMain.get(sha);
  };

  // Every commit from the head back to R: a merge of R or the merge before it and a commit of
  // the default branch, in either order.
  const merges = [];
  for (let at = head; at !== from; ) {
    if (merges.length === CARRY_BOUND) throw new Doubt(`more than ${CARRY_BOUND} commits since ${short(from)}`);
    const { parents } = await commit(at);
    const noMerge = new NoCarry(`${short(at)} is no merge of main`);
    if (parents.length !== 2 || parents[0] === parents[1]) throw noMerge;
    let side;
    let main;
    if (parents.includes(from)) {
      side = from;
      main = parents[0] === from ? parents[1] : parents[0];
      if (!(await ofMain(main))) throw noMerge;
    } else {
      const [a, b] = [await ofMain(parents[0]), await ofMain(parents[1])];
      if (a === b) throw noMerge;
      [side, main] = a ? [parents[1], parents[0]] : [parents[0], parents[1]];
    }
    merges.push({ merge: at, side, main });
    at = side;
  }

  const zones = await zonesAt({ repo, api, tip });
  const trees = new Map();
  /** Every path of a commit (a blob or a submodule) with its mode and object. */
  const files = async (sha) => {
    const tree = (await commit(sha)).tree;
    if (!trees.has(tree)) {
      const got = await api('GET', `/repos/${repo}/git/trees/${tree}?recursive=1`);
      sure(got?.truncated === false && Array.isArray(got.tree), `the files of ${short(sha)} are cut short`);
      const map = new Map();
      for (const e of got.tree) {
        sure(typeof e?.path === 'string' && e.path !== '' && typeof e.mode === 'string', `a file of ${short(sha)}`);
        if (e.type === 'tree') continue;
        sure(e.type === 'blob' || e.type === 'commit', `a file of ${short(sha)}`);
        map.set(e.path, `${e.mode} ${fullSha(e.sha, e.path)}`);
      }
      trees.set(tree, map);
    }
    return trees.get(tree);
  };

  // Each merge, oldest first: no path changed on both sides since the merge base, no zone touched
  // on both sides, and every path with the content of the side that changed it.
  for (const { merge, side, main } of [...merges].reverse()) {
    const base = fullSha((await api('GET', `/repos/${repo}/compare/${side}...${main}`))?.merge_base_commit?.sha, `the merge base of ${short(merge)}`);
    const [b, s, m, o] = [await files(base), await files(side), await files(main), await files(merge)];
    const paths = [...new Set([...b.keys(), ...s.keys(), ...m.keys(), ...o.keys()])].sort();
    const ours = paths.filter((p) => s.get(p) !== b.get(p));
    const theirs = paths.filter((p) => m.get(p) !== b.get(p));
    const oursSet = new Set(ours);
    const both = theirs.find((p) => oursSet.has(p));
    if (both !== undefined) throw new NoCarry(`${short(merge)} changed ${both} on both sides`);
    const zone = zones.find((z) => ours.some((p) => zoneOf([z], p)) && theirs.some((p) => zoneOf([z], p)));
    if (zone !== undefined) throw new NoCarry(`zone ${zone} touched on both sides in ${short(merge)}`);
    const own = paths.find((p) => o.get(p) !== (oursSet.has(p) ? s.get(p) : m.get(p)));
    if (own !== undefined) throw new NoCarry(`${short(merge)} has a change of its own in ${own}`);
  }
  return { carried: true, from, to: head, branch, merges: merges.map(({ merge, main }) => ({ merge, main })) };
}

/** The zones of the default branch's config at its head now. Anything unreadable is a doubt. */
async function zonesAt({ repo, api, tip }) {
  let text;
  try {
    const file = await api('GET', `/repos/${repo}/contents/${CONFIG_PATH}?ref=${tip}`);
    if (file?.type !== 'file' || file.encoding !== 'base64' || typeof file.content !== 'string') throw new Error('no content');
    text = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.from(file.content, 'base64'));
  } catch {
    throw new Doubt('zones unreadable');
  }
  const zones = forceHighOf(text);
  if (zones === null) throw new Doubt('zones unreadable');
  return zones;
}

/** Why a pattern is no zone, as the guard says (src/guard/zones.ts), or null. */
function patternProblem(pattern) {
  if (typeof pattern !== 'string' || pattern === '') return 'empty';
  if (pattern.startsWith('/') || pattern.includes('\\')) return 'not relative';
  const segments = pattern.split('/');
  if (segments.some((s) => s === '' || s === '.' || s === '..')) return 'a bad segment';
  return null;
}

/**
 * The `force_high` patterns of a config's text, or null when the list cannot be read for sure.
 * Only the form this repository writes is read: `force_high:` at the start of a line, then
 * items `- pattern` at one indent (plain, or quoted without escapes), comments and blank lines,
 * up to the next key at the start of a line. Any other form, no key, no item, or a pattern the
 * guard would not take, is null.
 */
export function forceHighOf(text) {
  const lines = String(text).replace(/^\uFEFF/, '').split(/\r?\n/);
  const keys = lines.filter((l) => /^force_high\s*:/.test(l));
  const start = lines.findIndex((l) => /^force_high:\s*(?:#.*)?$/.test(l));
  if (keys.length !== 1 || start === -1) return null;
  const patterns = [];
  let indent = null;
  for (const line of lines.slice(start + 1)) {
    if (/^\s*(?:#.*)?$/.test(line)) continue;
    if (/^[^\s-]/.test(line)) break;
    const item = line.match(/^( +)- +(.*?)\s*$/);
    if (!item || (indent !== null && item[1] !== indent)) return null;
    indent = item[1];
    const value =
      item[2].match(/^"([^"\\]*)"(?:\s+#.*)?$/)?.[1] ??
      item[2].match(/^'([^']*)'(?:\s+#.*)?$/)?.[1] ??
      item[2].match(/^([A-Za-z0-9_./][^\s#'":]*)(?:\s+#.*)?$/)?.[1];
    if (value === undefined) return null;
    if (/^(?:true|false|yes|no|on|off|null|~|[-+]?(?:\.?\d[\d._]*(?:e[-+]?\d+)?|\.inf|\.nan))$/i.test(value) && !/^["']/.test(item[2])) return null;
    if (patternProblem(value) !== null) return null;
    patterns.push(value);
  }
  return patterns.length > 0 ? patterns : null;
}

/** The first zone a path is in, or undefined: the guard's matcher (src/guard/zones.ts). */
export function zoneOf(patterns, path) {
  return patterns.find((pattern) => zoneMatcher(pattern).test(path));
}

const zoneMatchers = new Map();
function zoneMatcher(pattern) {
  let re = zoneMatchers.get(pattern);
  if (!re) {
    let core = '';
    for (let i = 0; i < pattern.length; i++) {
      const char = pattern[i];
      if (char === '*' && pattern[i + 1] === '*') {
        const wholeSegment = (i === 0 || pattern[i - 1] === '/') && (i + 2 === pattern.length || pattern[i + 2] === '/');
        if (wholeSegment && pattern[i + 2] === '/') {
          core += '(?:.*/)?';
          i += 2;
        } else {
          core += '.*';
          i += 1;
        }
      } else if (char === '*') core += '[^/]*';
      else if (char === '?') core += '[^/]';
      else core += char.replace(/[.+^${}()|[\]\\]/g, '\\$&');
    }
    re = new RegExp(`^${core}(?:/.*)?$`, 's');
    zoneMatchers.set(pattern, re);
  }
  return re;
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
  if (eventName === 'commit_comment') {
    // The open pull requests GitHub gives for the commit, and any open one whose head it is (a fork's).
    const sha = event.comment?.commit_id;
    if (typeof sha !== 'string' || !SHA.test(sha)) return [];
    const holding = await api('GET', `/repos/${repo}/commits/${sha}/pulls`);
    const open = await all(api, `/repos/${repo}/pulls?state=open`);
    const listed = (Array.isArray(holding) ? holding : []).filter((p) => p.state === 'open').map((p) => p.number);
    return [...new Set([...listed, ...open.filter((p) => p.head?.sha === sha).map((p) => p.number)])];
  }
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
async function decideOne(number, repo, api, log, named) {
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
    const { reviewers, excluded } = await reviewersFor({ number, repo, api, pr, items, writers, named, log });
    const asked = carryAsked({ pr, items, writers, reviewers, excluded });
    const carry = asked === null ? undefined : await carryOf({ repo, api, pr, from: asked });
    if (carry?.carried) {
      log(`#${number}: verdict at ${carry.from} carried to ${carry.to} over ${carry.merges.map((m) => `${m.merge} (merge of ${carry.branch} at ${m.main})`).join(', ')}`);
    } else if (carry) {
      log(`#${number}: verdict at ${carry.from} not carried to ${pr.head.sha}: ${carry.reason}`);
    }
    const result = decide({ pr, items, writers, reviewers, excluded, carry });
    log(`#${number} at ${pr.head.sha}: ${result.state}: ${result.description}`);
    await status(result);
    return result;
  } catch (cause) {
    const reason = cause instanceof Error ? cause.message : String(cause);
    await status({ state: 'error', description: fit(escapeControls(`could not decide: ${reason}`)) }).catch(() => {});
    throw cause;
  }
}

/**
 * The named reviewers for one pull request (change reviewer-verdict), and the comments they posted
 * on its commits, added to `items`. A named reviewer is excluded when GitHub gives it as the pull
 * request's author or as the author or committer of one of its commits, or when its commits cannot
 * all be read. With no reviewer named nothing is read and nothing is logged.
 */
async function reviewersFor({ number, repo, api, pr, items, writers, named, log }) {
  const reviewers = new Set();
  const excluded = new Set();
  if (named.problem !== null) log(`#${number}: named reviewers: none (${escapeControls(named.problem)})`);
  if (named.names.length === 0) return { reviewers, excluded };
  log(`#${number}: named reviewers: ${named.names.join(', ')}`);
  const why = new Map();
  let commits = null;
  try {
    const listed = await all(api, `/repos/${repo}/pulls/${number}/commits`);
    if (typeof pr.commits === 'number' && listed.length === pr.commits) commits = listed;
  } catch {
    // Not read: every named reviewer is excluded below.
  }
  for (const name of named.names) {
    if (lower(pr.user?.login) === name) why.set(name, 'named reviewer that opened the pull request');
    else if (commits === null) why.set(name, 'named reviewer; the commits of the pull request could not all be read');
    else {
      const own = commits.find((c) => lower(c?.author?.login) === name || lower(c?.committer?.login) === name);
      if (own) why.set(name, `named reviewer that wrote commit ${short(own.sha)}`);
    }
    (why.has(name) ? excluded : reviewers).add(name);
  }
  if (reviewers.size > 0) {
    for (const c of commits) {
      const sha = fullSha(c?.sha, 'a commit of the pull request');
      for (const cc of await all(api, `/repos/${repo}/commits/${sha}/comments`)) {
        if (reviewers.has(lower(cc.user?.login))) items.push({ kind: 'commit', login: cc.user?.login, at: cc.created_at, body: cc.body, commit_id: cc.commit_id, url: cc.html_url });
      }
    }
  }
  for (const login of new Set(items.map((i) => i.login).filter(Boolean))) {
    const name = lower(login);
    const how = reviewers.has(name)
      ? 'counted: named reviewer'
      : why.has(name)
        ? `not counted: ${why.get(name)}`
        : writers.has(login)
          ? 'counted: write access'
          : 'not counted: no write access and not a named reviewer';
    log(`#${number}: ${login}: ${how}`);
  }
  return { reviewers, excluded };
}

/**
 * Decides every pull request an event names. `reviewers` is the text of the repository variable
 * IVK_REVIEWERS (change reviewer-verdict).
 */
export async function run({ eventName, event, repo, api, log = () => {}, reviewers = '' }) {
  const named = reviewersOf(reviewers);
  const results = [];
  for (const number of await numbers(eventName, event, repo, api)) results.push(await decideOne(number, repo, api, log, named));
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
    reviewers: process.env.IVK_REVIEWERS ?? '',
  });
  if (results.length === 0) console.log('review-check: no pull request to decide for this event');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((cause) => {
    console.error(`review-check: ${cause instanceof Error ? cause.message : String(cause)}`);
    process.exit(1);
  });
}
