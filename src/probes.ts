// The probes of the guided dialogue (intent-elicitation). No imports, so the dialogue and the elicit guide can both read them.

/**
 * Probes (intent-elicitation): questions asked only where an answer leaves something open, and
 * again while the person adds something. Like the follow-ups they ask the person to look
 * further and never suggest an answer. The terminal finds what to probe from the fixed word
 * lists below; no model is asked.
 */
export const PROBE = {
  afterMerge: 'That shows only once the work is in use. What could a check or a person see hold in the closing pull request?',
  counterCase: 'When should this not happen, or not hold?',
  refuse: 'What would you refuse, even if someone asked for it?',
} as const;

/** The probe for a vague or unmeasurable word of an answer. */
export const vagueProbe = (word: string) => `"${word}": what would someone measure or see that shows it, and how much is enough?`;

/** Words that leave an answer vague or unmeasurable; each is probed once per element or item. */
export const VAGUE_WORDS: readonly string[] = [
  'fast', 'faster', 'quick', 'quickly', 'slow', 'easy', 'easily', 'easier', 'simple', 'simply', 'simpler',
  'better', 'improve', 'improved', 'user-friendly', 'intuitive', 'robust', 'reliable', 'secure', 'scalable',
  'efficient', 'efficiently', 'flexible', 'seamless', 'seamlessly', 'appropriate', 'appropriately', 'good',
  'nice', 'many', 'few', 'some', 'several', 'etc', 'often', 'rarely', 'soon', 'large', 'small', 'enough',
  'properly', 'reasonable', 'reasonably', 'optimal', 'minimal', 'clean', 'modern',
];

/** Words of a result that only shows once the work is merged or in use: an outcome that holds one is challenged. */
export const AFTER_MERGE_WORDS: readonly string[] = [
  'adoption', 'adopt', 'adopted', 'fewer', 'tickets', 'incidents', 'complaints', 'satisfaction', 'satisfied',
  'engagement', 'retention', 'revenue', 'eventually', 'over time', 'long term', 'long-term', 'in production',
];

/** An answer of only this ends the dialogue at the terminal; the answers so far are written. Any other answer, "done" included, is an answer. */
export const DONE_ANSWER = '/done';

const escape = (word: string) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const wordPattern = (word: string) => new RegExp(`(?<![\\w-])${escape(word).replace(/ /g, '\\s+')}(?![\\w-])`, 'i');
const VAGUE_PATTERNS = VAGUE_WORDS.map((word) => [word, wordPattern(word)] as const);
const AFTER_MERGE_PATTERNS = AFTER_MERGE_WORDS.map(wordPattern);

/** The first vague word not probed yet, in the order the answers give them, or `undefined`. */
export function firstVague(answers: readonly string[], probed: ReadonlySet<string>): string | undefined {
  for (const answer of answers) {
    let first: { word: string; at: number } | undefined;
    for (const [word, pattern] of VAGUE_PATTERNS) {
      if (probed.has(word)) continue;
      const match = pattern.exec(answer);
      if (match && (first === undefined || match.index < first.at)) first = { word, at: match.index };
    }
    if (first) return first.word;
  }
  return undefined;
}

/**
 * Whether an outcome's answers name only results that show after the merge: every sentence of
 * them holds a word of `AFTER_MERGE_WORDS`. A sentence without one, such as a checkable result
 * beside "fewer tickets", is enough not to be challenged.
 */
export function namesOnlyAfterMerge(answers: readonly string[]): boolean {
  const sentences = answers
    .flatMap((answer) => answer.split(/(?<=[.!?;])\s+|\n+/))
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence !== '');
  return sentences.length > 0 && sentences.every((sentence) => AFTER_MERGE_PATTERNS.some((p) => p.test(sentence)));
}
