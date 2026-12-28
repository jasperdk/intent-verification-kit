import type { Choice } from './prompt.js';

/**
 * What an owner is shown and offered before a decision (owner-prompts-json), as one value:
 * `approve`, `accept` and `verdict` print its `lines` and ask with its `answers`, and
 * `ivk show <change> --prompt <step>` prints the same value. The builders live beside each
 * step (`approvalPrompt`, `acceptancePrompt`, `verdictPrompt`); this module holds what they
 * share. Reading a prompt records nothing and gives no way to answer.
 */

/** The steps whose prompt can be read. */
export const PROMPT_STEPS = ['approve', 'accept', 'verdict'] as const;
export type PromptStep = (typeof PROMPT_STEPS)[number];

/** The reasons offered once an answer is picked: one or more of `offered`, or the person's own. */
export interface OfferedReasons {
  offered: string[];
  /** Always true: "Write my own" is offered last; with nothing offered the person writes one. */
  own: true;
}

/** One answer of a prompt, with what picking it leads to and the reasons it asks for (`null`: none). */
export interface PromptAnswer<T extends string = string> {
  value: T;
  label: string;
  leads_to: string;
  reasons: OfferedReasons | null;
}

/** What every prompt holds. */
export interface OwnerPrompt<T extends string = string> {
  prompt: PromptStep;
  change: string;
  /** Every line the step prints before its first question, in order, as printed. */
  lines: string[];
  /** Whether the step asks for the person's name. */
  name: boolean;
  answers: Array<PromptAnswer<T>>;
}

export const reasonsOf = (offered: string[]): OfferedReasons => ({ offered, own: true });

/** The answers as the numbered choices the terminal offers. */
export function choicesOf<T extends string>(answers: Array<PromptAnswer<T>>): Array<Choice<T>> {
  return answers.map((a) => ({ value: a.value, label: a.label, detail: a.leads_to }));
}

/** The prompt as text: its lines, whether a name is asked, then each answer as the terminal numbers it, with its reasons. */
export function promptText(p: OwnerPrompt): string {
  const answers = p.answers.flatMap((a, i) => {
    const head = `  ${i + 1}. ${a.label}: ${a.leads_to}`;
    if (a.reasons === null) return [head];
    if (a.reasons.offered.length === 0) return [head, '     Reason: written by the person'];
    const own = a.reasons.offered.length + 1;
    return [head, '     Reasons:', ...a.reasons.offered.map((r, n) => `       ${n + 1}. ${r}`), `       ${own}. Write my own`];
  });
  return [...p.lines, ...(p.name ? ['Your name is asked.'] : []), ...answers].join('\n');
}
