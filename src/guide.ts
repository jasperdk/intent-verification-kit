import { fenceTracker } from './intent/fence.js';
import { requiredElements } from './intent/intent-file.js';
import { DEFAULT_POLICY, type RiskPolicy } from './risk-policy.js';
import type { Risk } from './intent/types.js';
import type { Terminal } from './prompt.js';
import { intentTemplate } from './templates.js';
import { NOT_PROTECTED, PROTECTED } from './intent/security-lists.js';
import { DONE_ANSWER, firstVague, namesOnlyAfterMerge, PROBE, vagueProbe } from './probes.js';

export { AFTER_MERGE_WORDS, DONE_ANSWER, firstVague, namesOnlyAfterMerge, PROBE, VAGUE_WORDS, vagueProbe } from './probes.js';

/**
 * The guided dialogue: fixed questions that lead a person through an intent, one
 * element at a time, in the template's order. The terminal dialogue of `new`, the file
 * it writes and the elicit guide all read this one table. No question suggests an
 * answer; a follow-up only asks the person to look further.
 */

export interface TextStep {
  element: string;
  kind: 'text';
  question: string;
  /** Asked after a non-empty answer, each in turn. */
  followUps: string[];
}

export interface ItemsStep {
  element: string;
  kind: 'items';
  item: 'Outcome' | 'Constraint';
  /** Asks the next item's name; no name ends the list. */
  name: string;
  /** Asks the item's text once it has a name. */
  question: string;
  followUps: string[];
}

/** A list of a security promise (security-promise-lists): one line per answer, asked only at risk `high`. */
export interface ListStep {
  element: string;
  kind: 'list';
  /** Asks the first line. */
  first: string;
  /** Asks each further line; an empty answer ends the list. */
  next: string;
  /** The list that must have a line before this one is asked. */
  after?: string;
}

export type GuideStep = TextStep | ItemsStep | ListStep;

/** What the elicit guide asks about something the outcomes or constraints protect that neither list names. */
export const PLACEMENT_QUESTION = `Does that belong under ${PROTECTED} or under ${NOT_PROTECTED}?`;

export const GUIDE: readonly GuideStep[] = [
  {
    element: 'Intent',
    kind: 'text',
    question: 'Why should this exist? What problem does it solve, and for whom?',
    followUps: ['What would success look like for the people it serves?', 'What happens today, without it?'],
  },
  {
    element: 'Domain Context',
    kind: 'text',
    question: 'Which terms would someone new to this need explained, and what does each mean here?',
    followUps: ['Is any word used here in a sense that differs from its everyday meaning?'],
  },
  {
    element: 'Outcomes',
    kind: 'items',
    item: 'Outcome',
    name: 'What is the next outcome, in a few words? Leave it empty when there is no other.',
    question: 'What is true for a person or a system once it is done?',
    followUps: ['How would we know this is met?'],
  },
  {
    element: 'Constraints',
    kind: 'items',
    item: 'Constraint',
    name: 'What is the next limit the solution must respect, in a few words? Leave it empty when there is no other.',
    question: 'What must hold?',
    followUps: ['What must never happen?'],
  },
  {
    element: PROTECTED,
    kind: 'list',
    first:
      'What does this change promise to protect? Name the first asset, file or path. Leave it empty when it promises no protection.',
    next: 'What is the next asset, file or path it protects? Leave it empty when there is no other.',
  },
  {
    element: NOT_PROTECTED,
    kind: 'list',
    first: 'What does it not protect? Name the first limit of the promise.',
    next: 'What is the next thing it does not protect? Leave it empty when there is no other.',
    after: PROTECTED,
  },
  {
    element: 'Out of Scope',
    kind: 'text',
    question: 'What is this deliberately not doing?',
    followUps: ['What might someone expect of it that it will not do?'],
  },
  {
    element: 'Ethical Considerations',
    kind: 'text',
    question: 'Who is affected?',
    followUps: ['What harm could arise, and to whom?', 'Should this exist at all, and why?'],
  },
];

/** One named outcome or constraint: its text, then each follow-up's answer (`''` when none). */
export interface ItemAnswers {
  name: string;
  answers: string[];
}

/**
 * Per element: its answer and follow-up answers, its items, or the lines of a list. A
 * missing element got no answer; `null` is a list the person declined, whose heading is
 * not written.
 */
export type IntentAnswers = Record<string, string[] | ItemAnswers[] | null>;

/** What a rule set's intent needs, whatever the risk (inherited-rules): its intent and at least one rule. */
const RULE_SET_ELEMENTS = ['Intent', 'Constraints'];

/** The dialogue runs only when both streams are a terminal and `--no-guide` is absent. */
export function shouldGuide(o: { guide: boolean; stdinTTY: boolean | undefined; stdoutTTY: boolean | undefined }): boolean {
  return o.guide && o.stdinTTY === true && o.stdoutTTY === true;
}

/** Why the dialogue stopped before its last question: input ended (or Ctrl+C), or the person answered `/done`. */
class Stop {
  constructor(readonly done: boolean) {}
}

/** Ask one line; throws `Stop` at the end of input or on `/done`. */
async function askLine(terminal: Terminal, question: string): Promise<string> {
  const line = await terminal.ask(question);
  if (line === null) throw new Stop(false);
  if (line.trim() === DONE_ANSWER) throw new Stop(true);
  return line;
}

/**
 * Ask one answer. It may span several lines and ends at an empty line; an empty first
 * line is no answer (`''`). Surrounding whitespace is trimmed, nothing else. Throws `Stop`
 * when input ends or the terminal is closed, or when the first line is `/done`.
 */
async function askAnswer(terminal: Terminal, question: string): Promise<string> {
  const first = await askLine(terminal, `${question}\n> `);
  if (first.trim() === '') return '';
  const lines = [first];
  for (;;) {
    const next = await terminal.ask('> ');
    if (next === null) throw new Stop(false);
    if (next.trim() === '') break;
    lines.push(next);
  }
  return lines.join('\n').trim();
}

/** An answer, then its follow-ups when the answer is not empty, each pushed to `answers` as it is given. */
async function askWithFollowUps(terminal: Terminal, question: string, followUps: string[], answers: string[]): Promise<void> {
  const answer = await askAnswer(terminal, question);
  answers.push(answer);
  if (answer === '') return;
  for (const followUp of followUps) answers.push(await askAnswer(terminal, followUp));
}

/**
 * Probe one element or item after its answers: first every vague word not probed yet, in
 * the reply too, then the fixed probes in turn. An empty reply ends the probing of the item.
 * Each reply is pushed to `answers`, so it is written after the answer it probes.
 */
async function probe(terminal: Terminal, answers: string[], fixed: string[]): Promise<void> {
  const probed = new Set<string>();
  const queue = [...fixed];
  for (;;) {
    const word = firstVague(answers, probed);
    if (word !== undefined) probed.add(word);
    const question = word !== undefined ? vagueProbe(word) : queue.shift();
    if (question === undefined) return;
    const reply = await askAnswer(terminal, question);
    if (reply === '') return;
    answers.push(reply);
  }
}

/**
 * The fixed probes of an outcome or constraint at a risk (intent-elicitation, "Depth follows
 * the risk"): an outcome whose answers name only results seen after the merge is challenged
 * at every risk; at `standard` each outcome is asked its counter-case; at `high` every outcome
 * and constraint is asked its counter-case and what the person would refuse. The refusal at
 * `standard`, once per change, is asked at Out of Scope by `askIntent`.
 */
function fixedProbes(step: ItemsStep, risk: Risk, answers: readonly string[]): string[] {
  const out: string[] = [];
  if (step.item === 'Outcome' && namesOnlyAfterMerge(answers)) out.push(PROBE.afterMerge);
  if (risk === 'high' || (risk === 'standard' && step.item === 'Outcome')) out.push(PROBE.counterCase);
  if (risk === 'high') out.push(PROBE.refuse);
  return out;
}

/** A `##` heading outside a fence: where a section of the template starts, by character. */
interface SectionStart {
  at: number;
  /** The heading line as the template writes it. */
  line: string;
  /** The guided step whose element the heading names, matched case-insensitively. */
  step: GuideStep | undefined;
}

const LEVEL_2 = /^##[ \t]+(.*?)[ \t]*#*[ \t]*$/;
const normalise = (text: string) => text.replace(/\s+/g, ' ').trim().toLowerCase();

function sectionStarts(template: string): SectionStart[] {
  const fenced = fenceTracker();
  const starts: SectionStart[] = [];
  let at = 0;
  for (const raw of template.split('\n')) {
    const line = raw.replace(/\r$/, '');
    const heading = fenced(line) ? null : LEVEL_2.exec(line);
    if (heading) {
      const step = GUIDE.find((s) => normalise(s.element) === normalise(heading[1]));
      starts.push({ at, line, step });
    }
    at += raw.length + 1;
  }
  return starts;
}

/**
 * Run the guided dialogue for an intent template: the steps whose element the template
 * has a heading for, in the dialogue's order, numbered among themselves, each answer
 * followed by its follow-ups and probes. Resolves `null` when it is interrupted, having
 * asked nothing more. An answer of `/done` ends it with the answers so far and sets
 * `state.done`.
 */
export async function askIntent(
  terminal: Terminal,
  risk: Risk,
  template: string = intentTemplate('<capability>'),
  policy: RiskPolicy = DEFAULT_POLICY,
  ruleSet = false,
  state: { done?: boolean } = {},
): Promise<IntentAnswers | null> {
  const required = new Set(ruleSet ? RULE_SET_ELEMENTS : requiredElements(risk, policy));
  const present = new Set(sectionStarts(template).map((start) => start.step));
  // The lists of a security promise are asked at high only (security-promise-lists).
  const steps = GUIDE.filter((step) => present.has(step) && (step.kind !== 'list' || risk === 'high'));
  const answers: IntentAnswers = {};
  try {
    for (const [index, step] of steps.entries()) {
      if (step.kind === 'list' && step.after !== undefined && answers[step.after] === null) {
        // Nothing is promised, so there is no limit to ask for: neither heading is written.
        answers[step.element] = null;
        continue;
      }
      const mark =
        step.kind === 'list'
          ? ' (only for a security promise)'
          : required.has(step.element)
            ? ruleSet
              ? ' (required in a rule set)'
              : ` (required at risk ${risk})`
            : '';
      terminal.write(`\n${index + 1}/${steps.length} ${step.element}${mark}\n`);
      if (step.kind === 'list') {
        const lines: string[] = [];
        answers[step.element] = lines;
        for (;;) {
          const line = (await askLine(terminal, `${lines.length === 0 ? step.first : step.next}\n> `)).trim();
          if (line === '') break;
          lines.push(line);
        }
        if (lines.length > 0) continue;
        if (step.after === undefined) {
          answers[step.element] = null;
        } else {
          terminal.write(
            `No limit is named: "ivk validate" will report ${step.element} as an empty list until it holds one, ` +
              'or until both lists are deleted.\n',
          );
        }
        continue;
      }
      if (step.kind === 'text') {
        const got: string[] = [];
        answers[step.element] = got;
        await askWithFollowUps(terminal, step.question, step.followUps, got);
        // At standard what the person would refuse is asked once per change, here, answered or not.
        if (risk === 'standard' && step.element === 'Out of Scope') {
          const refused = await askAnswer(terminal, PROBE.refuse);
          if (refused !== '') got.push(refused);
        }
        if (got.some((answer) => answer !== '')) await probe(terminal, got, []);
        continue;
      }
      const items: ItemAnswers[] = [];
      answers[step.element] = items;
      for (;;) {
        const name = await askLine(terminal, `${step.name}\n${step.item}: `);
        if (name.trim() === '') break;
        const item: ItemAnswers = { name: name.trim(), answers: [] };
        items.push(item);
        await askWithFollowUps(terminal, step.question, step.followUps, item.answers);
        if (item.answers[0] !== '') await probe(terminal, item.answers, fixedProbes(step, risk, item.answers));
      }
    }
  } catch (cause) {
    if (!(cause instanceof Stop)) throw cause;
    if (!cause.done) return null;
    state.done = true;
  }
  terminal.write('\n');
  return answers;
}

/** The words of the answers per element, the item names included, longest first. */
export function answerWords(answers: IntentAnswers): Array<{ element: string; words: number }> {
  const count = (text: string) => text.split(/\s+/).filter((w) => w !== '').length;
  return Object.entries(answers)
    .map(([element, got]) => ({
      element,
      words: ((got ?? []) as Array<string | ItemAnswers>).reduce(
        (sum: number, a) => sum + (typeof a === 'string' ? count(a) : count(a.name) + a.answers.reduce((n, t) => n + count(t), 0)),
        0,
      ),
    }))
    .filter((e) => e.words > 0)
    .sort((x, y) => y.words - x.words);
}

const paragraphs = (answers: string[]) => answers.filter((a) => a !== '').join('\n\n');

/** The body an element's answers give, or `''` when they give none. */
function elementBody(step: GuideStep, got: string[] | ItemAnswers[] | null | undefined): string {
  if (got === undefined || got === null || got.length === 0) return '';
  if (step.kind === 'text') return paragraphs(got as string[]);
  if (step.kind === 'list') return (got as string[]).map((line) => `- ${line}`).join('\n');
  return (got as ItemAnswers[])
    .map((item) => {
      const text = paragraphs(item.answers);
      return `### ${step.item}: ${item.name}${text === '' ? '' : `\n\n${text}`}`;
    })
    .join('\n\n');
}

/**
 * The intent file the answers give: the intent template (the project's or the
 * built-in one, its name filled in), with the body of each answered element replaced
 * by its answers as given. An element with no answer keeps the template's text, so the
 * tool adds only the names the person gave. Headings are kept as the template writes them.
 * A list the person declined (`null`) loses its heading.
 */
export function guidedIntent(template: string, answers: IntentAnswers): string {
  const starts = sectionStarts(template);
  let out = template.slice(0, starts[0]?.at ?? template.length);
  const filled = new Set<GuideStep>();
  starts.forEach((start, i) => {
    const end = starts[i + 1]?.at ?? template.length;
    const step = start.step && !filled.has(start.step) ? start.step : undefined;
    if (step) filled.add(step);
    // A list the person declined: its heading is not written.
    if (step && answers[step.element] === null) return;
    const body = step ? elementBody(step, answers[step.element]) : '';
    out += body === '' ? template.slice(start.at, end) : `${start.line}\n\n${body}\n${i + 1 < starts.length ? '\n' : ''}`;
  });
  return out;
}

/** The elements the risk requires (a rule set: its intent and a rule) that got no answer, in the template's order. */
export function stillEmpty(answers: IntentAnswers, risk: Risk, policy: RiskPolicy = DEFAULT_POLICY, ruleSet = false): string[] {
  return (ruleSet ? RULE_SET_ELEMENTS : requiredElements(risk, policy)).filter((element) => {
    const step = GUIDE.find((s) => s.element === element);
    return step === undefined || elementBody(step, answers[element]) === '';
  });
}

/** Ctrl+C ends the dialogue: closing the terminal resolves the pending question as interrupted. Returns the undo. */
export function interruptOnSigint(
  terminal: Terminal,
  proc: { on(event: 'SIGINT', listener: () => void): unknown; off(event: 'SIGINT', listener: () => void): unknown },
): () => void {
  const listener = () => terminal.close();
  proc.on('SIGINT', listener);
  return () => proc.off('SIGINT', listener);
}

/** The dialogue as numbered lines for an agent: what to ask, in order. */
export function elicitSteps(): string[] {
  return GUIDE.map((step) => {
    if (step.kind === 'list') {
      const when =
        step.after === undefined
          ? 'An empty first answer means the change makes no security promise: write neither list.'
          : `Ask it only when the user named something under ${step.after}.`;
      return (
        `${step.element}, at risk high only, for a complete intent and for a delta, one line at a time until the user ` +
        `gives no other: ask "${step.first}", then "${step.next}". ${when} Write each answer as given, as a list line ` +
        `("- <answer>") under "## ${step.element}", in a delta under "## REPLACED ${step.element}".`
      );
    }
    const followUps = step.followUps.map((q) => `"${q}"`).join(', then ');
    const follow = followUps === '' ? '' : `; after a non-empty answer ask ${followUps}`;
    return step.kind === 'text'
      ? `${step.element}: ask "${step.question}"${follow}.`
      : `${step.element}, one ${step.item.toLowerCase()} at a time until the user names no other: ask ` +
          `"${step.name}", then "${step.question}"${follow}. Write each as "### ${step.item}: <name>".`;
  });
}
