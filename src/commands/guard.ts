import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { guard } from '../guard/guard.js';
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
 * which only the owner adds.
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
    const git = (...args: string[]) => {
      const r = spawnSync('git', args, { cwd: head, encoding: 'utf8', maxBuffer: 1 << 30 });
      if (r.error || r.status !== 0) throw new Error((r.stderr || r.error?.message || 'git failed').trim());
      return r.stdout.replace(/\n$/, '');
    };

    let base: string;
    let worktree: string;
    let repo: Repository;
    let sha: string;
    try {
      const top = git('rev-parse', '--show-toplevel');
      const prefix = relative(realpathSync(top), realpathSync(head));
      repo = { git, prefix: prefix === '' ? '' : `${prefix.split('\\').join('/')}/` };
      sha = git('merge-base', opts.base, 'HEAD').trim();
      worktree = join(realpathSync(mkdtempSync(join(tmpdir(), 'ivk-guard-'))), 'base');
      git('worktree', 'add', '--detach', '--quiet', worktree, sha);
      base = join(worktree, prefix);
    } catch (error) {
      return usage(
        `Cannot check out the base "${opts.base}": ${(error as Error).message}`,
        agentNext(`fetch ${opts.base} (git fetch origin), or name a ref this repository has`),
      );
    }

    try {
      const inActions = env.GITHUB_ACTIONS === 'true';
      const failed = (findings: string[]): CommandResult => ({
        exitCode: 1,
        stdout: [...findings.map((line) => (inActions ? `::error::${line}` : `error: ${line}`)), `${findings.length} workflow rule violation(s). The label "owner-step" covers none of them.`].join('\n'),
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
      if (baseFolder !== null && baseFolder !== headFolder) {
        const problems = moveProblems(repo, tipFolder, baseFolder, headFolder);
        if (problems.length > 0) return failed(problems);
      }
      if ((baseFolder !== null && baseFolder !== headFolder) || headFolder !== PROJECT_FOLDER) {
        ({ root: judged, named } = copyForJudging(repo, base, headFolder));
        copy = dirname(judged);
      }
      let result: ReturnType<typeof guard>;
      try {
        result = guard({ base, head: judged, allowOwnerStep: env.GUARD_ALLOW_OWNER_STEP === '1' });
      } finally {
        if (copy !== null) rmSync(copy, { recursive: true, force: true });
      }
      const violations = result.violations.map(named);
      const notices = result.notices.map(named);
      const ownerStep = result.ownerStep.map(named);
      const closedGates = result.closedGates.map(named);
      const covered = ` (an owner step's finding: the label "owner-step" covers it)`;
      const lines = [
        ...[...closedGates, ...notices].map((line) => (inActions ? `::notice::${line}` : `notice: ${line}`)),
        ...violations
          .map((line) => (ownerStep.includes(line) ? `${line}${covered}` : line))
          .map((line) => (inActions ? `::error::${line}` : `error: ${line}`)),
      ];
      if (notices.length > 0) {
        lines.push(
          `The label "owner-step" covered ${notices.length} finding(s) an owner step causes (an added approval, acceptance ` +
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
      try {
        git('worktree', 'remove', '--force', worktree);
      } catch {
        rmSync(worktree, { recursive: true, force: true });
      }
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
