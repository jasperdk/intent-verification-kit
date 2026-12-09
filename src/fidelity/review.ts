import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { isAcceptance, latestReview, recordApproval, Refusal } from '../change/approvals.js';
import {
  type Change,
  type Decision,
  DECISIONS,
  nextSeq,
  readIfExists,
  type ReviewRecord,
  saveChange,
} from '../change/load.js';
import { formatScore, parseReport, type Report, renderReport, type Row, scoreRows, withReviewBlock } from './report.js';
import { agentNext, ownerNext } from '../hints.js';

export interface ReviewInput {
  by: string;
  /** Not asked by `fidelity --review` any more: left out, it is recorded as `null`. */
  consistency?: number | null;
  consistencyNote?: string;
  alignment?: number | null;
  alignmentNote?: string;
  decision: Decision;
  reason?: string;
}

const FINDINGS_HEADING = /^## Findings for later changes[ \t]*$/m;
/** Evidence that points to the findings: "see Findings" or "see finding <label>", in any case. */
const POINTS_TO_FINDINGS = /\bsee (?:findings\b|finding\s+\S)/i;

/** Whether a report has a section "Findings for later changes" with at least one entry. */
export function hasFindings(text: string): boolean {
  const at = text.search(FINDINGS_HEADING);
  if (at < 0) return false;
  const body = text.slice(at).replace(FINDINGS_HEADING, '');
  const end = body.search(/^## /m);
  return /^[ \t]*(?:[-*+]|\d+[.)])[ \t]+\S/m.test(end < 0 ? body : body.slice(0, end));
}

/**
 * The rows of a report that are not `met`, split into those recorded as a finding for
 * later changes (the report has findings and the row's evidence points to them) and
 * the rest. A row "not addressed" is never a finding: it cannot be accepted at all.
 */
export function findingRows(text: string): { findings: Row[]; others: Row[] } {
  const notMet = parseReport(text).rows.filter((row) => row.status !== 'met');
  const listed = hasFindings(text);
  const isFinding = (row: Row) =>
    listed && row.status !== 'not addressed' && POINTS_TO_FINDINGS.test(row.evidence);
  return { findings: notMet.filter(isFinding), others: notMet.filter((row) => !isFinding(row)) };
}

/** The reason the tool records for an accept that relied on recorded findings. */
export function findingsReason(rows: Row[]): string {
  return rows
    .map((row) => `${row.capability} / ${row.kind} "${row.item}" (${row.status}): recorded as a finding for later changes`)
    .join('; ');
}

/** Why `accept` is not available while a row is not `met` and not a recorded finding. */
export const ACCEPT_NEEDS_MET =
  'every row must be "met", or recorded as a finding for later changes, to accept: accept-deviation is needed, with a reason for the rows not met';

const isScore = (value: number) => Number.isInteger(value) && value >= 0 && value <= 100;

export function loadReport(change: Change): Report {
  const text = readIfExists(join(change.dir, 'fidelity.md'));
  if (text === null) {
    throw new Refusal(
      `"${change.id}" has no fidelity report yet: run "openintend fidelity ${change.id}"`,
      agentNext(`prepare the report with openintend fidelity ${change.id} and fill every row with evidence`),
    );
  }
  return parseReport(text);
}

/**
 * Record a person's review of the current implementation and snapshot what
 * they reviewed. Internal: the only command that reaches this is
 * `fidelity --review`, after its interactive-terminal check.
 */
export function recordReview(change: Change, input: ReviewInput, now: Date): ReviewRecord {
  const text = readIfExists(join(change.dir, 'fidelity.md'));
  const report = loadReport(change);
  const by = input.by.trim();
  let reason = input.reason?.trim() ?? '';
  const consistency = input.consistency ?? null;
  const alignment = input.alignment ?? null;

  const again = (what: string) => ownerNext(`openintend fidelity ${change.id} --review, ${what}`);
  if (by === '') throw new Refusal('No review recorded: the reviewer name is empty', again('giving a name'));
  if ((consistency !== null && !isScore(consistency)) || (alignment !== null && !isScore(alignment))) {
    throw new Refusal('No review recorded: consistency and alignment must be whole numbers from 0 to 100', again('scoring each from 0 to 100'));
  }
  if (
    (consistency !== null && (input.consistencyNote ?? '').trim() === '') ||
    (alignment !== null && (input.alignmentNote ?? '').trim() === '')
  ) {
    throw new Refusal('No review recorded: each score needs a note explaining it', again('with a note for each score'));
  }
  if (!(DECISIONS as readonly string[]).includes(input.decision)) {
    throw new Refusal(`No review recorded: the decision must be one of ${DECISIONS.join(', ')}`, again(`deciding ${DECISIONS.join(', ')}`));
  }
  if (input.decision !== 'accept' && reason === '') {
    throw new Refusal(`No review recorded: "${input.decision}" needs a reason`, again(`with a reason for "${input.decision}"`));
  }
  if (report.implementation === '') {
    throw new Refusal(
      'No review recorded: fidelity.md has no implementation reference (the "Implementation:" line)',
      agentNext(`set the Implementation: line of openintend/changes/${change.id}/fidelity.md`),
    );
  }
  if (isAcceptance(input.decision) && report.rows.some((row) => row.status === 'not addressed')) {
    throw new Refusal(
      'No review recorded: the work cannot be accepted while rows are "not addressed"',
      agentNext(`address every row of openintend/changes/${change.id}/fidelity.md, with evidence`),
    );
  }
  // An accept is recorded as `accept` only when every row is met. When the rows not met
  // are all recorded findings it is kept as `accept-deviation`, with a reason the tool words.
  let decision: Decision = input.decision;
  if (decision === 'accept') {
    const { findings, others } = findingRows(text ?? '');
    if (others.length > 0) throw new Refusal(`No review recorded: ${ACCEPT_NEEDS_MET}`, again('deciding accept-deviation with a reason'));
    if (findings.length > 0) {
      decision = 'accept-deviation';
      reason = findingsReason(findings);
    }
  }
  const previous = latestReview(change);
  if (previous?.decision === 'correct' && previous.implementation === report.implementation) {
    throw new Refusal(
      'No review recorded: the last review asked for a correction, and the implementation reference has not changed since',
      agentNext(`correct the work and set the new Implementation: line of openintend/changes/${change.id}/fidelity.md`),
    );
  }

  const { completeness, correctness } = scoreRows(report.rows);
  // A score not asked takes no part in the overall score.
  const asked = [consistency, alignment].filter((score): score is number => score !== null);
  const overall = correctness === null ? null : Math.min(completeness, correctness, ...asked);
  const record: ReviewRecord = {
    seq: nextSeq(change),
    n: change.reviews.length + 1,
    by,
    at: now.toISOString(),
    implementation: report.implementation,
    decision,
    ...(reason ? { reason } : {}),
    completeness,
    correctness,
    consistency,
    alignment,
    overall,
  };

  const scoreLine = (score: number | null, note: string | undefined) =>
    score === null ? 'not asked' : `${score} — ${(note ?? '').trim()}`;
  const reviewed = withReviewBlock(report, [
    `- Revision: ${record.n}`,
    `- Reviewer: ${by}`,
    `- Date: ${record.at}`,
    `- Implementation: ${record.implementation}`,
    `- Completeness: ${completeness}`,
    `- Correctness: ${formatScore(correctness)}`,
    `- Consistency: ${scoreLine(consistency, input.consistencyNote)}`,
    `- Alignment: ${scoreLine(alignment, input.alignmentNote)}`,
    `- Overall: ${formatScore(overall)}`,
    `- Decision: ${record.decision}`,
    ...(reason ? [`- Reason: ${reason}`] : []),
  ]);
  writeFileSync(join(change.dir, 'fidelity.md'), renderReport(reviewed));

  change.reviews.push(record);
  saveChange(change);

  const revision = join(change.dir, 'reviews', String(record.n).padStart(2, '0'));
  mkdirSync(revision, { recursive: true });
  for (const name of ['intents', 'design.md', 'tasks.md', 'fidelity.md']) {
    const source = join(change.dir, name);
    if (existsSync(source)) cpSync(source, join(revision, name), { recursive: true });
  }

  // An acceptance is the same person's judgement of the same report, so it
  // also stands as the fidelity approval. If the plan is not approved the
  // ordering rule refuses it; the review itself is kept either way.
  if (isAcceptance(record.decision)) {
    try {
      recordApproval(change, 'fidelity', by, now);
    } catch (cause) {
      if (!(cause instanceof Refusal)) throw cause;
    }
  }
  return record;
}
