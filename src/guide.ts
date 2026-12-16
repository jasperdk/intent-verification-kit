import { fenceTracker } from './intent/fence.js';
import { requiredElements } from './intent/intent-file.js';
import { DEFAULT_POLICY, type RiskPolicy } from './risk-policy.js';
import type { Risk } from './intent/types.js';
import type { Terminal } from './prompt.js';
import { intentTemplate } from './templates.js';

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

export type GuideStep = TextStep | ItemsStep;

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

/** Per element: its answer and follow-up answers, or its items. A missing element got no answer. */
export type IntentAnswers = Record<string, string[] | ItemAnswers[]>;

/** What a rule set's intent needs, whatever the risk (inherited-rules): its intent and at least one rule. */
const RULE_SET_ELEMENTS = ['Intent', 'Constraints'];

/** The dialogue runs only when both streams are a terminal and `--no-guide` is absent. */
export function shouldGuide(o: { guide: boolean; stdinTTY: boolean | undefined; stdoutTTY: boolean | undefined }): boolean {
  return o.guide && o.stdinTTY === true && o.stdoutTTY === true;
}

/**
 * Ask one answer. It may span several lines and ends at an empty line; an empty first
 * line is no answer (`''`). Surrounding whitespace is trimmed, nothing else. Resolves
 * `null` when input ends or the terminal is closed.
 */
async function askAnswer(terminal: Terminal, question: string): Promise<string | null> {
  const first = await terminal.ask(`${question}\n> `);
  if (first === null) return null;
  if (first.trim() === '') return '';
  const lines = [first];
  for (;;) {
    const next = await terminal.ask('> ');
    if (next === null) return null;
    if (next.trim() === '') break;
    lines.push(next);
  }
  return lines.join('\n').trim();
}

/** An answer, then its follow-ups when the answer is not empty. */
async function askWithFollowUps(terminal: Terminal, question: string, followUps: string[]): Promise<string[] | null> {
  const answer = await askAnswer(terminal, question);
  if (answer === null) return null;
  const answers = [answer];
  if (answer === '') return answers;
  for (const followUp of followUps) {
    const more = await askAnswer(terminal, followUp);
    if (more === null) return null;
    answers.push(more);
  }
  return answers;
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
 * has a heading for, in the dialogue's order, numbered among themselves. Resolves `null`
 * when it is interrupted, having asked nothing more.
 */
export async function askIntent(
  terminal: Terminal,
  risk: Risk,
  template: string = intentTemplate('<capability>'),
  policy: RiskPolicy = DEFAULT_POLICY,
  ruleSet = false,
): Promise<IntentAnswers | null> {
  const required = new Set(ruleSet ? RULE_SET_ELEMENTS : requiredElements(risk, policy));
  const present = new Set(sectionStarts(template).map((start) => start.step));
  const steps = GUIDE.filter((step) => present.has(step));
  const answers: IntentAnswers = {};
  for (const [index, step] of steps.entries()) {
    const mark = required.has(step.element) ? (ruleSet ? ' (required in a rule set)' : ` (required at risk ${risk})`) : '';
    terminal.write(`\n${index + 1}/${steps.length} ${step.element}${mark}\n`);
    if (step.kind === 'text') {
      const got = await askWithFollowUps(terminal, step.question, step.followUps);
      if (got === null) return null;
      answers[step.element] = got;
      continue;
    }
    const items: ItemAnswers[] = [];
    for (;;) {
      const name = await terminal.ask(`${step.name}\n${step.item}: `);
      if (name === null) return null;
      if (name.trim() === '') break;
      const got = await askWithFollowUps(terminal, step.question, step.followUps);
      if (got === null) return null;
      items.push({ name: name.trim(), answers: got });
    }
    answers[step.element] = items;
  }
  terminal.write('\n');
  return answers;
}

const paragraphs = (answers: string[]) => answers.filter((a) => a !== '').join('\n\n');

/** The body an element's answers give, or `''` when they give none. */
function elementBody(step: GuideStep, got: string[] | ItemAnswers[] | undefined): string {
  if (got === undefined || got.length === 0) return '';
  if (step.kind === 'text') return paragraphs(got as string[]);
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
 */
export function guidedIntent(template: string, answers: IntentAnswers): string {
  const starts = sectionStarts(template);
  let out = template.slice(0, starts[0]?.at ?? template.length);
  const filled = new Set<GuideStep>();
  starts.forEach((start, i) => {
    const end = starts[i + 1]?.at ?? template.length;
    const step = start.step && !filled.has(start.step) ? start.step : undefined;
    if (step) filled.add(step);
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
    const followUps = step.followUps.map((q) => `"${q}"`).join(', then ');
    const follow = followUps === '' ? '' : `; after a non-empty answer ask ${followUps}`;
    return step.kind === 'text'
      ? `${step.element}: ask "${step.question}"${follow}.`
      : `${step.element}, one ${step.item.toLowerCase()} at a time until the user names no other: ask ` +
          `"${step.name}", then "${step.question}"${follow}. Write each as "### ${step.item}: <name>".`;
  });
}
