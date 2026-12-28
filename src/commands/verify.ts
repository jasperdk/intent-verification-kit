import { mergedCapabilities } from '../change/capabilities.js';
import { type Change, loadChange } from '../change/load.js';
import { type CommandResult, requireProjectRoot, UsageError, usageGuard } from '../project.js';
import { checkList, renderCheckList } from '../verify/list.js';
import { failureLine } from '../verify/report.js';
import { type CheckResult, type Runner, shellRunner } from '../verify/run.js';
import { missingAdvice, missingLine, noReproduction, REPRODUCE, REPRODUCTION_ADVICE } from '../verify/red.js';
import type { ReplayItem } from '../verify/record.js';
import { replayChange, replaySince } from '../verify/replay.js';
import { type ProjectVerification, projectCommands, verifyChange, verifyProject, verifyRed } from '../verify/verify.js';
import { affectedRulesOf, type AffectedRule, type AffectedSelection, type Changed, changedFiles, EVERY, selectAffected, UNNAMED_FILE, unnamedTestFiles } from '../verify/affected.js';
import { testPathsOf } from '../verify/replay-config.js';
import { readConfig, testRunners } from '../project.js';
import { agentNext, refused } from '../hints.js';
import { eventsKey, type Fired, fireEvent, withWarnings } from '../events.js';

export interface VerifyOptions {
  cwd: string;
  change?: string;
  json?: boolean;
  /** A test report or a folder of them: answer test selections from it (project only). */
  results?: string;
  /** With a change: print its check list and run nothing. */
  list?: boolean;
  /** With a change: record a red run, expecting each new item's checks to fail and each baseline's to pass. */
  red?: boolean;
  /** Replay the items seen red on the code at their red commit: those of a change, or with `since` those a branch adds. */
  replay?: boolean;
  /** With `replay` and no change: the ref of the base branch; with `affected`, the ref to compare with. */
  since?: string;
  /** Without a change: run only the canonical checks the changed files can affect (verify-affected); writes nothing. */
  affected?: boolean;
  /** The environment (the CLI passes its own; none otherwise): `GITHUB_BASE_REF` makes a failing full run say what an affected run would have done. */
  env?: NodeJS.ProcessEnv;
  now?: Date;
  runner?: Runner;
}

const indent = (text: string) => text.split('\n').map((line) => `    ${line}`).join('\n');

const failureText = (failures: CheckResult[]) =>
  failures.map((f) => (f.tail === '' ? failureLine(f) : `${failureLine(f)}\n${indent(f.tail)}`)).join('\n');

/** Run the checks of every canonical spec. Exit 1 only when a capability is `failed`; writes nothing. */
/** The state lines of a project run: each capability and rule set, then each current decision. */
function stateLines(v: ProjectVerification): string[] {
  const lines = v.capabilities.map(({ capability, state, note }) => {
    if (state === 'skipped') return `${capability}: skipped (${note})`;
    return state === 'pending' ? `${capability}: pending ${note}` : `${capability}: ${state}`;
  });
  // Each current decision (decision-records).
  for (const { decision, scope, state, note } of v.decisions ?? []) {
    const label = `decision ${decision} (${scope})`;
    lines.push(state === 'skipped' ? `${label}: skipped (${note})` : state === 'pending' ? `${label}: pending ${note}` : `${label}: ${state}`);
  }
  return lines;
}

/** The rules, or why they cannot be read. */
function readRules(root: string): { rules: AffectedRule[] } | { problem: string } {
  try {
    return { rules: affectedRulesOf(readConfig(root)) };
  } catch (cause) {
    return { problem: cause instanceof UsageError ? cause.reason : String(cause) };
  }
}

/** The affected selection of `commands` against `since`, with doubt widening it to every command. */
function affectedSelection(root: string, commands: string[], since: string | undefined): { changed: Changed; selection: AffectedSelection } {
  const changed = changedFiles(root, since);
  const every = (reason: string): AffectedSelection => ({ every: reason, by: new Map(commands.map((c) => [c, EVERY])), left: [] });
  if (!changed.ok) return { changed, selection: every(`the changed files could not be read: ${changed.reason}`) };
  const read = readRules(root);
  if ('problem' in read) {
    if (changed.files.length === 0) return { changed, selection: { by: new Map(), left: [...commands] } };
    return { changed, selection: every(`a rule cannot be read: ${read.problem}`) };
  }
  return { changed, selection: selectAffected(commands, changed.files, read.rules, testRunners(root)) };
}

/** For a failing full run of a pull request in CI: what an affected run from its base would have done with each failed command. */
function noteFromBase(root: string, v: ProjectVerification, env: NodeJS.ProcessEnv) {
  const ref = env.GITHUB_BASE_REF;
  if (v.failures.length === 0 || ref === undefined || ref === '') return undefined;
  const base = `origin/${ref}`;
  const { changed, selection } = affectedSelection(root, [...projectCommands(root).keys()], base);
  // Without the changed files there is no answer to give: an affected run would run everything.
  if (!changed.ok) return undefined;
  const failed = [...new Set(v.failures.map((f) => f.command))];
  const left_out = failed.filter((c) => selection.left.includes(c));
  const would_run = failed.filter((c) => !selection.left.includes(c)).map((command) => ({ command, by: selection.by.get(command) ?? selection.every ?? EVERY }));
  const lines = [
    ...left_out.map((c) => `\`${c}\`: an affected run from ${base} would have left it out`),
    ...would_run.map(({ command, by }) => `\`${command}\`: an affected run from ${base} would have run it (${by === EVERY ? `${by}: ${selection.every}` : by})`),
  ];
  return { json: { base, left_out, would_run }, lines };
}

function projectResult(root: string, opts: VerifyOptions): CommandResult {
  const v = verifyProject(root, opts.runner ?? shellRunner, opts.results);
  const exitCode = v.ok ? 0 : 1;
  const hint = agentNext('make the failing checks of the canonical specs and decisions pass without weakening them, then run ivk verify again');
  const note = noteFromBase(root, v, opts.env ?? {});
  if (opts.json) {
    const { ok, checks, capabilities, decisions, failures, results } = v;
    const failed = ok ? {} : { hint };
    const withDecisions = decisions === undefined ? {} : { decisions };
    const withNote = note === undefined ? {} : { affected_from_base: note.json };
    const body =
      results === undefined
        ? { ok, checks, capabilities, ...withDecisions, failures, ...withNote, ...failed }
        : { ok, checks, capabilities, ...withDecisions, failures, results, ...withNote, ...failed };
    return { exitCode, stdout: JSON.stringify(body, null, 2), stderr: '' };
  }
  const lines = [...stateLines(v), ...(note?.lines ?? [])];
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

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const TESTS_UNNAMED = 'tests no check names';

/**
 * An affected run (verify-affected): the canonical checks the changed files can affect, and
 * the Vitest test files no check names. With `results`, the selected checks are answered from
 * the test reports as in a full run. Writes nothing and fires no event.
 */
function affectedResult(root: string, opts: VerifyOptions): CommandResult {
  const owners = projectCommands(root);
  const commands = [...owners.keys()];
  const runners = testRunners(root);
  const { changed, selection } = affectedSelection(root, commands, opts.since);
  const base = changed.base;
  const first = changed.ok
    ? `Affected run, not a full run: compared with ${base} (merge base ${changed.mergeBase.slice(0, 8)}); ${plural(changed.files.length, 'changed file')}`
    : `Affected run, not a full run: the changed files could not be read (${changed.reason}), so every check runs`;
  const files = changed.ok ? changed.files : null;
  const nothing = files !== null && files.length === 0;
  const extra = nothing ? [] : unnamedTestFiles(root, testPathsOf(readConfig(root)), commands, runners);
  const by = new Map(selection.by);
  for (const c of extra) {
    by.set(c, UNNAMED_FILE);
    owners.set(c, [TESTS_UNNAMED]);
  }
  const others = runners.filter((r) => r.name !== 'vitest').map((r) => r.name);
  const notFound = nothing || others.length === 0 ? null : `Not found: test files of ${others.join(', ')} that no check names; only the names of Vitest test files are known`;
  const v = nothing
    ? null
    : verifyProject(root, opts.runner ?? shellRunner, opts.results, { only: new Set(selection.by.keys()), extra });
  const selected = nothing ? [] : [...by.keys()];
  const failedCommands = new Set((v?.failures ?? []).map((f) => f.command));
  const passed = selected.filter((c) => !failedCommands.has(c)).length;
  const exitCode = v === null || v.ok ? 0 : 1;
  const hint = agentNext('make the failing checks named above pass without weakening them, then run ivk verify --affected again');
  const reasonOf = (c: string) => (by.get(c) === EVERY ? EVERY : by.get(c)!);
  if (opts.json) {
    const body = {
      affected: true,
      ok: exitCode === 0,
      base,
      merge_base: changed.ok ? changed.mergeBase : null,
      changed: files,
      ...(selection.every === undefined ? {} : { every: selection.every }),
      checks: selected.length,
      passed,
      selected: selected.map((command) => ({ capabilities: owners.get(command) ?? [], command, by: reasonOf(command) })),
      not_run: selection.left.map((command) => ({ capabilities: owners.get(command) ?? [], command })),
      ...(notFound === null ? {} : { not_found: others }),
      capabilities: v?.capabilities ?? [],
      ...(v?.decisions === undefined ? {} : { decisions: v.decisions }),
      failures: v?.failures ?? [],
      ...(v?.results === undefined ? {} : { results: v.results }),
      ...(exitCode === 0 ? {} : { hint }),
    };
    return { exitCode, stdout: JSON.stringify(body, null, 2), stderr: '' };
  }
  const lines = [first];
  if (changed.ok && selection.every !== undefined) lines.push(`Every check runs: ${selection.every}`);
  if (files !== null && files.length > 0) lines.push(`Changed: ${files.join(', ')}`);
  if (nothing) {
    lines.push(`Nothing changed against ${base}: no check ran, ${commands.length} not run`);
    return { exitCode: 0, stdout: lines.join('\n'), stderr: '' };
  }
  if (notFound !== null) lines.push(notFound);
  const label = (c: string) => (owners.get(c) ?? []).join(', ');
  lines.push(`Ran ${plural(selected.length, 'check')}:`, ...selected.map((c) => `  ${label(c)}: \`${c}\` (${reasonOf(c)})`));
  if (selection.left.length > 0) lines.push(`Not run, ${plural(selection.left.length, 'check')}:`, ...selection.left.map((c) => `  ${label(c)}: \`${c}\``));
  lines.push(...stateLines(v!));
  // With --results (ci-narrowed-runs): the selected checks are answered from the test reports, as in a full run.
  const answered = v!.results === undefined ? '' : `, ${v!.results.answered} answered from the test results, ${v!.results.run} run`;
  lines.push(`${passed} of ${selected.length} selected checks passed; ${selection.left.length} not run${answered}`);
  const stderr = [failureText(v!.failures), ...(exitCode === 0 ? [] : [hint])].filter((l) => l !== '');
  return { exitCode, stdout: lines.join('\n'), stderr: stderr.join('\n') };
}

/** The options `--affected` cannot be given with; throws the usage error. */
function checkAffectedUsage(opts: VerifyOptions): void {
  if (!opts.affected) return;
  const use = agentNext('run ivk verify --affected, optionally with --since <ref>, without a change or another mode');
  if (opts.change !== undefined) throw new UsageError('--affected works only without a change: run ivk verify <change> for a change', use);
  const other = opts.red ? '--red' : opts.replay ? '--replay' : opts.list ? '--list' : undefined;
  if (other !== undefined) throw new UsageError(`--affected and ${other} cannot be given together`, use);
}

/** The check list of a change: nothing runs and nothing is written. */
function listResult(change: Change, json: boolean | undefined): CommandResult {
  const checks = checkList(mergedCapabilities(change));
  if (json) return { exitCode: 0, stdout: JSON.stringify({ change: change.id, checks }, null, 2), stderr: '' };
  return { exitCode: 0, stdout: renderCheckList(change.id, checks), stderr: '' };
}

const problemLines = (issues: Array<{ file: string; issue: { line?: number; level: string; code: string; message: string; hint?: string } }>, all: boolean) =>
  issues
    .filter(({ issue }) => issue.level === 'error' || all)
    .flatMap(({ file, issue }) => [
      `${issue.line === undefined ? file : `${file}:${issue.line}`} ${issue.level} ${issue.code} ${issue.message}`,
      ...(issue.hint ? [`  ${issue.hint}`] : []),
    ]);

/** Record a red run. Exit 0 when every item did what its class says. Writes no fidelity.md. */
function redResult(change: Change, opts: VerifyOptions): CommandResult {
  const v = verifyRed(change, opts.now ?? new Date(), opts.runner ?? shellRunner);
  if (v.refusal !== undefined) return refused(v.refusal, v.hint ?? agentNext(`run ivk status ${change.id}`));
  if (v.run === null) {
    return refused(
      [...problemLines(v.issues, true), `${change.id}: validation failed; no check was run`].join('\n'),
      agentNext(`resolve each error above (ivk validate prints the fix of each), then run ivk verify ${change.id} --red again`),
    );
  }
  const exitCode = v.run.ok ? 0 : 1;
  const hint = agentNext(
    `make each check named above test what its item says (a new item's check fails before the work is built, a baseline's passes), then run ivk verify ${change.id} --red again`,
  );
  if (opts.json) {
    const body = {
      change: change.id,
      ok: v.run.ok,
      run: v.run,
      red: { run: v.run.n, items: v.items },
      findings: v.findings,
      issues: v.issues,
      ...(v.run.ok ? {} : { hint }),
    };
    return { exitCode, stdout: JSON.stringify(body, null, 2), stderr: '' };
  }
  const did = v.items.filter((item) => item.red).length;
  const stdout = `${change.id}: run ${v.run.n} is a red run; ${did} of ${v.items.length} items did what their class says`;
  return { exitCode, stdout, stderr: [...v.findings, ...(exitCode === 0 ? [] : [hint])].join('\n') };
}

const REPLAYED = (items: ReplayItem[]) =>
  `${items.filter((item) => item.replay === 'passed').length} of ${items.length} items did on the code at red what their class says`;
const notReplayed = (items: ReplayItem[]) =>
  items.filter((item) => item.replay === 'not replayed').map((item) => `${item.capability} > ${item.name}: not replayed: ${item.reason}`);

/** Replay one open change and record it. Exit 0 when every item replayed did at red what its class says. */
function replayResult(change: Change, opts: VerifyOptions): CommandResult {
  const v = replayChange(change, opts.now ?? new Date(), opts.runner ?? shellRunner);
  if (v.refusal !== undefined) return refused(v.refusal, v.hint ?? agentNext(`run ivk status ${change.id}`));
  if (v.run === null) {
    return refused(
      [...problemLines(v.issues, true), `${change.id}: validation failed; no check was run`].join('\n'),
      agentNext(`resolve each error above (ivk validate prints the fix of each), then run ivk verify ${change.id} --replay again`),
    );
  }
  const { run } = v;
  const exitCode = run.ok ? 0 : 1;
  const hint = agentNext(
    `make each check named above test what it tested when it was seen red, or mark the item "- REPLAY: none (<reason>)" when no replay can judge it, then run ivk verify ${change.id} --replay again`,
  );
  if (opts.json) {
    const body = { change: change.id, ok: run.ok, run, replay: { run: run.n, items: run.items }, findings: v.findings, issues: v.issues, ...(run.ok ? {} : { hint }) };
    return { exitCode, stdout: JSON.stringify(body, null, 2), stderr: '' };
  }
  const stdout = [
    `${change.id}: run ${run.n} is a replay; ${REPLAYED(run.items)}`,
    ...notReplayed(run.items),
    ...v.unseen.map((name) => `${name}: not seen red, so there is nothing to replay`),
  ].join('\n');
  return { exitCode, stdout, stderr: [...v.findings, ...(exitCode === 0 ? [] : [hint])].join('\n') };
}

/** Replay what a branch adds to `since`. Exit 1 when the replay of any change fails; records nothing. */
function sinceResult(root: string, since: string, opts: VerifyOptions): CommandResult {
  const changes = replaySince(root, since, opts.runner ?? shellRunner);
  const ok = changes.every((change) => change.ok);
  const exitCode = ok ? 0 : 1;
  const hint = agentNext('for each change named above, make its checks test what they tested when they were seen red, then run ivk verify <change> --replay');
  if (opts.json) return { exitCode, stdout: JSON.stringify({ since, ok, changes, ...(ok ? {} : { hint }) }, null, 2), stderr: '' };
  if (changes.length === 0) return { exitCode, stdout: `Nothing to replay: no red run that ${since} does not have.`, stderr: '' };
  const of = (change: string, lines: string[]) => lines.map((line) => `${change}: ${line}`);
  const stdout = changes.flatMap(({ change, items }) => of(change, [REPLAYED(items), ...notReplayed(items)])).join('\n');
  const stderr = [...changes.flatMap(({ change, findings }) => of(change, findings)), ...(ok ? [] : [hint])].join('\n');
  return { exitCode, stdout, stderr };
}

/** The options `--replay` and `--since` cannot be given with; throws the usage error. */
function checkReplayUsage(opts: VerifyOptions): void {
  if (!opts.replay) {
    if (opts.since !== undefined) throw new UsageError('--since works only with --replay', agentNext(`run ivk verify --replay --since ${opts.since}`));
    return;
  }
  const use = agentNext('run ivk verify <change> --replay, or ivk verify --replay --since <ref>');
  const other = opts.red ? '--red' : opts.list ? '--list' : opts.results !== undefined ? '--results' : undefined;
  if (other !== undefined) throw new UsageError(`--replay and ${other} cannot be given together`, use);
  if (opts.change === undefined && opts.since === undefined) throw new UsageError('--replay needs a change, or --since <ref>', use);
  if (opts.change !== undefined && opts.since !== undefined) throw new UsageError('--replay takes a change or --since, not both', use);
}

/**
 * Run a change's checks. Exit 0 only when validation is clean, a check ran, every check
 * passed and, for a change bound to red before green, every new item was seen red and a
 * correcting change has a reproduction.
 */
export function runVerify(opts: VerifyOptions): CommandResult {
  return usageGuard(() => {
    const root = requireProjectRoot(opts.cwd);
    checkAffectedUsage(opts);
    if (opts.affected) return affectedResult(root, opts);
    checkReplayUsage(opts);
    if (opts.since !== undefined) return sinceResult(root, opts.since, opts);
    if (opts.list && opts.change === undefined) throw new UsageError('--list works only with a change', agentNext('run ivk verify <change> --list'));
    if (opts.red && opts.change === undefined) throw new UsageError('--red works only with a change', agentNext('run ivk verify <change> --red'));
    if (opts.change === undefined) return projectResult(root, opts);
    if (opts.results !== undefined) {
      throw new UsageError('--results works only without a change', agentNext(`run ivk verify ${opts.change} without --results`));
    }
    if (opts.red && opts.list) {
      throw new UsageError('--red and --list cannot be given together', agentNext(`run ivk verify ${opts.change} with --red or --list, not both`));
    }
    const change = loadChange(root, opts.change);
    if (opts.list) return listResult(change, opts.json);
    if (opts.red) return redResult(change, opts);
    if (opts.replay) return replayResult(change, opts);
    const v = verifyChange(change, 'verify', opts.now ?? new Date(), opts.runner ?? shellRunner);
    if (v.refusal !== undefined) return refused(v.refusal, v.hint ?? agentNext(`run ivk status ${change.id}`));
    const reproduction = v.red?.reproduction;
    const unreproduced = reproduction === 'missing';
    const hint = v.run === null
      ? agentNext(`resolve each error above (ivk validate prints the fix of each), then run ivk verify ${change.id} again`)
      : unreproduced
        ? agentNext(`${REPRODUCE}, then run ivk verify ${change.id} --red on the code from before the correction`)
        : agentNext(`make the failing checks pass without weakening them, then run ivk verify ${change.id} again`);

    // Missing red or reproduction is a property of the change, not of the run: the run keeps what its checks did.
    const missing = v.red?.bound ? v.red.missing : [];
    const exitCode = v.ok && missing.length === 0 && !unreproduced ? 0 : 1;
    // `verified` fires for a recorded passing run, after verify.yaml and fidelity.md are written.
    const fired: Fired | null =
      v.ok && v.run !== null
        ? fireEvent(root, 'verified', { change: change.id, risk: change.risk, at: v.run.at }, {
            run: { n: v.run.n, checks: v.run.checks, passed: v.run.passed, failed: v.run.failed, unchecked: v.run.unchecked },
          })
        : null;
    if (opts.json) {
      const { ok, run, rows, failures, issues, removed, dropped, fewer } = v;
      const missingRed = missing.map(({ item, red }) => ({
        capability: item.capability,
        kind: item.kind,
        criterion: item.criterion,
        name: item.name,
        red: red.state === 'stale' ? 'stale' : red.state === 'error' ? 'error' : 'no red',
      }));
      const body = {
        change: change.id, ok, run, rows, failures, issues, removed, dropped, fewer_tests: fewer, missing_red: missingRed,
        ...(reproduction === undefined ? {} : { reproduction }),
        ...eventsKey(fired, root),
        ...(ok && !unreproduced ? {} : { hint }),
      };
      return { exitCode, stdout: JSON.stringify(body, null, 2), stderr: withWarnings('', fired ?? []) };
    }

    const problems = problemLines(v.issues, v.run === null);
    if (v.run === null) {
      return { exitCode, stdout: '', stderr: [...problems, `${change.id}: validation failed; no check was run`, hint].join('\n') };
    }
    const run = v.run;
    const stdout =
      `${change.id}: run ${run.n}, ${run.passed} of ${run.checks} checks passed` +
      `${run.unchecked > 0 ? `, ${run.unchecked} unchecked` : ''}; wrote ivk/changes/${change.id}/fidelity.md` +
      (reproduction === 'only removes' ? `\n${change.id}: the correction only removes: no reproduction was asked` : '');
    const stderr = [
      ...(v.failures.length > 0 ? [failureText(v.failures)] : []),
      ...(run.checks === 0 ? [`${change.id}: no check ran; at least one check must run`] : []),
      ...missing.map(missingLine),
      ...(missing.length > 0 ? [`${change.id}: ${missing.length} new item(s) not seen red: ${missingAdvice(change.id)}`] : []),
      ...(unreproduced ? [`${change.id}: ${noReproduction(change.corrects)}: ${REPRODUCTION_ADVICE}`] : []),
      ...(exitCode === 0 ? [] : [hint]),
    ].join('\n');
    return { exitCode, stdout, stderr: withWarnings(stderr, fired ?? []) };
  });
}
