import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { writeAtomic } from './atomic.js';
import type { ApproverRecord } from './change/approver.js';
import type { PolicyRecord } from './change/policy.js';
import type { Risk } from './intent/types.js';
import { asText, UsageError } from './project.js';
import { fileHint } from './hints.js';

/** One archived change, as written by `archive`. Key order is the order on disk. */
export interface LedgerEvent {
  v: 2;
  id: string;
  date: string;
  risk: Risk;
  /** `human` or `agent:<name>`; never a person's name. */
  implementer: string;
  performers: Record<string, string>;
  completeness: number;
  correctness: number | null;
  /** `null`: not asked. */
  consistency: number | null;
  alignment: number | null;
  overall: number | null;
  decision: 'accept' | 'accept-deviation';
  revisions: number;
  /** The hash of the line before it; see `ArchiveEvent3.prev`. */
  prev?: string | null;
}

/** An accepting answer as an archive line records it: current, or the earlier `accept-deviation`. */
export type AcceptingAnswer = 'accept' | 'accept-with-gaps' | 'accept-deviation';

/** One archived `flow: 2` change, as written by `archive`. Key order is the order on disk. */
export interface ArchiveEvent3 {
  v: 3;
  type: 'archive';
  id: string;
  date: string;
  /** The effective risk: the higher of the change's and every touched capability's. */
  risk: Risk;
  /** `human` or `agent:<name>`; never a person's name. */
  implementer: string;
  performers: Record<string, string>;
  outcomes: number;
  criteria: number;
  checks: number;
  unchecked: number;
  assumptions: number;
  /**
   * The items (scenarios and constraint check entries) the change declared baselines.
   * Absent on lines written before classes existed; absent is unknown, never 0.
   */
  baselines?: number;
  /** Every recorded verify run, the one `archive` made included. */
  verify_runs: number;
  failed_runs: number;
  /**
   * What the loop cost: every round recorded, the approvals of the change, every block
   * recorded, and the distinct spec hashes among the verify runs. Absent on lines
   * written before the loop was recorded; absent is unknown, never 0.
   */
  rounds?: number;
  approvals?: number;
  blocks?: number;
  spec_versions?: number;
  /**
   * The verify run the change was published on and who made it: `verify` when
   * `archive` reused a passing run, `archive` when it ran the checks itself. Absent on
   * lines written before `archive` could reuse a run.
   */
  run?: number;
  run_by?: 'verify' | 'archive';
  /**
   * The acceptance that opened the way and the number of acceptances at `high`; `null`
   * below. The key keeps its earlier name; lines before decision-words say `accept-deviation`.
   */
  review: {
    decision: AcceptingAnswer;
    revisions: number;
    /**
     * Whether files changed between the accepted state and the published state: `null`
     * when the acceptance holds no accepted state or the state now cannot be read.
     * Absent on lines written before it was recorded; absent is unknown, never false.
     */
    changed_after?: boolean | null;
    /** How many files changed after the acceptance; `null` when they cannot be named. Absent is unknown, never 0. */
    changed_files?: number | null;
  } | null;
  corrects: string[];
  /**
   * Items of a canonical spec the change removed: criteria, scenarios and constraint
   * checks. Absent on lines written before it was counted; absent is unknown, never 0.
   */
  removed?: number;
  /**
   * How many times the loop stopped for no progress: the `stop` events with reason
   * `no-progress` in `loop.yaml`. Absent on lines written before it was counted;
   * absent is unknown, never 0.
   */
  no_progress_stops?: number;
  /**
   * Red before green: the new items seen red for their published text (`red`), and the
   * baselines a red run held as new (`red_to_baseline`). Only `content` and `prev`
   * follow them. Absent on lines written before red runs existed; absent is unknown, never 0.
   */
  red?: number;
  red_to_baseline?: number;
  /**
   * The edits of other archives the change's intent carried, which kept its approval
   * (carried-edits): one entry per archive, capability and item. Absent when none was
   * carried, and on lines written before edits could be carried.
   */
  carried?: CarriedFrom[];
  /**
   * Configurable gates (`configurable-gates`): each gate the risk policy opened instead of a
   * person, with the setting and the default branch's commit it was read from. Written only
   * when the policy opened one; absent is none.
   */
  policy?: PolicyRecord[];
  /**
   * ai-approver: each gate an approver's recorded review opened instead of a person, as
   * `change.yaml` holds the record. Written only when one opened a gate; absent is none.
   */
  approver?: ApproverRecord[];
  /**
   * Contexts (`contexts`): the SHA-256 of each context file the archive wrote, by context.
   * Written only when it wrote one; absent is none.
   */
  contexts?: Record<string, string>;
  /**
   * The capabilities the archive moved, each with the context it left and the one it went
   * to (`null`: the flat layout). Written only when it moved one; absent is none.
   */
  moves?: Record<string, { from: string | null; to: string | null }>;
  /**
   * Decisions (`decision-records`): the SHA-256 of each decision record the archive wrote or
   * marked, by project path. Written only when it wrote one; absent is none.
   */
  decisions?: Record<string, string>;
  /**
   * The canonical files the change published, per capability: the SHA-256 of
   * `intent.md` (`null` when the capability has none) and of `spec.md` as they stand
   * once `archive` wrote them. Absent on lines written before content was hashed.
   */
  content?: Record<string, PublishedContent>;
  /**
   * The SHA-256 of the line before it (`lineHash`), `null` when no line comes before.
   * Set by `appendLine` on every line it writes; absent on lines written before the chain.
   */
  prev?: string | null;
}

/**
 * Every key of an archive line this version knows, in the order on disk. The compiler holds
 * it to `ArchiveEvent3`: a key added there and not here does not build. The guard compares
 * each of them in both directions (rule N); a key not listed is one of a later version.
 */
export const ARCHIVE_LINE_KEYS = Object.keys({
  v: 0,
  type: 0,
  id: 0,
  date: 0,
  risk: 0,
  implementer: 0,
  performers: 0,
  outcomes: 0,
  criteria: 0,
  checks: 0,
  unchecked: 0,
  assumptions: 0,
  baselines: 0,
  verify_runs: 0,
  failed_runs: 0,
  rounds: 0,
  approvals: 0,
  blocks: 0,
  spec_versions: 0,
  run: 0,
  run_by: 0,
  review: 0,
  corrects: 0,
  removed: 0,
  no_progress_stops: 0,
  red: 0,
  red_to_baseline: 0,
  carried: 0,
  policy: 0,
  approver: 0,
  contexts: 0,
  moves: 0,
  decisions: 0,
  content: 0,
  prev: 0,
} satisfies Record<keyof ArchiveEvent3, 0>) as ReadonlyArray<keyof ArchiveEvent3>;

/** An item of a change's intent that carried another archive's edit. */
export interface CarriedFrom {
  from: string;
  capability: string;
  item: string;
}

/** The content hashes of one capability's canonical files. */
export interface PublishedContent {
  intent: string | null;
  spec: string;
  /** The context the capability lives in; absent for the flat layout (`contexts`). */
  context?: string;
}

/** A person's judgement of an archived change. Key order is the order on disk. */
export interface VerdictEvent {
  v: 3;
  type: 'verdict';
  id: string;
  date: string;
  verdict: 'met' | 'partly' | 'missed';
  note: string;
  /** The hash of the line before it; see `ArchiveEvent3.prev`. */
  prev?: string | null;
}

export type LedgerLine = LedgerEvent | ArchiveEvent3 | VerdictEvent;

export interface LedgerEntry {
  /**
   * `legacy`: a line without a version, written by hand before `archive` existed.
   * `event`: an archive line (`v` 1 or 2, or `v` 3 with `type: archive`).
   * `verdict`: a verdict line. `unknown`: any other line, kept and shown, never read.
   */
  kind: 'legacy' | 'event' | 'verdict' | 'unknown';
  id: string;
  line: number;
  /** The line's text as it is on disk, without the line ending: what `lineHash` hashes. */
  raw: string;
  data: Record<string, unknown>;
}

export function readLedger(text: string): LedgerEntry[] {
  const entries: LedgerEntry[] = [];
  text.split(/\r?\n/).forEach((raw, index) => {
    if (raw.trim() === '') return;
    const line = index + 1;
    let data: unknown;
    try {
      data = JSON.parse(raw);
    } catch {
      throw new UsageError(`ivk/ledger.jsonl line ${line} is not valid JSON`, fileHint('ivk/ledger.jsonl', `line ${line} must be valid JSON`));
    }
    if (data === null || typeof data !== 'object' || Array.isArray(data)) {
      throw new UsageError(`ivk/ledger.jsonl line ${line} is not a JSON object`, fileHint('ivk/ledger.jsonl', `line ${line} must be a JSON object`));
    }
    const record = data as Record<string, unknown>;
    entries.push({ kind: kindOf(record), id: asText(record.id ?? record.change ?? ''), line, raw, data: record });
  });
  return entries;
}

function kindOf(record: Record<string, unknown>): LedgerEntry['kind'] {
  if (record.v === undefined) return 'legacy';
  // Lines of other versions are read as before: every one of them is an archive line.
  if (record.v !== 3) return 'event';
  if (record.type === 'archive') return 'event';
  if (record.type === 'verdict') return 'verdict';
  return 'unknown';
}

export function readLedgerFile(file: string): LedgerEntry[] {
  return existsSync(file) ? readLedger(readFileSync(file, 'utf8')) : [];
}

/** The archive line of `id`, if it was archived. Verdict and unknown lines are skipped. */
export function findEntry(entries: LedgerEntry[], id: string): LedgerEntry | undefined {
  return entries.find((entry) => entry.id === id && (entry.kind === 'legacy' || entry.kind === 'event'));
}

const prevOf = (event: { prev?: string | null }) => (event.prev === undefined ? {} : { prev: event.prev });

/** A ledger line, with the fixed key order of its type. Lines with `v` 2 are read, and written no more. */
export function formatLine(event: ArchiveEvent3 | VerdictEvent): string {
  if (event.type === 'verdict') {
    const ordered: VerdictEvent = {
      v: 3,
      type: 'verdict',
      id: event.id,
      date: event.date,
      verdict: event.verdict,
      note: event.note,
      ...prevOf(event),
    };
    return JSON.stringify(ordered);
  }
  const ordered: ArchiveEvent3 = {
    v: 3,
    type: 'archive',
    id: event.id,
    date: event.date,
    risk: event.risk,
    implementer: event.implementer,
    performers: event.performers,
    outcomes: event.outcomes,
    criteria: event.criteria,
    checks: event.checks,
    unchecked: event.unchecked,
    assumptions: event.assumptions,
    ...(event.baselines === undefined ? {} : { baselines: event.baselines }),
    verify_runs: event.verify_runs,
    failed_runs: event.failed_runs,
    ...(event.rounds === undefined ? {} : { rounds: event.rounds }),
    ...(event.approvals === undefined ? {} : { approvals: event.approvals }),
    ...(event.blocks === undefined ? {} : { blocks: event.blocks }),
    ...(event.spec_versions === undefined ? {} : { spec_versions: event.spec_versions }),
    review:
      event.review === null
        ? null
        : {
            decision: event.review.decision,
            revisions: event.review.revisions,
            ...(event.review.changed_after === undefined ? {} : { changed_after: event.review.changed_after }),
            ...(event.review.changed_files === undefined ? {} : { changed_files: event.review.changed_files }),
          },
    corrects: event.corrects,
    ...(event.run === undefined ? {} : { run: event.run }),
    ...(event.run_by === undefined ? {} : { run_by: event.run_by }),
    ...(event.removed === undefined ? {} : { removed: event.removed }),
    ...(event.no_progress_stops === undefined ? {} : { no_progress_stops: event.no_progress_stops }),
    ...(event.red === undefined ? {} : { red: event.red }),
    ...(event.red_to_baseline === undefined ? {} : { red_to_baseline: event.red_to_baseline }),
    ...(event.carried === undefined ? {} : { carried: event.carried.map(({ from, capability, item }) => ({ from, capability, item })) }),
    ...(event.policy === undefined ? {} : { policy: event.policy.map(({ step, key, value, commit, request }) => ({ step, key, value, commit, ...(request === undefined ? {} : { request }) })) }),
    ...(event.approver === undefined
      ? {}
      : {
          // The keys in one order, as `approverRecordsOf` gives them: the guard compares the fact as text.
          approver: event.approver.map(({ step, answer, login, account_id, digest, review, at, reason }) => ({
            step,
            answer,
            login,
            account_id,
            digest,
            review: { id: review.id, url: review.url, commit: review.commit },
            at,
            reason,
          })),
        }),
    ...(event.contexts === undefined ? {} : { contexts: event.contexts }),
    ...(event.moves === undefined ? {} : { moves: event.moves }),
    ...(event.decisions === undefined ? {} : { decisions: event.decisions }),
    ...(event.content === undefined ? {} : { content: event.content }),
    ...prevOf(event),
  };
  return JSON.stringify(ordered);
}

/** The SHA-256 (hex) of one ledger line's text, without its line ending: what `prev` holds. */
export function lineHash(text: string): string {
  return createHash('sha256').update(text, 'utf8').digest('hex');
}

/** The `prev` a line appended after `text` carries: the hash of its last non-blank line, or `null`. */
function prevAfter(text: string): string | null {
  const last = text.split(/\r?\n/).filter((line) => line.trim() !== '').at(-1);
  return last === undefined ? null : lineHash(last);
}

/**
 * Append one line, chained to the line before it, atomically: the file is replaced by
 * its old bytes, unchanged, and the new line.
 */
export function appendLine(file: string, event: ArchiveEvent3 | VerdictEvent): void {
  const existing = existsSync(file) ? readFileSync(file, 'utf8') : '';
  const separator = existing !== '' && !existing.endsWith('\n') ? '\n' : '';
  writeAtomic(file, `${existing}${separator}${formatLine({ ...event, prev: prevAfter(existing) })}\n`);
}

/**
 * Lines appended elsewhere, laid onto `base`: each added line that carries `prev` gets
 * the hash of the line before it there. Only that key changes; a line without `prev`
 * or that is not JSON is kept as it is. A no-op when `base` is where they were written.
 */
export function rechain(base: string, added: string): string {
  let before = base;
  return added
    .split('\n')
    .map((line) => {
      if (line.trim() === '') return line;
      let out = line;
      try {
        const data = JSON.parse(line) as unknown;
        if (data !== null && typeof data === 'object' && !Array.isArray(data) && 'prev' in data) {
          const prev = prevAfter(before);
          if ((data as { prev: unknown }).prev !== prev) out = JSON.stringify({ ...data, prev });
        }
      } catch {
        // Not JSON: kept as it is.
      }
      before = `${before}\n${out}`;
      return out;
    })
    .join('\n');
}

/** One archived change as `ledger` shows it. Counts are `null` on lines before `v` 3. */
export interface LedgerRow {
  id: string;
  date: string;
  /** The line's version; `null` for an unversioned line written by hand. */
  v: number | null;
  risk: string;
  implementer: string;
  checks: number | null;
  unchecked: number | null;
  assumptions: number | null;
  /** Baseline items; `null` on a line without the key, which is unknown and not 0. */
  baselines: number | null;
  failedRuns: number | null;
  /** The rounds of the loop; `null` on a line without the key, which is unknown and not 0. */
  rounds: number | null;
  /** Items the change removed; `null` on a line before `v` 3 or without the key: unknown, not 0. */
  removed: number | null;
  /** Stops for no progress; `null` on a line before `v` 3 or without the key: unknown, not 0. */
  noProgressStops: number | null;
  /** New items seen red; `null` on a line before `v` 3 or without the key: unknown, not 0. */
  red: number | null;
  /** Items a red run held as new and archived as baselines; `null` when unknown. */
  redToBaseline: number | null;
  /**
   * For a `v` 3 line with an acceptance: whether files changed after it and how many,
   * each `null` when unknown (a line written before it was recorded, or no accepted
   * state). `null` for a line without an acceptance.
   */
  acceptance: { changed: boolean | null; files: number | null } | null;
  /** The old overall score of a `v` 1 or 2 line; `null` on `v` 3. */
  overall: number | null;
  verdict: 'met' | 'partly' | 'missed' | null;
  verdictNote: string | null;
  /** The archived changes whose `corrects` names this one, in ledger order. */
  correctedBy: string[];
  /** The risk policy opened a gate of the change instead of a person (configurable-gates); absent when it opened none. */
  policy?: true;
  /** The request the policy-opened intent gate named (risk-policy-origin); absent when none. */
  request?: number;
  /** The login of the approver whose recorded review opened a gate of the change (ai-approver); absent when none did. */
  approver?: string;
}

export interface LedgerTotals {
  met: number;
  partly: number;
  missed: number;
  none: number;
  corrected: number;
}

/** Corrections and verdicts of one risk class. Counts only: nothing per implementer or person. */
export interface RiskClassFigures {
  risk: string;
  archived: number;
  /** Archived changes of the class that a later change corrected. */
  corrected: number;
  /** corrected / archived as a whole percent; `null` below `MIN_FOR_RATE` archived changes. */
  rate: number | null;
  met: number;
  partly: number;
  missed: number;
  none: number;
}

/** Fewer archived changes than this in a class say too little for a rate. */
export const MIN_FOR_RATE = 5;
const RISK_ORDER = ['low', 'standard', 'high'];

const VERDICTS = ['met', 'partly', 'missed'] as const;

/** What a `v` 3 line's `review` says about files changed after the acceptance; null without an acceptance. */
function acceptanceOf(review: unknown): LedgerRow['acceptance'] {
  if (review === null || typeof review !== 'object' || Array.isArray(review)) return null;
  const r = review as Record<string, unknown>;
  return { changed: typeof r.changed_after === 'boolean' ? r.changed_after : null, files: num(r.changed_files) };
}
const num = (value: unknown): number | null => (typeof value === 'number' ? value : null);
const str = (value: unknown): string => (typeof value === 'string' ? value : '');

/**
 * One row per archived change, in ledger order, with its latest verdict and the
 * changes that correct it, and the totals. A verdict for an ID without an archive
 * line and lines of an unknown type are ignored. Nothing is rewritten.
 */
export function summarise(entries: LedgerEntry[]): { rows: LedgerRow[]; totals: LedgerTotals; classes: RiskClassFigures[] } {
  const rows: LedgerRow[] = [];
  const byId = new Map<string, LedgerRow>();
  for (const entry of entries) {
    if (entry.kind !== 'legacy' && entry.kind !== 'event') continue;
    // The first archive line of an ID is the one `findEntry` reads; a repeat is not a second change.
    if (byId.has(entry.id)) continue;
    const { data } = entry;
    const v3 = data.v === 3;
    const row: LedgerRow = {
      id: entry.id,
      date: str(data.date),
      v: num(data.v),
      risk: str(data.risk),
      implementer: str(data.implementer),
      checks: v3 ? num(data.checks) : null,
      unchecked: v3 ? num(data.unchecked) : null,
      assumptions: v3 ? num(data.assumptions) : null,
      baselines: v3 ? num(data.baselines) : null,
      failedRuns: v3 ? num(data.failed_runs) : null,
      rounds: v3 ? num(data.rounds) : null,
      removed: v3 ? num(data.removed) : null,
      noProgressStops: v3 ? num(data.no_progress_stops) : null,
      red: v3 ? num(data.red) : null,
      redToBaseline: v3 ? num(data.red_to_baseline) : null,
      acceptance: v3 ? acceptanceOf(data.review) : null,
      overall: v3 ? null : num(data.overall),
      verdict: null,
      verdictNote: null,
      correctedBy: [],
      ...(v3 && Array.isArray(data.policy) && data.policy.length > 0 ? { policy: true as const } : {}),
      ...requestFact(v3 ? data.policy : undefined),
      ...approverFact(v3 ? data.approver : undefined),
    };
    rows.push(row);
    byId.set(row.id, row);
  }
  for (const entry of entries) {
    if (entry.kind === 'verdict') {
      const row = byId.get(entry.id);
      const verdict = entry.data.verdict;
      if (!row || !(VERDICTS as readonly unknown[]).includes(verdict)) continue;
      row.verdict = verdict as LedgerRow['verdict'];
      row.verdictNote = str(entry.data.note);
    } else if (entry.kind === 'event' && entry.data.v === 3 && Array.isArray(entry.data.corrects)) {
      for (const corrected of entry.data.corrects) {
        const row = byId.get(asText(corrected));
        if (row && !row.correctedBy.includes(entry.id)) row.correctedBy.push(entry.id);
      }
    }
  }
  const totals: LedgerTotals = { met: 0, partly: 0, missed: 0, none: 0, corrected: 0 };
  for (const row of rows) {
    totals[row.verdict ?? 'none'] += 1;
    if (row.correctedBy.length > 0) totals.corrected += 1;
  }
  return { rows, totals, classes: byRiskClass(rows) };
}

/** Figures per risk class: `low`, `standard`, `high`, then other values in order of appearance. */
function byRiskClass(rows: LedgerRow[]): RiskClassFigures[] {
  const classes = new Map<string, RiskClassFigures>();
  for (const row of rows) {
    const risk = row.risk === '' ? 'unknown' : row.risk;
    let figures = classes.get(risk);
    if (!figures) {
      figures = { risk, archived: 0, corrected: 0, rate: null, met: 0, partly: 0, missed: 0, none: 0 };
      classes.set(risk, figures);
    }
    figures.archived += 1;
    if (row.correctedBy.length > 0) figures.corrected += 1;
    figures[row.verdict ?? 'none'] += 1;
  }
  for (const figures of classes.values()) {
    if (figures.archived >= MIN_FOR_RATE) figures.rate = Math.round((100 * figures.corrected) / figures.archived);
  }
  const rank = (risk: string) => (RISK_ORDER.includes(risk) ? RISK_ORDER.indexOf(risk) : RISK_ORDER.length);
  return [...classes.values()].sort((a, b) => rank(a.risk) - rank(b.risk));
}

/** The approver a ledger line names as having opened a gate, as a row fact (ai-approver). */
function approverFact(approver: unknown): { approver?: string } {
  if (!Array.isArray(approver)) return {};
  const first = (approver as Array<Record<string, unknown> | null>).find((r) => typeof r?.login === 'string' && r.login !== '');
  return first ? { approver: first.login as string } : {};
}

/** The request a ledger line's policy-opened intent gate names, as a row fact (risk-policy-origin). */
function requestFact(policy: unknown): { request?: number } {
  if (!Array.isArray(policy)) return {};
  const intent = (policy as Array<Record<string, unknown> | null>).find((r) => r?.step === 'intent');
  const request = intent?.request;
  return typeof request === 'number' && Number.isSafeInteger(request) && request > 0 ? { request } : {};
}
