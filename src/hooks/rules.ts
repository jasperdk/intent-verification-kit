import { existsSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, posix, relative, resolve, sep } from 'node:path';
import { caseBlind } from './case.js';
import * as YAML from 'yaml';
import { adapters, resolvedNames } from './harness.js';
import { checkIntentRule } from './intent-rule.js';
import { checkPolicy } from './policy.js';
import { hookConfigDirs, hookConfigFiles, type HookFiles, ownedHookFile, prePushPath, readHookFiles, WORKFLOW, weakened } from './installed.js';
import { EARLIER_WORKFLOW } from '../earlier-names.js';
import { addsOwnerStepLabel, createsOwnerStepLabel, cliCall, commandWords, runnerTexts, SHELLS, simpleCommands, type Words } from './shell.js';
import { movedUnderApproval } from '../change/binding.js';
import { answerOf, loadChange } from '../change/load.js';
import { agentNext, ownerNext } from '../hints.js';
import { MOVE, PROJECT_FOLDER } from '../project.js';
import { README_PATH } from '../readme/render.js';

/**
 * The process rules a hook enforces, with no harness in them (moved from this
 * repository's hook script). `checkCommand` answers for a shell command, `checkWrite`
 * for a file and the text it would be left with. Each returns the refusal, or null to
 * let the call through. A harness adapter (see `adapters.ts`) translates its own input
 * to these two calls.
 *
 * The rules are the ones the project's agent instructions list as never broken
 * (`RuleOptions.rules` names that file in the messages):
 *   - a shell command that adds the label `owner-step` with `gh` (rule 1);
 *   - a shell command that runs `ivk approve`, `accept`, `verdict` or `override`, or one
 *     of two commands only older versions have, `fidelity --review` and `review` (rule 1);
 *   - an edit of the ledger, a canonical intent, anything under `ivk/contexts/` or `ivk/rules/`, a decision record under `ivk/decisions/`, the project README or the archive (rule 4), of a change's
 *     `loop.yaml` (rule 4), or of the approved files of a change that has an approval
 *     (rule 2): change.yaml, intents/** and contexts/**. Once another archive moved an item the approval
 *     was bound to, intents/** may be edited: the gate is closed and a person approves again;
 *   - an edit that changes the `approvals:` or `reviews:` of an open change's
 *     `change.yaml`, whether or not the change has an approval yet (rule 1);
 *   - an edit or shell command that removes, weakens or turns off Intent Verification Kit's installed
 *     hooks, skips the pre-push hook, or moves git's hooks folder.
 * `ivk new`, `archive`, `loop`, `block` and `hooks install` write protected
 * paths themselves; they are shell commands, not edits, and pass.
 */

export { simpleCommands } from './shell.js';

const CHANGES = `${PROJECT_FOLDER}/changes`;

/**
 * A project path with the project folder under the name the code uses: an edit under the
 * folder's other name (`full-rename`) is judged as the same file.
 */
function asProjectPath(path: string): string {
  // In any capitals: a disk that ignores them takes `IVK/` for `ivk/` (untrusted-pull-requests).
  for (const name of [MOVE.from, MOVE.to]) if (path.toLowerCase().startsWith(`${name}/`)) return `${PROJECT_FOLDER}/${path.slice(name.length + 1)}`;
  return path;
}

/** The project folder as it is on disk: under either name, the code's first. */
function folderOnDisk(root: string): string {
  return [PROJECT_FOLDER, ...[MOVE.from, MOVE.to].filter((n) => n !== PROJECT_FOLDER)].find((n) => existsSync(join(root, n))) ?? PROJECT_FOLDER;
}

export interface RuleOptions {
  /** The file that lists the rules, named in each refusal; "the project's rules" by default. */
  rules?: string;
  /** The call runs in a folder other than the project folder (its input names one): a bare hook file name counts. */
  elsewhere?: boolean;
  /** The project folder, where a pattern word is expanded to the files it would reach. */
  root?: string;
}

const rulesOf = (opts: RuleOptions) => opts.rules ?? "the project's rules";
const STOP = 'Stop and report: say which step needs the owner, or what looks wrong, instead of working around it.';

type Yaml = Pick<typeof YAML, 'parseDocument' | 'isMap'>;

function ownerOnly(command: string, args: string[], rules: string): string | null {
  const called = ['ivk', command, ...args].join(' ');
  const refuse = (what: string, cmd: string) =>
    `Refused by Rule 1 in ${rules}: never record ${what}. "ivk ${cmd}" belongs to the ` +
    `repository owner and needs an interactive terminal. ${STOP} Name the command the owner needs to run. ` +
    ownerNext(called);
  if (command === 'approve') return refuse('an approval', 'approve');
  // Gone from this version, but an older one may still be installed and run them.
  const older = (what: string, cmd: string) =>
    `Refused by Rule 1 in ${rules}: never record ${what}. "ivk ${cmd}" is a command of older versions, and ` +
    `what it records belongs to the repository owner. ${STOP} ` +
    ownerNext(`ivk accept ${args.find((a) => !a.startsWith('-')) ?? '<change>'}, when ivk status names it`);
  if (command === 'fidelity' && args.some((a) => a === '--review' || a.startsWith('--review='))) {
    return older('a review', 'fidelity --review');
  }
  if (command === 'review') return older('an acceptance', 'review');
  if (command === 'accept') return refuse('an acceptance', 'accept');
  if (command === 'verdict') return refuse('a verdict', 'verdict');
  if (command === 'override') {
    return (
      `Refused by Rule 1 in ${rules}: never apply an owner override. "ivk override" lets an edit through ` +
      `that the owner has decided on, and needs the owner at an interactive terminal. ${STOP} ` +
      'Write the proposed file outside the change and name the command the owner needs to run. ' +
      `${agentNext('write the proposed file outside the change, then stop')} ${ownerNext(called)}`
    );
  }
  return null;
}

/** Project-relative names of the files that wire the hooks, and folders holding them. */
const configFiles = () => [...hookConfigFiles(), '.git/hooks/pre-push', 'hooks/pre-push'];
const WRITERS = ['rm', 'mv', 'tee', 'truncate', 'ln', 'unlink', 'rmdir', 'chmod', 'shred', 'dd'];
/** Programs whose last word is where they write. */
const COPIERS = ['cp', 'install', 'rsync'];
const IN_PLACE = ['sed', 'gsed', 'perl'];

/** One token of a shell pattern: a character, any one character, a set, or any text. */
type GlobToken = { kind: 'star' } | { kind: 'one'; ok: (c: string) => boolean };

/**
 * A shell pattern's tokens, ignoring case. A bracket expression with a class (`[:alpha:]`), an
 * equivalence or a collating element in it, or one this reader cannot read exactly, matches any
 * one character; an unclosed one may stand for any text. With `slash`, `*` and `?` match `/` too.
 */
function globTokens(pattern: string, slash: boolean): GlobToken[] {
  const tokens: GlobToken[] = [];
  const notSlash = (c: string) => slash || c !== '/';
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i];
    if (c === '*') {
      if (tokens.at(-1)?.kind !== 'star') tokens.push({ kind: 'star' });
    } else if (c === '?') tokens.push({ kind: 'one', ok: notSlash });
    else if (c === '[') {
      const end = bracketEnd(pattern, i);
      if (end === -1) {
        tokens.push({ kind: 'star' });
        break;
      }
      let body = pattern.slice(i + 1, end);
      i = end;
      if (/\[[:=.]|\\/.test(body)) {
        tokens.push({ kind: 'one', ok: notSlash });
        continue;
      }
      const negated = /^[!^]/.test(body);
      if (negated) body = body.slice(1);
      const ranges: Array<[string, string]> = [];
      for (let k = 0; k < body.length; k++) {
        if (body[k + 1] === '-' && k + 2 < body.length) {
          ranges.push([body[k].toLowerCase(), body[k + 2].toLowerCase()]);
          k += 2;
        } else ranges.push([body[k].toLowerCase(), body[k].toLowerCase()]);
      }
      tokens.push({ kind: 'one', ok: (x) => notSlash(x) && ranges.some(([a, b]) => x >= a && x <= b) !== negated });
    } else {
      const lower = c.toLowerCase();
      tokens.push({ kind: 'one', ok: (x) => x === lower });
    }
  }
  return tokens;
}

/** Where a bracket expression that opens at `open` closes, read in one pass; -1 when it does not. */
function bracketEnd(pattern: string, open: number): number {
  let j = open + 1;
  if (pattern[j] === '!' || pattern[j] === '^') j++;
  if (pattern[j] === ']') j++;
  while (j < pattern.length) {
    const c = pattern[j];
    if (c === '[' && (pattern[j + 1] === ':' || pattern[j + 1] === '=' || pattern[j + 1] === '.')) {
      const close = pattern.indexOf(`${pattern[j + 1]}]`, j + 2);
      if (close === -1) return -1;
      j = close + 2;
      continue;
    }
    if (c === ']') return j;
    j++;
  }
  return -1;
}

/**
 * Whether tokens match a whole text, with one way back to the last `*`: the work is at most the
 * tokens times the text's length, so no pattern can make a match outlast the hook's timeout.
 */
function globMatch(tokens: GlobToken[], text: string): boolean {
  const s = text.toLowerCase();
  let p = 0;
  let i = 0;
  let star = -1;
  let mark = 0;
  let work = 0;
  while (i < s.length) {
    work++;
    const token = tokens[p];
    if (token !== undefined && token.kind === 'one' && token.ok(s[i])) {
      p++;
      i++;
    } else if (token !== undefined && token.kind === 'star') {
      star = p++;
      mark = i;
    } else if (star !== -1) {
      p = star + 1;
      i = ++mark;
    } else return false;
  }
  spend(work);
  while (tokens[p]?.kind === 'star') p++;
  return p === tokens.length;
}

/**
 * A shell pattern word (`*`, `?`, `[…]`) as a matcher over a path, ignoring case, folder by
 * folder. A segment matches a name that starts with a dot too: the shell's own options can let
 * it, and they are not the hook's to see. Without `dots`, it does so only when the segment
 * starts with a dot, as the shell does by default. With `slash` (`find -path`), the pattern is
 * one text whose `*` crosses folders.
 */
function patternOf(word: string, dots = true, slash = false): { test(text: string): boolean } {
  if (slash) {
    const tokens = globTokens(word, true);
    return { test: (text) => globMatch(tokens, text) };
  }
  const parts = word.split('/').map((part) => ({ tokens: globTokens(part, false), hidden: !dots && !part.startsWith('.') && PATTERN.test(part) }));
  return {
    test: (text) => {
      const names = text.split('/');
      return names.length === parts.length && parts.every((part, k) => !(part.hidden && names[k].startsWith('.')) && globMatch(part.tokens, names[k]));
    },
  };
}

const PATTERN = /[*?[]/;

/**
 * The words a shell word can stand for: its brace alternatives, at most 64 in all. Past that, the
 * groups still open are read as any text, so no alternative goes unjudged and none is dropped.
 */
function braceWords(word: string, budget = { left: 64 }): string[] {
  const group = firstBraceGroup(word);
  if (group === null) return [word];
  const cuts = [group.open, ...group.commas, group.close];
  if (cuts.length - 1 > budget.left) {
    // Past the cap the group is read as any text; an alternative that holds a folder separator can climb or descend,
    // so each such alternative is also judged as the path it makes.
    const crossing: string[] = [];
    for (let k = 0; k + 1 < cuts.length; k++) {
      const alternative = word.slice(cuts[k] + 1, cuts[k + 1]);
      spend(alternative.length + 1);
      if (alternative.includes('/')) crossing.push(anyBraceGroup(word.slice(0, group.open) + alternative + word.slice(group.close + 1)));
    }
    return [anyBraceGroup(word), ...crossing];
  }
  const out: string[] = [];
  for (let k = 0; k + 1 < cuts.length; k++) {
    budget.left--;
    out.push(...braceWords(word.slice(0, group.open) + word.slice(cuts[k] + 1, cuts[k + 1]) + word.slice(group.close + 1), budget));
  }
  return out;
}

/** A word with each brace group that holds a comma read as any text, innermost first. */
function anyBraceGroup(word: string): string {
  let text = word;
  for (let group = firstBraceGroup(text); group !== null; group = firstBraceGroup(text)) {
    text = `${text.slice(0, group.open)}*${text.slice(group.close + 1)}`;
  }
  return text;
}

/** The leftmost brace group that closes and holds a comma at its own level, found in one pass; null when none. */
function firstBraceGroup(word: string): { open: number; close: number; commas: number[] } | null {
  spend(word.length);
  const open: Array<{ at: number; commas: number[] }> = [];
  let best: { open: number; close: number; commas: number[] } | null = null;
  for (let i = 0; i < word.length; i++) {
    const c = word[i];
    if (c === '{') open.push({ at: i, commas: [] });
    else if (c === ',' && open.length > 0) open[open.length - 1].commas.push(i);
    else if (c === '}' && open.length > 0) {
      const group = open.pop()!;
      if (group.commas.length > 0 && (best === null || group.at < best.open)) best = { open: group.at, close: i, commas: group.commas };
    }
  }
  return best;
}

/** A word as the shell may read it once `$'…'` quoting is decoded: its escapes turned into the characters they name. */
function decoded(word: string): string {
  return word
    .replace(/\$/g, '')
    .replace(/\\x([0-9a-f]{1,2})/gi, (_m, h: string) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\u([0-9a-f]{1,8})/gi, (_m, h: string) => String.fromCodePoint(Math.min(parseInt(h, 16), 0x10ffff)))
    .replace(/\\([0-7]{1,3})/g, (_m, o: string) => String.fromCharCode(parseInt(o, 8)))
    .replace(/\\(.)/g, '$1');
}

/**
 * The widest one segment of a word can be in the shells an agent may run (sh, bash, zsh, with
 * any option). The forms the reader knows are read as what they can match at most: zsh's
 * exclusion as what comes before it, its negation (`^`, anywhere in the segment) as any text from
 * there on, a group with or without its operator, a number range, and repetition with the
 * character before it. Every other pattern character the matcher does not read exactly stands for
 * any text. The one exception: a word that is a plain mode word opening with `+` (`chmod +x`), with
 * no pattern character after the sign, is an option, not a pattern.
 */
function widestPart(part: string, first: boolean): string {
  if (first && /^\++[A-Za-z0-9._,=-]*$/.test(part)) return part;
  let rest = part.replace(/(.)~.*$/, '$1').replace(/\^.*$/, '*');
  // Groups nested deeper than the passes reach are read as any text from where they open.
  for (let pass = 0; pass < 16; pass++) {
    const next = rest.replace(/[?*+@!]?\([^()]*\)/g, '*');
    if (next === rest) break;
    rest = next;
  }
  return rest
    .replace(/<\d*-\d*>/g, '*')
    .replace(/.?#+/g, '*')
    .replace(/[?*+@!]?\(.*$/, '*')
    .replace(/[()|<>!^{}#@+=\u0002\u0003\u0004]+/g, '*');
}

/**
 * Whether a shell word names a file or folder that wires the hooks: in any of its brace
 * alternatives, and decoded where it holds `$` quoting; normalized as a path; a pattern
 * counts when any path it could expand to ends in one; and where the command may work in
 * another folder (`elsewhere`), a word equal to the end of a hook file's path (its name, or
 * its name with folders above it) counts too.
 */
function namesConfig(word: string, elsewhere = false, root?: string): boolean {
  const forms = braceWords(word);
  if (word.includes('$')) forms.push(...braceWords(decoded(word)));
  // The widest the shells an agent may run (sh, bash, zsh, with any option) can make the word: zsh's negation
  // matches anything and its exclusion what comes before it; a group, and any other pattern character the matcher
  // does not read exactly, stands for any text, so syntax it does not understand errs toward reaching a hook file.
  const wide = forms.map((form) =>
    form
      .split('/')
      .map((part, index) => widestPart(part, index === 0))
      .join('/'),
  );
  return [...new Set([...forms, ...wide])].some((form) => namesConfigAs(form, elsewhere, root));
}

/**
 * What one check of a shell command may spend reading folders to expand its pattern words:
 * names looked at and time, shared by every word, alternative and nested command, so that
 * the hook answers well inside its harness's timeout. Past it the hook cannot tell, and
 * the word counts as one that reaches a hook file. Folder reads are kept for the check.
 */
interface Scan {
  names: number;
  steps: number;
  until: number;
  folders: Map<string, string[] | null>;
}
const SCAN_NAMES = 20_000;
const SCAN_MS = 2_000;
let scan: Scan | null = null;

/**
 * The steps one check of a shell command may take: every piece of the rules' own work whose cost
 * grows with the command (alternatives, folder parts, names read, matching) spends from it, and
 * the deadline is looked at on each spend. Past either, the check stops and the hook refuses.
 */
export const CHECK_STEPS = 2_000_000;
class Overrun extends Error {}
let lastSteps = 0;

/** The steps the last check of a shell command took (for tests). */
export function lastCheckSteps(): number {
  return lastSteps;
}

function spend(steps: number): void {
  if (scan === null) return;
  scan.steps += steps;
  if (scan.steps > CHECK_STEPS || Date.now() > scan.until) {
    scan.steps = Math.min(scan.steps, CHECK_STEPS);
    throw new Overrun();
  }
}

const OVERRUN_REFUSAL =
  "Refused: the command is too large or too complex to check: Intent Verification Kit's hook cannot tell in time whether " +
  `it removes or changes a hook file. Split it into shorter commands. ${STOP}`;

/**
 * The paths a pattern word reaches in a folder, as the shell expands it there (hidden names
 * included); null when that cannot be read within the check's budget, so the caller errs
 * toward refusal.
 */
function expansions(root: string, word: string): { paths: string[]; outside: boolean } | null {
  const budget = scan ?? { names: 0, steps: 0, until: Date.now() + SCAN_MS, folders: new Map<string, string[] | null>() };
  // No path is longer than this: a longer word reaches nothing, and is judged as written.
  // A pattern this long is not expanded, but what it expands to may be short: it is judged by name, as for a folder not read.
  if (word.length > 4096) return { paths: [], outside: true };
  const parts = word.split('/');
  let paths = [word.startsWith('/') ? '/' : root];
  let outside = false;
  let realRoot = root;
  try {
    realRoot = realpathSync(root);
  } catch {}
  /** A folder outside the project is never read: no hook file is there, and a read there could outlast the timeout. */
  const inProject = (dir: string) => {
    // Outside by its path alone: decided without touching the file system.
    const lexical = relative(root, dir);
    if (lexical.startsWith('..') || isAbsolute(lexical)) return false;
    // Inside by its path: a folder that is not there is inside; one that is there may still be a link that leads out.
    let real: string;
    try {
      real = realpathSync(dir);
    } catch {
      return true;
    }
    const rel = relative(realRoot, real);
    return !rel.startsWith('..') && !isAbsolute(rel);
  };
  for (const part of parts) {
    if (part === '') continue;
    const next: string[] = [];
    for (const dir of paths) {
      spend(1);
      if (!PATTERN.test(part)) {
        next.push(dir.endsWith('/') ? `${dir}${part}` : `${dir}/${part}`);
        continue;
      }
      if (!inProject(dir)) {
        outside = true;
        continue;
      }
      let names = budget.folders.get(dir);
      if (names === undefined) {
        try {
          names = readdirSync(dir);
        } catch {
          names = null;
        }
        budget.folders.set(dir, names);
      }
      if (names === null) continue;
      budget.names += names.length;
      if (budget.names > SCAN_NAMES || Date.now() > budget.until) return null;
      spend(names.length);
      const re = patternOf(part);
      for (const name of names) if (re.test(name)) next.push(join(dir, name));
    }
    paths = next;
  }
  return {
    paths: paths.filter((p) => (spend(1), existsSync(p))).map((p) => (word.startsWith('/') ? p : relative(root, p).split(sep).join('/'))),
    outside,
  };
}

function namesConfigAs(word: string, elsewhere: boolean, root?: string): boolean {
  spend(word.length + 32);
  const slashed = word.replace(/\\/g, '/');
  if (slashed.replace(/\/+$/, '') === '') return false;
  const w = posix.normalize(slashed).replace(/\/+$/, '').replace(/^(?:\.\/)+/, '');
  if (w === '' || w === '.') return false;
  const names = [...configFiles(), ...hookConfigDirs()];
  const segments = (path: string) => path.split('/').filter((part) => part !== '');
  /** The ends of a path a word of `n` segments could name: the whole path, or with `elsewhere` any tail. */
  const tails = (path: string, n: number) => {
    const parts = segments(path);
    const out: string[] = [];
    if (n >= parts.length) out.push(parts.join('/'));
    else if (elsewhere) out.push(parts.slice(-n).join('/'));
    return out;
  };
  const wordParts = segments(w);
  /** The word as a plain path: it is, or ends in, a hook file or folder. */
  const plain = () => {
    const lower = w.toLowerCase();
    const match = (name: string) =>
      lower === name.toLowerCase() || lower.endsWith(`/${name.toLowerCase()}`) || tails(name, wordParts.length).some((t) => t.toLowerCase() === lower);
    return names.some(match) || ownedHookFile(w);
  };
  if (PATTERN.test(w)) {
    // What the word reaches on disk where the hook knows the folder it runs in; a word that reaches nothing stays as written.
    const expanded = root !== undefined && !elsewhere ? expansions(root, w) : null;
    if (root !== undefined && !elsewhere && expanded === null) return true;
    if (expanded !== null && expanded.paths.some((path) => namesConfigAs(path, false))) return true;
    // What the word reaches decides only where every folder it needed was read; otherwise it is also judged by name.
    const reached = expanded !== null && !expanded.outside ? expanded.paths : null;
    // A pattern that matches nothing reaches the file named as written.
    if (plain()) return true;
    return names.some((name) => {
      const parts = segments(name);
      // Where the word's folders put it below the project folder and the hook can read what it reaches, that decides.
      if (reached !== null && wordParts.length > parts.length) return false;
      // A word ends in a hook path when its last segments could be that path, whatever folders come before them.
      if (wordParts.length >= parts.length && patternOf(wordParts.slice(-parts.length).join('/')).test(parts.join('/'))) return true;
      // Where the command may work in another folder, the word may be the end of a hook path.
      return tails(name, wordParts.length).some((t) => patternOf(wordParts.join('/')).test(t));
    });
  }
  return plain();
}

/** `find` options that remove what it finds or run a program on it. */
const FIND_ACTIONS = ['-delete', '-exec', '-execdir', '-ok', '-okdir'];

/**
 * Whether a `find` that removes or runs a program on what it finds can reach a hook file:
 * a start that is a hook file or folder, or one that may hold them (the project folder, a
 * folder above it, one it cannot tell), unless its name filters cannot match a hook file.
 */
function findReaches(args: string[], elsewhere: boolean): boolean {
  if (!args.some((a) => FIND_ACTIONS.includes(a))) return false;
  spend(args.length * 32);
  const first = args.findIndex((a) => a.startsWith('-') || a === '(' || a === '!');
  const starts = (first === -1 ? args : args.slice(0, first)).filter((a) => a !== '');
  if (starts.length === 0) starts.push('.');
  const files = [...configFiles(), ...hookConfigDirs()];
  const holds = (start: string) => {
    if (namesConfig(start, elsewhere)) return true;
    const w = posix.normalize(start.replace(/\\/g, '/')).replace(/\/+$/, '');
    if (elsewhere || w === '.' || w === '' || w.startsWith('/') || w.startsWith('..') || w.startsWith('~') || w.includes('$') || PATTERN.test(w)) return true;
    return files.some((f) => f.toLowerCase().startsWith(`${w.toLowerCase()}/`));
  };
  if (!starts.some(holds)) return false;
  const filters: Array<{ by: 'name' | 'path'; value: string }> = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (['-regex', '-iregex'].includes(a)) return true;
    if (['-name', '-iname'].includes(a) && args[i + 1] !== undefined) filters.push({ by: 'name', value: args[i + 1] });
    if (['-path', '-ipath', '-wholename', '-iwholename'].includes(a) && args[i + 1] !== undefined) filters.push({ by: 'path', value: args[i + 1] });
  }
  if (filters.length === 0) return true;
  return filters.some(({ by, value }) =>
    files.some((f) => {
      if (by === 'name') return patternOf(value, true).test(f.split('/').at(-1) ?? f);
      // `find -path` lets `*` cross folders.
      const any = patternOf(value, true, true);
      return any.test(f) || any.test(`./${f}`);
    }),
  );
}

/** Programs that run what follows in another folder. */
const FOLDER_CHANGERS = ['cd', 'pushd', 'popd', 'chdir'];
/** Options by which a program works in another folder. */
const FOLDER_OPTION = /^(?:-C.*|--(?:directory|git-dir|work-tree|cwd|chdir|prefix)(?:=.*)?|-execdir|-wd)$/;

/**
 * Whether a command may work in a folder other than the project folder. It is read as
 * staying only when it is plain: no folder change, no folder option and no nesting the
 * hook does not read whole; anything else may run elsewhere.
 */
function mayWorkElsewhere(command: string): boolean {
  // A subshell, a command group or a substitution; a group attached to a word is a pattern, judged as one.
  if (/(?:^|[\s;&|])\(|[<>=]\(|(?:^|[\s;&|])\{\s|[`]|\$\(/.test(command)) return true;
  return simpleCommands(command).some((words) => words.some((word, i) => (i === 0 || words[i - 1] !== '--') && (FOLDER_CHANGERS.includes(basename(word)) || FOLDER_OPTION.test(word))));
}

/** The files a simple command redirects its output into. */
function redirectTargets(words: string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < words.length; i++) {
    // The forced overwrite (`>|`) before the plain forms, and read-write (`<>`), which writes too.
    const m = /^\d*(?:>\||>>?|&>>?|<>)(.*)$/.exec(words[i]);
    if (!m) continue;
    const target = m[1] !== '' ? m[1] : (words[i + 1] ?? '');
    // `>&word` is a duplication when the word is a descriptor or `-`, and a file otherwise.
    if (!target.startsWith('&')) out.push(target);
    else if (!/^&(?:\d+|-)?$/.test(target)) out.push(target.slice(1));
  }
  return out;
}

const WIDENS_REFUSAL = (shown: string, added: string[]) =>
  `Refused: this edit of ${shown} adds ${added.join('; ')}, which can change a call after Intent Verification Kit's hook judged it. ` +
  `Agents never add a hook or a plugin beside the installed hooks; the owner adds them by hand. ${STOP} ` +
  ownerNext(`the owner adds it to ${shown} by hand`);

const HOOKS_REFUSAL = (what: string) =>
  `Refused: ${what}, which wires Intent Verification Kit's hooks. Agents never remove or weaken the hooks; ` +
  `"ivk hooks install" adds or updates them, and the owner changes them by hand. ${STOP} ` +
  agentNext('run ivk hooks install when a hook is missing or out of date; any other change to the hooks is the owner\'s');

/**
 * What a simple command would do to a file the predicate names: write it through a
 * redirect, remove, change, overwrite or edit it in place, or have git remove or restore
 * it; null when it does none of these.
 */
function writesTo(words: string[], names: (word: string) => boolean): string | null {
  for (const target of redirectTargets(words)) {
    if (names(target)) return `this command writes to ${target}`;
  }
  const w = commandWords(words);
  const program = basename(w[0] ?? '');
  // A redirection and what it feeds in are no argument of the program: redirect targets are judged above.
  const rest = arguments_(w.slice(1));
  if (WRITERS.includes(program)) {
    const named = rest.find(names);
    if (named) return `"${program}" would remove or change ${named}`;
  }
  if (COPIERS.includes(program)) {
    // A target folder given by option (`-t <dir>`, `--target-directory=<dir>`), else the last word.
    const at = rest.findIndex((a) => a === '-t' || a === '--target-directory');
    const option = rest.map((a) => /^--target-directory=(.+)$/.exec(a)?.[1] ?? /^-t(.+)$/.exec(a)?.[1]).find((d) => d !== undefined);
    const target = at !== -1 ? rest[at + 1] : (option ?? rest.filter((a) => !a.startsWith('-')).at(-1));
    if (target && names(target)) return `"${program}" would overwrite ${target}`;
  }
  if (program === 'dd') {
    const output = rest.map((a) => /^of=(.*)$/.exec(a)?.[1]).find((o) => o !== undefined);
    if (output !== undefined && names(output)) return `"dd" would overwrite ${output}`;
  }
  if (IN_PLACE.includes(program) && rest.some((a) => /^-[A-Za-z]*i/.test(a) || a.startsWith('--in-place'))) {
    const named = inPlaceFiles(program, rest).find(names);
    if (named) return `"${program}" would edit ${named} in place`;
  }
  if (program === 'git') {
    const args = rest.filter((a, i) => !(['-c', '-C'].includes(rest[i - 1] ?? '') || a === '-c' || a === '-C'));
    const sub = args.find((a) => !a.startsWith('-'));
    if (['rm', 'mv', 'checkout', 'restore'].includes(sub ?? '')) {
      const named = args.find(names);
      if (named) return `"git ${sub}" would remove or change ${named}`;
    }
  }
  return null;
}

/**
 * A program's words without the bare redirection operators. Every other word is judged, also one
 * that starts with a redirection sign once its escape is gone (`\<a/…` is a path) and the word an
 * operator takes: judging too much only refuses, judging too little would let a path through.
 */
function arguments_(words: string[]): string[] {
  return words.filter((word) => !/^\d*(?:<<<|<<-?|<>|>\||>>?|&>>?|>&|<&|<)$/.test(word));
}

/**
 * The files an in-place editor edits: its words other than options and scripts. A script follows
 * `-e`, `-E`, `-f` or their long forms; without one, `sed`'s first other word is its script.
 */
function inPlaceFiles(program: string, rest: string[]): string[] {
  const files: string[] = [];
  let scripted = false;
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (['-e', '-E', '-f', '--expression', '--file'].includes(a)) {
      scripted = true;
      i++;
    } else if (/^--(?:expression|file)=/.test(a)) scripted = true;
    // A script or script file given inside a short option (`-es/a/b/`, `-nes/a/b/`, `-fx.sed`): every other word is a file.
    else if (/^-[A-Za-z]*[eEf].+/.test(a) && !a.startsWith('--')) scripted = true;
    else if (a !== '' && !a.startsWith('-')) files.push(a);
  }
  return !scripted && program !== 'perl' ? files.slice(1) : files;
}

/** Whether a shell word names the project's config.yaml, under either name of the folder. */
function namesProjectConfig(word: string): boolean {
  const w = word.replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase();
  return [MOVE.from, MOVE.to].some((folder) => w === `${folder}/config.yaml` || w.endsWith(`/${folder}/config.yaml`));
}

/** A refusal when a simple command would remove, rewrite or bypass the hooks. */
function checkHookCommand(words: string[], elsewhere: boolean, root?: string): string | null {
  const written = writesTo(words, (word) => namesConfig(word, elsewhere, root));
  if (written) return HOOKS_REFUSAL(written);
  const w = commandWords(words);
  const program = basename(w[0] ?? '');
  const rest = w.slice(1);
  if (program === 'find' && findReaches(rest, elsewhere)) return HOOKS_REFUSAL('"find" would remove or run a program on what it finds, which can be a hook file');
  if (program === 'git') {
    const hooksPath = 'Refused: setting core.hooksPath moves git away from the Intent Verification Kit pre-push guard. ' + STOP;
    // `GIT_CONFIG_KEY_<n>=core.hooksPath` among the command's assignments sets it too.
    if (words.some((word) => /^GIT_CONFIG_KEY_\d+=core\.hookspath$/i.test(word) || /^GIT_CONFIG_PARAMETERS=.*core\.hookspath/i.test(word))) return hooksPath;
    const args: string[] = [];
    for (let i = 0; i < rest.length; i++) {
      const a = rest[i];
      if (a === '-c' && /^core\.hookspath=/i.test(rest[i + 1] ?? '')) {
        return hooksPath;
      }
      const configEnv = /^--config-env(?:=(.*))?$/.exec(a);
      if (configEnv && /^core\.hookspath=/i.test(configEnv[1] ?? rest[i + 1] ?? '')) return hooksPath;
      if (a === '-c' || a === '-C') {
        i++;
        continue;
      }
      args.push(a);
    }
    const sub = args.find((a) => !a.startsWith('-'));
    if (sub === 'config' && args.some((a) => /^core\.hookspath$/i.test(a))) {
      return 'Refused: setting core.hooksPath moves git away from the Intent Verification Kit pre-push guard. ' + STOP;
    }
    // git takes a long option by any prefix that is still one option: `--no-veri` is `--no-verify`.
    if (sub === 'push' && args.some((a) => /^--no-veri(?:f|fy)?$/.test(a))) {
      return 'Refused: "git push --no-verify" skips the Intent Verification Kit pre-push guard. ' + STOP;
    }
  }
  return null;
}

/** The refusal for a shell command, or null to let it through. */
/**
 * The text a simple command has the shell run: a shell's `-c` script, here-documents and
 * here-strings; what `eval` and `script` run; and `$(…)` and backticks within double quotes.
 */
function textsRun(words: Words, program: string[]): string[] {
  const name = basename(program[0] ?? '');
  const texts = [...(words.substitutions ?? [])];
  if (SHELLS.includes(name)) {
    const flag = program.findIndex((a) => /^-[a-z]*c[a-z]*$/.test(a));
    if (flag !== -1 && program[flag + 1]) texts.push(program[flag + 1]);
    else texts.push(...(words.heredocs ?? []));
    program.forEach((a, i) => {
      if (a === '<<<' && program[i + 1] !== undefined) texts.push(program[i + 1]);
      else if (a.startsWith('<<<') && a.length > 3) texts.push(a.slice(3));
    });
  }
  if (name === 'eval') texts.push(program.slice(1).join(' '));
  // A package runner's `-c` or `--call` text (guard-gaps).
  texts.push(...runnerTexts(words));
  // `watch` runs its words with `sh -c`, so `watch '<command>'` is a command line, also behind
  // another wrapper (`sudo watch …`): look among the words that came off before the program.
  const before = words.slice(0, Math.max(0, words.length - program.length));
  if (before.some((word) => basename(word) === 'watch')) texts.push(program.join(' '));
  // `su [user] -c '<command>'`.
  if (name === 'su') {
    const flag = program.findIndex((a) => a === '-c' || a === '--command');
    if (flag !== -1 && program[flag + 1] !== undefined) texts.push(program[flag + 1]);
  }
  if (name === 'script') {
    // `script -c "<command>" <file>` (util-linux) or `script [options] <file> <command…>` (BSD).
    const rest = program.slice(1);
    const flag = rest.findIndex((a) => /^-[a-zA-Z]*c$/.test(a) || a === '--command');
    const attached = rest.map((a) => /^-[a-zA-Z]*c(.+)$/.exec(a)?.[1]).find((text) => text !== undefined);
    if (flag !== -1 && rest[flag + 1] !== undefined) texts.push(rest[flag + 1]);
    else if (attached !== undefined) texts.push(attached);
    else {
      let at = 0;
      while (at < rest.length && rest[at].startsWith('-')) at += ['-t', '-T', '-F', '-I', '-O', '-B', '-E', '-m'].includes(rest[at]) ? 2 : 1;
      if (at + 1 < rest.length) texts.push(rest.slice(at + 1).join(' '));
    }
  }
  return texts;
}

export function checkCommand(command: string, opts: RuleOptions = {}, depth = 0): string | null {
  if (scan !== null) return checkCommandIn(command, opts, depth);
  scan = { names: 0, steps: 0, until: Date.now() + SCAN_MS, folders: new Map() };
  try {
    return checkCommandIn(command, opts, depth);
  } catch (error) {
    if (error instanceof Overrun) return OVERRUN_REFUSAL;
    throw error;
  } finally {
    lastSteps = scan.steps;
    scan = null;
  }
}

/**
 * A command with each glob group attached to a word (`@(…)`, `+(…)`, `(a|b)` and the like,
 * which a shell option turns into patterns) read as the widest pattern it can be: `*`.
 */
function widenGroups(command: string): string {
  // Quotes do not stop a group from being a pattern, and a group may hold another: read it without them, until nothing changes.
  let text = unquoted(command);
  for (let pass = 0; pass < 16; pass++) {
    spend(text.length);
    const next = text
      .replace(/[?*+@!]\([^()]*\)/g, '*')
      // A plain group attached to a word; one with an operator before it is taken whole by the form above. An escaped `\(` is no group.
      // A group right after another's opening is nested in it, so it is widened too, and the outer one on the next pass.
      .replace(/(?<=[^\s$<>=;&|`?*+@!\\])\([^()]*\)/g, '*')
      .replace(/(?<![?*+@!\\])\([^()\s|\u0002]*[|\u0002][^()\s]*\)(?=[^\s;&|)])/g, '*')
      // zsh's number range, attached to a word.
      .replace(/(?<=[^\s<>])<\d*-\d*>/g, '*');
    if (next === text) return text;
    text = next;
  }
  // Groups nested deeper than the passes reach are read as any text.
  return text.replace(/(?<!\\)[()]/g, '*');
}

/**
 * A command with its quotes taken off and what each quote held kept as one word: its spaces and
 * the operators in it become marks that split nothing, so a quoted script stays one word.
 */
function unquoted(command: string): string {
  const MARK: Record<string, string> = { '|': '\u0002', '<': '\u0003', '>': '\u0004', ';': '\u0005', '&': '\u0005' };
  let out = '';
  let quote: string | null = null;
  for (let i = 0; i < command.length; i++) {
    const c = command[i];
    if (quote === null) {
      if (c === '\\' && i + 1 < command.length) {
        out += c + command[++i];
      } else if (c === "'" || c === '"') quote = c;
      else out += c;
    } else if (c === quote) quote = null;
    else if (quote === '"' && c === '\\' && '$`"\\\n'.includes(command[i + 1] ?? '')) out += c + command[++i];
    // A backslash a quote keeps literal stays literal once the quote is gone.
    else if (c === '\\') out += '\\\\';
    else out += /\s/.test(c) ? '\u0001' : (MARK[c] ?? c);
  }
  return out;
}

/**
 * Whether text left unread could reach a hook file or run an owner step, were it read: a pattern,
 * an escape, a part of any hook file's path (from the adapters' own lists), the project folder's
 * name, or an owner command.
 */
function unreadRisk(text: string): boolean {
  if (/[*?[\\]|\$'|owner-step|approve|accept|verdict|override|hookspath|no-verify/i.test(text)) return true;
  const lower = text.toLowerCase();
  const parts = [...configFiles(), ...hookConfigDirs(), MOVE.from, MOVE.to].flatMap((path) => path.toLowerCase().split('/'));
  return parts.some((part) => part !== '' && lower.includes(part));
}

function checkCommandIn(command: string, opts: RuleOptions, depth: number): string | null {
  // The widest reading of the command's glob groups is for the hook files only: it is no reading of its other words.
  const widened = widenGroups(command);
  if (widened !== command) {
    const wideElsewhere = opts.elsewhere === true || mayWorkElsewhere(widened);
    spend(widened.length);
    for (const words of simpleCommands(widened)) {
      spend(words.length);
      const wide = checkHookCommand(words, wideElsewhere, opts.root);
      if (wide !== null) return wide;
    }
  }
  const elsewhere = opts.elsewhere === true || mayWorkElsewhere(command);
  spend(command.length);
  for (const words of simpleCommands(command)) {
    spend(words.length);
    // `bash -c "<script>"`, `eval`, `$(…)` in double quotes and the like: look inside the text too.
    const program = commandWords(words);
    const texts = textsRun(words, program);
    // Commands nested deeper than the hook reads: when what is left unread could reach a hook file or run an owner
    // step, the hook refuses; it never lets such text through unread.
    if (depth >= 3) {
      if (texts.some(unreadRisk)) throw new Overrun();
    } else {
      for (const text of texts) {
        const inner = checkCommand(text, { ...opts, elsewhere }, depth + 1);
        if (inner) return inner;
      }
    }
    if (createsOwnerStepLabel(words)) {
      return (
        `Refused by Rule 1 in ${rulesOf(opts)}: never create the label "owner-step". It tells CI that a pull request ` +
        "holds the owner's own decision, and only an owner step run by the owner at a terminal creates it when the " +
        `repository lacks it. ${STOP} ` +
        ownerNext('the owner step run at a terminal creates the label')
      );
    }
    if (addsOwnerStepLabel(words)) {
      return (
        `Refused by Rule 1 in ${rulesOf(opts)}: never add the label "owner-step". It tells CI that a pull request ` +
        "holds the owner's own decision, and only an owner step run by the owner at a terminal adds it. " +
        `${STOP} ` +
        ownerNext('the owner step run at a terminal adds the label')
      );
    }
    const call = cliCall(words);
    if (call) {
      const refusal = ownerOnly(call.command, call.args, rulesOf(opts));
      if (refusal) return refusal;
      continue;
    }
    const hooks = checkHookCommand(words, elsewhere, opts.root);
    if (hooks) return hooks;
    const config = writesTo(words, namesProjectConfig);
    if (config) return CHOICE_REFUSAL(`${config}, and it cannot be told whether that drops a harness from the choice`, true);
  }
  return null;
}

const CHOICE_REFUSAL = (what: string, shell = false) =>
  `Refused: ${what}. ${PROJECT_FOLDER}/config.yaml names the harnesses whose agents the hooks check (harnesses), and ` +
  'agents never take one out of that choice: an agent of a harness that is not chosen is checked only by the pre-push ' +
  `hook and the CI guard. ${STOP} ` +
  (shell
    ? agentNext(`make the change to ${PROJECT_FOLDER}/config.yaml as a file edit, which the hook judges by its text`)
    : ownerNext(`the owner takes a harness out of harnesses in ${PROJECT_FOLDER}/config.yaml`));

/** The harnesses config.yaml text chooses (the default when it names none), or null when the text does not parse. */
function choiceOf(text: string | null): string[] | null {
  if (text === null) return resolvedNames({});
  try {
    const doc = YAML.parseDocument(text);
    if (doc.errors.length > 0) return null;
    const data = YAML.isMap(doc.contents) ? (doc.toJS() as Record<string, unknown>) : {};
    return resolvedNames(data);
  } catch {
    return null;
  }
}

/** The refusal for an edit of config.yaml that would drop a chosen harness, or that cannot be read. */
function checkChoice(root: string, path: string, after: string | null | undefined): string | null {
  if (after === undefined) return CHOICE_REFUSAL(`it cannot be told what this edit leaves in ${path}`);
  const abs = join(root, path);
  const before = choiceOf(existsSync(abs) ? readFileSync(abs, 'utf8') : null) ?? resolvedNames({});
  const next = choiceOf(after);
  if (next === null) return CHOICE_REFUSAL(`this edit leaves ${path} as YAML that does not parse, so the harnesses it chooses cannot be read`);
  const dropped = before.filter((name) => !next.includes(name));
  return dropped.length === 0
    ? null
    : CHOICE_REFUSAL(`this edit of ${path} takes ${dropped.map((name) => `"${name}"`).join(', ')} out of the harnesses chosen`);
}

/**
 * True when change.yaml text lists an approval. With the `yaml` package this reads
 * `approvals` as src/change/load.ts does: any entry counts. Without it (`null`), or
 * when the text does not parse, it fails closed: any `approvals` key, quoted or not,
 * counts unless its value is `[]`.
 */
export function approved(text: string, yaml: Yaml | null = YAML): boolean {
  if (yaml) {
    try {
      const doc = yaml.parseDocument(text);
      if (doc.errors.length === 0) {
        const data = (yaml.isMap(doc.contents) ? doc.toJS() : {}) as Record<string, unknown>;
        return Array.isArray(data.approvals) ? data.approvals.length > 0 : false;
      }
    } catch {}
  }
  const keys = [...text.matchAll(/(?:^|[{,\s])(["']?)approvals\1[ \t]*:([^\n]*)/g)];
  return keys.some((m) => m[2].replace(/\s#.*$/, '').trim() !== '[]');
}

/**
 * Whether the agent may correct the intents of a change: another archive gave
 * an item its latest approval was bound to another canonical text. Only what was approved
 * decides that, never the files as they are, so an edit cannot make it true. A change the
 * person sent back with `revise-intent` was closed by that answer. Anything that cannot
 * be read answers no, a change of the earlier workflow included.
 */
function movedItem(root: string, id: string): boolean {
  try {
    const change = loadChange(root, id);
    const approval = change.approvals
      .filter((a) => a.step === 'intent')
      .reduce<(typeof change.approvals)[number] | undefined>((best, a) => (!best || a.seq > best.seq ? a : best), undefined);
    if (!approval) return false;
    if (change.decisions.some((d) => answerOf(d.decision) === 'revise-intent' && d.seq >= approval.seq)) return false;
    return (movedUnderApproval(change, approval) ?? []).length > 0;
  } catch {
    return false;
  }
}

/** The approved-file pattern of a change that has an approval, or null when it has none. */
export function protectedFiles(root: string, id: string): RegExp | null {
  const path = join(root, folderOnDisk(root), 'changes', id, 'change.yaml');
  if (!existsSync(path)) return null;
  const text = readFileSync(path, 'utf8');
  if (!approved(text)) return null;
  // The context files a change supplies stay approved when a moved item opens its intents.
  return movedItem(root, id) ? /^(change\.yaml|contexts\/.+)$/ : /^(change\.yaml|intents\/.+|contexts\/.+)$/;
}

/** The path relative to a project folder, with forward slashes, or null when outside it. */
function projectPath(root: string, abs: string): string | null {
  const inside = (rel: string) => (rel && !rel.startsWith('..') && !isAbsolute(rel) ? rel.split(sep).join('/') : null);
  const exact = inside(relative(root, abs));
  if (exact !== null || !caseBlind(root)) return exact;
  // On a file system that ignores case, the project folder in another case is the project folder.
  const lowered = inside(relative(root.toLowerCase(), abs.toLowerCase()));
  return lowered === null ? null : inside(relative(root, join(root, abs.slice(abs.length - lowered.length))));
}

/**
 * Where an edit really lands: symlinks resolved, through the nearest existing ancestor
 * for a new file. On a file system that ignores case, the ancestor is read in the case
 * it has on disk.
 */
function destination(abs: string, blind = false): string {
  let dir = abs;
  const rest: string[] = [];
  for (;;) {
    try {
      return join(blind ? realpathSync.native(dir) : realpathSync(dir), ...rest);
    } catch {}
    const parent = dirname(dir);
    if (parent === dir) return abs;
    rest.unshift(basename(dir));
    dir = parent;
  }
}

function checkProjectPath(root: string, shown: string, rules: string): string | null {
  const path = asProjectPath(shown);
  const rule4 = (what: string, by: string, next: string) =>
    `Refused by Rule 4 in ${rules}: ${shown} is ${what} and is never edited by hand; ${by}. ${STOP} ${next}`;
  const archiveWrites = agentNext('leave it as it is: ivk archive writes it when a verified change is archived');
  const lower = path.toLowerCase();
  if (lower === `${PROJECT_FOLDER}/ledger.jsonl`) return rule4('the ledger', 'only "ivk archive" appends to it', archiveWrites);
  if (lower.startsWith(`${PROJECT_FOLDER}/intents/`)) return rule4('a canonical intent', 'only "ivk archive" writes it', archiveWrites);
  // A context (`contexts`): its context file and the canonical capabilities in it.
  if (lower.startsWith(`${PROJECT_FOLDER}/contexts/`)) return rule4('a canonical file of a context', 'only "ivk archive" writes it', archiveWrites);
  if (lower.startsWith(`${PROJECT_FOLDER}/decisions/`)) return rule4('a decision record', 'only "ivk archive" writes it', archiveWrites);
  // The project rule set (inherited-rules); a context's is under ivk/contexts/ above.
  if (lower.startsWith(`${PROJECT_FOLDER}/rules/`)) return rule4('a rule set', 'only "ivk archive" writes it', archiveWrites);
  if (lower.startsWith(`${CHANGES}/archive/`)) return rule4('in the archive', 'only "ivk archive" writes it', archiveWrites);
  // The project README (project-readme): written from the canonical files, never by hand.
  if (lower === README_PATH.toLowerCase()) {
    return rule4(
      'the project overview',
      'only "ivk init" and "ivk archive" write it, from the canonical files',
      agentNext('leave it as it is: ivk archive rewrites it, and ivk init rewrites a stale one'),
    );
  }

  // Only a path in the project folder names a change: `src/changes/x/loop.yaml` is no loop record.
  const m = path.startsWith(`${PROJECT_FOLDER}/`) ? path.slice(PROJECT_FOLDER.length + 1).match(/^changes\/([^/]+)\/(.+)$/i) : null;
  if (m && m[2].toLowerCase() === 'loop.yaml') {
    return rule4(
      'the record of a loop',
      'only "ivk loop" and "ivk block" write it',
      agentNext(`run ivk loop ${m[1]}, or ivk block ${m[1]} --reason "<text>"`),
    );
  }
  if (m && protectedFiles(root, m[1])?.test(m[2].toLowerCase())) {
    return (
      `Refused by Rule 2 in ${rules}: ${shown} is an approved file of the open change "${m[1]}", which has ` +
      `an approval. Any edit closes its gates. ${STOP} ` +
      `${agentNext('write the proposed file outside the change, then stop')} ` +
      ownerNext(`ivk override ${m[1]} ${m[2]} --from <path>`)
    );
  }
  return null;
}

/** Where a file the hooks live in is: a project path, the pre-push hook, or null when it wires no hook. */
function hookTarget(root: string, file: string): { path: string | 'pre-push'; shown: string } | null {
  const abs = isAbsolute(file) ? file : resolve(root, file);
  const blind = caseBlind(root);
  let realRoot = root;
  try {
    realRoot = blind ? realpathSync.native(root) : realpathSync(root);
  } catch {}
  const real = destination(abs, blind);
  const config = hookConfigFiles();
  for (const path of [projectPath(root, abs), projectPath(realRoot, abs), projectPath(realRoot, real)]) {
    const known = path === null ? undefined : config.find((file) => file.toLowerCase() === path.toLowerCase());
    if (known !== undefined) return { path: known, shown: path! };
  }
  for (const path of [projectPath(root, abs), projectPath(realRoot, abs), projectPath(realRoot, real)]) {
    if (path !== null && ownedHookFile(path)) return { path, shown: path };
  }
  const prePush = prePushPath(root);
  const same = (a: string, b: string) => (blind ? a.toLowerCase() === b.toLowerCase() : a === b);
  if (prePush !== null && (same(abs, prePush) || same(real, destination(prePush, blind)))) return { path: 'pre-push', shown: 'the git pre-push hook' };
  return null;
}

/** Whether a file wires one of the hooks: an adapter asks before working out what an edit leaves in it. */
export function isHookConfig(root: string, file: string): boolean {
  return hookTarget(root, file) !== null;
}

/** The project paths an edit of this file lands on: as given and at its real destination. */
function landsOn(root: string, file: string): Set<string> {
  const abs = isAbsolute(file) ? file : resolve(root, file);
  const blind = caseBlind(root);
  let realRoot = root;
  try {
    realRoot = blind ? realpathSync.native(root) : realpathSync(root);
  } catch {}
  const real = destination(abs, blind);
  return new Set(
    [projectPath(root, abs), projectPath(realRoot, abs), projectPath(realRoot, real)].filter((p): p is string => p !== null),
  );
}

const PROJECT_CONFIG = new RegExp(`^(?:${MOVE.from}|${MOVE.to})/config\\.yaml$`, 'i');
const CHANGE_YAML = new RegExp(`^(?:${MOVE.from}|${MOVE.to})/changes/(?!archive/)[^/]+/change\\.yaml$`, 'i');

/**
 * Whether the rules judge an edit of this file by the text it leaves: a file that wires
 * a hook, or an open change's change.yaml. An adapter works that text out for these.
 */
export function needsText(root: string, file: string): boolean {
  return isHookConfig(root, file) || [...landsOn(root, file)].some((p) => CHANGE_YAML.test(p) || PROJECT_CONFIG.test(p));
}

/**
 * The approvals and reviews of change.yaml text, as comparable text. Text that does not
 * parse is read by its keys: every `approvals` or `reviews` key with what follows it on
 * its line and the lines indented below it, so a hand-written entry is still seen.
 */
function records(text: string): string {
  try {
    const doc = YAML.parseDocument(text);
    if (doc.errors.length === 0) {
      const data = (YAML.isMap(doc.contents) ? doc.toJS() : {}) as Record<string, unknown>;
      const list = (value: unknown) => (value == null || (Array.isArray(value) && value.length === 0) ? [] : value);
      return JSON.stringify([list(data.approvals), list(data.reviews)]);
    }
  } catch {}
  const keys = [...text.matchAll(/(?:^|[{,\s])(["']?)(approvals|reviews)\1[ \t]*:([^\n]*(?:\n[ \t]+[^\n]*)*)/g)];
  const kept = keys.map((m) => `${m[2]}:${m[3].replace(/\s+/g, ' ').trim()}`).filter((k) => !/^\w+:\[\]$/.test(k.replace(/ /g, '')));
  return kept.length === 0 ? JSON.stringify([[], []]) : `unparsed: ${kept.join(' | ')}`;
}

function checkRecords(root: string, path: string, after: string | null | undefined, rules: string): string | null {
  if (after === null) return null;
  const refusal =
    `Refused by Rule 1 in ${rules}: never write approvals or reviews into a change.yaml by hand` +
    (after === undefined ? `, and it cannot be told what this edit leaves in ${path}` : ` (${path})`) +
    '. Only the repository owner records an approval or an acceptance, with "ivk approve" ' +
    `or "ivk accept". ${STOP} Name the command the owner needs to run.`;
  if (after === undefined) return refusal;
  const abs = join(root, path);
  const before = existsSync(abs) ? readFileSync(abs, 'utf8') : '';
  return records(before) === records(after) ? null : refusal;
}

function checkHookWrite(root: string, target: { path: string; shown: string }, after: string | null | undefined): string | null {
  if (after === undefined) return HOOKS_REFUSAL(`it cannot be told what this edit leaves in ${target.shown}`);
  // One guard workflow: writing it under one name while the other name is there would leave two.
  const workflows = [WORKFLOW, EARLIER_WORKFLOW];
  const other = workflows.find((path) => path !== target.path && workflows.includes(target.path) && existsSync(join(root, path)));
  if (after !== null && other !== undefined) return HOOKS_REFUSAL(`this edit writes ${target.shown} beside ${other}, and there is one guard workflow`);
  const before = readHookFiles(root);
  const next: HookFiles =
    target.path === 'pre-push' ? { ...before, prePush: after } : { ...before, files: { ...before.files, [target.path]: after } };
  const found = weakened(before, next);
  if (found.length === 0) {
    const added = adapters().flatMap((adapter) => adapter.widens?.(before.files, next.files) ?? []);
    return added.length === 0 ? null : WIDENS_REFUSAL(target.shown, added);
  }
  const notes = [...new Set(found.flatMap((h) => (h.note === undefined ? [] : [h.note])))];
  const why = `this edit of ${target.shown} would remove, change or turn off ${found.map((h) => h.id).join(', ')}`;
  return HOOKS_REFUSAL(notes.length === 0 ? why : `${why} (${notes.join(' ')})`);
}

/**
 * The refusal for writing a file, or null to let it through. `after` is the text the
 * file would be left with: null when it is removed, undefined when it cannot be told.
 * Paths are checked as given and at their real destination (symlinks resolved).
 */
export function checkWrite(root: string, file: string, after?: string | null, opts: RuleOptions = {}): string | null {
  const paths = landsOn(root, file);
  for (const path of paths) {
    const refusal = checkProjectPath(root, path, rulesOf(opts));
    if (refusal) return refusal;
  }
  for (const path of paths) {
    if (!CHANGE_YAML.test(path)) continue;
    const refusal = checkRecords(root, path, after, rulesOf(opts));
    if (refusal) return refusal;
  }
  for (const path of paths) {
    if (!PROJECT_CONFIG.test(path)) continue;
    const refusal = checkChoice(root, path, after) ?? checkIntentRule(root, path, after) ?? checkPolicy(root, path, after);
    if (refusal) return refusal;
  }
  const target = hookTarget(root, file);
  return target === null ? null : checkHookWrite(root, target, after);
}
