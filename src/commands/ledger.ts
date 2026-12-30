import { ledgerFile } from '../archive/publish.js';
import { approverRefusals, refusalLines } from '../change/approver.js';
import { type LedgerRow, readLedgerFile, type RiskClassFigures, summarise } from '../ledger.js';
import { checkLedger, formatCheck } from '../ledger-check.js';
import { type CommandResult, requireProjectRoot, UsageError, usageFailure } from '../project.js';
import { formatVerdictRates, VERDICT_RATES_HEADING, verdictRates } from '../verdict-evidence.js';

export interface LedgerOptions {
  cwd: string;
  json?: boolean;
  /** Check the chain and the canonical files instead of listing: exit 1 on any finding. */
  check?: boolean;
}

/** The heading of the verdict figures of the changes a risk policy let through without a person. */
export const POLICY_RATES_HEADING = 'Verdicts of changes a policy passed, per risk class (the figures above leave them out):';

/** The heading of the verdict figures of the changes an approver let through without a person (ai-approver). */
export const APPROVER_RATES_HEADING = 'Verdicts of changes an approver passed, per risk class (the figures above leave them out):';

const count = (value: number | null) => (value === null ? '-' : String(value));

/** `unchanged`, `<n> changed`, `changed` when the files cannot be counted, or `-` when unknown. */
export function afterAcceptance(acceptance: NonNullable<LedgerRow['acceptance']>): string {
  if (acceptance.changed === null) return '-';
  if (!acceptance.changed) return 'unchanged';
  return acceptance.files === null ? 'changed' : `${acceptance.files} changed`;
}

function formatRow(row: LedgerRow): string {
  const counts =
    row.v === 3
      ? [
          `checks ${count(row.checks)}`,
          `unchecked ${count(row.unchecked)}`,
          `assumptions ${count(row.assumptions)}`,
          `baselines ${count(row.baselines)}`,
          `failed runs ${count(row.failedRuns)}`,
        ]
      : [`overall ${count(row.overall)}`];
  // Every row has the column: "-" is a line written before rounds were counted.
  counts.push(`rounds ${count(row.rounds)}`);
  // Only flow 2 lines can count removed items and stops for no progress: "-" is a line written before they were counted.
  if (row.v === 3) {
    counts.push(
      `removed ${count(row.removed)}`,
      `no-progress stops ${count(row.noProgressStops)}`,
      `red ${count(row.red)}`,
      `red to baseline ${count(row.redToBaseline)}`,
    );
  }
  // Only a line with an acceptance: "-" is a line written before it was recorded, or an acceptance without an accepted state.
  if (row.acceptance !== null) counts.push(`after acceptance ${afterAcceptance(row.acceptance)}`);
  // A change the risk policy let through without a person (configurable-gates).
  if (row.policy) counts.push(row.request === undefined ? 'by policy' : `by policy, request #${row.request}`);
  // A change an approver's recorded review let through without a person (ai-approver).
  if (row.approver !== undefined) counts.push(`by approver ${row.approver}`);
  const fields = [row.id, row.date, row.risk, row.implementer, ...counts, row.verdict ?? '-'];
  if (row.correctedBy.length > 0) fields.push(`corrected by ${row.correctedBy.join(', ')}`);
  return fields.join('  ');
}

function formatClass(c: RiskClassFigures): string {
  const rate = c.rate === null ? '(too few for a rate)' : `(${c.rate}%)`;
  return `${c.risk}: archived ${c.archived}, corrected ${c.corrected} ${rate}, met ${c.met}, partly ${c.partly}, missed ${c.missed}, no verdict ${c.none}`;
}

/**
 * One row per archived change, the totals of verdicts and corrections, the figures per
 * risk class and the verdict rates per risk class against IDD's thresholds; with
 * `check`, the ledger checked against itself and the canonical files. Reads only;
 * decides nothing.
 */
export function runLedger(opts: LedgerOptions): CommandResult {
  try {
    const root = requireProjectRoot(opts.cwd);
    if (opts.check) {
      const check = checkLedger(root);
      const stdout = opts.json ? JSON.stringify(check, null, 2) : formatCheck(check);
      return { exitCode: check.ok ? 0 : 1, stdout, stderr: '' };
    }
    const { rows, totals, classes } = summarise(readLedgerFile(ledgerFile(root)));
    // Configurable gates: the changes a policy let through are counted and judged apart, only when there are any.
    const byPolicy = rows.filter((row) => row.policy && row.approver === undefined);
    // ai-approver: so are the changes an approver let through; a change both opened is counted with the approver's.
    const byApprover = rows.filter((row) => row.approver !== undefined);
    const apart = new Set([...byPolicy, ...byApprover]);
    const rates = verdictRates(apart.size > 0 ? rows.filter((row) => !apart.has(row)) : rows);
    const approverRates = byApprover.length > 0 ? verdictRates(byApprover) : null;
    const refused = approverRefusals(root);
    const policyRates = byPolicy.length > 0 ? verdictRates(byPolicy) : null;
    if (opts.json) {
      const policy = policyRates === null ? {} : { byPolicy: byPolicy.length, policyVerdictRates: policyRates };
      const approver = {
        ...(approverRates === null ? {} : { byApprover: byApprover.length, approverVerdictRates: approverRates }),
        ...(refused.length === 0 ? {} : { refusedByApprover: refused }),
      };
      return { exitCode: 0, stdout: JSON.stringify({ rows, totals, classes, verdictRates: rates, ...policy, ...approver }, null, 2), stderr: '' };
    }
    if (rows.length === 0) return { exitCode: 0, stdout: ['No archived changes.', ...(refused.length > 0 ? ['', ...refusalLines(refused)] : [])].join('\n'), stderr: '' };
    const total =
      `met ${totals.met}, partly ${totals.partly}, missed ${totals.missed}, ` +
      `no verdict ${totals.none}, corrected ${totals.corrected}` +
      (byPolicy.length > 0 ? `, by policy ${byPolicy.length}` : '') +
      (byApprover.length > 0 ? `, by approver ${byApprover.length}` : '');
    const stdout = [
      ...rows.map(formatRow),
      total,
      'By risk class:',
      ...classes.map(formatClass),
      VERDICT_RATES_HEADING,
      ...rates.map(formatVerdictRates),
      ...(policyRates === null ? [] : [POLICY_RATES_HEADING, ...policyRates.map(formatVerdictRates)]),
      ...(approverRates === null ? [] : [APPROVER_RATES_HEADING, ...approverRates.map(formatVerdictRates)]),
      ...(refused.length > 0 ? ['', ...refusalLines(refused)] : []),
    ].join('\n');
    return { exitCode: 0, stdout, stderr: '' };
  } catch (cause) {
    if (cause instanceof UsageError) return usageFailure(cause);
    throw cause;
  }
}
