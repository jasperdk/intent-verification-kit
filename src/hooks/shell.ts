import { basename } from 'node:path';
import { EARLIER_PROGRAMS } from '../earlier-names.js';

/**
 * Reading a shell command well enough to see what it runs (moved from this
 * repository's hook script). It splits on the shell's separators and honours quotes; it
 * does not expand variables or run anything.
 */

/** A simple command: its words, and the bodies of the here-documents it opens. */
/**
 * A simple command: its words, the bodies of the here-documents it opens, and the commands
 * inside `$(…)` and backticks within its double quotes, which the shell runs (single quotes
 * and here-document bodies are data and give none).
 */
export type Words = string[] & { heredocs?: string[]; substitutions?: string[] };

/** The commands of the CLI, `fidelity` and `review` of older versions included. */
const COMMANDS = [
  'validate',
  'new',
  'gate',
  'status',
  'instructions',
  'show',
  'approve',
  'fidelity',
  'verify',
  'accept',
  'review',
  'verdict',
  'ledger',
  'archive',
  'loop',
  'block',
  'guard',
  'hook',
  'hooks',
  'override',
];
const WRAPPERS = ['sudo', 'exec', 'time', 'env', 'command', 'nohup', 'xargs', 'timeout', 'nice', 'ionice', 'stdbuf', 'setsid', 'doas', 'watch'];
/** The options of a wrapper that take the next word as their value. */
const VALUED: Record<string, readonly string[]> = {
  sudo: ['-u', '-g', '-C', '-h', '-p', '-r', '-t', '-U', '-D'],
  env: ['-u', '-C', '--unset', '--chdir'],
  timeout: ['-s', '-k', '--signal', '--kill-after'],
  nice: ['-n', '--adjustment'],
  ionice: ['-c', '-n', '-p', '-P', '-u', '--class', '--classdata'],
  stdbuf: ['-i', '-o', '-e'],
  doas: ['-u', '-C'],
  watch: ['-n', '--interval'],
  xargs: ['-I', '-n', '-P', '-L', '-d', '-E', '-s', '-a'],
  exec: ['-a'],
};
/** The words a wrapper takes after its options, before the command: `timeout` takes its duration. */
const LEADING: Record<string, number> = { timeout: 1 };
/** Shell keywords that can stand before a command: `then ivk approve` still runs it. */
const KEYWORDS = ['if', 'then', 'else', 'elif', 'while', 'until', 'do', '!', '{', '}'];
export const SHELLS = ['sh', 'bash', 'zsh', 'dash', 'ksh', 'mksh', 'csh', 'tcsh', 'fish'];
const RUNNERS = ['npx', 'npm', 'pnpm', 'yarn', 'bunx', 'bun'];

/**
 * Split a shell command into simple commands (lists of words), honouring quotes.
 * A here-document's body is data, not commands: it is kept on its command as
 * `heredocs` and not split.
 */
export function simpleCommands(command: string): Words[] {
  const out: Words[] = [];
  let words: Words = [];
  let word: string | null = null;
  /** Here-documents opened on the current line, read when the line ends. */
  let pending: Array<{ delimiter: string; strip: boolean; owner: Words }> = [];
  const endWord = () => {
    if (word !== null) words.push(word);
    word = null;
  };
  const endCommand = () => {
    endWord();
    if (words.length > 0) out.push(words);
    words = [];
  };
  for (let i = 0; i < command.length; i++) {
    const c = command[i];
    if (c === "'") {
      const end = command.indexOf("'", i + 1);
      const stop = end === -1 ? command.length : end;
      word = (word ?? '') + command.slice(i + 1, stop);
      i = stop;
    } else if (c === '"') {
      word = word ?? '';
      for (i++; i < command.length && command[i] !== '"'; i++) {
        if (command[i] === '\\' && i + 1 < command.length) {
          i++;
          word += command[i];
        } else if (command[i] === '$' && command[i + 1] === '(') {
          let depth = 0;
          let j = i + 1;
          for (; j < command.length; j++) {
            if (command[j] === '(') depth++;
            else if (command[j] === ')' && --depth === 0) break;
          }
          (words.substitutions ??= []).push(command.slice(i + 2, j));
          word += command.slice(i, j + 1);
          i = j;
        } else if (command[i] === '`') {
          const j = command.indexOf('`', i + 1);
          const end = j === -1 ? command.length : j;
          (words.substitutions ??= []).push(command.slice(i + 1, end));
          word += command.slice(i, end + 1);
          i = end;
        } else {
          word += command[i];
        }
      }
    } else if (c === '\\' && i + 1 < command.length) {
      if (command[i + 1] !== '\n') word = (word ?? '') + command[i + 1];
      i++;
    } else if (command.startsWith('<<<', i)) {
      // A here-string: `<<<` is one word, and the word after it is the text.
      endWord();
      words.push('<<<');
      i += 2;
    } else if (c === '<' && command[i + 1] === '<' && command[i + 2] !== '<') {
      endWord();
      i += 2;
      const strip = command[i] === '-';
      if (strip) i++;
      while (command[i] === ' ' || command[i] === '\t') i++;
      const m = command.slice(i).match(/^(?:'([^']*)'|"([^"]*)"|([^\s;&|()<>]+))/);
      const delimiter = m ? (m[1] ?? m[2] ?? m[3]).replace(/\\/g, '') : '';
      pending.push({ delimiter, strip, owner: words });
      i += (m ? m[0].length : 0) - 1;
    } else if (c === '\n' && pending.length > 0) {
      endCommand();
      let at = i + 1;
      for (const doc of pending) {
        const body: string[] = [];
        while (at < command.length) {
          const end = command.indexOf('\n', at);
          const line = command.slice(at, end === -1 ? command.length : end);
          at = end === -1 ? command.length : end + 1;
          if ((doc.strip ? line.replace(/^\t+/, '') : line) === doc.delimiter) break;
          body.push(line);
        }
        doc.owner.heredocs = [...(doc.owner.heredocs ?? []), body.join('\n')];
      }
      pending = [];
      i = at - 1;
    } else if (/\s/.test(c) && c !== '\n') {
      endWord();
    } else if (';&|\n()`'.includes(c)) {
      endCommand();
    } else {
      word = (word ?? '') + c;
    }
  }
  endCommand();
  return out;
}

/** A simple command without what can stand before the program: keywords, assignments, wrappers. */
export function commandWords(words: string[]): string[] {
  const w = [...words];
  while (w.length > 0 && (/^[A-Za-z_][A-Za-z0-9_]*=/.test(w[0]) || WRAPPERS.includes(w[0]) || KEYWORDS.includes(w[0]))) {
    const wrapper = w.shift()!;
    while (w.length > 0 && w[0].startsWith('-')) {
      const option = w.shift()!;
      // `env -S "<text>"`: the text is the command line.
      // Only flags that take no value may stand before S: `-uSHELL` unsets SHELL.
      const split = wrapper === 'env' ? (/^-[iv0]*S(.+)?$/.exec(option) ?? /^--split-string(?:=(.+))?$/.exec(option)) : null;
      if (split) {
        const text = split[1] ?? w.shift() ?? '';
        w.unshift(...text.split(/\s+/).filter((word) => word !== ''));
        break;
      }
      if ((VALUED[wrapper] ?? []).includes(option)) w.shift();
    }
    for (let i = 0; i < (LEADING[wrapper] ?? 0) && w.length > 0; i++) w.shift();
  }
  return w;
}

/** Every name the CLI can be started by: `ivk`, its earlier name, and the package's other name. */
/** The CLI under every name it has had: the hook refuses an owner step under each. */
const PROGRAMS: readonly string[] = ['ivk', ...EARLIER_PROGRAMS, 'intent-verification-kit'];

/** The Intent Verification Kit subcommand and its arguments that a simple command runs, if any. */
export function cliCall(words: string[]): { command: string; args: string[] } | null {
  const w = commandWords(words);
  const skipOptions = () => {
    while (w.length > 0 && w[0].startsWith('-')) w.shift();
  };
  if (w.length === 0) return null;
  if (RUNNERS.includes(basename(w[0]))) {
    w.shift();
    if (['exec', 'dlx', 'x'].includes(w[0])) w.shift();
    while (w.length > 0 && (w[0].startsWith('-') || w[0] === '--')) w.shift();
  } else if (basename(w[0]) === 'node') {
    w.shift();
    skipOptions();
  }
  if (w.length === 0) return null;
  const program = w[0].replace(/\\/g, '/');
  // A package runner takes the name with a version: `<name>@latest`, `<name>@1.2`.
  const name = basename(program).replace(/(?<=.)@.*$/, '').replace(/\.js$/, '');
  const isCli = PROGRAMS.includes(name) || program.endsWith('dist/cli.js');
  if (!isCli) return null;
  const args = w.slice(1);
  const at = args.findIndex((a) => COMMANDS.includes(a));
  return at === -1 ? null : { command: args[at], args: args.slice(at + 1) };
}

const LABEL = 'owner-step';
const LABEL_FLAGS = ['--label', '-l', '--add-label'];
// GitHub matches the label without regard to capitals, and so does the guard workflow's `contains`.
const hasLabel = (value: string) => value.split(',').map((v) => v.trim().toLowerCase()).includes(LABEL);

/**
 * Whether a simple command runs `gh` (`create`, `edit` or `api`) with the label `owner-step` as the value of a label
 * option (`--label`, `-l`, `--add-label`) or a `labels` field of `gh api`. Text that only
 * mentions the label, such as a pull request body, is not adding it.
 */
export function addsOwnerStepLabel(words: string[]): boolean {
  const all = commandWords(words);
  if (basename(all[0] ?? '') !== 'gh') return false;
  // gh's own options before its command, `-R <repo>` among them.
  let at = 1;
  while (at < all.length && all[at].startsWith('-')) at += ['-R', '--repo', '--hostname'].includes(all[at]) ? 2 : 1;
  const w = [all[0], ...all.slice(at)];
  // `gh pr list --label owner-step` only filters by it: what adds a label is create (or new), edit and the API.
  const writes = w[1] === 'api' || w.slice(1, 3).some((word) => word === 'create' || word === 'new' || word === 'edit');
  if (!writes) return false;
  // `gh api …/labels --input <file>`: what the file holds cannot be told, so it counts.
  // An issue or its labels, written from a file: `…/issues/<n>` or `…/issues/<n>/labels`.
  const issue = w.some((word) => /\/issues\/\d+(\/labels)?\/?$/.test(word));
  if (w[1] === 'api' && issue && w.some((word) => word === '--input' || word.startsWith('--input='))) return true;
  for (let i = 1; i < w.length; i++) {
    const word = w[i];
    if (LABEL_FLAGS.includes(word) && hasLabel(w[i + 1] ?? '')) return true;
    const flag = /^(--label|--add-label|-l)=?(.+)$/.exec(word);
    if (flag && hasLabel(flag[2])) return true;
    const field = /^(?:-[fF]|--(?:raw-)?field=)?labels?(?:\[\])?=(.+)$/.exec(word);
    if (field && hasLabel(field[1])) return true;
  }
  return false;
}
