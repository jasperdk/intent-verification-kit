import { firstVague, namesOnlyAfterMerge } from '../probes.js';
import { INTENT_SCHEMA, type IntentFile } from './intent-file.js';
import { parseSectionDelta } from './section-delta.js';
import { isEmptyBody } from './sections.js';
import type { Issue } from './types.js';

/**
 * Draft findings (draft-checks): the mechanical faults of a drafted intent, found by fixed
 * rules before a reviewer reads it. Each is a warning and never more: a fixed word list is
 * wrong at times, and a finding that blocked would push a drafter to write around it. No
 * rule here tells whether a promise can be kept, whether two changes conflict or whether
 * an outcome can be evaded. The vague-word and after-the-merge lists are the guided
 * dialogue's (`probes.ts`); only the list below is this module's.
 */

/**
 * What a person or a system sees happen. An outcome that holds one of these, in any of
 * its forms, a term in backticks or a number is taken to name something observable.
 */
export const SEEN_WORDS: readonly string[] = [
  'print', 'list', 'refuse', 'exit', 'show', 'send', 'report', 'write', 'warn', 'fail', 'pass', 'return',
  'display', 'record', 'say', 'tell', 'ask', 'answer', 'reject', 'accept', 'create', 'delete', 'remove',
  'receive', 'see', 'read', 'log', 'stop', 'start', 'open', 'close', 'block', 'allow', 'deny', 'appear',
  'output', 'render', 'emit', 'save', 'store', 'respond', 'reply', 'notify', 'name', 'contain',
];

/** The forms of those words that no ending gives. */
const IRREGULAR_FORMS: readonly string[] = [
  'shown', 'sent', 'wrote', 'written', 'said', 'told', 'saw', 'seen', 'denied', 'denies', 'replied', 'replies',
  'notified', 'notifies', 'stopped', 'stopping', 'logged', 'logging', 'emitted', 'emitting',
];

function forms(word: string): string[] {
  const plural = /(s|sh|ch|x)$/.test(word) ? `${word}es` : `${word}s`;
  return word.endsWith('e') ? [word, plural, `${word}d`, `${word.slice(0, -1)}ing`] : [word, plural, `${word}ed`, `${word}ing`];
}

const SEEN = new RegExp(`(?<![\\w-])(?:${[...SEEN_WORDS.flatMap(forms), ...IRREGULAR_FORMS].join('|')})(?![\\w-])`, 'i');
const CODE_SPAN = /`[^`\n]+`/g;

/** An outcome or a constraint of a draft: of a complete intent every one, of a delta those it adds or modifies. */
export interface DraftItem {
  kind: 'Outcome' | 'Constraint';
  name: string;
  body: string;
  line: number;
}

const PLACEHOLDER = /^<[^<>]*>$/;
const withoutComments = (text: string) => text.replace(/<!--[\s\S]*?-->/g, '');

/** The items of a complete intent. */
export function intentItems(file: Pick<IntentFile, 'outcomes' | 'constraints'>): DraftItem[] {
  return [
    ...file.outcomes.map((item): DraftItem => ({ kind: 'Outcome', name: item.name, body: item.body, line: item.line })),
    ...file.constraints.map((item): DraftItem => ({ kind: 'Constraint', name: item.name, body: item.body, line: item.line })),
  ];
}

/** The items a delta adds or modifies; a removal's text is its reason, not the draft's. */
export function deltaItems(markdown: string): DraftItem[] {
  const items: DraftItem[] = [];
  for (const op of parseSectionDelta(markdown, INTENT_SCHEMA).operations) {
    if (op.kind !== 'items' || op.action === 'REMOVED') continue;
    const kind = op.section.toLowerCase() === 'outcomes' ? 'Outcome' : op.section.toLowerCase() === 'constraints' ? 'Constraint' : null;
    if (kind === null) continue;
    for (const item of op.items) items.push({ kind, name: item.name, body: item.body, line: item.line });
  }
  return items;
}

/** Whether a text names something observable: a term in backticks, a number, or a word of `SEEN_WORDS`. */
export function namesObservable(text: string): boolean {
  return /`[^`\n]+`/.test(text) || /\d/.test(text) || SEEN.test(text);
}

/** Every word of the dialogue's vague-word list in a text, in the order the text gives them; terms in backticks are names. */
export function vagueWords(text: string): string[] {
  const prose = text.replace(CODE_SPAN, ' ');
  const found = new Set<string>();
  for (let word = firstVague([prose], found); word !== undefined; word = firstVague([prose], found)) found.add(word);
  return [...found];
}

/**
 * The findings of a draft's items: an outcome that names nothing observable
 * (`outcome-not-observable`), a vague word in an outcome or a constraint (`vague-word`,
 * once per item), and an outcome whose only result shows after the merge
 * (`outcome-after-merge`). An item nobody filled in gets none: `empty-item` says so.
 */
export function itemFindings(items: readonly DraftItem[]): Issue[] {
  const issues: Issue[] = [];
  for (const item of items) {
    const body = withoutComments(item.body);
    if (PLACEHOLDER.test(item.name.trim()) || isEmptyBody(body)) continue;
    const what = `${item.kind} "${item.name}"`;
    const text = `${item.name}\n${body}`;
    if (item.kind === 'Outcome' && !namesObservable(text)) {
      issues.push({
        level: 'warning',
        code: 'outcome-not-observable',
        message:
          `${what} names nothing observable: no term in backticks, no number and no word for what a person or a ` +
          'system sees happen (such as prints, lists, refuses, exits, shows, sends).',
        line: item.line,
      });
    }
    const vague = vagueWords(text);
    if (vague.length > 0) {
      issues.push({
        level: 'warning',
        code: 'vague-word',
        message: `${what} holds ${vague.map((word) => `"${word}"`).join(', ')}: what would someone measure or see that shows it, and how much is enough?`,
        line: item.line,
      });
    }
    if (item.kind === 'Outcome' && namesOnlyAfterMerge([body])) {
      issues.push({
        level: 'warning',
        code: 'outcome-after-merge',
        message: `${what} names only a result that shows after the merge: what could a check or a person see hold in the closing pull request?`,
        line: item.line,
      });
    }
  }
  return issues;
}

/** A path named in backticks, with the line of the first term that names it. */
export interface NamedPath {
  path: string;
  line: number;
}

/**
 * The terms in backticks of a text that could be project paths: one term without
 * whitespace, a leading `./` dropped. Each once, at its first line; fenced blocks and
 * HTML comments are read like the rest, since a path named there is named.
 */
export function backtickPaths(markdown: string): NamedPath[] {
  const found = new Map<string, number>();
  markdown.split(/\r?\n/).forEach((raw, index) => {
    for (const match of raw.matchAll(CODE_SPAN)) {
      const term = match[0].slice(1, -1).trim().replace(/^\.\//, '');
      if (term === '' || /\s/.test(term) || term.startsWith('/') || term.startsWith('-')) continue;
      if (!found.has(term)) found.set(term, index + 1);
    }
  });
  return [...found].map(([path, line]) => ({ path, line }));
}

/** The zone paths of a text: each path in backticks that `zoneOf` places in a zone. */
export function zonePaths(markdown: string, zoneOf: (path: string) => string | undefined): Array<NamedPath & { zone: string }> {
  return backtickPaths(markdown).flatMap((named) => {
    const zone = zoneOf(named.path);
    return zone === undefined ? [] : [{ ...named, zone }];
  });
}

/** `zone-path-not-high`: a zone path in a draft whose change's effective risk is not `high`. */
export function zoneFindings(markdown: string, risk: string, zoneOf: (path: string) => string | undefined): Issue[] {
  if (risk === 'high') return [];
  return zonePaths(markdown, zoneOf).map(({ path, line, zone }): Issue => ({
    level: 'warning',
    code: 'zone-path-not-high',
    message: `\`${path}\` is in the zone "${zone}" (force_high), and the change's risk is ${risk}, not high: the guard asks a change at high risk of a pull request that touches the zone.`,
    line,
  }));
}
