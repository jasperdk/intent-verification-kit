/**
 * The affected run (verify-affected): the project-wide `verify` limited to the checks the
 * changed files can affect, by rules the project declares under `verify.affected`. Reading
 * only: nothing here writes a file.
 */
import { defaultBranch } from '../archive/default-branch.js';
import { git } from '../change/history.js';
import { inZone, matchingFiles } from '../guard/zones.js';
import type { AffectedRule } from './affected-rules.js';
import { placeWith, type TestRunner, VITEST } from './selection.js';

export { type AffectedRule, affectedRulesOf } from './affected-rules.js';

export type Changed =
  | { ok: true; base: string; mergeBase: string; files: string[] }
  | { ok: false; base: string | null; reason: string };

/**
 * The files that differ between the merge base of `since` (default: the default branch on
 * origin) and HEAD, and the working tree: committed, staged, unstaged and untracked files
 * that are not ignored, deletions included, a rename as both its paths.
 */
export function changedFiles(root: string, since?: string): Changed {
  if (git(root, ['rev-parse', '--git-dir']) === null) return { ok: false, base: since ?? null, reason: 'git cannot read the project: it is not in a git repository' };
  const base = since ?? defaultBranch(root);
  if (base === null) {
    return { ok: false, base: null, reason: 'origin has no default branch (origin/HEAD): run git remote set-head origin --auto, or give --since <ref>' };
  }
  if (git(root, ['rev-parse', '--verify', '--quiet', `${base}^{commit}`]) === null) return { ok: false, base, reason: `${base} is not a commit` };
  const mergeBase = git(root, ['merge-base', base, 'HEAD'])?.trim();
  if (!mergeBase) return { ok: false, base, reason: `no merge base of ${base} and HEAD` };
  const diff = git(root, ['diff', '--name-only', '-z', '--no-renames', '--relative', mergeBase]);
  const untracked = git(root, ['ls-files', '-z', '--others', '--exclude-standard']);
  if (diff === null || untracked === null) return { ok: false, base, reason: 'git cannot list the changed files' };
  const files = [...new Set([...diff.split('\0'), ...untracked.split('\0')].filter((f) => f !== ''))].sort();
  return { ok: true, base, mergeBase, files };
}

/** Files whose change can alter what every check does. */
const EVERYTHING = new Set([
  'ivk/config.yaml',
  'package.json',
  'package-lock.json',
  'npm-shrinkwrap.json',
  'yarn.lock',
  'pnpm-lock.yaml',
  'bun.lock',
  'bun.lockb',
]);

export const EVERY = 'every check runs';
export const UNNAMED = 'no rule names it';

export interface AffectedSelection {
  /** Why every check runs; absent when the rules decided. */
  every?: string;
  /** Each command that runs, with why. */
  by: Map<string, string>;
  /** The commands left out, in the order given. */
  left: string[];
}

/** The rules that name a command: a test selection with file filters, each filter matched by one of the rule's `tests`. */
function namingRules(command: string, rules: readonly AffectedRule[], runners: readonly TestRunner[]): { rules: AffectedRule[]; filters: string[] } {
  const { placement } = placeWith(command, runners);
  if (placement.kind !== 'selection' || placement.filters.length === 0) return { rules: [], filters: [] };
  const filters = placement.filters;
  return { rules: rules.filter((r) => filters.every((f) => inZone(r.tests, f) !== undefined)), filters };
}

/** Which commands an affected run runs for the changed files and rules; pure. */
export function selectAffected(
  commands: readonly string[],
  changed: readonly string[],
  rules: readonly AffectedRule[],
  runners: readonly TestRunner[],
): AffectedSelection {
  if (changed.length === 0) return { by: new Map(), left: [...commands] };
  const everything = (every: string): AffectedSelection => ({ every, by: new Map(commands.map((c) => [c, EVERY])), left: [] });
  if (rules.length === 0) return everything('the project declares no affected rule');
  for (const path of changed) {
    if (EVERYTHING.has(path)) return everything(`${path} changed`);
    if (!rules.some((r) => inZone(r.paths, path) !== undefined)) return everything(`${path} matches no affected rule`);
  }
  const by = new Map<string, string>();
  const left: string[] = [];
  for (const command of commands) {
    const named = namingRules(command, rules, runners);
    if (named.rules.length === 0) {
      by.set(command, UNNAMED);
      continue;
    }
    const path = changed.find((p) => named.rules.some((r) => inZone(r.paths, p) !== undefined));
    if (path !== undefined) {
      by.set(command, `selected by ${path}`);
      continue;
    }
    const own = changed.find((p) => named.filters.some((f) => p.toLowerCase().includes(f.toLowerCase())));
    if (own !== undefined) by.set(command, `its test file ${own} changed`);
    else left.push(command);
  }
  return { by, left };
}

/** A name the built-in Vitest runner takes as a test file. */
const VITEST_FILE = /\.(test|spec)\.(c|m)?[jt]sx?$/;
const SAFE = /^[A-Za-z0-9._/-]+$/;

export const UNNAMED_FILE = 'no check names this test file';

/**
 * The Vitest test files under `testPaths` that no command's filters select, each as the
 * command that runs it with the built-in runner.
 */
export function unnamedTestFiles(root: string, testPaths: readonly string[], commands: readonly string[], runners: readonly TestRunner[]): string[] {
  const filters = commands.flatMap((c) => {
    const { placement } = placeWith(c, runners);
    return placement.kind === 'selection' ? [placement.filters] : [];
  });
  const files = [...new Set(testPaths.flatMap((p) => matchingFiles(root, p)))].filter((f) => VITEST_FILE.test(f)).sort();
  const named = (file: string) => filters.some((fs) => fs.length === 0 || fs.some((f) => file.toLowerCase().includes(f.toLowerCase())));
  return files.filter((f) => !named(f)).map((f) => `${VITEST.prefix.join(' ')} ${SAFE.test(f) ? f : `'${f.replace(/'/g, `'\\''`)}'`}`);
}
