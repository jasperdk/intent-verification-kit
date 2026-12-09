import { mergedCapabilities } from '../change/capabilities.js';
import { type Change, loadChange } from '../change/load.js';
import { type CommandResult, requireProjectRoot, UsageError, usageGuard } from '../project.js';
import { checkList, renderCheckList } from '../verify/list.js';
import { failureLine } from '../verify/report.js';
import { type CheckResult, type Runner, shellRunner } from '../verify/run.js';
import { verifyChange, verifyProject } from '../verify/verify.js';
import { agentNext, refused } from '../hints.js';

export interface VerifyOptions {
  cwd: string;
  change?: string;
  json?: boolean;
  /** A test report or a folder of them: answer test selections from it (project only). */
  results?: string;
  /** With a change: print its check list and run nothing. */
  list?: boolean;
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
  const hint = agentNext('make the failing checks of the canonical specs pass without weakening them, then run openintend verify again');
  if (opts.json) {
    const { ok, checks, capabilities, failures, results } = v;
    const failed = ok ? {} : { hint };
    const body = results === undefined ? { ok, checks, capabilities, failures, ...failed } : { ok, checks, capabilities, failures, results, ...failed };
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
    ...(exitCode === 0 ? [] : [hint]),
  ].filter((line) => line !== '');
  return { exitCode, stdout: lines.join('\n'), stderr: stderr.join('\n') };
}

/** The check list of a `flow: 2` change: nothing runs and nothing is written. */
function listResult(change: Change, json: boolean | undefined): CommandResult {
  if (change.flow !== 2) {
    return refused(
      `"${change.id}" is not an intent-first change: use "openintend fidelity ${change.id}"`,
      agentNext(`list the rows with openintend fidelity ${change.id}`),
    );
  }
  const checks = checkList(mergedCapabilities(change));
  if (json) return { exitCode: 0, stdout: JSON.stringify({ change: change.id, checks }, null, 2), stderr: '' };
  return { exitCode: 0, stdout: renderCheckList(change.id, checks), stderr: '' };
}

/** Run a change's checks. Exit 0 only when validation is clean, a check ran and every check passed. */
export function runVerify(opts: VerifyOptions): CommandResult {
  return usageGuard(() => {
    const root = requireProjectRoot(opts.cwd);
    if (opts.list && opts.change === undefined) throw new UsageError('--list works only with a change', agentNext('run openintend verify <change> --list'));
    if (opts.change === undefined) return projectResult(root, opts);
    if (opts.results !== undefined) {
      throw new UsageError('--results works only without a change', agentNext(`run openintend verify ${opts.change} without --results`));
    }
    const change = loadChange(root, opts.change);
    if (opts.list) return listResult(change, opts.json);
    const v = verifyChange(change, 'verify', opts.now ?? new Date(), opts.runner ?? shellRunner);
    if (v.refusal !== undefined) return refused(v.refusal, v.hint ?? agentNext(`run openintend status ${change.id}`));
    const hint = v.run === null
      ? agentNext(`resolve each error above (openintend validate prints the fix of each), then run openintend verify ${change.id} again`)
      : agentNext(`make the failing checks pass without weakening them, then run openintend verify ${change.id} again`);

    const exitCode = v.ok ? 0 : 1;
    if (opts.json) {
      const { ok, run, rows, failures, issues, removed, dropped, fewer } = v;
      const body = { change: change.id, ok, run, rows, failures, issues, removed, dropped, fewer_tests: fewer, ...(ok ? {} : { hint }) };
      return { exitCode, stdout: JSON.stringify(body, null, 2), stderr: '' };
    }

    const problems = v.issues
      .filter(({ issue }) => issue.level === 'error' || v.run === null)
      .flatMap(({ file, issue }) => [
        `${issue.line === undefined ? file : `${file}:${issue.line}`} ${issue.level} ${issue.code} ${issue.message}`,
        ...(issue.hint ? [`  ${issue.hint}`] : []),
      ]);
    if (v.run === null) {
      return { exitCode, stdout: '', stderr: [...problems, `${change.id}: validation failed; no check was run`, hint].join('\n') };
    }
    const run = v.run;
    const stdout =
      `${change.id}: run ${run.n}, ${run.passed} of ${run.checks} checks passed` +
      `${run.unchecked > 0 ? `, ${run.unchecked} unchecked` : ''}; wrote openintend/changes/${change.id}/fidelity.md`;
    const stderr = [
      ...(v.failures.length > 0 ? [failureText(v.failures)] : []),
      ...(run.checks === 0 ? [`${change.id}: no check ran; at least one check must run`] : []),
      ...(exitCode === 0 ? [] : [hint]),
    ].join('\n');
    return { exitCode, stdout, stderr };
  });
}
