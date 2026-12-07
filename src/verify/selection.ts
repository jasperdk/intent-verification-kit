/**
 * Placing a canonical check for `verify --results`: a test selection, answered from
 * test reports; an other check, run as usual; or a command that mentions vitest but
 * cannot be read as a selection, which is never run and never passes. Pure.
 */

export interface Selection {
  kind: 'selection';
  /** File filters; none selects every file. */
  filters: string[];
  /** The test-name pattern, a regular expression; none selects every test. */
  pattern: string | undefined;
}

export type Placement = Selection | { kind: 'other' } | { kind: 'unplaceable'; reason: string };

/** Characters `sh` gives a meaning outside quotes. */
const SPECIAL = new Set([...'|&;<>()$`*?[]{}~#']);

type Words = { words: string[] } | { error: string };

/** Split a command into words as `sh` would for plain words, `'…'`, `"…"` and `\`; refuse anything it would expand. */
function shellWords(command: string): Words {
  const words: string[] = [];
  let word: string | null = null;
  let i = 0;
  const add = (text: string) => {
    word = (word ?? '') + text;
  };
  while (i < command.length) {
    const ch = command[i]!;
    if (ch === '\n' || ch === '\r') return { error: 'a newline' };
    if (ch === ' ' || ch === '\t') {
      if (word !== null) words.push(word);
      word = null;
      i++;
    } else if (ch === '\\') {
      if (i + 1 >= command.length) return { error: 'a trailing backslash' };
      add(command[i + 1]!);
      i += 2;
    } else if (ch === "'") {
      const end = command.indexOf("'", i + 1);
      if (end < 0) return { error: 'an unclosed quote' };
      add(command.slice(i + 1, end));
      i = end + 1;
    } else if (ch === '"') {
      let text = '';
      i++;
      for (;;) {
        if (i >= command.length) return { error: 'an unclosed quote' };
        const c = command[i]!;
        if (c === '"') break;
        if (c === '$' || c === '`') return { error: `${c} inside double quotes` };
        if (c === '\\' && i + 1 < command.length && '"\\$`'.includes(command[i + 1]!)) {
          text += command[i + 1];
          i += 2;
        } else {
          text += c;
          i++;
        }
      }
      add(text);
      i++;
    } else if (SPECIAL.has(ch)) {
      return { error: `${ch} outside quotes` };
    } else {
      add(ch);
      i++;
    }
  }
  if (word !== null) words.push(word);
  return { words };
}

const unplaceable = (reason: string): Placement => ({ kind: 'unplaceable', reason });

/** Does the command mention vitest at all: a word `vitest`, or the text in a form the words do not show? */
const mentionsVitest = (command: string) => /(^|[^A-Za-z0-9_-])vitest($|[^A-Za-z0-9_-])/.test(command);

/**
 * `npx vitest run [filter…] [-t <pattern>]` is a selection; any other command that
 * mentions vitest is unplaceable, with the reason; everything else is an other check.
 */
export function placeCheck(command: string): Placement {
  if (!mentionsVitest(command)) return { kind: 'other' };
  const split = shellWords(command);
  if ('error' in split) return unplaceable(`${split.error} in a vitest command`);
  const [npx, vitest, run, ...rest] = split.words;
  if (npx !== 'npx' || vitest !== 'vitest' || run !== 'run') {
    return unplaceable('a vitest command that does not start with "npx vitest run"');
  }
  const filters: string[] = [];
  let pattern: string | undefined;
  let patterns = 0;
  for (let i = 0; i < rest.length; i++) {
    const word = rest[i]!;
    const option = /^(-t|--testNamePattern)(=(.*))?$/s.exec(word);
    if (option) {
      patterns++;
      if (option[2] !== undefined) pattern = option[3];
      else if (i + 1 < rest.length) pattern = rest[++i];
      else return unplaceable(`${word} without a pattern`);
    } else if (word.startsWith('-')) {
      return unplaceable(`option ${word} is not read`);
    } else if (/:\d+$/.test(word)) {
      return unplaceable(`a filter with a line number, ${word}`);
    } else {
      filters.push(word);
    }
  }
  if (patterns > 1) return unplaceable('more than one test-name pattern');
  if (pattern !== undefined) {
    try {
      new RegExp(pattern);
    } catch {
      return unplaceable(`the test-name pattern ${JSON.stringify(pattern)} is not a regular expression`);
    }
  }
  return { kind: 'selection', filters, pattern };
}

/**
 * Whether Vitest would run a test for this selection: its file path, relative to the
 * project root with `/`, contains a filter (case-insensitively), and its name, the
 * describe titles and the title joined by ` > `, matches the pattern.
 */
export function selects(selection: Selection, file: string, name: string): boolean {
  const path = file.toLowerCase();
  if (selection.filters.length > 0 && !selection.filters.some((f) => path.includes(f.toLowerCase()))) return false;
  return selection.pattern === undefined || new RegExp(selection.pattern).test(name);
}
