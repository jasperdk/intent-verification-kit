import { loadChange } from '../change/load.js';
import { type CommandResult, requireProjectRoot, UsageError, usageGuard } from '../project.js';
import { failureLine } from '../verify/report.js';
import { type CheckResult, type Runner, shellRunner } from '../verify/run.js';
import { verifyChange, verifyProject } from '../verify/verify.js';

export interface VerifyOptions {
  cwd: string;
  change?: string;
  json?: boolean;
  /** A test report or a folder of them: answer test selections from it (project only). */
  results?: string;
  now?: Date;
  runner?: Runner;
}

const indent = (text: string) => text.split('\n').map((line) => `    ${line}`).join('\n');

const failureText = (failures: CheckResult[]) =>
  failures.map((f) => (f.tail === '' ? failureLine(f) : `${failureLine(f)}\n${indent(f.tail)}`)).join('\n');

/** Run the checks of every canonical spec. Exit 1 only when a capability is `failed`; writes nothing. */
function projectResult(root: string, opts: VerifyOptions): CommandResult {
  const v = verifyProject(root, opts.runner ?? shellRunner, opts.results);
  const exitCode = v.ok ? 0 : 1;
  if (opts.json) {
    const { ok, checks, capabilities, failures, results } = v;
    const body = results === undefined ? { ok, checks, capabilities, failures } : { ok, checks, capabilities, failures, results };
    return { exitCode, stdout: JSON.stringify(body, null, 2), stderr: '' };
  }
  const lines = v.capabilities.map(({ capability, state, note }) => {
    if (state === 'skipped') return `${capability}: skipped (${note})`;
    return state === 'pending' ? `${capability}: pending ${note}` : `${capability}: ${state}`;
  });
  const passed = v.checks - v.failures.length;
  const r = v.results;
  const answered = r === undefined ? '' : `, ${r.answered} answered from the test results, ${r.run} run`;
  lines.push(v.checks === 0 ? 'Nothing to verify.' : `${passed} of ${v.checks} checks passed${answered}`);
  const stderr = [
    failureText(v.failures),
    ...(r?.duplicates ?? []).map((test) => `${test}: in more than one test report`),
    ...(r?.failedTests ?? []),
  ].filter((line) => line !== '');
  return { exitCode, stdout: lines.join('\n'), stderr: stderr.join('\n') };
}

/** Run a change's checks. Exit 0 only when validation is clean, a check ran and every check passed. */
export function runVerify(opts: VerifyOptions): CommandResult {
  return usageGuard(() => {
    const root = requireProjectRoot(opts.cwd);
    if (opts.change === undefined) return projectResult(root, opts);
    if (opts.results !== undefined) throw new UsageError('--results works only without a change');
    const change = loadChange(root, opts.change);
    const v = verifyChange(change, 'verify', opts.now ?? new Date(), opts.runner ?? shellRunner);
    if (v.refusal !== undefined) return { exitCode: 1, stdout: '', stderr: v.refusal };

    const exitCode = v.ok ? 0 : 1;
    if (opts.json) {
      const { ok, run, rows, failures, issues, removed, dropped, fewer } = v;
      const body = { change: change.id, ok, run, rows, failures, issues, removed, dropped, fewer_tests: fewer };
      return { exitCode, stdout: JSON.stringify(body, null, 2), stderr: '' };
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
      ...(v.failures.length > 0 ? [failureText(v.failures)] : []),
      ...(run.checks === 0 ? [`${change.id}: no check ran; at least one check must run`] : []),
    ].join('\n');
    return { exitCode, stdout, stderr };
  });
}
