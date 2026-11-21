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
