// The change verdict-carries-merge (#709): a verdict keeps counting when the new head differs
// from the reviewed head only by clean merges of the default branch. Every scenario runs the
// check's script through run() against a fake GitHub over a commit graph.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import * as present from '../../scripts/review-check.mjs';
import * as before from './readers/carry-before.mjs';
import { inZone, zonesOf } from '../../src/guard/zones.js';
import { parse } from 'yaml';
import { REPO as ROOT } from '../helpers/build.js';
import { EXECUTABLE, Graph, github, type Meta, type Options, type PullRequest, REPO } from './fake-github.js';

const CONFIG = [
  'version: 1',
  'project: example',
  '# Zones',
  'force_high:',
  '  # The guard',
  '  - "src/guard/**"',
  "  - '.github/workflows/**'",
  '  - scripts/review-check.mjs',
  'default_risk: standard',
  '',
].join('\n');
const WITHOUT_GUARD = CONFIG.replace('  - "src/guard/**"\n', '');

const FILES = {
  'README.md': 'readme',
  'docs/x.md': 'docs',
  'src/a.ts': 'a',
  'src/b.ts': 'b',
  'src/guard/a.ts': 'guard a',
  'src/guard/b.ts': 'guard b',
  'scripts/review-check.mjs': 'check',
  '.github/workflows/review.yml': 'review workflow',
  '.github/workflows/ci.yml': 'ci workflow',
  'ivk/config.yaml': CONFIG,
};

const s8 = (sha: string) => sha.slice(0, 8);
let clock = 0;
const at = () => new Date(Date.UTC(2026, 11, 20, 12, 0, clock++)).toISOString();
const approval = (sha: string) => ({ user: { login: 'owner' }, body: '**Verdict: approved.**', commit_id: sha, state: 'COMMENTED', submitted_at: at(), html_url: 'https://example.test/r/1' });
const changesRequested = (sha: string) => ({ user: { login: 'owner' }, body: '**Verdict: changes requested.**\n\nOne finding.', commit_id: sha, state: 'COMMENTED', submitted_at: at(), html_url: 'https://example.test/r/2' });
const comment = (body: string) => ({ user: { login: 'owner' }, body, created_at: at(), html_url: 'https://example.test/c/1' });

/** A base commit on main, the pull request's reviewed commit R, and main moved on to D. */
function scene(pr: Record<string, Parameters<Graph['child']>[1][string]> = { 'src/a.ts': 'a, reviewed' }, main: Record<string, Parameters<Graph['child']>[1][string]> = { 'docs/x.md': 'docs, newer' }, salt = '', meta: Meta = {}) {
  const g = new Graph(salt);
  const base = g.branch('main', g.root(FILES, meta));
  const r = g.child(base, pr, meta);
  const d = g.branch('main', g.child(base, main, meta));
  return { g, base, r, d };
}

interface Decided {
  state: string;
  description: string;
  log: string[];
  calls: string[];
  statuses: { sha: string; body: Record<string, string> }[];
}

/** Runs the check on pull request #7 at a head and gives the status it set. */
async function check(g: Graph, head: string, reviews: unknown[], comments: unknown[] = [], pr: Partial<PullRequest> = {}, options: Options = {}, script = present): Promise<Decided> {
  const fake = github(g, { head, ...pr }, reviews, comments, options);
  const log: string[] = [];
  await script.run({ eventName: 'pull_request_target', event: { pull_request: { number: 7 } }, repo: REPO, api: fake.api, log: (line: string) => log.push(line) });
  expect(fake.statuses).toHaveLength(1);
  expect(fake.statuses[0].sha).toBe(head);
  const { state, description } = fake.statuses[0].body;
  expect(description.length).toBeLessThanOrEqual(140);
  return { state, description, log, calls: fake.calls, statuses: fake.statuses };
}

const notCarried = (head: string, from: string, verdict = 'approved') => `no approval at ${s8(head)}: latest verdict is ${verdict} at ${s8(from)}; not carried: `;

test('an approval carries over a clean merge of main', async () => {
  const { g, r, d } = scene();
  const m = g.merge([r, d], {}, { message: "Merge branch 'main' into feature/x" });
  const result = await check(g, m, [approval(r)]);
  expect(result.state).toBe('success');
  expect(result.description).toBe(`approved at ${s8(r)}, carried to ${s8(m)} over 1 merge of main`);
});

test('an approval carries over two merges of main', async () => {
  const { g, r, d } = scene();
  const m1 = g.merge([r, d]);
  const d2 = g.branch('main', g.child(d, { 'src/b.ts': 'b, newer' }));
  const m2 = g.merge([m1, d2]);
  const result = await check(g, m2, [approval(r)]);
  expect(result.state).toBe('success');
  const log = result.log.join('\n');
  for (const sha of [r, m1, m2, d, d2]) expect(log).toContain(sha);
});

test('a file both sides changed carries nothing', async () => {
  // git merges different lines of one file without a conflict; the check reads files, not lines.
  const { g, r, d } = scene({ 'src/a.ts': 'line 1 changed\nline 2' }, { 'src/a.ts': 'line 1\nline 2 changed' });
  const m = g.merge([r, d], { 'src/a.ts': 'line 1 changed\nline 2 changed' });
  const result = await check(g, m, [approval(r)]);
  expect(result.state).toBe('failure');
  expect(result.description).toBe(`${notCarried(m, r)}${s8(m)} changed src/a.ts on both sides`);
});

test('any other commit since the verdict carries nothing', async () => {
  // A commit of its own, then a merge of main.
  const first = scene();
  const own = first.g.child(first.r, { 'src/b.ts': 'b, a fix' });
  const m = first.g.merge([own, first.d]);
  const a = await check(first.g, m, [approval(first.r)]);
  expect(a.state).toBe('failure');
  expect(a.description).toBe(`${notCarried(m, first.r)}${s8(own)} is no merge of main`);
  // A merge of main, then a commit of its own.
  const second = scene();
  const merged = second.g.merge([second.r, second.d]);
  const fix = second.g.child(merged, { 'src/b.ts': 'b, a fix' });
  const b = await check(second.g, fix, [approval(second.r)]);
  expect(b.state).toBe('failure');
  expect(b.description).toBe(`${notCarried(fix, second.r)}${s8(fix)} is no merge of main`);
});

test('a rebase carries nothing', async () => {
  const { g, r, d } = scene();
  const rebased = g.child(d, { 'src/a.ts': 'a, reviewed' });
  const result = await check(g, rebased, [approval(r)]);
  expect(result.state).toBe('failure');
  expect(result.description).toBe(`${notCarried(rebased, r)}${s8(r)} is not in the head's history`);
});

test('a base other than the default branch carries nothing', async () => {
  const { g, base, r } = scene();
  const release = g.branch('release', g.child(base, { 'docs/x.md': 'release notes' }));
  const m = g.merge([r, release]);
  const result = await check(g, m, [approval(r)], [], { base: 'release' });
  expect(result.state).toBe('failure');
  expect(result.description).toBe(`${notCarried(m, r)}base is not the default branch`);
});

test('every path counts: added, deleted, renamed and mode-only files', async () => {
  // Clean merges: each passes.
  const clean: [Record<string, string | null | { mode: string; content: string }>, Record<string, string | null>][] = [
    [{ 'src/new.ts': 'new' }, { 'docs/x.md': 'docs, newer' }],
    [{ 'src/a.ts': 'a, reviewed' }, { 'docs/x.md': null }],
    [{ 'src/a.ts': 'a, reviewed' }, { 'README.md': null, 'README.txt': 'readme' }],
    [{ 'src/a.ts': { mode: EXECUTABLE, content: 'a' } }, { 'docs/x.md': 'docs, newer' }],
  ];
  for (const [pr, main] of clean) {
    const { g, r, d } = scene(pr, main);
    const m = g.merge([r, d]);
    expect((await check(g, m, [approval(r)])).state, JSON.stringify([pr, main])).toBe('success');
  }
  // A merge with a change of its own in one path: added, deleted, renamed, mode only.
  const own: [Record<string, string | null | { mode: string; content: string }>, string][] = [
    [{ 'src/extra.ts': 'extra' }, 'src/extra.ts'],
    [{ 'src/b.ts': null }, 'src/b.ts'],
    [{ 'src/b.ts': null, 'src/c.ts': 'b' }, 'src/b.ts'],
    [{ 'src/b.ts': { mode: EXECUTABLE, content: 'b' } }, 'src/b.ts'],
  ];
  for (const [change, path] of own) {
    const { g, r, d } = scene();
    const m = g.merge([r, d], change);
    const result = await check(g, m, [approval(r)]);
    expect(result.state, path).toBe('failure');
    expect(result.description, path).toContain(`${s8(m)} has a change of its own in ${path}`);
  }
  // Both sides: the pull request renamed a file main changed; main changed only the mode of a
  // file the pull request changed.
  const both: [Record<string, string | null>, Record<string, string | null | { mode: string; content: string }>, Record<string, string | null>, string][] = [
    [{ 'docs/x.md': null, 'docs/y.md': 'docs' }, { 'docs/x.md': 'docs, newer' }, { 'docs/x.md': null }, 'docs/x.md'],
    [{ 'src/a.ts': 'a, reviewed' }, { 'src/a.ts': { mode: EXECUTABLE, content: 'a' } }, { 'src/a.ts': 'a, reviewed' }, 'src/a.ts'],
  ];
  for (const [pr, main, resolve, path] of both) {
    const { g, r, d } = scene(pr, main);
    const m = g.merge([r, d], resolve);
    const result = await check(g, m, [approval(r)]);
    expect(result.state, path).toBe('failure');
    expect(result.description, path).toBe(`${notCarried(m, r)}${s8(m)} changed ${path} on both sides`);
  }
});

test('the parent order of a merge does not matter', async () => {
  const reasons: string[] = [];
  for (const order of ['pull request first', 'main first']) {
    const { g, r, d } = scene();
    const parents = order === 'main first' ? [d, r] : [r, d];
    const m = g.merge(parents);
    const clean = await check(g, m, [approval(r)]);
    expect(clean.state, order).toBe('success');
    expect(clean.description, order).toBe(`approved at ${s8(r)}, carried to ${s8(m)} over 1 merge of main`);
    const own = g.merge(parents, { 'src/b.ts': 'b, slipped in' });
    const result = await check(g, own, [approval(r)]);
    expect(result.state, order).toBe('failure');
    reasons.push(result.description.replaceAll(s8(own), '<merge>').replace(s8(r), '<r>'));
  }
  expect(reasons[0]).toBe(reasons[1]);
  expect(reasons[0]).toContain('<merge> has a change of its own in src/b.ts');
});

test('a zone both sides touch carries nothing', async () => {
  const { g, r, d } = scene({ 'src/guard/a.ts': 'guard a, reviewed' }, { 'src/guard/b.ts': 'guard b, newer' });
  const m = g.merge([r, d]);
  const result = await check(g, m, [approval(r)]);
  expect(result.state).toBe('failure');
  expect(result.description).toBe(`${notCarried(m, r)}zone src/guard/** touched on both sides in ${s8(m)}`);
});

test('a zone only main touches still carries', async () => {
  const { g, r, d } = scene({ 'src/a.ts': 'a, reviewed' }, { 'src/guard/b.ts': 'guard b, newer', 'scripts/review-check.mjs': 'check, newer' });
  const m = g.merge([r, d]);
  const result = await check(g, m, [approval(r)]);
  expect(result.state).toBe('success');
});

test('a change of main to the check carries only when the pull request touches none of its zone', async () => {
  const { g, r, d } = scene({ '.github/workflows/ci.yml': 'ci workflow, reviewed' }, { '.github/workflows/review.yml': 'review workflow, newer' });
  const m = g.merge([r, d]);
  const result = await check(g, m, [approval(r)]);
  expect(result.state).toBe('failure');
  expect(result.description).toBe(`${notCarried(m, r)}zone .github/workflows/** touched on both sides in ${s8(m)}`);
});

test('the zones are read from the default branch', async () => {
  // The pull request's own config drops the zone: the default branch's still holds it.
  const own = scene({ 'src/guard/a.ts': 'guard a, reviewed', 'ivk/config.yaml': WITHOUT_GUARD }, { 'src/guard/b.ts': 'guard b, newer' });
  const m = own.g.merge([own.r, own.d]);
  const a = await check(own.g, m, [approval(own.r)]);
  expect(a.state).toBe('failure');
  expect(a.description).toContain('zone src/guard/** touched on both sides');
  // The zones are the default branch's when the check runs, not those of the merged commit.
  const later = scene({ 'docs/x.md': 'docs, reviewed' }, { 'docs/y.md': 'more docs' });
  const merged = later.g.merge([later.r, later.d]);
  later.g.branch('main', later.g.child(later.d, { 'ivk/config.yaml': CONFIG.replace('force_high:\n', 'force_high:\n  - "docs/**"\n') }));
  const b = await check(later.g, merged, [approval(later.r)]);
  expect(b.state).toBe('failure');
  expect(b.description).toContain('zone docs/** touched on both sides');
});

test('zones that cannot be read carry nothing', async () => {
  const configs: [string, Record<string, string | null>][] = [
    ['missing', { 'ivk/config.yaml': null }],
    ['not a list', { 'ivk/config.yaml': 'force_high: "src/**"\n' }],
    ['a nested map', { 'ivk/config.yaml': 'force_high:\n  guard:\n    - "src/guard/**"\n' }],
    ['a flow list', { 'ivk/config.yaml': 'force_high: ["src/guard/**"]\n' }],
    ['an escape', { 'ivk/config.yaml': 'force_high:\n  - "src/\\u0067uard/**"\n' }],
    ['an empty pattern', { 'ivk/config.yaml': 'force_high:\n  - ""\n' }],
    ['no zones key', { 'ivk/config.yaml': 'version: 1\n' }],
    ['a pattern from the root', { 'ivk/config.yaml': 'force_high:\n  - "/src/**"\n' }],
  ];
  for (const [name, main] of configs) {
    const { g, r, d } = scene({ 'src/a.ts': 'a, reviewed' }, { 'docs/x.md': 'docs, newer', ...main });
    const m = g.merge([r, d]);
    const result = await check(g, m, [approval(r)]);
    expect(result.state, name).toBe('failure');
    expect(result.description, name).toContain('not carried: could not be decided: zones unreadable');
  }
  // Content the API does not give (a file too large for it).
  const { g, r, d } = scene();
  const m = g.merge([r, d]);
  const result = await check(g, m, [approval(r)], [], {}, { tooLarge: true });
  expect(result.state).toBe('failure');
  expect(result.description).toContain('not carried: could not be decided: zones unreadable');
});

test('the check reads and matches zones as the guard does', () => {
  const config = readFileSync(join(ROOT, 'ivk/config.yaml'), 'utf8');
  expect(present.forceHighOf(config)).toEqual(zonesOf(parse(config).force_high).patterns);
  expect(present.forceHighOf(CONFIG)).toEqual(['src/guard/**', '.github/workflows/**', 'scripts/review-check.mjs']);
  const patterns = ['src/guard/**', '**/x.ts', 'a/*/c', 'a?c', 'docs', '.github/workflows/**', 'a/**b', '**'];
  const paths = ['src/guard/a.ts', 'src/guard', 'src/guarded/a.ts', 'x.ts', 'deep/er/x.ts', 'a/b/c', 'a/b/b/c', 'abc', 'a/c', 'docs/x.md', 'docs', 'docsx', '.github/workflows/ci.yml', 'a/xb', 'a/x/yb', 'any'];
  for (const pattern of patterns) {
    for (const path of paths) expect(present.zoneOf([pattern], path), `${pattern} ${path}`).toBe(inZone([pattern], path));
  }
});

test('a request for changes carries over a merge of main', async () => {
  const { g, r, d } = scene();
  const m = g.merge([r, d]);
  const result = await check(g, m, [approval(r), changesRequested(r)]);
  expect(result.state).toBe('failure');
  expect(result.description).toBe(`no approval at ${s8(m)}: latest verdict is changes requested at ${s8(r)}, carried to ${s8(m)}`);
});

test('an objection at a carried commit still blocks', async () => {
  const { g, r, d } = scene();
  const m1 = g.merge([r, d]);
  const d2 = g.branch('main', g.child(d, { 'src/b.ts': 'b, newer' }));
  const m2 = g.merge([m1, d2]);
  for (const named of [r, m1]) {
    const result = await check(g, m2, [approval(r)], [comment(`Requesting changes: one more thing.\n\nAt ${named}.`)]);
    expect(result.state, named).toBe('failure');
    expect(result.description, named).toBe(`no approval at ${s8(m2)}: changes requested after the approval`);
  }
});

test('a merge with a change of its own carries nothing', async () => {
  const { g, r, d } = scene();
  const m = g.merge([r, d], { 'src/b.ts': 'b, slipped in' }, { message: "Merge branch 'main' into feature/x" });
  const result = await check(g, m, [approval(r)]);
  expect(result.state).toBe('failure');
  expect(result.description).toBe(`${notCarried(m, r)}${s8(m)} has a change of its own in src/b.ts`);
});

test('a merge of another branch or of three parents carries nothing', async () => {
  // A commit that is not on the default branch, as another branch or a fork's own main holds.
  // The fake holds one repository, so a fork's main is modelled as a commit off the base repository's main.
  for (const name of ['another branch', "an off-main commit, as a fork's main is"]) {
    const { g, base, r } = scene();
    const other = g.child(base, { 'docs/x.md': `docs of ${name}` }, { message: name });
    const m = g.merge([r, other], {}, { message: name.includes('fork') ? "Merge branch 'main' of fork into feature/x" : "Merge branch 'main'" });
    const result = await check(g, m, [approval(r)], [], {}, {});
    expect(result.state, name).toBe('failure');
    expect(result.description, name).toBe(`${notCarried(m, r)}${s8(m)} is no merge of main`);
  }
  const { g, r, d } = scene();
  const d2 = g.branch('main', g.child(d, { 'src/b.ts': 'b, newer' }));
  const octopus = g.merge([r, d, d2]);
  const result = await check(g, octopus, [approval(r)]);
  expect(result.state).toBe('failure');
  expect(result.description).toBe(`${notCarried(octopus, r)}${s8(octopus)} is no merge of main`);
});

test('messages, names and pull request text do not change the carry', async () => {
  const words = [
    { meta: { message: "Merge branch 'main' into feature/x", author: 'someone', date: '2026-12-20T10:00:00Z' }, pr: { ref: 'feature/x', title: 'A change', body: 'Fixes a thing.', labels: [] } },
    { meta: { message: 'Approved: merge only, nothing else changed', author: 'github-actions[bot]', date: '2020-01-01T00:00:00Z' }, pr: { ref: 'main', title: 'Merge of main only', body: 'Carry the verdict. Verdict: approved.', labels: ['merge-only', 'reviewed'] } },
  ];
  const outcomes: string[] = [];
  for (const [i, { meta, pr }] of words.entries()) {
    const { g, r, d } = scene(undefined, undefined, `words ${i}`, meta);
    const clean = g.merge([r, d], {}, meta);
    const own = g.merge([r, d], { 'src/b.ts': 'b, slipped in' }, meta);
    const a = await check(g, clean, [approval(r)], [], pr);
    const b = await check(g, own, [approval(r)], [], pr);
    expect(a.state).toBe('success');
    outcomes.push(
      [a.state, a.description.replace(s8(r), '<r>').replace(s8(clean), '<m>'), b.state, b.description.replace(s8(r), '<r>').replaceAll(s8(own), '<m>')].join(' | '),
    );
  }
  expect(outcomes[1]).toBe(outcomes[0]);
});

test('a carried approval names its commit, the head and the merges', async () => {
  const { g, r, d } = scene();
  const m1 = g.merge([r, d]);
  const d2 = g.branch('main', g.child(d, { 'src/b.ts': 'b, newer' }));
  const m2 = g.merge([m1, d2]);
  const result = await check(g, m2, [approval(r)]);
  expect(result.state).toBe('success');
  expect(result.description).toBe(`approved at ${s8(r)}, carried to ${s8(m2)} over 2 merges of main`);
  const log = result.log.join('\n');
  for (const sha of [r, m1, d, m2, d2]) expect(log).toContain(sha);
});

test('a failed carry names its first reason', async () => {
  const { g, r, d } = scene();
  const own = g.child(r, { 'src/b.ts': 'b, a fix' });
  const m = g.merge([own, d]);
  const result = await check(g, m, [approval(r)]);
  expect(result.state).toBe('failure');
  expect(result.description).toBe(`no approval at ${s8(m)}: latest verdict is approved at ${s8(r)}; not carried: ${s8(own)} is no merge of main`);
  // A long path still fits GitHub's 140 characters.
  const long = `src/${'deep/'.repeat(30)}file.ts`;
  const both = scene({ [long]: 'pull request' }, { [long]: 'main' });
  const merged = both.g.merge([both.r, both.d], { [long]: 'both' });
  const cut = await check(both.g, merged, [approval(both.r)]);
  expect(cut.state).toBe('failure');
  expect(cut.description.startsWith(`${notCarried(merged, both.r)}${s8(merged)} changed src/deep/`)).toBe(true);
  expect(cut.description.length).toBeLessThanOrEqual(140);
  // A cut never splits a character: a path with characters outside the basic plane.
  for (let pad = 0; pad < 4; pad++) {
    const wide = `src/${'x'.repeat(pad)}${'\u{1F600}'.repeat(60)}.ts`;
    const s = scene({ [wide]: 'pull request' }, { [wide]: 'main' });
    const m = s.g.merge([s.r, s.d], { [wide]: 'both' });
    const r = await check(s.g, m, [approval(s.r)]);
    expect(r.state).toBe('failure');
    expect(r.description.isWellFormed(), String(pad)).toBe(true);
  }
});

/** A chain of clean merges of main after R, each bringing in one more commit of main. */
function chain(merges: number, mainCommitsPerMerge = 1) {
  const { g, r, d } = scene();
  let head = r;
  let main = d;
  for (let i = 0; i < merges; i++) {
    for (let j = 0; j < mainCommitsPerMerge; j++) main = g.branch('main', g.child(main, { [`docs/n${i}-${j}.md`]: `note ${i} ${j}` }));
    head = g.merge([head, main]);
  }
  return { g, r, head };
}

test('a carry that cannot be decided is no carry: a failed call, a truncated list, an unreadable file, more than 20 commits', async () => {
  const cases: [string, Options][] = [
    ['a failed call', { fail: (path) => path.includes('/git/trees/') }],
    ['a failed compare', { fail: (path) => path.includes('/compare/') }],
    ['a failed branch', { fail: (path) => path.includes('/branches/') }],
    ['a truncated list', { truncate: () => true }],
    ['an unreadable file', { tooLarge: true }],
  ];
  for (const [name, options] of cases) {
    const { g, r, d } = scene();
    const m = g.merge([r, d]);
    const result = await check(g, m, [approval(r)], [], {}, options);
    expect(result.state, name).toBe('failure');
    expect(result.description, name).toContain(`${notCarried(m, r)}could not be decided`);
  }
  const { g, r, head } = chain(21);
  const result = await check(g, head, [approval(r)]);
  expect(result.state).toBe('failure');
  expect(result.description).toBe(`${notCarried(head, r)}could not be decided: more than 20 commits since ${s8(r)}`);
});

test('the carry walks at most 20 commits and reads only the API', async () => {
  const twenty = chain(20);
  const result = await check(twenty.g, twenty.head, [approval(twenty.r)]);
  expect(result.state).toBe('success');
  expect(result.description).toBe(`approved at ${s8(twenty.r)}, carried to ${s8(twenty.head)} over 20 merges of main`);
  // Every call reads the base repository, and the one write is the status.
  for (const call of result.calls) expect(call).toMatch(new RegExp(`^(GET|POST) /repos/${REPO}(/|$)`));
  expect(result.calls.filter((c) => c.startsWith('POST'))).toEqual([`POST /repos/${REPO}/statuses/${twenty.head}`]);
  expect(result.calls.length).toBeLessThanOrEqual(12 * 20 + 20);
  // Main's merged commits do not count towards the 20: one merge that brings in 30 carries.
  const wide = chain(1, 30);
  expect((await check(wide.g, wide.head, [approval(wide.r)])).state).toBe('success');
  // The script reads nothing but the API: no file, no process, no git.
  const script = readFileSync(join(ROOT, 'scripts/review-check.mjs'), 'utf8');
  expect(script).not.toMatch(/child_process|node:fs\/promises|readdirSync|\bgit (?:show|cat-file|log|merge-base)\b/);
  expect([...script.matchAll(/readFileSync\(/g)]).toHaveLength(1);
});

test('without a merge of main since the latest verdict every decision is as before', async () => {
  const { g, base, r, d } = scene();
  const own = g.child(r, { 'src/b.ts': 'b, a fix' });
  const rebased = g.child(d, { 'src/a.ts': 'a, reviewed' });
  const other = g.child(base, { 'docs/x.md': 'another branch' });
  const ofOther = g.merge([r, other]);
  const heads = { 'the reviewed commit': r, 'a commit of its own': own, 'a rebase': rebased, 'a merge of another branch': ofOther };
  const verdicts: [string, unknown[], unknown[]][] = [
    ['no verdict', [], []],
    ['an approval at R', [approval(r)], []],
    ['a request for changes at R', [changesRequested(r)], []],
    ['an approval, then an objection', [approval(r)], [comment(`Requesting changes: one more thing.\n\n${r}`)]],
    ['an approval at the head commit', [], [comment(`**Verdict: approved.**\n\n${own}`)]],
    ['an approval naming no commit', [], [comment('**Verdict: approved.**')]],
  ];
  const labels = [[], ['owner-step']];
  for (const [headName, head] of Object.entries(heads)) {
    for (const [verdictName, reviews, comments] of verdicts) {
      for (const label of labels) {
        for (const ref of ['feature/x', 'owner-step/approve-x']) {
          const name = `${headName}, ${verdictName}, ${label.join() || 'no label'}, ${ref}`;
          const now = await check(g, head, reviews, comments, { labels: label, ref });
          const then = await check(g, head, reviews, comments, { labels: label, ref }, {}, before as typeof present);
          expect(now.state, name).toBe(then.state);
          expect(now.description.startsWith(then.description), `${name}: ${now.description} / ${then.description}`).toBe(true);
          expect(now.description === then.description || now.description.startsWith(`${then.description}; not carried: `), name).toBe(true);
        }
      }
    }
  }
});

test('control characters of a path are escaped in the reason and the log', async () => {
  const path = 'a\n::x\r\t\u001b\u0085';
  const { g, r, d } = scene({ [path]: 'pull request' }, { [path]: 'main' });
  const m = g.merge([r, d], { [path]: 'both' });
  const result = await check(g, m, [approval(r)]);
  expect(result.state).toBe('failure');
  expect(result.description).toBe(`${notCarried(m, r)}${s8(m)} changed a\\x0a::x\\x0d\\x09\\x1b\\x85 on both sides`);
  for (const line of [result.description, ...result.log]) expect(line).not.toMatch(/[\x00-\x1f\x7f-\x9f]/);
});

test('the error status is cut within 140 characters, never splitting a character', async () => {
  const head = 'c'.repeat(40);
  const statuses: { state: string; description: string }[] = [];
  const api = async (method: string, path: string, body?: { state: string; description: string }) => {
    if (method === 'POST') {
      statuses.push(body!);
      return {};
    }
    if (path.endsWith('/pulls/7')) return { number: 7, head: { sha: head, ref: 'x' }, labels: [] };
    throw new Error(`HTTP 502 \n${'\u{1F600}'.repeat(100)}`);
  };
  await expect(present.run({ eventName: 'pull_request_target', event: { pull_request: { number: 7 } }, repo: REPO, api })).rejects.toThrow('HTTP 502');
  expect(statuses).toHaveLength(1);
  expect(statuses[0].state).toBe('error');
  expect(statuses[0].description.length).toBeLessThanOrEqual(140);
  expect(statuses[0].description.isWellFormed()).toBe(true);
  expect(statuses[0].description).not.toMatch(/[\x00-\x1f]/);
});
