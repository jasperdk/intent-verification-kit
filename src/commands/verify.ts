import { loadChange } from '../change/load.js';
import { type CommandResult, requireProjectRoot, usageGuard, UsageError } from '../project.js';
import { failureLine } from '../verify/report.js';
import { type Runner, shellRunner } from '../verify/run.js';
import { verifyChange } from '../verify/verify.js';

export interface VerifyOptions {
  cwd: string;
  change?: string;
  json?: boolean;
  now?: Date;
  runner?: Runner;
}

const indent = (text: string) => text.split('\n').map((line) => `    ${line}`).join('\n');

/** Run a change's checks. Exit 0 only when validation is clean, a check ran and every check passed. */
export function runVerify(opts: VerifyOptions): CommandResult {
  return usageGuard(() => {
    const root = requireProjectRoot(opts.cwd);
    if (opts.change === undefined) {
      throw new UsageError('Name a change: "openintend verify <change>" (verifying the whole project is not built yet)');
    }
    const change = loadChange(root, opts.change);
    const v = verifyChange(change, 'verify', opts.now ?? new Date(), opts.runner ?? shellRunner);
    if (v.refusal !== undefined) return { exitCode: 1, stdout: '', stderr: v.refusal };

    const exitCode = v.ok ? 0 : 1;
    if (opts.json) {
      const { ok, run, rows, failures, issues } = v;
      return { exitCode, stdout: JSON.stringify({ change: change.id, ok, run, rows, failures, issues }, null, 2), stderr: '' };
    }

    const problems = v.issues
      .filter(({ issue }) => issue.level === 'error' || v.run === null)
      .map(({ file, issue }) => `${issue.line === undefined ? file : `${file}:${issue.line}`} ${issue.level} ${issue.code} ${issue.message}`);
    if (v.run === null) {
      return { exitCode, stdout: '', stderr: [...problems, `${change.id}: validation failed; no check was run`].join('\n') };
    }
    const run = v.run;
    const stdout =
      `${change.id}: run ${run.n}, ${run.passed} of ${run.checks} checks passed` +
      `${run.unchecked > 0 ? `, ${run.unchecked} unchecked` : ''}; wrote openintend/changes/${change.id}/fidelity.md`;
    const stderr = [
      ...v.failures.map((f) => (f.tail === '' ? failureLine(f) : `${failureLine(f)}\n${indent(f.tail)}`)),
      ...(run.checks === 0 ? [`${change.id}: no check ran; at least one check must run`] : []),
    ].join('\n');
    return { exitCode, stdout, stderr };
  });
}
