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
import { formatScore, parseReport, type Report, renderReport, scoreRows, withReviewBlock } from './report.js';

export interface ReviewInput {
  by: string;
  consistency: number;
  consistencyNote: string;
  alignment: number;
  alignmentNote: string;
  decision: Decision;
  reason?: string;
}

/** Why `accept` is not available while any row is not `met`; shown by `recordReview` and the review question. */
export const ACCEPT_NEEDS_MET =
  'every row must be "met" to accept: accept-deviation is needed, with a reason for the rows not met';

const isScore = (value: number) => Number.isInteger(value) && value >= 0 && value <= 100;

export function loadReport(change: Change): Report {
  const text = readIfExists(join(change.dir, 'fidelity.md'));
  if (text === null) {
    throw new Refusal(`"${change.id}" has no fidelity report yet: run "openintend fidelity ${change.id}"`);
  }
  return parseReport(text);
}

/**
 * Record a person's review of the current implementation and snapshot what
 * they reviewed. Internal: the only command that reaches this is
 * `fidelity --review`, after its interactive-terminal check.
 */
export function recordReview(change: Change, input: ReviewInput, now: Date): ReviewRecord {
  const report = loadReport(change);
  const by = input.by.trim();
  const reason = input.reason?.trim() ?? '';

  if (by === '') throw new Refusal('No review recorded: the reviewer name is empty');
  if (!isScore(input.consistency) || !isScore(input.alignment)) {
    throw new Refusal('No review recorded: consistency and alignment must be whole numbers from 0 to 100');
  }
  if (input.consistencyNote.trim() === '' || input.alignmentNote.trim() === '') {
    throw new Refusal('No review recorded: each score needs a note explaining it');
  }
  if (!(DECISIONS as readonly string[]).includes(input.decision)) {
    throw new Refusal(`No review recorded: the decision must be one of ${DECISIONS.join(', ')}`);
  }
  if (input.decision !== 'accept' && reason === '') {
    throw new Refusal(`No review recorded: "${input.decision}" needs a reason`);
  }
  if (report.implementation === '') {
    throw new Refusal('No review recorded: fidelity.md has no implementation reference (the "Implementation:" line)');
  }
  if (isAcceptance(input.decision) && report.rows.some((row) => row.status === 'not addressed')) {
    throw new Refusal('No review recorded: the work cannot be accepted while rows are "not addressed"');
  }
  if (input.decision === 'accept' && report.rows.some((row) => row.status !== 'met')) {
    throw new Refusal(`No review recorded: ${ACCEPT_NEEDS_MET}`);
  }
  const previous = latestReview(change);
  if (previous?.decision === 'correct' && previous.implementation === report.implementation) {
    throw new Refusal(
      'No review recorded: the last review asked for a correction, and the implementation reference has not changed since',
    );
  }

  const { completeness, correctness } = scoreRows(report.rows);
  const overall =
    correctness === null ? null : Math.min(completeness, correctness, input.consistency, input.alignment);
  const record: ReviewRecord = {
    seq: nextSeq(change),
    n: change.reviews.length + 1,
    by,
    at: now.toISOString(),
    implementation: report.implementation,
    decision: input.decision,
    ...(reason ? { reason } : {}),
    completeness,
    correctness,
    consistency: input.consistency,
    alignment: input.alignment,
    overall,
  };

  const reviewed = withReviewBlock(report, [
    `- Revision: ${record.n}`,
    `- Reviewer: ${by}`,
    `- Date: ${record.at}`,
    `- Implementation: ${record.implementation}`,
    `- Completeness: ${completeness}`,
    `- Correctness: ${formatScore(correctness)}`,
    `- Consistency: ${input.consistency} — ${input.consistencyNote.trim()}`,
    `- Alignment: ${input.alignment} — ${input.alignmentNote.trim()}`,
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
