import { createInterface } from 'node:readline';
import { visible } from './visible.js';
import { promptWidth } from './wrap.js';

/** A person at a terminal. Streams are injected so the question flow can be tested. */
export interface Terminal {
  /** True only when input is a real interactive terminal. */
  isTTY: boolean;
  /** Ask one question; resolves to null if input has ended. */
  ask(question: string): Promise<string | null>;
  write(text: string): void;
  /** The width to wrap prompt text to, read now: the output's columns, kept between 40 and 80; 80 when output is not a terminal. */
  width(): number;
  close(): void;
}

export function createTerminal(
  input: NodeJS.ReadableStream & { isTTY?: boolean },
  output: NodeJS.WritableStream & { isTTY?: boolean; columns?: number },
): Terminal {
  const lines: string[] = [];
  const waiters: Array<(line: string | null) => void> = [];
  let ended = false;
  let rl: ReturnType<typeof createInterface> | undefined;

  // Reading starts with the first question, so a command that refuses early
  // never touches standard input.
  const start = () => {
    if (rl) return;
    rl = createInterface({ input, terminal: false });
    rl.on('line', (line) => {
      const waiter = waiters.shift();
      if (waiter) waiter(line);
      else lines.push(line);
    });
    rl.on('close', () => {
      ended = true;
      for (const waiter of waiters.splice(0)) waiter(null);
    });
  };

  return {
    isTTY: input.isTTY === true,
    // Everything a person reads goes through `visible`: text from a file cannot act on the
    // terminal or hide from them (untrusted-pull-requests). What is compared before a
    // decision is recorded is the text before it.
    ask(question) {
      start();
      output.write(visible(question));
      if (lines.length > 0) return Promise.resolve(lines.shift()!);
      if (ended) return Promise.resolve(null);
      return new Promise((resolve) => waiters.push(resolve));
    },
    write(text) {
      output.write(visible(text));
    },
    width() {
      return promptWidth(output);
    },
    close() {
      rl?.close();
    },
  };
}

export const NEEDS_TERMINAL =
  'needs an interactive terminal: this step records a person\'s decision and cannot be scripted';

const MAX_ATTEMPTS = 3;

/**
 * Ask until the answer is valid. An invalid answer is explained and the
 * question asked again at once. Resolves to null after three invalid answers
 * or when input ends; callers then record nothing.
 */
export async function askValid<T>(
  terminal: Terminal,
  question: string,
  parse: (answer: string) => T | { invalid: string },
): Promise<T | null> {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const answer = await terminal.ask(question);
    if (answer === null) return null;
    const parsed = parse(answer);
    if (parsed !== null && typeof parsed === 'object' && 'invalid' in parsed) {
      terminal.write(`${parsed.invalid}\n`);
      continue;
    }
    return parsed as T;
  }
  return null;
}

/**
 * Ask for the reviewer's name. A default (the repository's git user name) is
 * offered so Enter accepts it; without one a name must be typed.
 */
export async function askName(terminal: Terminal, defaultName: string | null): Promise<string | null> {
  const offered = defaultName?.trim() ?? '';
  if (offered !== '') {
    const answer = await terminal.ask(`Your name [${offered}]: `);
    if (answer === null) return null;
    return answer.trim() === '' ? offered : answer.trim();
  }
  return askValid(terminal, 'Your name: ', (answer) =>
    answer.trim() === '' ? { invalid: 'A name is needed: it is recorded with the decision.' } : answer.trim(),
  );
}

/** One entry of a numbered list a person picks from. */
export interface Choice<T> {
  value: T;
  label: string;
  /** What picking it leads to. */
  detail: string;
}

/**
 * Offer a short numbered list and ask for one number. Nothing is preselected: an
 * empty answer, or one that is not a number of the list, is asked again, and after
 * three such answers nothing is chosen (null).
 */
export async function askChoice<T>(terminal: Terminal, choices: Array<Choice<T>>): Promise<T | null> {
  terminal.write(choices.map((choice, i) => `  ${i + 1}. ${choice.label}: ${choice.detail}\n`).join(''));
  const picked = await askValid(terminal, `Choice (1-${choices.length}): `, (answer) => {
    const text = answer.trim();
    const n = /^\d+$/.test(text) ? Number(text) : 0;
    return n >= 1 && n <= choices.length ? n : { invalid: `Type a number from 1 to ${choices.length}.` };
  });
  return picked === null ? null : choices[picked - 1].value;
}

const parseOwn = (answer: string) =>
  answer.trim() === '' ? { invalid: 'A short reason is needed: it is kept with the decision.' } : answer.trim();

/**
 * Ask for the reason kept with a decision. The offered reasons are numbered, with
 * "Write my own" last; the person picks one or more numbers. Resolves to the picked
 * texts, and the written one last, joined with "; ", or null when nothing valid was
 * answered. Without offered reasons the person writes one.
 */
export async function askReasons(terminal: Terminal, offered: string[]): Promise<string | null> {
  if (offered.length === 0) return askValid(terminal, 'Your reason: ', parseOwn);
  const own = offered.length + 1;
  terminal.write(
    ['Reasons:', ...offered.map((reason, i) => `  ${i + 1}. ${reason}`), `  ${own}. Write my own`].join('\n') + '\n',
  );
  const picked = await askValid(terminal, 'Reason (numbers, separated by commas): ', (answer) => {
    const parts = answer.split(/[\s,]+/).filter((part) => part !== '');
    const numbers = parts.map((part) => (/^\d+$/.test(part) ? Number(part) : 0));
    if (numbers.length === 0 || numbers.some((n) => n < 1 || n > own)) {
      return { invalid: `Type one or more numbers from 1 to ${own}, separated by commas.` };
    }
    return [...new Set(numbers)].sort((a, b) => a - b);
  });
  if (picked === null) return null;
  const texts = picked.filter((n) => n !== own).map((n) => offered[n - 1]);
  if (picked.includes(own)) {
    const written = await askValid(terminal, 'Your reason: ', parseOwn);
    if (written === null) return null;
    texts.push(written);
  }
  return texts.join('; ');
}
