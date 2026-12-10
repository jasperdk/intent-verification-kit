import { ledgerFile } from '../archive/publish.js';
import { appendLine, findEntry, type LedgerRow, readLedgerFile, summarise, type VerdictEvent } from '../ledger.js';
import { type CommandResult, requireProjectRoot, UsageError } from '../project.js';
import { askChoice, askReasons, NEEDS_TERMINAL, type Terminal } from '../prompt.js';
import { OwnerStep, type PublishOptions } from '../owner-step.js';
import { archivedOutcomes } from '../summary.js';
import { wrapLines } from '../wrap.js';
import { failure, ownerNext, refused, terminalHint, waitHint } from '../hints.js';

const LEDGER = 'openintend/ledger.jsonl';

export interface VerdictOptions {
  cwd: string;
  change: string;
  /** Omit to pick the verdict from the list in the prompt. */
  verdict?: string;
  terminal: Terminal;
  now?: Date;
  /** Publishing the recorded verdict as a pull request; on by default. */
  publish?: PublishOptions;
}

const VERDICTS = ['met', 'partly', 'missed'] as const;

/** Whether files changed after the acceptance, in words; a change says nothing about whether the result is right. */
function afterAcceptanceWords(acceptance: NonNullable<LedgerRow['acceptance']>): string {
  if (acceptance.changed === null) return 'not known whether files changed';
  if (!acceptance.changed) return 'no file changed';
  return acceptance.files === null ? 'files changed, how many is not known' : `${acceptance.files} file(s) changed`;
}
type Verdict = (typeof VERDICTS)[number];

/** The archived change's row as `ledger` shows it, or undefined when it is not archived. */
function rowOf(file: string, id: string): LedgerRow | undefined {
  const entries = readLedgerFile(file);
  if (!findEntry(entries, id)) return undefined;
  return summarise(entries).rows.find((row) => row.id === id);
}

/** What the person is shown before the choice: the ledger's facts and what the change set out to do. */
function prompt(root: string, row: LedgerRow, verdict: Verdict | undefined, width: number): string {
  const { folder, outcomes } = archivedOutcomes(root, row.id, row.date);
  const counts =
    row.v === 3
      ? `${row.checks ?? '-'} check(s), ${row.unchecked ?? '-'} unchecked, ${row.assumptions ?? '-'} assumption(s), ${row.failedRuns ?? '-'} failed verify run(s)`
      : `overall ${row.overall ?? '-'}`;
  const lines = [
    `${verdict ? `Recording the verdict "${verdict}" on` : 'Giving a verdict on'} "${row.id}", archived on ${row.date || 'an unknown date'} (${row.risk || 'unknown risk'}, ${row.implementer || 'unknown implementer'}): ${counts}.`,
    `Current verdict: ${row.verdict === null ? 'none' : `${row.verdict}${row.verdictNote ? ` (${row.verdictNote})` : ''}`}`,
    ...(row.correctedBy.length > 0 ? [`Corrected by: ${row.correctedBy.join(', ')}`] : []),
    ...(row.acceptance === null ? [] : [`After the acceptance: ${afterAcceptanceWords(row.acceptance)}.`]),
    ...(outcomes.length > 0
      ? ['It set out to make this true:', ...outcomes.map((o) => `  - ${o.name}: ${o.statement}`), `Full text: ${folder}/intents/`]
      : []),
    'The verdict records no name. A later verdict on this change is appended and replaces it in "openintend ledger".',
  ];
  return wrapLines(lines, width).join('\n');
}


/**
 * Record a person's judgement of an archived change as a `v` 3 verdict line.
 * Refuses without an interactive terminal before doing anything else. The verdict is
 * bound to the row shown and refused if that row changed while the person was asked.
 * It records no name and blocks nothing.
 */
export async function runVerdict(opts: VerdictOptions): Promise<CommandResult> {
  const { terminal } = opts;
  const refuse = refused;
  const again = `openintend verdict ${opts.change}`;
  try {
    if (!terminal.isTTY) throw new UsageError(`verdict ${NEEDS_TERMINAL}`, terminalHint(again));
    if (opts.verdict !== undefined && !(VERDICTS as readonly string[]).includes(opts.verdict)) {
      throw new UsageError(
        `"${opts.verdict}" is not a verdict: use met, partly or missed, or leave it out to pick one`,
        ownerNext(`${again} met, partly or missed, or ${again} to pick one`),
      );
    }
    const named = opts.verdict as Verdict | undefined;
    const root = requireProjectRoot(opts.cwd);
    const file = ledgerFile(root);
    const row = rowOf(file, opts.change);
    if (!row) return refuse(`"${opts.change}" is not an archived change`, ownerNext('openintend verdict on an archived change: openintend ledger lists them'));

    const step = new OwnerStep(root, opts.publish);
    const wait = step.waitFor([LEDGER], `openintend verdict ${row.id}`);
    if (wait) return refuse(`${row.id}: ${wait}`, waitHint(again));

    // The verdict is bound to what is shown here.
    // The width is read once, so a resize while the person answers is not a change.
    const width = terminal.width();
    const shown = prompt(root, row, named, width);
    terminal.write(`${shown}\n`);

    const abandoned = refuse('No verdict recorded: the answers were incomplete', ownerNext(`${again}, answering every question`));
    const verdict =
      named ??
      (await askChoice<Verdict>(terminal, [
        { value: 'met', label: 'met', detail: 'the result does what the intent asked' },
        { value: 'partly', label: 'partly', detail: 'some of it fell short' },
        { value: 'missed', label: 'missed', detail: 'it does not do what was asked' },
      ]));
    if (verdict === null) return abandoned;
    // `met` needs no note. Offered reasons name the archived change's outcomes; no file supplies their wording.
    let note = '';
    if (verdict !== 'met') {
      const { outcomes } = archivedOutcomes(root, row.id, row.date);
      const answer = await askReasons(terminal, outcomes.map((o) => `Fell short: "${o.name}"`));
      if (answer === null) return abandoned;
      note = answer;
    }
    // A verdict named on the command line was not picked from the list, so it is confirmed.
    if (named) {
      const confirmed = await askChoice(terminal, [
        { value: true, label: `Record "${verdict}"`, detail: `it is appended to the ledger for "${row.id}"` },
        { value: false, label: 'Do not record', detail: 'nothing is written' },
      ]);
      if (confirmed === null) return abandoned;
      if (!confirmed) return refuse('No verdict recorded: not recorded', ownerNext(`${again} again, when a verdict should be recorded`));
    }

    // Reload, so a verdict or archive line written while the person was asked is not overridden unseen.
    const current = rowOf(file, opts.change);
    if (!current || prompt(root, current, named, width) !== shown) {
      return refuse(
        `No verdict recorded: the ledger entry of "${row.id}" changed while you were asked; run "openintend verdict ${row.id}" again`,
        ownerNext(`openintend verdict ${row.id}`),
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
    const before = step.watch([LEDGER]);
    appendLine(file, event);
    const published = step.finish({
      step: 'verdict',
      changes: [row.id],
      before,
      madeOn: [],
      ledgerEntries: [row.id],
      branch: `${row.id}-verdict`,
      subject: `change: verdict ${row.id}`,
      body:
        `The owner's verdict on \`${row.id}\`: ${verdict}.\n\n` +
        `Recorded by \`openintend verdict ${row.id}\` from a person's answers at an interactive terminal, and published by it. ` +
        "This pull request holds only the line that step appended to the ledger. Merging it is the owner's.",
    });
    return { exitCode: 0, stdout: [`${row.id}: verdict ${verdict} recorded`, ...published].join('\n'), stderr: '' };
  } catch (cause) {
    if (cause instanceof UsageError) return failure(2, cause);
    throw cause;
  } finally {
    terminal.close();
  }
}
