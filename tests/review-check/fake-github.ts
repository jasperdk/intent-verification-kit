// The change verdict-carries-merge (#709): a fake GitHub over a small commit graph. It answers
// the reads the review check makes (a pull request, its reviews and comments, permissions,
// the repository, a branch, commits, compares, trees and file contents) as GitHub's REST API
// does, and records the statuses the check sets and every call it makes.
import { createHash } from 'node:crypto';

export const REPO = 'owner/repo';
export const REGULAR = '100644';
export const EXECUTABLE = '100755';

export interface Entry {
  mode: string;
  content: string;
}
/** A change to a path: new content (mode 100644), an entry, or null to delete it. */
export type Change = string | Entry | null;
export interface Meta {
  message?: string;
  author?: string;
  date?: string;
}
interface Commit {
  sha: string;
  parents: string[];
  files: Map<string, Entry>;
  meta: Meta;
}

const sha1 = (text: string) => createHash('sha1').update(text).digest('hex');
const entry = (change: string | Entry): Entry => (typeof change === 'string' ? { mode: REGULAR, content: change } : change);
const same = (a: Entry | undefined, b: Entry | undefined) => a?.mode === b?.mode && a?.content === b?.content;

/** A commit graph. Commit hashes follow from a name and the commit's metadata. */
export class Graph {
  readonly commits = new Map<string, Commit>();
  readonly trees = new Map<string, Map<string, Entry>>();
  readonly branches = new Map<string, string>();
  private count = 0;

  constructor(readonly salt = '') {}

  private add(parents: string[], files: Map<string, Entry>, meta: Meta = {}): string {
    for (const p of parents) if (!this.commits.has(p)) throw new Error(`no commit ${p}`);
    const sha = sha1(`${this.salt}:${this.count++}:${parents.join(',')}:${JSON.stringify(meta)}`);
    this.commits.set(sha, { sha, parents, files, meta });
    return sha;
  }

  private apply(files: Map<string, Entry>, changes: Record<string, Change>): Map<string, Entry> {
    const out = new Map(files);
    for (const [path, change] of Object.entries(changes)) {
      if (change === null) out.delete(path);
      else out.set(path, entry(change));
    }
    return out;
  }

  /** A first commit holding these files. */
  root(files: Record<string, string | Entry>, meta?: Meta): string {
    return this.add([], this.apply(new Map(), files), meta);
  }

  /** A commit on one parent with these changes. */
  child(parent: string, changes: Record<string, Change>, meta?: Meta): string {
    return this.add([parent], this.apply(this.get(parent).files, changes), meta);
  }

  /**
   * A merge commit of these parents, in this order. For two parents its files are git's
   * merge from their merge base: each path from the side that changed it. A path both sides
   * changed takes `resolve`'s content, or throws when it gives none. `resolve` is then applied
   * on top, so it may also give the merge a change of its own. More parents take the first
   * parent's files and `resolve`.
   */
  merge(parents: string[], resolve: Record<string, Change> = {}, meta?: Meta): string {
    let files: Map<string, Entry>;
    if (parents.length === 2) {
      const [ours, theirs] = parents.map((p) => this.get(p).files);
      const base = this.get(this.mergeBase(parents[0], parents[1])).files;
      files = new Map();
      for (const path of new Set([...base.keys(), ...ours.keys(), ...theirs.keys()])) {
        const o = ours.get(path);
        const t = theirs.get(path);
        const b = base.get(path);
        const oursChanged = !same(o, b);
        const theirsChanged = !same(t, b);
        if (oursChanged && theirsChanged && !same(o, t) && !(path in resolve)) throw new Error(`conflict in ${path}: resolve it`);
        const pick = theirsChanged && !oursChanged ? t : o;
        if (pick) files.set(path, pick);
      }
    } else {
      files = new Map(this.get(parents[0]).files);
    }
    return this.add(parents, this.apply(files, resolve), meta);
  }

  /** Points a branch of the base repository at a commit. */
  branch(name: string, sha: string): string {
    this.get(sha);
    this.branches.set(name, sha);
    return sha;
  }

  get(sha: string): Commit {
    const commit = this.commits.get(sha);
    if (!commit) throw new Error(`no commit ${sha}`);
    return commit;
  }

  /** A commit and every commit before it. */
  ancestors(sha: string): Set<string> {
    const seen = new Set<string>();
    const stack = [sha];
    while (stack.length > 0) {
      const next = stack.pop()!;
      if (seen.has(next)) continue;
      seen.add(next);
      stack.push(...this.get(next).parents);
    }
    return seen;
  }

  /** A best common ancestor of two commits, as git picks one. */
  mergeBase(a: string, b: string): string {
    const ofB = this.ancestors(b);
    const common = [...this.ancestors(a)].filter((c) => ofB.has(c));
    const best = common.filter((c) => !common.some((other) => other !== c && this.ancestors(other).has(c)));
    if (best.length === 0) throw new Error(`no merge base of ${a} and ${b}`);
    return best[0];
  }

  /** The hash of a commit's tree, registering the tree. */
  treeOf(sha: string): string {
    const files = this.get(sha).files;
    const tree = sha1(JSON.stringify([...files].sort(([x], [y]) => x.localeCompare(y))));
    this.trees.set(tree, files);
    return tree;
  }
}

export interface PullRequest {
  head: string;
  ref?: string;
  base?: string;
  labels?: string[];
  title?: string;
  body?: string;
  /** The login GitHub gives as the pull request's author (change reviewer-verdict). */
  user?: string;
}

export interface Options {
  /** A call that answers HTTP 502. */
  fail?: (path: string) => boolean;
  /** A tree whose list GitHub cut short. */
  truncate?: (tree: string) => boolean;
  /** Content too large for the contents API, which then gives none. */
  tooLarge?: boolean;
  /** The default branch's name. */
  defaultBranch?: string;
  /** The GitHub logins linked to a commit's author and committer (change reviewer-verdict). */
  logins?: Record<string, { author?: string; committer?: string }>;
  /** The comments on a commit, as GitHub's API gives them. */
  commitComments?: Record<string, unknown[]>;
  /** How many of the pull request's commits GitHub lists, when fewer than it has. */
  listed?: number;
}

export class HttpError extends Error {}

/** A fake GitHub API for one pull request, #7, over a graph. */
export function github(graph: Graph, pr: PullRequest, reviews: unknown[] = [], comments: unknown[] = [], options: Options = {}) {
  const statuses: { sha: string; body: Record<string, string> }[] = [];
  const calls: string[] = [];
  const defaultBranch = options.defaultBranch ?? 'main';
  const page = (path: string, all: unknown[]) => ((new URL(path, 'https://x').searchParams.get('page') ?? '1') === '1' ? all : []);
  const notFound = (method: string, path: string): never => {
    throw new HttpError(`${method} ${path}: HTTP 404`);
  };
  const known = (sha: string, method: string, path: string) => (graph.commits.has(sha) ? sha : notFound(method, path));
  const commitBody = (sha: string) => {
    const c = graph.get(sha);
    const tree = graph.treeOf(sha);
    return {
      sha,
      tree: { sha: tree },
      parents: c.parents.map((p) => ({ sha: p })),
      message: c.meta.message ?? 'a commit',
      author: { name: c.meta.author ?? 'someone', email: 'x@example.test', date: c.meta.date ?? '2026-12-20T10:00:00Z' },
      committer: { name: c.meta.author ?? 'someone', email: 'x@example.test', date: c.meta.date ?? '2026-12-20T10:00:00Z' },
    };
  };
  /** The pull request's commits as GitHub lists them: reachable from the head, not from the base branch, oldest first. */
  const ownCommits = () => {
    const baseTip = graph.branches.get(pr.base ?? defaultBranch);
    const onBase = baseTip ? graph.ancestors(baseTip) : new Set<string>();
    return [...graph.ancestors(pr.head)].filter((c) => !onBase.has(c)).reverse();
  };
  const user = (login: string | undefined) => (login === undefined ? null : { login, type: login.endsWith('[bot]') ? 'Bot' : 'User' });
  const listedCommit = (sha: string) => {
    const c = commitBody(sha);
    return { sha, author: user(options.logins?.[sha]?.author), committer: user(options.logins?.[sha]?.committer), parents: c.parents, commit: { message: c.message, author: c.author, committer: c.committer } };
  };
  const pull = () => ({
    number: 7,
    state: 'open',
    user: { login: pr.user ?? 'author' },
    commits: ownCommits().length,
    title: pr.title ?? 'A pull request',
    body: pr.body ?? '',
    head: { sha: pr.head, ref: pr.ref ?? 'feature/x', repo: { full_name: REPO } },
    base: { ref: pr.base ?? defaultBranch, repo: { full_name: REPO, default_branch: defaultBranch } },
    labels: (pr.labels ?? []).map((name) => ({ name })),
  });

  const api = async (method: string, path: string, body?: Record<string, string>) => {
    calls.push(`${method} ${path}`);
    if (options.fail?.(path)) throw new HttpError(`${method} ${path}: HTTP 502`);
    const prefix = `/repos/${REPO}`;
    if (!path.startsWith(prefix)) return notFound(method, path);
    const rest = path.slice(prefix.length);
    let m: RegExpMatchArray | null;
    if (method === 'POST' && (m = rest.match(/^\/statuses\/([0-9a-f]{40})$/))) {
      statuses.push({ sha: m[1], body: body! });
      return {};
    }
    if (method !== 'GET') return notFound(method, path);
    if (rest === '') return { full_name: REPO, default_branch: defaultBranch };
    if (rest === '/pulls/7') return pull();
    if (rest.startsWith('/pulls/7/reviews?')) return page(rest, reviews);
    if (rest.startsWith('/pulls/7/commits?')) return page(rest, ownCommits().slice(0, options.listed).map(listedCommit));
    if ((m = rest.match(/^\/commits\/([0-9a-f]{40})\/comments\?/))) return page(rest, options.commitComments?.[known(m[1], method, path)] ?? []);
    if ((m = rest.match(/^\/commits\/([0-9a-f]{40})\/pulls$/))) return ownCommits().includes(known(m[1], method, path)) ? [pull()] : [];
    if (rest.startsWith('/issues/7/comments?')) return page(rest, comments);
    if (rest.startsWith('/pulls?')) return page(rest, [pull()]);
    if ((m = rest.match(/^\/collaborators\/([^/]+)\/permission$/))) return { permission: m[1] === 'owner' ? 'admin' : 'read' };
    if ((m = rest.match(/^\/branches\/([^/?]+)$/))) {
      const sha = graph.branches.get(decodeURIComponent(m[1]));
      return sha ? { name: decodeURIComponent(m[1]), commit: { sha } } : notFound(method, path);
    }
    if ((m = rest.match(/^\/git\/commits\/([0-9a-f]{40})$/))) return commitBody(known(m[1], method, path));
    if ((m = rest.match(/^\/commits\/([0-9a-f]{40})$/))) {
      const c = commitBody(known(m[1], method, path));
      return { sha: c.sha, parents: c.parents, commit: { message: c.message, tree: c.tree, author: c.author, committer: c.committer } };
    }
    if ((m = rest.match(/^\/compare\/([0-9a-f]{40})\.\.\.([0-9a-f]{40})$/))) {
      const base = known(m[1], method, path);
      const head = known(m[2], method, path);
      const ofHead = graph.ancestors(head);
      const ofBase = graph.ancestors(base);
      const aheadBy = [...ofHead].filter((c) => !ofBase.has(c)).length;
      const behindBy = [...ofBase].filter((c) => !ofHead.has(c)).length;
      const status = base === head ? 'identical' : behindBy === 0 ? 'ahead' : aheadBy === 0 ? 'behind' : 'diverged';
      const mergeBase = graph.mergeBase(base, head);
      return {
        status,
        ahead_by: aheadBy,
        behind_by: behindBy,
        total_commits: aheadBy,
        base_commit: { sha: base, commit: { tree: { sha: graph.treeOf(base) } } },
        merge_base_commit: { sha: mergeBase, commit: { tree: { sha: graph.treeOf(mergeBase) } } },
        commits: [],
        files: [],
      };
    }
    if ((m = rest.match(/^\/git\/trees\/([0-9a-f]{40})\?recursive=1$/))) {
      const files = graph.trees.get(m[1]) ?? notFound(method, path);
      const folders = new Set<string>();
      for (const p of files.keys()) {
        const parts = p.split('/');
        for (let i = 1; i < parts.length; i++) folders.add(parts.slice(0, i).join('/'));
      }
      const tree = [
        ...[...folders].map((p) => ({ path: p, mode: '040000', type: 'tree', sha: sha1(`tree:${m![1]}:${p}`) })),
        ...[...files].map(([p, e]) => ({ path: p, mode: e.mode, type: 'blob', sha: sha1(`blob:${e.content}`), size: e.content.length })),
      ].sort((a, b) => a.path.localeCompare(b.path));
      return { sha: m[1], tree, truncated: options.truncate?.(m[1]) ?? false };
    }
    if ((m = rest.match(/^\/contents\/([^?]+)\?ref=([0-9a-f]{40})$/))) {
      const file = graph.get(known(m[2], method, path)).files.get(decodeURIComponent(m[1]));
      if (!file) return notFound(method, path);
      if (options.tooLarge) return { type: 'file', encoding: 'none', content: '', size: file.content.length };
      return { type: 'file', encoding: 'base64', content: Buffer.from(file.content).toString('base64').replace(/(.{60})/g, '$1\n'), size: file.content.length };
    }
    return notFound(method, path);
  };
  return { api, statuses, calls };
}
