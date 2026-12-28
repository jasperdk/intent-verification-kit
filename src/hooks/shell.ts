import { basename } from 'node:path';
import { EARLIER_PROGRAMS } from '../earlier-names.js';
import { spend } from './budget.js';

/**
 * Reading a shell command well enough to see what it runs (moved from this
 * repository's hook script). It splits on the shell's separators and honours quotes; it
 * does not expand variables or run anything.
 */

/**
 * A simple command: its words, the bodies of the here-documents it opens, and the commands
 * inside `$(…)` and backticks within its double quotes, which the shell runs (single quotes
 * and here-document bodies are data and give none). `span` is where its text stands in the
 * command line: from the separator before it to the one that ends it (owner-command-help).
 *
 * For the fixture case (fixture-dev-null): `quoted` lists the words that hold a quote or an
 * escape, which the shell never reads as a redirect. `joins` marks a command that continues
 * the one before across an `&` the shell reads as part of a redirect, not as a separator:
 * after an unquoted `<` or `>` (`2>&1`, `>&2`: `dup`), or `&>` after words of the command
 * (`all`). The reader still splits there, as the other rules expect; only the fixture case
 * joins them.
 *
 * `heredocQuoted` says, for each body in `heredocs` and in the same order, whether its delimiter
 * was quoted, so that the shell expands nothing in the body (approve-by-review).
 */
/**
 * `targets` (hook-redirect-ampersand): the files an output redirect of the command writes where the
 * reader splits the line inside the redirect, at an ampersand after the sign (`>&<file>`, also zsh's
 * `>&|`, `>&!` and appending spellings), a bar (`>|`, `>>|`, `&>|`) or both. The pieces stay as split,
 * each judged as a command of its own; the rules that read redirects read these files too.
 */
export type Words = string[] & {
  heredocs?: string[];
  heredocQuoted?: boolean[];
  substitutions?: string[];
  quoted?: number[];
  joins?: 'dup' | 'all';
  span?: [number, number];
  targets?: string[];
};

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
  /** Whether the current word holds a quote or an escape. */
  let quoted = false;
  /** Here-documents opened on the current line, read when the line ends. */
  let pending: Array<{ delimiter: string; strip: boolean; literal: boolean; owner: Words }> = [];
  /** An output redirect the reader split inside, whose file is the next word: its command, its sign so far, where it ends. */
  // Set inside the closures below too, so it is typed without narrowing to its first value.
  let split = null as { owner: Words; op: string; at: number } | null;
  const endWord = () => {
    if (word !== null) {
      if (split !== null) {
        // After `>&` or `>>&` a descriptor number or `-` duplicates or closes a descriptor: no file.
        if (!(split.op.endsWith('&') && /^(\d+|-)$/.test(word))) (split.owner.targets ??= []).push(word);
        split = null;
      }
      words.push(word);
      if (quoted) (words.quoted ??= []).push(words.length - 1);
    }
    word = null;
    quoted = false;
  };
  /** Where the current simple command's text starts. */
  let from = 0;
  const endCommand = (at: number) => {
    endWord();
    if (words.length > 0) {
      words.span = [from, at];
      out.push(words);
    }
    words = [];
    from = at + 1;
  };
  /**
   * The output redirect an `&` or `|` at `i` continues, where the shell reads it as part of the sign:
   * after an unquoted `>` or `>>`, with or without a descriptor (`>&`, `>|`, `>>|`); after the `>` of
   * an `&>` (`&>|`, `&>>|`); or right after `>&` (`>&|`, `>>&|`). Null for any other separator.
   */
  const splitRedirect = (c: string, i: number): { owner: Words; op: string } | null => {
    if (c !== '&' && c !== '|') return null;
    if (word !== null && !quoted && /^\d*>>?$/.test(word)) {
      if (words.length === 0 && words.joins === 'all' && c === '|' && /^>>?$/.test(word) && out.length > 0) return { owner: out[out.length - 1], op: `&${word}|` };
      return { owner: words, op: `${word}${c}` };
    }
    if (c === '|' && word === null && words.length === 0 && split !== null && split.at === i - 1 && split.op.endsWith('&')) return { owner: split.owner, op: `${split.op}|` };
    return null;
  };
  for (let i = 0; i < command.length; i++) {
    // The work grows with the input: it counts against the call's budget (hook-shell-spellings).
    if ((i & 1023) === 0) spend('shell');
    const c = command[i];
    if (c === "'") {
      quoted = true;
      const end = command.indexOf("'", i + 1);
      const stop = end === -1 ? command.length : end;
      word = (word ?? '') + command.slice(i + 1, stop);
      i = stop;
    } else if (c === '"') {
      quoted = true;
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
      if (command[i + 1] !== '\n') {
        word = (word ?? '') + command[i + 1];
        quoted = true;
      }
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
      const literal = m !== null && (m[1] !== undefined || m[2] !== undefined || m[3].includes('\\'));
      pending.push({ delimiter, strip, literal, owner: words });
      i += (m ? m[0].length : 0) - 1;
    } else if (c === '\n' && pending.length > 0) {
      endCommand(i);
      let at = i + 1;
      for (const doc of pending) {
        const body: string[] = [];
        while (at < command.length) {
          if ((body.length & 255) === 0) spend('shell');
          const end = command.indexOf('\n', at);
          const line = command.slice(at, end === -1 ? command.length : end);
          at = end === -1 ? command.length : end + 1;
          if ((doc.strip ? line.replace(/^\t+/, '') : line) === doc.delimiter) break;
          body.push(line);
        }
        doc.owner.heredocs = [...(doc.owner.heredocs ?? []), body.join('\n')];
        doc.owner.heredocQuoted = [...(doc.owner.heredocQuoted ?? []), doc.literal];
      }
      pending = [];
      i = at - 1;
      from = at;
    } else if (/\s/.test(c) && c !== '\n') {
      endWord();
    } else if (';&|\n()`'.includes(c)) {
      // Only where the shell reads the `&` as part of a redirect: after an unquoted `<` or `>`, or `&>` after words of the command.
      const joins =
        c !== '&' ? undefined : word !== null && !quoted && /^\d*[<>]$/.test(word) ? 'dup' : word === null && words.length > 0 && command[i + 1] === '>' ? 'all' : undefined;
      const redirect = splitRedirect(c, i);
      if (redirect !== null) split = null;
      endCommand(i);
      if (joins) words.joins = joins;
      split = redirect === null ? null : { ...redirect, at: i };
    } else if (c === '!' && word === null && split !== null && split.at === i - 1 && split.op.endsWith('&')) {
      // zsh's `>&!` and `>>&!`: the mark belongs to the sign, not to the file.
      split = { ...split, op: `${split.op}!`, at: i };
    } else {
      word = (word ?? '') + c;
    }
  }
  endCommand(command.length);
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
  // What was found before guard-gaps stays found; a runner's options, addresses and unknown options come beside it.
  return namedCall(words) ?? runnerCall(commandWords(words));
}

/** The commands whose help an agent may read: they record an owner's decision (owner-command-help). */
const OWNER_HELP = ['approve', 'accept', 'verdict', 'override'];
/** A word no shell a harness runs reads as anything but itself: no quote, escape, expansion, pattern or redirect. */
const PLAIN_WORD = /^[A-Za-z0-9._\/-][A-Za-z0-9._\/@+-]*$/;

/**
 * Whether a simple command of `line` shows the help of an owner command and does nothing more
 * (owner-command-help). All of these hold:
 *   - its text is plain words with spaces or tabs between, on one line: no quote, escape, line
 *     continuation, expansion or redirect, which the shells a harness runs may read differently;
 *   - it stands alone between the line's ends, a newline, `;`, `|`, `&&` or `||`, with no
 *     escape character of another shell before it that would join it to the command before;
 *   - the CLI is started by its name or path, by `node` and the CLI's path, or by a package
 *     runner (with its own word, as `npm exec`) and the CLI's name: no assignment, wrapper,
 *     keyword or option before it;
 *   - the words the CLI gets are the command and `--help` or `-h`, or `help` and the command.
 * Anything else is no help call, and the caller judges it as any other call of the command.
 */
export function ownerHelp(line: string, words: Words): boolean {
  if (words.span === undefined) return false;
  const [from, to] = words.span;
  // What stands before it: the start, a newline, `;`, a pipe that is no `>|`, or `&&`.
  const before = from === 0 ? '' : line[from - 1];
  const earlier = from < 2 ? '' : line[from - 2];
  if (!(before === '' || before === '\n' || before === ';' || (before === '|' && earlier !== '>') || (before === '&' && earlier === '&'))) return false;
  // What one shell reads as joining the call to the command before it, though the separator is
  // read here: PowerShell's escape character anywhere before it (a backtick before a newline
  // continues the line, before `;` or `|` makes it a word; in the other shells it opens a
  // substitution), cmd's escape character (`^`) with only separators after it, and PowerShell's
  // stop-parsing token (`--%`) on the call's line, which hands the rest of the line over as words.
  const lead = line.slice(0, from);
  if (lead.includes('`') || /\^[\s;|&]*$/.test(lead) || lead.slice(lead.lastIndexOf('\n') + 1).includes('--%')) return false;
  // What ends it: the end, a newline, `;`, a pipe, or `&&`; `&>` would be a redirect, `&` a job.
  const after = line[to] ?? '';
  if (!(after === '' || after === '\n' || after === ';' || after === '|' || (after === '&' && line[to + 1] === '&'))) return false;
  const text = line.slice(from, to);
  if (!/^[ \t]*[^ \t]+(?:[ \t]+[^ \t]+)*[ \t]*$/.test(text)) return false;
  const t = text.replace(/^[ \t]+|[ \t]+$/g, '').split(/[ \t]+/);
  // The text is the words the rules read, each a plain word.
  if (t.length !== words.length || t.some((word, i) => word !== words[i] || !PLAIN_WORD.test(word)) || t[0].startsWith('-')) return false;
  const cliPath = (word: string) => PROGRAMS.includes(basename(word).replace(/\.js$/, '')) || word === 'dist/cli.js' || word.endsWith('/dist/cli.js');
  let rest: string[];
  if (cliPath(t[0])) rest = t.slice(1);
  else if (basename(t[0]) === 'node' && cliPath(t[1] ?? '')) rest = t.slice(2);
  else if (RUNNERS.includes(basename(t[0]))) {
    const own = !WITHOUT_WORD.includes(basename(t[0])) && RUNNER_WORDS.includes(t[1] ?? '') ? 2 : 1;
    // Only the CLI's name: a path, an address or a version is a package the runner may fetch.
    if (!PROGRAMS.includes(t[own] ?? '')) return false;
    rest = t.slice(own + 1);
  } else return false;
  if (rest.length !== 2) return false;
  return (OWNER_HELP.includes(rest[0]) && (rest[1] === '--help' || rest[1] === '-h')) || (rest[0] === 'help' && OWNER_HELP.includes(rest[1]));
}

/** A runner's options that take a separate value (guard-gaps). */
const WITH_VALUE = ['-p', '--package', '-c', '--call', '--filter', '-C', '--dir', '--prefix', '-w', '--workspace'];
/** A runner's own word before the program. `npx` and `bunx` have none: a program there may be called `exec` (runner-and-scenario-gaps). */
const RUNNER_WORDS = ['exec', 'dlx', 'x'];
const WITHOUT_WORD = ['npx', 'bunx'];

interface RunnerLine {
  /** The runner's program name, its own word, and whether it takes a package there. */
  runner: string;
  takesPackage: boolean;
  /** The values of `-p` and `--package`, and of `-c` and `--call`. */
  packages: string[];
  texts: string[];
  /** The words from the program on. */
  rest: string[];
}

/** A package runner's command line, read in order: its options, its own word, more options, the program. Null for no runner. */
function runnerLine(w: string[]): RunnerLine | null {
  const runner = basename(w[0] ?? '');
  if (!RUNNERS.includes(runner)) return null;
  const packages: string[] = [];
  const texts: string[] = [];
  let i = 1;
  const options = () => {
    while (i < w.length && w[i].startsWith('-') && w[i] !== '--') {
      const [key, attached] = w[i].includes('=') ? [w[i].slice(0, w[i].indexOf('=')), w[i].slice(w[i].indexOf('=') + 1)] : [w[i], undefined];
      const value = attached ?? (WITH_VALUE.includes(key) ? w[i + 1] : undefined);
      if (value !== undefined && (key === '-p' || key === '--package')) packages.push(value);
      if (value !== undefined && (key === '-c' || key === '--call')) texts.push(value);
      i += attached === undefined && WITH_VALUE.includes(key) ? 2 : 1;
    }
  };
  options();
  let word = '';
  if (!WITHOUT_WORD.includes(runner) && RUNNER_WORDS.includes(w[i] ?? '')) {
    word = w[i];
    i++;
    options();
  }
  if (w[i] === '--') i++;
  const takesPackage =
    runner === 'npx' || runner === 'bunx' || (runner === 'npm' && (word === 'exec' || word === 'x')) || ((runner === 'pnpm' || runner === 'yarn') && word === 'dlx') || (runner === 'bun' && word === 'x');
  return { runner, takesPackage, packages, texts, rest: w.slice(i) };
}

/**
 * Whether a word a runner takes as a package is an address rather than a name: a git or web
 * address, `<name>@<address>`, a path, or `<owner>/<repository>` without a leading `@`.
 */
function isAddress(word: string): boolean {
  if (word.includes(':')) return true;
  // A path, also `.` and `..` on their own (guard-low-points).
  if (/^(\.{1,2}(\/|$)|\/|~)/.test(word)) return true;
  return /^[^@/\s][^/\s]*\/[^/\s]+$/.test(word);
}

const namesCli = (word: string) => PROGRAMS.includes(basename(word.replace(/\\/g, '/')).replace(/(?<=.)@.*$/, '').replace(/\.js$/, ''));

/** The CLI's command at the start of `words`, after an end-of-options marker if one stands there (runner-and-scenario-gaps). */
function commandAt(words: string[]): { command: string; args: string[] } | null {
  const w = words[0] === '--' ? words.slice(1) : words;
  return w.length > 0 && COMMANDS.includes(w[0]) ? { command: w[0], args: w.slice(1) } : null;
}

/** The CLI's command through a package runner, read as the runner reads its line (guard-gaps). */
function runnerCall(w: string[]): { command: string; args: string[] } | null {
  const line = runnerLine(w);
  if (line === null || line.rest.length === 0) return null;
  const [program, ...after] = line.rest;
  // A package given by an address: only the first word after it, or after the CLI's name, is the command.
  if (line.takesPackage && isAddress(program)) {
    const words = after.length > 0 && namesCli(after[0]) ? after.slice(1) : after;
    return commandAt(words);
  }
  // A package given by an address with `-p` or `--package`: the first word after the program is the
  // command, whatever the program is called (guard-low-points).
  if (line.packages.some(isAddress)) {
    const call = commandAt(after);
    if (call !== null) return call;
  }
  // The CLI's name later on the line, after options this reading does not know, followed by one of its commands.
  for (let i = 0; i + 1 < line.rest.length; i++) {
    const call = namesCli(line.rest[i]) ? commandAt(line.rest.slice(i + 1)) : null;
    if (call !== null) return call;
  }
  return null;
}

/** The text a package runner's `-c` or `--call` gives before the program: checked like the text of `bash -c`. */
export function runnerTexts(words: string[]): string[] {
  return runnerLine(commandWords(words))?.texts ?? [];
}

/** The CLI's command as it was found before guard-gaps: the program's own name, after a runner's options. */
function namedCall(words: string[]): { command: string; args: string[] } | null {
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
/**
 * Whether a simple command creates or renames a label to `owner-step` with `gh`: `gh label
 * create|edit|clone`, or `gh api` on a repository's `labels` with the name as a field.
 * Only the owner step creates it, so that the label keeps its meaning (first-run).
 */
export function createsOwnerStepLabel(words: string[]): boolean {
  const all = commandWords(words);
  if (basename(all[0] ?? '') !== 'gh') return false;
  let at = 1;
  while (at < all.length && all[at].startsWith('-')) at += ['-R', '--repo', '--hostname'].includes(all[at]) ? 2 : 1;
  const w = all.slice(at);
  if (w[0] === 'label' && ['create', 'edit', 'clone'].includes(w[1] ?? '')) {
    const named = w.slice(2).some((word, i, rest) => {
      if (i === 0 && !word.startsWith('-')) return hasLabel(word);
      if (word === '--name' || word === '-n') return hasLabel(rest[i + 1] ?? '');
      const flag = /^--name=(.+)$/.exec(word);
      return flag !== null && hasLabel(flag[1]);
    });
    return named;
  }
  if (w[0] === 'api' && w.some((word) => /\/labels(\/[^/]*)?\/?$/.test(word) && !/\/issues\//.test(word))) {
    return w.some((word, i) => {
      const value = ['-f', '-F', '--field', '--raw-field'].includes(word) ? (w[i + 1] ?? '') : word.replace(/^--(?:raw-)?field=/, '');
      const field = /^(?:new_)?name=(.+)$/.exec(value);
      return field !== null && hasLabel(field[1]);
    });
  }
  return false;
}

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

/**
 * Whether a simple command gives a pull request an approving review with `gh` (approve-by-review),
 * read as gh reads its options, as the label check reads them:
 * - `gh pr review … --approve` in any spelling gh accepts: `--approve`, `--approve=<true>`, `-a`,
 *   `-a=<true>` and `-a` among other short options (`-ab <body>`, `-abApprove…`), with gh's own
 *   options before or after `pr`;
 * - `gh api` with the field `event=APPROVE` (`-f`, `-F`, `--field`, `--raw-field`, glued or not)
 *   on any path, or `event=APPROVE` in the query of a path;
 * - `gh api` on a pull request's reviews with a body or a field read from a file or stdin
 *   (`--input`, `-F <name>=@<file>`), which cannot be told, unless the body is a here-document
 *   that says so itself (`onlyCommentsOnStdin`): a review with inline comments, such as a review
 *   verdict, can only be posted as JSON;
 * - `gh api graphql` with a mutation that adds or submits a review, unless the query itself gives
 *   the event `COMMENT` or `REQUEST_CHANGES` and no field says `APPROVE`; or a query read from a
 *   file or stdin.
 * A review that only comments or asks for changes is not one.
 */
export function givesApprovingReview(words: Words): boolean {
  const all = commandWords(words);
  if (basename(all[0] ?? '') !== 'gh') return false;
  const valued = ['-R', '--repo', '--hostname'];
  const skip = (from: number) => {
    let at = from;
    while (at < all.length && all[at].startsWith('-')) at += valued.includes(all[at]) ? 2 : 1;
    return at;
  };
  let at = skip(1);
  if (all[at] === 'pr') {
    at = skip(at + 1);
    return all[at] === 'review' && approvesInReview(all.slice(at + 1));
  }
  if (all[at] !== 'api') return false;
  const w = all.slice(at + 1);
  const fieldValues: string[] = [];
  let fromFile = false;
  let fileField = false;
  for (let i = 0; i < w.length; i++) {
    const word = w[i];
    if (word === '--input' || word.startsWith('--input=')) fromFile = true;
    let value: string | null = null;
    if (['-f', '-F', '--field', '--raw-field'].includes(word)) value = w[i + 1] ?? '';
    else if (/^--(?:raw-)?field=/.test(word)) value = word.replace(/^--(?:raw-)?field=/, '');
    else if (/^-[fF]./.test(word)) value = word.slice(2);
    if (value === null) continue;
    fieldValues.push(value);
    if ((word === '-F' || word.startsWith('-F') || word.startsWith('--field')) && /^[^=]*=@/.test(value)) fromFile = fileField = true;
  }
  if (fieldValues.some((v) => /^event=approve$/i.test(v.trim()))) return true;
  const paths = w.filter((word) => !word.startsWith('-'));
  if (paths.some((p) => /[?&]event=approve(&|$)/i.test(p))) return true;
  if (paths.some((p) => /\/pulls\/[^/?]+\/reviews(\/[^/?]+(\/events)?)?\/?(\?|$)/.test(p)) && fromFile) return !onlyCommentsOnStdin(words, w, fileField);
  if (paths.includes('graphql')) {
    if (fromFile) return true;
    // A mutation that adds or submits a review fails closed: it passes only when the query gives a
    // comment or a change request as the event itself and no field says APPROVE (a variable, say).
    const reviewing = fieldValues.some((v) => /(add|submit)PullRequestReview\b/i.test(v));
    if (!reviewing) return false;
    if (fieldValues.some((v) => /\bAPPROVE\b/i.test(v))) return true;
    return !fieldValues.some((v) => /(add|submit)PullRequestReview\b/i.test(v) && /\bevent\s*:\s*(COMMENT|REQUEST_CHANGES)\b/.test(v));
  }
  return false;
}

/**
 * Whether the body `gh api` reads is known and gives a review that only comments or asks for
 * changes: `--input -` once and no field read from a file (`fileField`), standard input being one
 * here-document with a quoted delimiter and no other redirect of it, whose text is a JSON object
 * with `event` written once, as `COMMENT` or `REQUEST_CHANGES`. Everything else cannot be told.
 */
function onlyCommentsOnStdin(words: Words, args: string[], fileField: boolean): boolean {
  const inputs: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const word = args[i];
    if (word === '--input') inputs.push(args[i + 1] ?? '');
    else if (word.startsWith('--input=')) inputs.push(word.slice('--input='.length));
  }
  if (fileField || inputs.length !== 1 || inputs[0] !== '-') return false;
  if (words.heredocs?.length !== 1 || words.heredocQuoted?.[0] !== true) return false;
  // Another redirect of standard input (`< file`, `<<<`, `0<&3`) would be read instead.
  if (words.some((word) => word.includes('<'))) return false;
  const body = words.heredocs[0];
  // One `event`, written plainly: a second key, or one spelled with an escape, may be read differently.
  if (body.includes('\\u') || (body.match(/"event"/g) ?? []).length !== 1) return false;
  try {
    const review: unknown = JSON.parse(body);
    if (typeof review !== 'object' || review === null || Array.isArray(review)) return false;
    const event = (review as Record<string, unknown>).event;
    return event === 'COMMENT' || event === 'REQUEST_CHANGES';
  } catch {
    return false;
  }
}

/** Whether the arguments after `gh pr review` turn `--approve` on, read as gh's option parser reads them. */
function approvesInReview(args: string[]): boolean {
  const on = (value: string) => !/^(false|f|0)$/i.test(value);
  const valuedLong = ['--body', '--body-file', '--repo'];
  for (let i = 0; i < args.length; i++) {
    const word = args[i];
    if (word === '--') return false;
    if (word === '--approve') return true;
    if (word.startsWith('--approve=')) {
      if (on(word.slice('--approve='.length))) return true;
      continue;
    }
    if (valuedLong.includes(word)) { i++; continue; }
    if (word.startsWith('--') || !word.startsWith('-') || word === '-') continue;
    // A cluster of short options: `-a` is a switch; `-b`, `-F` and `-R` take the rest, or the next word.
    for (let c = 1; c < word.length; c++) {
      const flag = word[c];
      if (flag === 'a') {
        if (word[c + 1] === '=') {
          if (on(word.slice(c + 2))) return true;
          break;
        }
        return true;
      }
      if ('bFR'.includes(flag)) {
        if (c === word.length - 1) i++;
        break;
      }
    }
  }
  return false;
}

/**
 * Whether a simple command defines or imports a `gh` alias (`gh alias set`, `gh alias import`): an
 * alias can give an approving review or add the label `owner-step` under a name the checks above
 * do not read. Listing and deleting aliases, and using `gh`, are not.
 */
export function definesGhAlias(words: string[]): boolean {
  const all = commandWords(words);
  if (basename(all[0] ?? '') !== 'gh') return false;
  const valued = ['-R', '--repo', '--hostname'];
  let at = 1;
  while (at < all.length && all[at].startsWith('-')) at += valued.includes(all[at]) ? 2 : 1;
  if (all[at] !== 'alias') return false;
  at++;
  while (at < all.length && all[at].startsWith('-')) at += valued.includes(all[at]) ? 2 : 1;
  return all[at] === 'set' || all[at] === 'import';
}

/** The script that records approvals by review (approve-by-review); only its workflow starts it. */
export const REVIEW_APPROVAL_SCRIPT_NAME = 'review-approval.mjs';
const SCRIPT_RUNNERS = ['node', 'bun', 'deno', 'tsx'];

/** Whether a simple command starts the review-approval script: `node <path>/review-approval.mjs …` or the script itself. */
export function startsReviewApprovalScript(words: string[]): boolean {
  const w = commandWords(words);
  const isScript = (word: string | undefined) => word !== undefined && basename(word.replace(/\\/g, '/')) === REVIEW_APPROVAL_SCRIPT_NAME;
  if (isScript(w[0])) return true;
  if (!SCRIPT_RUNNERS.includes(basename(w[0] ?? ''))) return false;
  let at = 1;
  while (at < w.length && (w[at].startsWith('-') || w[at] === 'run')) at++;
  return isScript(w[at]);
}
