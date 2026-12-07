import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { commands, parseSpec } from '../intent/spec-file.js';
import type { Risk } from '../intent/types.js';
import { readRuns, type VerifyRun } from '../verify/record.js';
import { buildRows, type VRow } from '../verify/report.js';
import type { CheckResult } from '../verify/run.js';
import { Refusal } from './approvals.js';
import { effectiveRisk, mergedCapabilities } from './capabilities.js';
import { changeHashes, type Hashes } from './hashes.js';
import {
  type Approval,
  type Change,
  type Decision,
  type Decision2,
  DECISIONS,
  nextSeq,
  readIfExists,
  saveChange,
} from './load.js';

/** The gated steps of a `flow: 2` change. */
export const FLOW2_STEPS = ['intent', 'review', 'archive'] as const;
export type Step2 = (typeof FLOW2_STEPS)[number];
export type Gate2 = { open: true; by?: string; at?: string; note?: string } | { open: false; reason: string };

export function isStep2(value: string): value is Step2 {
  return (FLOW2_STEPS as readonly string[]).includes(value);
}

export type { VerifyRun };

const latest = <T extends { seq: number }>(items: T[]): T | undefined =>
  items.reduce<T | undefined>((best, item) => (!best || item.seq > best.seq ? item : best), undefined);

function intentGate(change: Change, hashes: Hashes): Gate2 {
  const approval = latest(change.approvals.filter((a) => a.step === 'intent'));
  if (!approval) return { open: false, reason: 'no approval' };
  const reopens = change.decisions.filter((d) => d.decision === 'reopen').map((d) => d.seq);
  // An approval must come strictly after every reopen; a tied seq does not.
  if (reopens.length > 0 && approval.seq <= Math.max(...reopens)) {
    return { open: false, reason: 'superseded by reopen' };
  }
  if (approval.digest !== hashes.approval) return { open: false, reason: 'stale' };
  if (approval.base !== hashes.base) return { open: false, reason: 'canonical changed' };
  return { open: true, by: approval.by, at: approval.at };
}

const accepts = (decision: Decision2): boolean =>
  decision.decision === 'accept' || decision.decision === 'accept-deviation';

/** The note of a `review` gate that is open because nobody needs to be asked. */
export const REVIEW_NOT_NEEDED = 'not asked: every row is checked';

/**
 * Whether a person must review a `flow: 2` change before it is archived: its effective
 * risk is `high` and either a row of its merged intent and spec is unchecked, or the
 * latest review asked for a correction (a person found the result wrong although its
 * checks passed, so only a person can say it is right now). Read from the files and
 * `change.yaml` alone; `risk` is the effective risk, computed when omitted.
 */
export function reviewNeeded(change: Change, risk: Risk = effectiveRisk(change)): boolean {
  if (change.flow !== 2 || risk !== 'high') return false;
  if (latest(change.decisions)?.decision === 'correct') return true;
  return reviewRows(change).some((row) => row.status === 'unchecked');
}

/** The latest review decision when it accepts and is bound to the current files: the one that opens the gate. */
export function acceptingDecision(change: Change, hashes: Hashes): Decision2 | undefined {
  const decision = latest(change.decisions);
  if (!decision || !accepts(decision)) return undefined;
  return decision.intent === hashes.intent && decision.spec === hashes.spec ? decision : undefined;
}

function reviewGate(change: Change, hashes: Hashes, intent: Gate2, risk: Risk): Gate2 {
  if (risk !== 'high') return { open: true, note: 'not asked at this risk' };
  if (!intent.open) return { open: false, reason: 'intent closed' };
  const accepted = acceptingDecision(change, hashes);
  if (accepted) {
    return { open: true, by: accepted.by, at: accepted.at, note: `${accepted.decision} by ${accepted.by} at ${accepted.at}` };
  }
  if (!reviewNeeded(change, risk)) return { open: true, note: REVIEW_NOT_NEEDED };
  const decision = latest(change.decisions);
  if (!decision) return { open: false, reason: 'no review' };
  if (!accepts(decision)) return { open: false, reason: `decided ${decision.decision}` };
  return { open: false, reason: 'stale' };
}

function archiveGate(hashes: Hashes, runs: VerifyRun[], before: Gate2[]): Gate2 {
  const closed = before.find((gate) => !gate.open);
  if (closed && !closed.open) return { open: false, reason: closed.reason };
  const run = latestRun(runs);
  if (!run) return { open: false, reason: 'no verify run' };
  if (!run.ok) return { open: false, reason: 'last verify run failed' };
  if (run.intent !== hashes.intent || run.spec !== hashes.spec) {
    return { open: false, reason: 'verified against other files' };
  }
  return { open: true, at: run.at, note: `verify run ${run.n} passed at ${run.at}` };
}

/**
 * The gates of a `flow: 2` change. `archive` reports the last recorded run;
 * the archive command runs the checks again itself. `risk` is the effective risk;
 * omitted, it is `effectiveRisk(change)`. `archive` passes it when a stored risk
 * cannot be read, so nothing reads it.
 */
export function flowGates(change: Change, hashes: Hashes, runs: VerifyRun[], risk?: Risk): Record<Step2, Gate2> {
  const intent = intentGate(change, hashes);
  const review = reviewGate(change, hashes, intent, risk ?? effectiveRisk(change));
  return { intent, review, archive: archiveGate(hashes, runs, [intent, review]) };
}

/** Why an approval is refused when what was shown changed before it was confirmed. */
export function changedWhileAsked(id: string): string {
  return `No approval recorded: the change was edited while you were asked; run "openintend approve ${id}" again`;
}

/**
 * Record the approval of a `flow: 2` change's intent. Internal: the only command
 * that reaches this is `approve`, after its interactive-terminal check.
 */
export function recordIntentApproval(
  change: Change,
  by: string,
  now: Date,
  /** The hashes of what the person was shown; the approval is refused if they no longer hold. */
  expected?: Pick<Hashes, 'approval' | 'base'>,
): Approval {
  const reviewer = by.trim();
  if (reviewer === '') throw new Refusal('No approval recorded: the reviewer name is empty');
  if (change.flow !== 2) throw new Refusal(`"${change.id}" is not an intent-first change`);

  const hashes = changeHashes(change);
  if (expected && (expected.approval !== hashes.approval || expected.base !== hashes.base)) {
    throw new Refusal(changedWhileAsked(change.id));
  }
  const approval: Approval = {
    seq: nextSeq(change),
    step: 'intent',
    by: reviewer,
    at: now.toISOString(),
    digest: hashes.approval,
    base: hashes.base,
  };
  change.approvals.push(approval);
  saveChange(change);
  return approval;
}

/** Why `accept` is not available while a row is unchecked; shown by `recordDecision` and the review question. */
export const ACCEPT_NEEDS_CHECKED =
  'every row must be checked to accept: accept-deviation is needed, with a reason for the unchecked rows';

/**
 * The rows of a change's merged intent and spec, recomputed from the files rather than
 * read from `fidelity.md`. Meant for a change whose latest run passed on the current
 * hashes: every command then passed, so each row's status follows from the files.
 */
export function reviewRows(change: Change): VRow[] {
  const merged = mergedCapabilities(change);
  const passed = (command: string): CheckResult => ({ command, status: 'passed', exitCode: 0, durationMs: 0, tail: '' });
  const all = merged.flatMap((m) => commands(parseSpec(m.spec.text ?? '')));
  return buildRows(merged, new Map(all.map((command) => [command, passed(command)])));
}

/** The latest of a change's verify runs. */
export function latestRun(runs: VerifyRun[]): VerifyRun | undefined {
  return runs.reduce<VerifyRun | undefined>((best, r) => (!best || r.n > best.n ? r : best), undefined);
}

/**
 * Why a review cannot be recorded now, or null. The same checks, in the same order,
 * guard the `review` command before it asks anything and `recordDecision` itself.
 */
export function reviewBlocker(change: Change, hashes: Hashes, runs: VerifyRun[]): string | null {
  const id = change.id;
  if (change.flow !== 2) return `"${id}" is not an intent-first change: use "openintend fidelity ${id} --review"`;
  const risk = effectiveRisk(change);
  if (risk !== 'high') return `${id}: no review is asked at risk "${risk}"`;
  const intent = intentGate(change, hashes);
  if (!intent.open) return `${id}: the intent gate is closed (${intent.reason}): run "openintend approve ${id}" first`;
  const again = `run "openintend verify ${id}" first`;
  const run = latestRun(runs);
  if (!run) return `${id}: no verify run: ${again}`;
  if (!run.ok) return `${id}: the last verify run failed: ${again}`;
  if (run.intent !== hashes.intent || run.spec !== hashes.spec) {
    return `${id}: the last verify run was made against other files: ${again}`;
  }
  const previous = latest(change.decisions);
  if (previous?.decision === 'correct') {
    const newer = previous.run !== undefined ? run.n > previous.run : run.at > previous.at;
    if (!newer) return `${id}: the last review asked for a correction and no verify run is newer: ${again}`;
  }
  if (!reviewNeeded(change, risk)) return `${id}: no review is asked: every row is checked`;
  return null;
}

/** What a person was shown when asked for a review decision. */
export interface ReviewShown {
  intent: string;
  spec: string;
  /** The number of the verify run shown. */
  run: number;
  /** The text of `fidelity.md` as shown; omit to not compare it. */
  fidelity?: string | null;
}

/** Why a review is refused when what was shown changed before it was recorded. */
export function changedWhileReviewed(id: string): string {
  return `No review recorded: the change or its verify runs changed while you were asked; run "openintend review ${id}" again`;
}

/**
 * Record a person's review decision on a `flow: 2` change, bound to the current merged
 * intent and spec and to the latest verify run, and keep `fidelity.md` and
 * `verify.yaml` under `reviews/<NN>/`. Internal: the only command that reaches this
 * is `review`, after its interactive-terminal check.
 */
export function recordDecision(
  change: Change,
  input: { by: string; decision: Decision; reason?: string },
  now: Date,
  /** What the person was shown; the decision is refused if it no longer holds. */
  shown?: ReviewShown,
): Decision2 {
  const by = input.by.trim();
  const reason = input.reason?.trim() ?? '';
  if (by === '') throw new Refusal('No review recorded: the reviewer name is empty');
  if (!(DECISIONS as readonly string[]).includes(input.decision)) {
    throw new Refusal(`No review recorded: the decision must be one of ${DECISIONS.join(', ')}`);
  }
  if (input.decision !== 'accept' && reason === '') {
    throw new Refusal(`No review recorded: "${input.decision}" needs a reason`);
  }

  const hashes = changeHashes(change);
  const runs = change.flow === 2 ? readRuns(change.dir) : [];
  // What was shown is compared first: a change since then is reported as such.
  if (
    shown &&
    (shown.intent !== hashes.intent ||
      shown.spec !== hashes.spec ||
      shown.run !== latestRun(runs)?.n ||
      (shown.fidelity !== undefined && shown.fidelity !== readIfExists(join(change.dir, 'fidelity.md'))))
  ) {
    throw new Refusal(changedWhileReviewed(change.id));
  }
  const blocker = reviewBlocker(change, hashes, runs);
  if (blocker) throw new Refusal(`No review recorded: ${blocker}`);
  const run = latestRun(runs)!;
  if (input.decision === 'accept' && reviewRows(change).some((row) => row.status === 'unchecked')) {
    throw new Refusal(`No review recorded: ${ACCEPT_NEEDS_CHECKED}`);
  }

  const decision: Decision2 = {
    seq: nextSeq(change),
    n: change.decisions.length + 1,
    by,
    at: now.toISOString(),
    decision: input.decision,
    ...(reason ? { reason } : {}),
    intent: hashes.intent,
    spec: hashes.spec,
    run: run.n,
  };
  change.decisions.push(decision);
  saveChange(change);

  const snapshot = join(change.dir, 'reviews', String(decision.n).padStart(2, '0'));
  mkdirSync(snapshot, { recursive: true });
  for (const name of ['fidelity.md', 'verify.yaml']) {
    const source = join(change.dir, name);
    if (existsSync(source)) cpSync(source, join(snapshot, name));
  }
  return decision;
}
