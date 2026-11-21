import { createInterface } from 'node:readline';

/** A person at a terminal. Streams are injected so the question flow can be tested. */
export interface Terminal {
  /** True only when input is a real interactive terminal. */
  isTTY: boolean;
  /** Ask one question; resolves to null if input has ended. */
  ask(question: string): Promise<string | null>;
  write(text: string): void;
  close(): void;
}

export function createTerminal(
  input: NodeJS.ReadableStream & { isTTY?: boolean },
  output: NodeJS.WritableStream & { isTTY?: boolean },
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
    ask(question) {
      start();
      output.write(question);
      if (lines.length > 0) return Promise.resolve(lines.shift()!);
      if (ended) return Promise.resolve(null);
      return new Promise((resolve) => waiters.push(resolve));
    },
    write(text) {
      output.write(text);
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
