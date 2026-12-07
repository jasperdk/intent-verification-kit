#!/usr/bin/env node
// Claude Code PreToolUse hook for the rules in CLAUDE.md that are "never broken".
//
// Wired up in .claude/settings.json. Claude Code passes the tool call as JSON on
// stdin; exit code 2 blocks the call and shows stderr to the agent. It refuses
//   - a shell command that adds the label `owner-step` with `gh` (rule 1);
//   - a shell command that runs `openintend approve`, `openintend accept`,
//     `openintend fidelity --review`, `openintend verdict`, or `openintend review`
//     (the old name of `accept`) (rule 1), and
//   - an edit or write to the ledger, a canonical intent or the archive (rule 4), or
//     to the approved files of a change that has an approval (rule 2): change.yaml
//     and intents/**, and for a change without `flow: 2` also design.md and tasks.md.
// The `loop.yaml` of an open change is never edited either (rule 4), approved or not:
// `openintend loop` and `openintend block` write it, and an agent may run both.
// `openintend new` and `openintend archive` write those paths themselves; they are
// shell commands, not edits, and pass. The hook only sees Claude Code's own tool
// calls: other harnesses, and files written by a shell command, are left to
// scripts/ci-guard.mjs in CI. Paths are checked as given and at their real
// destination (symlinks resolved). It reads change.yaml with the `yaml` package when
// installed and fails closed without it. It lets a call through when it cannot read
// its input.

import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const CHANGES = 'openintend/changes';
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
];
const WRAPPERS = ['sudo', 'exec', 'time', 'env', 'command', 'nohup', 'xargs'];
/** Shell keywords that can stand before a command: `then openintend approve` still runs it. */
const KEYWORDS = ['if', 'then', 'else', 'elif', 'while', 'until', 'do', '!', '{', '}'];
const SHELLS = ['sh', 'bash', 'zsh', 'dash'];
const RUNNERS = ['npx', 'npm', 'pnpm', 'yarn', 'bunx'];
const STOP = 'Stop and report: say which step needs the owner, or what looks wrong, instead of working around it.';

/**
 * Split a shell command into simple commands (lists of words), honouring quotes.
 * A here-document's body is data, not commands: it is kept on its command as
 * `heredocs` and not split.
 */
export function simpleCommands(command) {
  const out = [];
  let words = [];
  let word = null;
  /** Here-documents opened on the current line, read when the line ends. */
  let pending = [];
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
        if (command[i] === '\\' && i + 1 < command.length) i++;
        word += command[i];
      }
    } else if (c === '\\' && i + 1 < command.length) {
      if (command[i + 1] !== '\n') word = (word ?? '') + command[i + 1];
      i++;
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
        const body = [];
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

/** The OpenIntend subcommand and its arguments that a simple command runs, if any. */
/** A simple command without what can stand before the program: keywords, assignments, wrappers. */
function commandWords(words) {
  const w = [...words];
  while (w.length > 0 && (/^[A-Za-z_][A-Za-z0-9_]*=/.test(w[0]) || WRAPPERS.includes(w[0]) || KEYWORDS.includes(w[0]))) {
    w.shift();
    while (w.length > 0 && w[0].startsWith('-')) w.shift();
  }
  return w;
}

function openintendCall(words) {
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
  const isOpenintend =
    ['openintend', 'openintend.js'].includes(basename(program)) || program.endsWith('dist/cli.js');
  if (!isOpenintend) return null;
  const args = w.slice(1);
  const at = args.findIndex((a) => COMMANDS.includes(a));
  return at === -1 ? null : { command: args[at], args: args.slice(at + 1) };
}

const LABEL = 'owner-step';
const LABEL_FLAGS = ['--label', '-l', '--add-label'];
const hasLabel = (value) => value.split(',').map((v) => v.trim()).includes(LABEL);

/**
 * Whether a simple command runs `gh` (`create`, `edit` or `api`) with the label `owner-step` as the value of a label
 * option (`--label`, `-l`, `--add-label`) or a `labels` field of `gh api`. Text that only
 * mentions the label, such as a pull request body, is not adding it.
 */
function addsOwnerStepLabel(words) {
  const w = commandWords(words);
  if (basename(w[0] ?? '') !== 'gh') return false;
  // `gh pr list --label owner-step` only filters by it: what adds a label is create, edit and the API.
  const writes = w[1] === 'api' || w.slice(1, 3).some((word) => word === 'create' || word === 'edit');
  if (!writes) return false;
  for (let i = 1; i < w.length; i++) {
    const word = w[i];
    if (LABEL_FLAGS.includes(word) && hasLabel(w[i + 1] ?? '')) return true;
    const flag = /^(--label|--add-label|-l)=?(.+)$/.exec(word);
    if (flag && hasLabel(flag[2])) return true;
    const field = /^labels?(?:\[\])?=(.+)$/.exec(word);
    if (field && hasLabel(field[1])) return true;
  }
  return false;
}

function checkCommand(command, depth = 0) {
  for (const words of simpleCommands(command)) {
    // `bash -c "<script>"` and `bash <<EOF`: look inside the script too.
    const program = commandWords(words);
    if (SHELLS.includes(basename(program[0] ?? '')) && depth < 3) {
      const flag = program.findIndex((a) => /^-[a-z]*c[a-z]*$/.test(a));
      const scripts = flag !== -1 && program[flag + 1] ? [program[flag + 1]] : (words.heredocs ?? []);
      for (const script of scripts) {
        const inner = checkCommand(script, depth + 1);
        if (inner) return inner;
      }
    }
    if (addsOwnerStepLabel(words)) {
      return (
        'Refused by Rule 1 in CLAUDE.md: never add the label "owner-step". It tells CI that a pull request ' +
        'holds the owner\'s own decision, and only an owner step run by the owner at a terminal adds it. ' +
        `${STOP}`
      );
    }
    const call = openintendCall(words);
    if (!call) continue;
    if (call.command === 'approve') {
      return (
        'Refused by Rule 1 in CLAUDE.md: never record an approval. "openintend approve" belongs to the ' +
        `repository owner and needs an interactive terminal. ${STOP} Name the command the owner needs to run.`
      );
    }
    if (call.command === 'fidelity' && call.args.some((a) => a === '--review' || a.startsWith('--review='))) {
      return (
        'Refused by Rule 1 in CLAUDE.md: never record a review. "openintend fidelity --review" belongs to the ' +
        `repository owner and needs an interactive terminal. ${STOP} Name the command the owner needs to run.`
      );
    }
    if (call.command === 'accept' || call.command === 'review') {
      return (
        `Refused by Rule 1 in CLAUDE.md: never record an acceptance. "openintend ${call.command}" belongs to the ` +
        `repository owner and needs an interactive terminal. ${STOP} Name the command the owner needs to run.`
      );
    }
    if (call.command === 'verdict') {
      return (
        'Refused by Rule 1 in CLAUDE.md: never record a verdict. "openintend verdict" belongs to the ' +
        `repository owner and needs an interactive terminal. ${STOP} Name the command the owner needs to run.`
      );
    }
  }
  return null;
}

/** The `yaml` package the change loader uses, or null in a worktree without dependencies. */
let YAML = null;
try {
  YAML = await import('yaml');
} catch {}

/**
 * True when change.yaml text lists an approval. With the `yaml` package this reads
 * `approvals` as src/change/load.ts does: any entry counts. Without it, or when the
 * text does not parse, it fails closed: any `approvals` key, quoted or not, counts
 * unless its value is `[]`.
 * @param {string} text
 * @param {{ parseDocument: Function } | null} [yaml]
 */
export function approved(text, yaml = YAML) {
  if (yaml) {
    try {
      const doc = yaml.parseDocument(text);
      if (doc.errors.length === 0) {
        const data = yaml.isMap(doc.contents) ? doc.toJS() : {};
        return Array.isArray(data.approvals) ? data.approvals.length > 0 : false;
      }
    } catch {}
  }
  const keys = [...text.matchAll(/(?:^|[{,\s])(["']?)approvals\1[ \t]*:([^\n]*)/g)];
  return keys.some((m) => m[2].replace(/\s#.*$/, '').trim() !== '[]');
}

/**
 * True when change.yaml text says `flow: 2`. With the `yaml` package this reads
 * `flow` as src/change/load.ts does. Without it, or when the text does not parse, it
 * answers false: the change then counts as old-flow, which protects more files.
 * @param {string} text
 * @param {{ parseDocument: Function } | null} [yaml]
 */
export function isFlow2(text, yaml = YAML) {
  if (!yaml) return false;
  try {
    const doc = yaml.parseDocument(text);
    if (doc.errors.length > 0 || !yaml.isMap(doc.contents)) return false;
    return doc.toJS().flow === 2;
  } catch {
    return false;
  }
}

/** The approved-file pattern of a change that has an approval, or null when it has none. */
function protectedFiles(root, id) {
  const path = join(root, CHANGES, id, 'change.yaml');
  if (!existsSync(path)) return null;
  const text = readFileSync(path, 'utf8');
  if (!approved(text)) return null;
  return isFlow2(text) ? /^(change\.yaml|intents\/.+)$/ : /^(change\.yaml|design\.md|tasks\.md|intents\/.+)$/;
}

/** The path relative to a project folder, with forward slashes, or null when outside it. */
function projectPath(root, abs) {
  const rel = relative(root, abs);
  return rel && !rel.startsWith('..') && !isAbsolute(rel) ? rel.split(sep).join('/') : null;
}

/** Where an edit really lands: symlinks resolved, through the nearest existing ancestor for a new file. */
function destination(abs) {
  let dir = abs;
  const rest = [];
  for (;;) {
    try {
      return join(realpathSync(dir), ...rest);
    } catch {}
    const parent = dirname(dir);
    if (parent === dir) return abs;
    rest.unshift(basename(dir));
    dir = parent;
  }
}

function checkPath(root, file) {
  const abs = isAbsolute(file) ? file : resolve(root, file);
  let realRoot = root;
  try {
    realRoot = realpathSync(root);
  } catch {}
  const paths = new Set(
    [projectPath(root, abs), projectPath(realRoot, abs), projectPath(realRoot, destination(abs))].filter(
      (p) => p !== null,
    ),
  );
  for (const path of paths) {
    const refusal = checkProjectPath(root, path);
    if (refusal) return refusal;
  }
  return null;
}

function checkProjectPath(root, path) {
  const rule4 = (what, by) =>
    `Refused by Rule 4 in CLAUDE.md: ${path} is ${what} and is never edited by hand; ${by}. ${STOP}`;
  if (path === 'openintend/ledger.jsonl') return rule4('the ledger', 'only "openintend archive" appends to it');
  if (path.startsWith('openintend/intents/')) return rule4('a canonical intent', 'only "openintend archive" writes it');
  if (path.startsWith(`${CHANGES}/archive/`)) return rule4('in the archive', 'only "openintend archive" writes it');

  const m = path.match(/^openintend\/changes\/([^/]+)\/(.+)$/);
  if (m && m[2] === 'loop.yaml') {
    return rule4('the record of a loop', 'only "openintend loop" and "openintend block" write it');
  }
  if (m && protectedFiles(root, m[1])?.test(m[2])) {
    return (
      `Refused by Rule 2 in CLAUDE.md: ${path} is an approved file of the open change "${m[1]}", which has ` +
      `an approval. Any edit closes its gates. ${STOP}`
    );
  }
  return null;
}

/**
 * Check one PreToolUse call.
 * @param {{ tool_name?: string, tool_input?: Record<string, unknown> }} input
 * @param {string} root the project folder
 * @returns {string | null} the refusal, or null to let the call through
 */
export function check(input, root) {
  const tool = input?.tool_name;
  const args = input?.tool_input ?? {};
  if (tool === 'Bash' && typeof args.command === 'string') return checkCommand(args.command);
  if (['Edit', 'Write', 'MultiEdit', 'NotebookEdit'].includes(tool)) {
    const file = args.file_path ?? args.notebook_path;
    if (typeof file === 'string') return checkPath(root, file);
  }
  return null;
}

function main() {
  let input;
  try {
    input = JSON.parse(readFileSync(0, 'utf8'));
  } catch {
    return 0;
  }
  const root = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
  const refusal = check(input, root);
  if (refusal === null) return 0;
  process.stderr.write(`${refusal}\n`);
  return 2;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main();
}
