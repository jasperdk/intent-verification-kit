import { lstatSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { asText, CONFIG_PATH, readYaml } from '../project.js';
import { leadsTo, SKIPPED } from './fingerprint.js';

/**
 * Zones: the path patterns listed under `force_high` in `openintend/config.yaml`. A
 * pull request that touches a file in a zone needs a change at `high` risk behind it
 * (see `guard.ts`). Everything here follows from paths and patterns alone.
 *
 * Syntax: `*` matches within one segment, `?` one character other than `/`; `**` as
 * a whole segment matches any number of segments (zero included), elsewhere any
 * characters; a pattern also matches every file under a folder it matches.
 */

export interface Zones {
  /** The valid patterns, in the order they are listed. */
  patterns: string[];
  /** One message per value that is not a valid pattern list or pattern. */
  issues: string[];
}

/** Why a pattern is not valid, or null when it is. */
export function patternProblem(pattern: unknown): string | null {
  if (typeof pattern !== 'string' || pattern === '') return `"${asText(pattern)}" is not a path pattern`;
  if (pattern.startsWith('/')) return `"${pattern}" starts with "/": patterns are relative to the project root`;
  if (pattern.includes('\\')) return `"${pattern}" holds a backslash: separate segments with "/"`;
  const segments = pattern.split('/');
  if (segments.includes('')) return `"${pattern}" has an empty segment`;
  if (segments.some((s) => s === '.' || s === '..')) return `"${pattern}" has a "." or ".." segment`;
  return null;
}

/** The zones of a `force_high` value. A missing key, an empty value and `[]` are no zones. */
export function zonesOf(value: unknown): Zones {
  if (value === undefined || value === null) return { patterns: [], issues: [] };
  if (!Array.isArray(value)) {
    return { patterns: [], issues: [`force_high must be a list of path patterns, not "${asText(value)}"`] };
  }
  const patterns: string[] = [];
  const issues: string[] = [];
  for (const entry of value as unknown[]) {
    const problem = patternProblem(entry);
    if (problem) issues.push(`force_high: ${problem}`);
    else patterns.push(entry as string);
  }
  return { patterns, issues };
}

/** The zones of the project at `root`. A config that does not read gives no zones and says why. */
export function zonesIn(root: string): Zones {
  try {
    return zonesOf(readYaml(join(root, CONFIG_PATH), 'openintend/config.yaml').force_high);
  } catch (cause) {
    return { patterns: [], issues: [cause instanceof Error ? cause.message : String(cause)] };
  }
}

/** A token of a pattern: a literal character, `?`, `*`, `**` (any characters) or a `**` segment (any folders). */
type Token = { kind: 'lit'; char: string } | { kind: 'q' } | { kind: 'star' } | { kind: 'glob' } | { kind: 'dirs' };

function tokens(pattern: string): Token[] {
  const out: Token[] = [];
  for (let i = 0; i < pattern.length; i++) {
    const char = pattern[i];
    if (char === '*' && pattern[i + 1] === '*') {
      const wholeSegment = (i === 0 || pattern[i - 1] === '/') && (i + 2 === pattern.length || pattern[i + 2] === '/');
      if (wholeSegment && pattern[i + 2] === '/') {
        out.push({ kind: 'dirs' });
        i += 2;
      } else {
        out.push({ kind: 'glob' });
        i += 1;
      }
    } else if (char === '*') out.push({ kind: 'star' });
    else if (char === '?') out.push({ kind: 'q' });
    else out.push({ kind: 'lit', char });
  }
  return out;
}

const SOURCE: Record<Exclude<Token['kind'], 'lit'>, string> = {
  q: '[^/]',
  star: '[^/]*',
  glob: '.*',
  dirs: '(?:.*/)?',
};

const matchers = new Map<string, RegExp>();

/** The regular expression for a pattern: the pattern itself, or anything under it. */
function matcher(pattern: string): RegExp {
  let re = matchers.get(pattern);
  if (!re) {
    const core = tokens(pattern)
      .map((t) => (t.kind === 'lit' ? t.char.replace(/[.+^${}()|[\]\\]/g, '\\$&') : SOURCE[t.kind]))
      .join('');
    re = new RegExp(`^${core}(?:/.*)?$`, 's');
    matchers.set(pattern, re);
  }
  return re;
}

/** The first zone a project-relative path is in, or undefined. */
export function inZone(patterns: readonly string[], path: string): string | undefined {
  return patterns.find((pattern) => matcher(pattern).test(path));
}

/**
 * The project-relative paths of the files (and links) a pattern matches, found under
 * its leading literal segments; `.git` and `node_modules` folders are skipped. A link the
 * pattern does not match itself is gone through when it leads to a folder of the project.
 */
export function matchingFiles(root: string, pattern: string): string[] {
  const segments = pattern.split('/');
  const literal: string[] = [];
  for (const segment of segments) {
    if (/[*?]/.test(segment)) break;
    literal.push(segment);
  }
  const found: string[] = [];
  /** `through`: the folders links led to on the way here, so that a link back into one ends there. */
  const visit = (rel: string, through: readonly string[]) => {
    const abs = join(root, rel);
    let stat;
    try {
      stat = lstatSync(abs);
    } catch {
      return;
    }
    const matches = rel !== '' && matcher(pattern).test(rel);
    let inside = through;
    if (stat.isSymbolicLink() && !matches) {
      const target = leadsTo(root, rel);
      if (target === null || through.includes(target) || !statSync(abs).isDirectory()) return;
      inside = [...through, target];
    } else if (!stat.isDirectory()) {
      if (matches) found.push(rel);
      return;
    }
    for (const entry of readdirSync(abs)) {
      if (!SKIPPED.has(entry)) visit(rel === '' ? entry : `${rel}/${entry}`, inside);
    }
  };
  visit(literal.join('/'), []);
  return found.sort();
}

/**
 * True when every path `narrower` matches, `wider` matches too, decided from the two
 * patterns alone. Sound, not complete: where it cannot show it, it answers false.
 */
export function covers(wider: string, narrower: string): boolean {
  if (wider === narrower) return true;
  const p = tokens(wider);
  const q = tokens(narrower);
  const isSlash = (t: Token | undefined) => t?.kind === 'lit' && t.char === '/';
  /** A token of q that a `*` of p covers: anything but `/`, `**` and a `**` folder. */
  const inSegment = (t: Token) => (t.kind === 'lit' ? t.char !== '/' : t.kind === 'q' || t.kind === 'star');
  /** q[from, to) only ever matches nothing or text that ends in `/`. */
  const folders = (from: number, to: number) => {
    let end = to;
    while (end > from && q[end - 1].kind === 'dirs') end--;
    return end === from || isSlash(q[end - 1]);
  };
  const memo = new Map<number, boolean>();
  const go = (i: number, j: number): boolean => {
    const key = i * (q.length + 1) + j;
    const known = memo.get(key);
    if (known !== undefined) return known;
    let result = false;
    if (i === p.length) {
      // What is left of q, and anything under it, is under p's folder.
      result = j === q.length || isSlash(q[j]);
    } else {
      const t = p[i];
      if (t.kind === 'lit') result = j < q.length && q[j].kind === 'lit' && (q[j] as { char: string }).char === t.char && go(i + 1, j + 1);
      else if (t.kind === 'q') result = j < q.length && inSegment(q[j]) && q[j].kind !== 'star' && go(i + 1, j + 1);
      else if (t.kind === 'star') {
        for (let k = j; ; k++) {
          if (go(i + 1, k)) {
            result = true;
            break;
          }
          if (k === q.length || !inSegment(q[k])) break;
        }
      } else if (t.kind === 'glob') {
        for (let k = j; k <= q.length && !result; k++) result = go(i + 1, k);
      } else {
        for (let k = j; k <= q.length && !result; k++) result = folders(j, k) && go(i + 1, k);
      }
    }
    memo.set(key, result);
    return result;
  };
  return go(0, 0);
}
