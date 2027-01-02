import { spawnSync } from 'node:child_process';
import { existsSync, realpathSync, rmSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { guard } from '../guard/guard.js';
import { survey } from '../guard/unseen.js';
import { askGitHub, askOwnerFile, askRequest } from '../guard/github.js';
import { type AskReview, askReview, type DigestAt, digestAtCommit } from '../guard/approver.js';
import { fingerprint } from '../guard/fingerprint.js';
import { type FileAsked, judgeOwnerFile, ROUTE_FILE, type RouteJudgement } from '../guard/owner-file.js';
import type { RequestAsked } from '../guard/request.js';
import { type Asked, judgeLabel, type Judgement } from '../guard/owners.js';
import { oneLine } from '../visible.js';
import { makeTemporaryFolder, removeTemporaryFolder } from '../temp.js';
import { baseAsRead, behindTheMove, copyForJudging, folderIn, moveProblems, type Repository, twoNames } from '../guard/move.js';
import { type CommandResult, MOVE, PROJECT_FOLDER, UsageError, usageGuard } from '../project.js';
import { agentNext, usage } from '../hints.js';

export interface GuardCommandOptions {
  cwd: string;
  /** The ref the branch is compared with: the merge base of it and HEAD. */
  base: string;
  /** The project to check (default: `cwd`): the CI guard workflow names the pull request's checkout, read and never run. */
  head?: string;
  env?: NodeJS.ProcessEnv;
  /** What GitHub says about the pull request (owner-identities); by default asked with `gh` (`askGitHub`). */
  github?: () => Asked;
  /** What GitHub says about a change's request (risk-policy-origin); by default asked with `gh` (`askRequest`). */
  askRequest?: (request: number) => RequestAsked;
  /** What GitHub says about the review an approver record names (ai-approver); by default asked with `gh` (`askReview`). */
  askReview?: AskReview;
  /** The digest of a step of a change at a commit (ai-approver); by default worked out with git. */
  digestAt?: DigestAt;
  /** What GitHub says for the owner-file route (owner-file-review); by default asked with `gh` (`askOwnerFile`). */
  ownerFile?: () => FileAsked;
}

/**
 * `ivk guard <base> [--head <dir>]`: compare the project as it is (in `<dir>`,
 * default the current folder) with the merge base of `<base>` and its `HEAD`, checked
 * out in a temporary git worktree that is removed again. The guard asks every gate with
 * this build's code, so a `--head` checkout is only read: in CI the base branch's build
 * judges the pull request.
 * Exit `0` ok, `1` findings, `2` when the base cannot be checked out.
 * `GUARD_ALLOW_OWNER_STEP=1` reports the findings an owner step causes as notices; every
 * other finding still fails. The CI guard workflow sets it from the `owner-step` label,
 * which only the owner adds. Where the base branch names owners (`owners` in config.yaml),
 * the label counts only when GitHub says a named owner opened the pull request, added the
 * label and made every push after it (owner-identities); otherwise it covers nothing, and
 * one more finding says why.
 */
export function runGuard(opts: GuardCommandOptions): CommandResult {
  return usageGuard(() => {
    const env = opts.env ?? process.env;
    const where = opts.head === undefined ? opts.cwd : resolve(opts.cwd, opts.head);
    const looked = `looked for ${MOVE.from}/config.yaml and ${MOVE.to}/config.yaml`;
    const found = projectRootIn(where, opts.head === undefined);
    if (found === null) {
      throw new UsageError(
        opts.head === undefined ? `No Intent Verification Kit project found (${looked})` : `No Intent Verification Kit project in ${where} (${looked})`,
        agentNext(opts.head === undefined ? 'run the guard inside an Intent Verification Kit project' : 'give --head the folder of an Intent Verification Kit project'),
      );
    }
    const { root: head, folder: headFolder } = found;
    // No system or user configuration: a filter or other program it defines would start on the
    // pull request's files, and git is the only program the guard starts there (guard-low-points).
    // Nor the token the workflow hands the guard to ask GitHub (owner-identities).
    const { GH_TOKEN: _token, GITHUB_TOKEN: _github, ...quiet } = process.env;
    const gitEnv = { ...quiet, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null' };
    const git = (...args: string[]) => {
      const r = spawnSync('git', args, { cwd: head, encoding: 'utf8', maxBuffer: 1 << 30, env: gitEnv });
      if (r.error || r.status !== 0) throw new Error((r.stderr || r.error?.message || 'git failed').trim());
      return r.stdout.replace(/\n$/, '');
    };

    let base: string;
    let repo: Repository;
    let sha: string;
    /** The tip of the base branch, checked out beside the start when it is another commit. */
    let tip: string | undefined;
    /** The worktrees the guard added, and the temporary folders that hold them: all removed when it ends. */
    const trees: string[] = [];
    const made: string[] = [];
    /** Check `commit` out as `name` in `folder`, a temporary folder the guard just made. */
    const checkout = (folder: string, name: string, commit: string): string => {
      made.push(folder);
      const tree = join(folder, name);
      git('worktree', 'add', '--detach', '--quiet', tree, commit);
      trees.push(tree);
      return tree;
    };
    const cleanUp = () => {
      for (const tree of trees) {
        try {
          git('worktree', 'remove', '--force', tree);
        } catch {
          rmSync(tree, { recursive: true, force: true });
        }
      }
      for (const folder of made) removeTemporaryFolder(folder);
    };
    try {
      const top = git('rev-parse', '--show-toplevel');
      const prefix = relative(realpathSync(top), realpathSync(head));
      repo = { git, prefix: prefix === '' ? '' : `${prefix.split('\\').join('/')}/`, env: gitEnv };
      sha = git('merge-base', opts.base, 'HEAD').trim();
      base = join(checkout(makeTemporaryFolder('ivk-guard-'), 'base', sha), prefix);
      const tipSha = git('rev-parse', '--verify', `${opts.base}^{commit}`).trim();
      if (tipSha !== sha) tip = join(checkout(makeTemporaryFolder('ivk-guard-tip-'), 'tip', tipSha), prefix);
    } catch (error) {
      cleanUp();
      return usage(
        `Cannot check out the base "${opts.base}": ${(error as Error).message}`,
        agentNext(`fetch ${opts.base} (git fetch origin), or name a ref this repository has`),
      );
    }

    try {
      const inActions = env.GITHUB_ACTIONS === 'true';
      // Each finding is one line, whatever text of the pull request it holds: nothing in it acts on
      // a terminal, and in CI nothing in it starts a workflow command (untrusted-pull-requests).
      const line = (kind: 'error' | 'notice', text: string) =>
        inActions ? `::${kind}::${oneLine(text).replace(/%/g, '%25')}` : `${kind}: ${oneLine(text)}`;
      const failed = (findings: string[]): CommandResult => ({
        exitCode: 1,
        stdout: [...findings.map((f) => line('error', f)), `${findings.length} workflow rule violation(s). The label "owner-step" covers none of them.`].join('\n'),
        stderr: '',
      });
      // The project folder's name where the branch started, at the base branch's tip, and here.
      const baseFolder = folderIn(repo, sha);
      const tipFolder = folderIn(repo, git('rev-parse', '--verify', `${opts.base}^{commit}`).trim());
      const behind = behindTheMove(tipFolder, baseFolder, headFolder);
      if (behind !== null) return failed([behind]);
      const doubled = twoNames(repo, head);
      if (doubled.length > 0) return failed(doubled);
      let judged = head;
      let named = (text: string) => text;
      let copy: string | null = null;
      // The base, and a head that moves the folder or has not moved it yet, are read under this version's names.
      baseAsRead(base);
      if (tip !== undefined) baseAsRead(tip);
      // What git tracks on each side: the submodules and committed package files a walk of the folders skips.
      // `ls-tree` lists `mode type object<TAB>path`, `ls-files -s` lists `mode object stage<TAB>path`.
      const listed = (text: string, strip: string, object: number) =>
        new Map(
          text
            .split('\0')
            .filter(Boolean)
            .map((entry): [string, string] => {
              const tab = entry.indexOf('\t');
              const fields = entry.slice(0, tab).split(' ');
              return [entry.slice(tab + 1).slice(strip.length), `${fields[0]} ${fields[object]}`];
            }),
        );
      const tracked = {
        // `--full-tree`: the pathspec and the names are the repository's, as in `move.ts`, wherever the project is.
        base: listed(git('ls-tree', '-r', '-z', '--full-tree', sha, '--', repo.prefix === '' ? '.' : repo.prefix), repo.prefix, 2),
        head: listed(git('ls-files', '-s', '-z'), '', 1),
      };
      const { hidden, links } = survey({ base, head, tip, folder: headFolder, tracked: tracked.head });
      // A link inside the project is a finding beside the others: what lies behind it is still judged (linked-change-folders).
      if (hidden.length > 0) return failed([...hidden, ...links].sort());
      if (baseFolder !== null && baseFolder !== headFolder) {
        const problems = moveProblems(repo, tipFolder, baseFolder, headFolder);
        if (problems.length > 0) return failed(problems);
      }
      if ((baseFolder !== null && baseFolder !== headFolder) || headFolder !== PROJECT_FOLDER) {
        try {
          ({ root: judged, named } = copyForJudging(repo, base, headFolder));
        } catch (error) {
          return failed([`${(error as Error).message}. ${agentNext('keep one of the two paths')}`]);
        }
        copy = dirname(judged);
      }
      // The label counts only from a named owner, where the base branch names owners (owner-identities).
      const label: Judgement | null =
        env.GUARD_ALLOW_OWNER_STEP === '1' ? judgeLabel(base, tip, opts.github ?? (() => askGitHub(env, opts.cwd))) : null;
      // owner-file-review: a changed archive job's script is judged for the route; GitHub is asked only when git allows it.
      let ownerFile: RouteJudgement | undefined;
      const wasScript = fingerprint(base, ROUTE_FILE);
      if (wasScript !== null && wasScript !== fingerprint(judged, ROUTE_FILE)) {
        const names = (text: string) => text.split('\0').filter(Boolean);
        const changedPaths = [
          ...new Set([
            ...names(git('diff', '--name-only', '-z', '--no-renames', '--no-ext-diff', sha, 'HEAD')),
            ...names(git('diff', '--name-only', '-z', '--no-renames', '--no-ext-diff', sha)),
            ...names(git('ls-files', '--others', '--exclude-standard', '-z', '--full-name', '--', ':/')),
          ]),
        ].sort();
        ownerFile = judgeOwnerFile(
          {
            base,
            tip,
            removed: fingerprint(judged, ROUTE_FILE) === null,
            tipChanged: tip !== undefined && fingerprint(tip, ROUTE_FILE) !== wasScript,
            changed: changedPaths,
            route: `${repo.prefix}${ROUTE_FILE}`,
            headCommit: git('rev-parse', 'HEAD').trim(),
            now: Date.now(),
          },
          opts.ownerFile ?? (() => askOwnerFile(env, opts.cwd)),
        );
      }
      let result: ReturnType<typeof guard>;
      try {
        // A policy record names a commit of the base branch (configurable-gates); its shape, a hash, is judged first.
        const onBaseBranch = (commit: string) => {
          try {
            git('merge-base', '--is-ancestor', commit, `${opts.base}^{commit}`);
            return true;
          } catch {
            return false;
          }
        };
        result = guard({
          base,
          head: judged,
          allowOwnerStep: env.GUARD_ALLOW_OWNER_STEP === '1' && (label === null || label.accepted),
          tip,
          tracked,
          onBaseBranch,
          askRequest: opts.askRequest ?? ((request: number) => askRequest(env, opts.cwd, request)),
          // ai-approver: the review a record names, asked with gh; the digest at its commit, worked out with git.
          askReview: opts.askReview ?? ((record) => askReview(env, opts.cwd, record)),
          // The reviewed commit is the pull request's: its checkout has it (--head), or this one after the merge.
          digestAt: opts.digestAt ?? ((id, step, commit) => digestAtCommit(where, id, step, commit) ?? digestAtCommit(opts.cwd, id, step, commit)),
          ownerFile,
        });
      } finally {
        if (copy !== null) removeTemporaryFolder(copy);
      }
      const violations = [...(label !== null && !label.accepted ? [label.finding] : []), ...links, ...result.violations.map(named)];
      const notices = result.notices.map(named);
      const ownerStep = result.ownerStep.map(named);
      const closedGates = result.closedGates.map(named);
      const covered =
        label !== null && !label.accepted
          ? ` (an owner step's finding: a named owner's label "owner-step" covers it)`
          : ` (an owner step's finding: the label "owner-step" covers it)`;
      const lines = [
        ...[...closedGates, ...notices, ...(label?.accepted === true ? [label.notice] : [])].map((f) => line('notice', f)),
        ...violations.map((f) => (ownerStep.includes(f) ? `${f}${covered}` : f)).map((f) => line('error', f)),
      ];
      const covers = notices.filter((n) => ownerStep.includes(n));
      if (covers.length > 0) {
        lines.push(
          `The label "owner-step" covered ${covers.length} finding(s) an owner step causes (an added approval, acceptance ` +
            'or review, a verdict line, or a gate the step closed); it covers no other finding.',
        );
      }
      if (violations.length > 0) {
        const waivable = violations.filter((line) => ownerStep.includes(line)).length;
        lines.push(
          `${violations.length} workflow rule violation(s). See the rules an agent never breaks in the project's agent instructions.` +
            (waivable > 0
              ? ` ${waivable} of them an owner step causes: if this pull request carries the owner's own approval, acceptance, ` +
                'review or verdict, the owner adds the label "owner-step", which covers only those.'
              : ''),
        );
        return { exitCode: 1, stdout: lines.join('\n'), stderr: '' };
      }
      lines.push('Workflow guard: ok');
      return { exitCode: 0, stdout: lines.join('\n'), stderr: '' };
    } finally {
      cleanUp();
    }
  });
}

/** The folder that holds a project under either name, and the name: `dir` itself, or with `up` the nearest above it. */
function projectRootIn(dir: string, up: boolean): { root: string; folder: typeof MOVE.from | typeof MOVE.to } | null {
  let at = resolve(dir);
  for (;;) {
    for (const folder of [MOVE.from, MOVE.to] as const) if (existsSync(join(at, folder, 'config.yaml'))) return { root: at, folder };
    const parent = dirname(at);
    if (!up || parent === at) return null;
    at = parent;
  }
}
