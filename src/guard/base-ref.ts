// strict-base (#843): a base name, or the default branch, is read as exactly the one ref it
// means and peeled to a commit; a name git could read as another ref is refused. Every place
// that takes a base asks here once and hands git only the commit from then on.

import { statSync } from 'node:fs';
import { join } from 'node:path';

/** The caller's git: stdout on exit 0, null on any failure. */
export type GitText = (args: string[]) => string | null;

export type BaseRead =
  | { ok: true; commit: string; ref: string | null }
  | { ok: false; missing: boolean; problem: string; fix: string };

export type DefaultBranchRead = (BaseRead & { ok: true; name: string }) | (BaseRead & { ok: false });

/** Git's rules for a short name, in the order it tries them (git rev-parse --help, "SPECIFYING REVISIONS"). */
const RULES = ['%s', 'refs/%s', 'refs/tags/%s', 'refs/heads/%s', 'refs/remotes/%s', 'refs/remotes/%s/HEAD'];

function kindOf(ref: string): string {
  if (!ref.startsWith('refs/')) return 'a ref outside refs/';
  if (ref.startsWith('refs/tags/')) return 'a tag';
  if (ref.startsWith('refs/heads/')) return 'a local branch';
  if (ref.startsWith('refs/remotes/')) return ref.endsWith('/HEAD') ? "a remote's HEAD" : 'a remote-tracking branch';
  return 'a ref directly under refs/';
}

/** What a read needs of the repository, asked of git once per git function: the hooks share a time budget. */
interface View {
  /** Every ref under refs/ by its full name, with the object it names (a symbolic ref: its target's). */
  refs: Map<string, string>;
  /** The repository's git folder and its common folder. */
  dirs: string[];
  /** The length of a full hash in the repository's object format. */
  length: number;
  remotes: string[];
}

const views = new WeakMap<GitText, View>();

function viewOf(run: GitText): View {
  const known = views.get(run);
  if (known !== undefined) return known;
  const lines = (args: string[]) => (run(args) ?? '').split('\n').map((line) => line.trim()).filter(Boolean);
  const [format, ...dirs] = lines(['rev-parse', '--show-object-format', '--absolute-git-dir', '--path-format=absolute', '--git-common-dir']);
  const refs = new Map<string, string>();
  for (const line of lines(['for-each-ref', '--format=%(objectname) %(refname)'])) {
    const space = line.indexOf(' ');
    if (space > 0) refs.set(line.slice(space + 1), line.slice(0, space));
  }
  const view = { refs, dirs, length: format === 'sha256' ? 64 : 40, remotes: lines(['remote']) };
  views.set(run, view);
  return view;
}

/** Whether `ref` exists by that exact name. */
function exists(run: GitText, ref: string): boolean {
  const view = viewOf(run);
  if (ref.startsWith('refs/')) return view.refs.has(ref);
  // A name outside refs/, which git tries before any other. It counts when git takes the name as
  // itself, and also when a file of that name is in the repository's git folder or its common folder,
  // whatever this git does with it: the refusal is by existence, not by one git version's reading.
  if (run(['rev-parse', '--verify', '--quiet', '--symbolic-full-name', ref])?.trim() === ref) return true;
  return view.dirs.some((dir) => {
    try {
      return statSync(join(dir, ...ref.split('/'))).isFile();
    } catch {
      return false;
    }
  });
}

/** The refs other than `target` that git would try for any of `names`. */
function lookAlikes(run: GitText, names: string[], target: string | null): string[] {
  const found = new Set<string>();
  for (const name of names) {
    for (const rule of RULES) {
      const ref = rule.replace('%s', name);
      if (ref !== target && exists(run, ref)) found.add(ref);
    }
  }
  return [...found];
}

const listed = (refs: string[]) => refs.map((ref) => `${kindOf(ref)} (${ref})`).join(', ');

const CLEAR =
  'delete the other ref (git show-ref lists every ref), or name the base by its full hash';

/** The one ref `target` as a commit, or a refusal; `name` is what the caller was given. */
function readExactly(run: GitText, name: string, target: string, others: string[]): BaseRead {
  if (others.length > 0) {
    return {
      ok: false,
      missing: false,
      problem: `The base "${name}" is ambiguous: ${listed(others)} ${others.length === 1 ? 'shares' : 'share'} its name with ${target}, and git could read ${others.length === 1 ? 'it' : 'one of them'} in its place`,
      fix: CLEAR,
    };
  }
  const oid = viewOf(run).refs.get(target);
  const commit = oid ? run(['rev-parse', '--verify', '--quiet', `${oid}^{commit}`])?.trim() : undefined;
  if (commit) return { ok: true, commit, ref: target };
  const remote = /^refs\/remotes\/([^/]+)\//.exec(target)?.[1];
  const abbreviated = /^[0-9a-f]{4,}$/.test(name);
  return {
    ok: false,
    missing: true,
    problem:
      `The base "${name}" does not resolve as ${target}` +
      (oid ? ', which is no commit' : '') +
      (abbreviated ? '; an abbreviated hash is refused' : ''),
    fix: remote
      ? `fetch it (git fetch ${remote}), or name a ref this repository has`
      : abbreviated
        ? 'give the full hash of the commit'
        : 'name a remote-tracking branch <remote>/<branch> of a configured remote, a local branch, a full ref name or a full hash',
  };
}

/**
 * Read a base name strictly: a full hash of the repository's object format as that commit; a
 * name under `refs/` as itself; a name whose first segment is a configured remote as
 * `refs/remotes/<name>`; any other name as `refs/heads/<name>`. Any other ref git would try for
 * the name makes it a refusal, as does a name that does not resolve that way.
 */
export function readBase(run: GitText, name: string): BaseRead {
  const malformed = (problem: string): BaseRead => ({
    ok: false,
    missing: false,
    problem,
    fix: 'name a remote-tracking branch <remote>/<branch> of a configured remote, a local branch, a full ref name or a full hash',
  });
  if (name === '' || name.startsWith('-')) return malformed(`"${name}" is no base name`);
  // HEAD and the names like it (ORIG_HEAD, FETCH_HEAD) are git's own pointers, no branch: refused
  // by name, so the message never asks to delete one.
  if (/^[A-Z_]*HEAD$/.test(name)) {
    return {
      ok: false,
      missing: false,
      problem: `The base "${name}" is no branch: a base is read strictly, as a remote-tracking branch, a local branch, a full ref name or a full hash`,
      fix: `give its full hash (git rev-parse ${name}) or a full ref name (refs/…)`,
    };
  }
  const { length, remotes } = viewOf(run);
  if (name.length === length && /^[0-9a-f]+$/.test(name)) {
    const others = lookAlikes(run, [name], null);
    if (others.length > 0) {
      return { ok: false, missing: false, problem: `The base "${name}" is ambiguous: ${listed(others)} ${others.length === 1 ? 'shares' : 'share'} its name`, fix: CLEAR };
    }
    const commit = run(['rev-parse', '--verify', '--quiet', `${name}^{commit}`])?.trim();
    if (commit) return { ok: true, commit, ref: null };
    return { ok: false, missing: true, problem: `The base "${name}" is not a commit of this repository`, fix: 'fetch the base branch with its history, then name it' };
  }
  if (run(['check-ref-format', '--allow-onelevel', name]) === null) return malformed(`"${name}" is no ref name`);
  const slash = name.indexOf('/');
  const target = name.startsWith('refs/')
    ? name
    : slash > 0 && remotes.includes(name.slice(0, slash))
      ? `refs/remotes/${name}`
      : `refs/heads/${name}`;
  return readExactly(run, name, target, lookAlikes(run, [name], target));
}

/**
 * The default branch of `remote`, as its `HEAD` names it, read strictly: `null` when the remote
 * names none or the branch it names is not there (no default branch, as before). A ref that
 * shares the branch's full name or its short name (`<remote>/<branch>`) is a refusal.
 */
export function readDefaultBranch(run: GitText, remote = 'origin'): DefaultBranchRead | null {
  const target = run(['symbolic-ref', '-q', `refs/remotes/${remote}/HEAD`])?.trim();
  if (!target || !target.startsWith('refs/remotes/')) return null;
  const name = target.slice('refs/remotes/'.length);
  const read = readExactly(run, name, target, lookAlikes(run, [name, target], target));
  if (read.ok) return { ...read, name };
  return read.missing ? null : read;
}

/** The refusal as one message, for a caller that has a single line to give. */
export function refusalText(read: BaseRead & { ok: false }): string {
  return `${read.problem}: ${read.fix}`;
}
