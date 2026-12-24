// untrusted-pull-requests, "Honest work passes as before": the new rules, applied to every
// pull request merged into this repository's default branch, find nothing. Read from git's
// objects alone, so that it takes seconds. CI's shallow checkout holds less history, and a
// replay's temporary checkout none: the test then checks what it has.
import { execFileSync } from 'node:child_process';
import { expect, test } from 'vitest';
import { parse } from 'yaml';
import { inZone, zonesOf } from '../../src/guard/zones.js';
import { REPO } from '../helpers/build.js';

const git = (...args: string[]) => execFileSync('git', args, { cwd: REPO, encoding: 'utf8', maxBuffer: 1 << 30, stdio: ['ignore', 'pipe', 'ignore'] });
const tryGit = (...args: string[]) => {
  try {
    return git(...args);
  } catch {
    return null;
  }
};
/**
 * The default branch this change was built on: the history the constraint speaks of. Merges
 * after it may hold owner steps the new rules report on purpose, such as a labelled lowering
 * of a default, so the scan never goes past it.
 */
const BUILT_ON = '78a88890f63e687852e7ab01221bced347927c6c';
/**
 * The default branch linked-change-folders was built on: its rule, a link in the project folder
 * also where it leads inside the project, is held against every commit up to here.
 */
const LINKS_BUILT_ON = '1152e5316e6ae6886b8be1c743397bb2502923a4';
const FOLDERS = ['ivk', 'openintend'];
const HOOKS = ['.claude/settings.json', '.claude/settings.local.json', '.github/workflows/ivk-guard.yml', '.github/workflows/openintend-guard.yml'];
const inProject = (path: string) => FOLDERS.some((f) => path === f || path.startsWith(`${f}/`));
/** What a prompt marks: the same set as src/visible.ts. */
const MARKED = /(?![\n\t\u200c\u200d])[\p{Cc}\p{Cf}\u00ad\u034f\u180e\u2028\u2029\ufe00-\ufe0e\u{e0000}-\u{e007f}\u{e0100}-\u{e01ef}]/u;

function config(commit: string): Record<string, any> {
  for (const folder of FOLDERS) {
    const text = tryGit('show', `${commit}:${folder}/config.yaml`);
    if (text !== null) {
      try {
        return parse(text) ?? {};
      } catch {
        return {};
      }
    }
  }
  return {};
}
const RANK: Record<string, number> = { low: 0, standard: 1, high: 2 };
const defaultRisk = (c: Record<string, any>) => RANK[String(c.default_risk ?? 'standard')] ?? 1;
const replays = (c: Record<string, any>) => c.verify?.replay_required === true && Array.isArray(c.verify?.test_paths) && c.verify.test_paths.length > 0;

test('no pull request merged before gets a new finding', () => {
  const found: string[] = [];
  const full = tryGit('rev-parse', '--is-shallow-repository')?.trim() === 'false';
  const present = tryGit('cat-file', '-e', `${BUILT_ON}^{commit}`) !== null;
  // A full clone has to hold it; a shallow clone or a replay's checkout may not, and then checks nothing.
  if (full) expect(present, `${BUILT_ON} is not in this clone`).toBe(true);
  if (!present) return;
  // Links, submodules and marked characters in any version of the project folder and the hook files.
  const raw = tryGit('log', BUILT_ON, '-m', '--raw', '--no-renames', '--no-abbrev', '--format=@%h', '--root') ?? '';
  const texts = new Map<string, string>();
  for (const line of raw.split('\n')) {
    const m = /^:\d+ (\d+) \w+ (\w+) \w\t(.*)$/.exec(line);
    if (!m) continue;
    const [, mode, sha, path] = m;
    const watched = inProject(path) || HOOKS.includes(path);
    if (watched && (mode === '120000' || mode === '160000')) found.push(`${path}: mode ${mode}`);
    if (mode !== '000000' && inProject(path) && /\.(md|ya?ml|txt)$/.test(path)) texts.set(sha, path);
  }
  // linked-change-folders: no version of the project folder since then holds a link either, wherever it leads.
  const later = tryGit('cat-file', '-e', `${LINKS_BUILT_ON}^{commit}`) !== null;
  if (full) expect(later, `${LINKS_BUILT_ON} is not in this clone`).toBe(true);
  if (later) {
    const since = tryGit('log', `${BUILT_ON}..${LINKS_BUILT_ON}`, '-m', '--raw', '--no-renames', '--no-abbrev', '--format=@%h') ?? '';
    for (const line of since.split('\n')) {
      const m = /^:\d+ (\d+) \w+ \w+ \w\t(.*)$/.exec(line);
      if (m && m[1] === '120000' && inProject(m[2])) found.push(`${m[2]}: a link in the project folder`);
    }
  }
  // All versions in one call: `git cat-file --batch` gives each as a header line and its bytes.
  const shas = [...texts.keys()];
  const batch = shas.length === 0 ? Buffer.alloc(0) : execFileSync('git', ['cat-file', '--batch'], { cwd: REPO, input: `${shas.join('\n')}\n`, maxBuffer: 1 << 30 });
  let at = 0;
  for (const sha of shas) {
    const end = batch.indexOf(10, at);
    const size = Number(batch.subarray(at, end).toString().split(' ')[2]);
    if (MARKED.test(batch.subarray(end + 1, end + 1 + size).toString('utf8'))) found.push(`${texts.get(sha)}: a character a prompt marks`);
    at = end + 1 + size + 1;
  }

  // Every merge on the first-parent line, judged by the rules of the tip it was merged into.
  const merges = (tryGit('rev-list', '--merges', '--first-parent', '--parents', BUILT_ON) ?? '').trim().split('\n').filter(Boolean);
  for (const line of merges) {
    const [merge, tip, head] = line.split(' ');
    const start = tryGit('merge-base', tip, head)?.trim();
    if (!start) continue;
    const changed = git('diff', '--name-only', '--no-renames', '-z', start, head).split('\0').filter(Boolean);
    const [before, now, after] = [config(start), config(tip), config(head)];
    const zones = (c: Record<string, any>) => zonesOf(c.force_high).patterns;
    const old = [...zones(before), ...zones(after)];
    const added = zones(now).filter((zone) => !old.includes(zone));
    for (const path of changed) if (inZone(added, path) && !inZone(old, path)) found.push(`${merge}: ${path} in a zone of the tip only`);
    for (const key of ['on', 'publish']) if (JSON.stringify(now[key]) !== JSON.stringify(before[key])) found.push(`${merge}: ${key} differs at the tip`);
    for (const path of HOOKS) if (changed.includes(path) && tryGit('cat-file', '-e', `${start}:${path}`) === null && tryGit('cat-file', '-e', `${tip}:${path}`) !== null) found.push(`${merge}: ${path} new at the tip`);
    if (defaultRisk(after) < defaultRisk(before) || (replays(before) && !replays(after))) found.push(`${merge}: a weaker default`);
    const top = (c: string) => (tryGit('ls-tree', '--name-only', c) ?? '').split('\n').filter((name) => FOLDERS.includes(name.toLowerCase()));
    if (top(head).length > 1) found.push(`${merge}: two project folders`);
  }
  if (full) expect(merges.length).toBeGreaterThan(200);
  expect(found).toEqual([]);
});
