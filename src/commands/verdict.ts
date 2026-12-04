import { ledgerFile } from '../archive/publish.js';
import { appendLine, findEntry, type LedgerRow, readLedgerFile, summarise, type VerdictEvent } from '../ledger.js';
import { type CommandResult, requireProjectRoot, UsageError } from '../project.js';
import { askValid, NEEDS_TERMINAL, type Terminal } from '../prompt.js';

export interface VerdictOptions {
  cwd: string;
  change: string;
  verdict: string;
  terminal: Terminal;
  now?: Date;
}

const VERDICTS = ['met', 'partly', 'missed'] as const;
type Verdict = (typeof VERDICTS)[number];

/** The archived change's row as `ledger` shows it, or undefined when it is not archived. */
function rowOf(file: string, id: string): LedgerRow | undefined {
  const entries = readLedgerFile(file);
  if (!findEntry(entries, id)) return undefined;
  return summarise(entries).rows.find((row) => row.id === id);
}

/** What the person is shown before the note and the confirmation. */
function prompt(row: LedgerRow, verdict: Verdict): string {
  const counts =
    row.v === 3
      ? `${row.checks ?? '-'} check(s), ${row.unchecked ?? '-'} unchecked, ${row.assumptions ?? '-'} assumption(s), ${row.failedRuns ?? '-'} failed verify run(s)`
      : `overall ${row.overall ?? '-'}`;
  return [
    `Recording the verdict "${verdict}" on "${row.id}", archived on ${row.date || 'an unknown date'} (${row.risk || 'unknown risk'}, ${row.implementer || 'unknown implementer'}): ${counts}.`,
    `Current verdict: ${row.verdict === null ? 'none' : `${row.verdict}${row.verdictNote ? ` (${row.verdictNote})` : ''}`}`,
    ...(row.correctedBy.length > 0 ? [`Corrected by: ${row.correctedBy.join(', ')}`] : []),
    'The verdict records no name. A later verdict on this change is appended and replaces it in "openintend ledger".',
  ].join('\n');
}

const noteParser = (required: boolean) => (answer: string) =>
  required && answer.trim() === ''
    ? { invalid: 'A note is needed for partly and missed: say in one line what fell short.' }
    : answer.trim();

/**
 * Record a person's judgement of an archived change as a `v` 3 verdict line.
 * Refuses without an interactive terminal before doing anything else. The verdict is
 * bound to the row shown and refused if that row changed while the person was asked.
 * It records no name and blocks nothing.
 */
export async function runVerdict(opts: VerdictOptions): Promise<CommandResult> {
  const { terminal } = opts;
  const refuse = (message: string): CommandResult => ({ exitCode: 1, stdout: '', stderr: message });
  try {
    if (!terminal.isTTY) throw new UsageError(`verdict ${NEEDS_TERMINAL}`);
    if (!(VERDICTS as readonly string[]).includes(opts.verdict)) {
      throw new UsageError(`"${opts.verdict}" is not a verdict: use met, partly or missed`);
    }
    const verdict = opts.verdict as Verdict;
    const file = ledgerFile(requireProjectRoot(opts.cwd));
    const row = rowOf(file, opts.change);
    if (!row) return refuse(`"${opts.change}" is not an archived change`);

    // The verdict is bound to what is shown here.
    const shown = prompt(row, verdict);
    terminal.write(`${shown}\n`);

    const note = await askValid(terminal, 'Note (one line): ', noteParser(verdict !== 'met'));
    if (note === null) return refuse('No verdict recorded: the answers were incomplete');
    const answer = await terminal.ask(`Record the verdict "${verdict}" on "${row.id}"? [y/N]: `);
    if (!['y', 'yes'].includes(answer?.trim().toLowerCase() ?? '')) {
      return refuse('No verdict recorded: not confirmed');
    }

    // Reload, so a verdict or archive line written while the person was asked is not overridden unseen.
    const current = rowOf(file, opts.change);
    if (!current || prompt(current, verdict) !== shown) {
      return refuse(
        `No verdict recorded: the ledger entry of "${row.id}" changed while you were asked; run "openintend verdict ${row.id} ${verdict}" again`,
      );
    }
    const event: VerdictEvent = {
      v: 3,
      type: 'verdict',
      id: row.id,
      date: (opts.now ?? new Date()).toISOString().slice(0, 10),
      verdict,
      note,
    };
    appendLine(file, event);
    return { exitCode: 0, stdout: `${row.id}: verdict ${verdict} recorded`, stderr: '' };
  } catch (cause) {
    if (cause instanceof UsageError) return { exitCode: 2, stdout: '', stderr: cause.message };
    throw cause;
  } finally {
    terminal.close();
  }
}
