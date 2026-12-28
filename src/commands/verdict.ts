import { ledgerFile } from '../archive/publish.js';
import { appendLine, findEntry, type LedgerRow, readLedgerFile, summarise, type VerdictEvent } from '../ledger.js';
import { type CommandResult, requireProjectRoot, UsageError } from '../project.js';
import { askChoice, askReasons, NEEDS_TERMINAL, type Terminal } from '../prompt.js';
import { choicesOf, type OwnerPrompt, type PromptAnswer, reasonsOf } from '../owner-prompts.js';
import { Refusal } from '../change/approvals.js';
import { OwnerStep, type PublishOptions } from '../owner-step.js';
import { archivedOutcomes } from '../summary.js';
import { wrapLines } from '../wrap.js';
import { failure, ownerNext, refused, terminalHint, waitHint } from '../hints.js';
import { waitingForVerdict } from '../verdicts-waiting.js';

const LEDGER = 'ivk/ledger.jsonl';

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

/** The counts of the ledger row, as the prompt states them. */
const countsOf = (row: LedgerRow) =>
  row.v === 3
    ? `${row.checks ?? '-'} check(s), ${row.unchecked ?? '-'} unchecked, ${row.assumptions ?? '-'} assumption(s), ${row.failedRuns ?? '-'} failed verify run(s)`
    : `overall ${row.overall ?? '-'}`;

/** What the person is shown before the choice: the ledger's facts and what the change set out to do. */
function prompt(root: string, row: LedgerRow, verdict: Verdict | undefined, width: number, place = ''): string {
  const { folder, outcomes } = archivedOutcomes(root, row.id, row.date);
  const lines = [
    `${place}${verdict ? `Recording the verdict "${verdict}" on` : 'Giving a verdict on'} "${row.id}", archived on ${row.date || 'an unknown date'} (${row.risk || 'unknown risk'}, ${row.implementer || 'unknown implementer'}): ${countsOf(row)}.`,
    `Current verdict: ${row.verdict === null ? 'none' : `${row.verdict}${row.verdictNote ? ` (${row.verdictNote})` : ''}`}`,
    ...(row.correctedBy.length > 0 ? [`Corrected by: ${row.correctedBy.join(', ')}`] : []),
    ...(row.acceptance === null ? [] : [`After the acceptance: ${afterAcceptanceWords(row.acceptance)}.`]),
    ...(outcomes.length > 0
      ? ['It set out to make this true:', ...outcomes.map((o) => `  - ${o.name}: ${o.statement}`), `Full text: ${folder}/intents/`]
      : []),
    'The verdict records no name. A later verdict on this change is appended and replaces it in "ivk ledger".',
  ];
  return wrapLines(lines, width).join('\n');
}

/** The verdict prompt of an archived change (owner-prompts-json): what `verdict <change>` shows and offers. */
export interface VerdictPrompt extends OwnerPrompt<Verdict> {
  prompt: 'verdict';
  archived: { date: string; risk: string; implementer: string };
  /** The counts as the prompt states them. */
  counts: string;
  verdict: { current: string | null; note: string | null };
  corrected_by: string[];
  /** Whether files changed after the acceptance, in words; null when the row has no acceptance. */
  after_acceptance: string | null;
  outcomes: Array<{ name: string; statement: string }>;
  /** The archive folder whose intents hold the full text; null when no outcome is shown. */
  folder: string | null;
}

/** The answers of a verdict: `met` needs no note; the others offer the archived change's outcomes. */
function verdictAnswers(outcomes: Array<{ name: string }>): Array<PromptAnswer<Verdict>> {
  const fellShort = reasonsOf(outcomes.map((o) => `Fell short: "${o.name}"`));
  return [
    { value: 'met', label: 'met', leads_to: 'the result does what the intent asked', reasons: null },
    { value: 'partly', label: 'partly', leads_to: 'some of it fell short', reasons: fellShort },
    { value: 'missed', label: 'missed', leads_to: 'it does not do what was asked', reasons: fellShort },
  ];
}

/** The one source of the verdict prompt picked from the list: its lines, the facts they state and the answers. */
export function verdictPrompt(root: string, row: LedgerRow, width: number, place = ''): VerdictPrompt {
  const { folder, outcomes } = archivedOutcomes(root, row.id, row.date);
  return {
    prompt: 'verdict',
    change: row.id,
    archived: { date: row.date, risk: row.risk, implementer: row.implementer },
    counts: countsOf(row),
    verdict: { current: row.verdict, note: row.verdict === null ? null : row.verdictNote || null },
    corrected_by: row.correctedBy,
    after_acceptance: row.acceptance === null ? null : afterAcceptanceWords(row.acceptance),
    outcomes,
    folder: outcomes.length > 0 ? folder : null,
    lines: prompt(root, row, undefined, width, place).split('\n'),
    name: false,
    answers: verdictAnswers(outcomes),
  };
}

/**
 * The verdict prompt `verdict <change>` would show, the verdict picked from the list, read
 * without a terminal; a Refusal when the change is not archived. Reads only.
 */
export function readVerdictPrompt(root: string, id: string, width: number): VerdictPrompt {
  const row = rowOf(ledgerFile(root), id);
  if (!row) throw new Refusal(`"${id}" is not an archived change`, ownerNext('ivk verdict on an archived change: ivk ledger lists them'));
  return verdictPrompt(root, row, width);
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
  const again = `ivk verdict ${opts.change}`;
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
    if (!row) return refuse(`"${opts.change}" is not an archived change`, ownerNext('ivk verdict on an archived change: ivk ledger lists them'));

    const step = new OwnerStep(root, opts.publish);
    const wait = step.waitFor([LEDGER], `ivk verdict ${row.id}`);
    if (wait) return refuse(`${row.id}: ${wait}`, waitHint(again));

    // The verdict is bound to what is shown here.
    // The width is read once, so a resize while the person answers is not a change.
    const width = terminal.width();
    const picked = verdictPrompt(root, row, width);
    const shown = named ? prompt(root, row, named, width) : picked.lines.join('\n');
    terminal.write(`${shown}\n`);

    const abandoned = refuse('No verdict recorded: the answers were incomplete', ownerNext(`${again}, answering every question`));
    const verdict = named ?? (await askChoice<Verdict>(terminal, choicesOf(picked.answers)));
    if (verdict === null) return abandoned;
    // `met` needs no note. Offered reasons name the archived change's outcomes; no file supplies their wording.
    let note = '';
    const offered = picked.answers.find((a) => a.value === verdict)?.reasons ?? null;
    if (offered !== null) {
      const answer = await askReasons(terminal, offered.offered);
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
    if (!current || (named ? prompt(root, current, named, width) : verdictPrompt(root, current, width).lines.join('\n')) !== shown) {
      return refuse(
        `No verdict recorded: the ledger entry of "${row.id}" changed while you were asked; run "ivk verdict ${row.id}" again`,
        ownerNext(`ivk verdict ${row.id}`),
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
        `Recorded by \`ivk verdict ${row.id}\` from a person's answers at an interactive terminal, and published by it. ` +
        "This pull request holds only the line that step appended to the ledger. Merging it is the owner's.",
    });
    // A publish that failed before the push took the verdict back (owner-step-preflight).
    if (step.takenBack) return refused(published.join('\n'), ownerNext(`${again} once that is fixed`));
    return { exitCode: 0, stdout: [`${row.id}: verdict ${verdict} recorded`, ...published].join('\n'), stderr: '' };
  } catch (cause) {
    if (cause instanceof UsageError) return failure(2, cause);
    if (cause instanceof Refusal) return failure(1, cause);
    throw cause;
  } finally {
    terminal.close();
  }
}

export interface VerdictAllOptions {
  cwd: string;
  terminal: Terminal;
  now?: Date;
  /** Publishing the verdicts of the sitting as one pull request; on by default. */
  publish?: PublishOptions;
}

/** The choices of one change in a sitting: those of `ivk verdict`, and skip. */
const SITTING_CHOICES = [
  { value: 'met', label: 'met', detail: 'the result does what the intent asked' },
  { value: 'partly', label: 'partly', detail: 'some of it fell short' },
  { value: 'missed', label: 'missed', detail: 'it does not do what was asked' },
  { value: 'skip', label: 'skip', detail: 'nothing is recorded for this change' },
] as const;

/**
 * `verdict --all`: one sitting. Asks about every archived change waiting for a verdict
 * (the list `status` ends with), oldest first, each as `ivk verdict <id>` asks and with
 * skip. The verdicts are appended together at the end, each the line one verdict writes,
 * and published in one pull request; a sitting that records nothing publishes nothing.
 * Incomplete answers, or a ledger entry shown that changed while the owner was asked,
 * record nothing for any change.
 */
export async function runVerdictAll(opts: VerdictAllOptions): Promise<CommandResult> {
  const { terminal } = opts;
  const again = 'ivk verdict --all';
  try {
    if (!terminal.isTTY) throw new UsageError(`verdict --all ${NEEDS_TERMINAL}`, terminalHint(again));
    const root = requireProjectRoot(opts.cwd);
    const now = opts.now ?? new Date();
    const waiting = waitingForVerdict(root, now);
    if (waiting.length === 0) return { exitCode: 0, stdout: 'No change waits for a verdict.', stderr: '' };

    const step = new OwnerStep(root, opts.publish);
    const wait = step.waitFor([LEDGER], again);
    if (wait) return refused(wait, waitHint(again));

    // The width is read once and used for every change shown and for the comparison
    // before recording, so a resize while the owner answers is not a change.
    const width = terminal.width();
    terminal.write(
      `${wrapLines([`${waiting.length} change(s) wait for your verdict. Each is asked about on its own; skip records nothing for it.`], width).join('\n')}\n`,
    );
    const abandoned = (id: string) =>
      refused(`No verdict recorded for any change: the answers for "${id}" were incomplete`, ownerNext(`${again}, answering for each change`));
    const answers: Array<{ row: LedgerRow; shown: string; place: string; verdict: Verdict | null; note: string }> = [];
    for (const [i, row] of waiting.entries()) {
      const place = `[${i + 1}/${waiting.length}] `;
      const shown = prompt(root, row, undefined, width, place);
      terminal.write(`\n${shown}\n`);
      const choice = await askChoice<(typeof SITTING_CHOICES)[number]['value']>(terminal, [...SITTING_CHOICES]);
      if (choice === null) return abandoned(row.id);
      let note = '';
      if (choice === 'partly' || choice === 'missed') {
        const { outcomes } = archivedOutcomes(root, row.id, row.date);
        const answer = await askReasons(terminal, outcomes.map((o) => `Fell short: "${o.name}"`));
        if (answer === null) return abandoned(row.id);
        note = answer;
      }
      answers.push({ row, shown, place, verdict: choice === 'skip' ? null : choice, note });
    }

    const chosen = answers.filter((a) => a.verdict !== null);
    if (chosen.length === 0) {
      return { exitCode: 0, stdout: 'No verdict recorded: every change was skipped.', stderr: '' };
    }
    // Reload, so a verdict or archive line written while the owner was asked is not overridden unseen.
    const file = ledgerFile(root);
    for (const a of chosen) {
      const current = rowOf(file, a.row.id);
      if (!current || prompt(root, current, undefined, width, a.place) !== a.shown) {
        return refused(
          `No verdict recorded for any change: the ledger entry of "${a.row.id}" changed while you were asked; run "${again}" again`,
          ownerNext(again),
        );
      }
    }

    const date = now.toISOString().slice(0, 10);
    const before = step.watch([LEDGER]);
    const lines: string[] = [];
    for (const a of answers) {
      if (a.verdict === null) {
        lines.push(`${a.row.id}: skipped, nothing recorded`);
        continue;
      }
      const event: VerdictEvent = { v: 3, type: 'verdict', id: a.row.id, date, verdict: a.verdict, note: a.note };
      appendLine(file, event);
      lines.push(`${a.row.id}: verdict ${a.verdict} recorded`);
    }
    const ids = chosen.map((a) => a.row.id);
    const published = step.finish({
      step: 'verdict',
      changes: ids,
      before,
      madeOn: [],
      ledgerEntries: ids,
      branch: 'verdict-all',
      subject: `change: verdict ${ids.length} change${ids.length === 1 ? '' : 's'}`,
      body:
        `The owner's verdicts:\n\n${chosen.map((a) => `- \`${a.row.id}\`: ${a.verdict}`).join('\n')}\n\n` +
        `Recorded by \`${again}\` from a person's answers at an interactive terminal, and published by it. ` +
        "This pull request holds only the lines that step appended to the ledger. Merging it is the owner's.",
    });
    if (step.takenBack) return refused(published.join('\n'), ownerNext(`${again} once that is fixed`));
    return { exitCode: 0, stdout: [...lines, ...published].join('\n'), stderr: '' };
  } catch (cause) {
    if (cause instanceof UsageError) return failure(2, cause);
    if (cause instanceof Refusal) return failure(1, cause);
    throw cause;
  } finally {
    terminal.close();
  }
}
