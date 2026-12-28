import { lstatSync, realpathSync, statSync, type Stats } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, isAbsolute, join, sep } from 'node:path';
import { MOVE } from '../project.js';
import { commandWords, type Words } from './shell.js';

/**
 * fixture-config: the one shell write to a `config.yaml` the hook lets through. A test's
 * fixture repository has settings of its own, written at run time in the system temporary
 * folder. A writer the rules know passes when every place it writes, removes or checks out,
 * every source and link original, and every other word that names a `config.yaml`, is a
 * literal absolute path inside the temporary folder the hook's own process reports (real
 * path resolved), is not the project's `config.yaml` by identity, and holds no folder with
 * it. Anything the reading cannot place (an option it does not know, a wrapper, a pattern,
 * a variable) leaves the command refused, as today. An allow-list: the rule never has to
 * know where a call runs or which folders are projects.
 */

const NAMES_CONFIG = /config\.yaml/i;

/** The system temporary folder of this process, real path resolved; null when it cannot be read. */
export function tempFolder(): string | null {
  try {
    return realpathSync.native(tmpdir());
  } catch {
    return null;
  }
}

/** A path as the shell takes it, literally: absolute, with nothing it expands and no `.` or `..` segment. */
export function literal(word: string): boolean {
  if (!isAbsolute(word) || /[$`~*?[\]{}]/.test(word)) return false;
  return !word.split(/[\\/]/).some((segment) => segment === '.' || segment === '..');
}

export interface Place {
  /** The real path: the nearest existing entry resolved, the rest appended. */
  real: string;
  /** The nearest existing entry, its identity, and the part of the path below it. */
  found: Stats;
  rest: string[];
}

/** Where a literal path really lands, or null when that cannot be told (a dangling link, a file in the way, an error). */
export function placeOf(abs: string): Place | null {
  let at = abs;
  const rest: string[] = [];
  for (;;) {
    let exists = true;
    try {
      lstatSync(at);
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'ENOENT') return null;
      exists = false;
    }
    if (exists) {
      try {
        return { real: join(realpathSync.native(at), ...rest), found: statSync(at), rest };
      } catch {
        return null;
      }
    }
    const parent = dirname(at);
    if (parent === at) return null;
    rest.unshift(basename(at));
    at = parent;
  }
}

const sameEntry = (a: Stats, b: Stats) => a.dev === b.dev && a.ino === b.ino;

/** The identity of each folder above a real path, with the part of the path below it. */
function ancestors(real: string): Array<{ stat: Stats; below: string }> | null {
  const out: Array<{ stat: Stats; below: string }> = [];
  let at = real;
  const below: string[] = [];
  for (;;) {
    const parent = dirname(at);
    if (parent === at) return out;
    below.unshift(basename(at));
    at = parent;
    try {
      out.push({ stat: statSync(at), below: below.join('/').toLowerCase() });
    } catch (e) {
      // A folder that is not there has no identity to share.
      if ((e as NodeJS.ErrnoException).code !== 'ENOENT') return null;
    }
  }
}

/** A file a case must not reach: where it lands, and the identity of each folder above it. */
export interface Protected {
  place: Place;
  above: Array<{ stat: Stats; below: string }>;
}

/** These files as places a case must not reach; null when it cannot be told where one of them is. */
export function protectedOf(files: string[]): Protected[] | null {
  const out: Protected[] = [];
  for (const file of files) {
    const place = placeOf(file);
    if (place === null) return null;
    const above = ancestors(place.real);
    if (above === null) return null;
    out.push({ place, above });
  }
  return out;
}

/** The project's config.yaml under either name of its folder; null when it cannot be told where it is. */
function projectConfigs(root: string): Protected[] | null {
  return protectedOf([MOVE.from, MOVE.to].map((name) => join(root, name, 'config.yaml')));
}

/** Whether a place is one of these files or holds one: by its path, or by identity (a hard link, a folder above it under another path). */
export function isOrHolds(place: Place, files: Protected[]): boolean {
  const lower = place.real.toLowerCase();
  for (const { place: file, above } of files) {
    const own = file.real.toLowerCase();
    if (lower === own || own.startsWith(lower + sep)) return true;
    // By identity: a hard link to the file, or a folder that is one above it under another path.
    if (place.rest.length === 0 && file.rest.length === 0 && sameEntry(place.found, file.found)) return true;
    if (place.rest.length === 0 && above.some((a) => sameEntry(a.stat, place.found))) return true;
    const tail = place.rest.join('/').toLowerCase();
    if (place.rest.length > 0 && above.some((a) => a.below === tail && sameEntry(a.stat, place.found))) return true;
  }
  return false;
}

/** Whether a place is inside the temporary folder and neither is nor holds the project's config.yaml. */
function fits(word: string, temp: string, projects: Protected[]): boolean {
  if (!literal(word)) return false;
  const place = placeOf(word);
  return place !== null && place.real.startsWith(temp + sep) && !isOrHolds(place, projects);
}

/** The places a command writes, removes, checks out, moves or links from; null when it cannot be placed. */
interface Reading {
  places: string[];
  /** Folder destinations: each is joined with the file name of every source. */
  joins?: { folder: string; sources: string[] };
}

/** The operands after options, or null when an option is not one the reading knows. */
function operands(args: string[], flags: RegExp, valued: string[] = []): { operands: string[]; values: string[] } | null {
  const out: string[] = [];
  const values: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--') {
      out.push(...args.slice(i + 1));
      break;
    }
    if (a.startsWith('-') && a !== '-') {
      if (valued.includes(a)) {
        if (i + 1 >= args.length) return null;
        values.push(args[++i]);
      } else if (!flags.test(a)) return null;
      continue;
    }
    out.push(a);
  }
  return { operands: out, values };
}

/** Sources and a destination: the destination counts itself and, when a folder, each source's name inside it. */
function moving(ops: string[]): Reading | null {
  if (ops.length < 2) return null;
  const sources = ops.slice(0, -1);
  const folder = ops.at(-1)!;
  return { places: ops, joins: { folder, sources } };
}

/** A sed script that only substitutes, deletes or prints: no `e` that runs a command, no `w` that writes a file. */
const SED_ITEM =
  /^\s*(?:(?:\d+|\$|\/(?:\\.|[^/\\])*\/)(?:,(?:\d+|\$|\/(?:\\.|[^/\\])*\/))?)?\s*(?:s([^\\\n\s])(?:\\.|(?!\1)[^\\\n])*\1(?:\\.|(?!\1)[^\\\n])*\1[gIip0-9]*|[dp])?\s*$/;

/** The files and the scripts of a sed command line; null when an option is not one the reading knows. */
function sedLine(args: string[]): { files: string[]; scripts: string[] } | null {
  const files: string[] = [];
  const scripts: string[] = [];
  let script = false;
  let first = true;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-e' || a === '--expression') {
      if (i + 1 >= args.length) return null;
      scripts.push(args[++i]);
      script = true;
    } else if (a.startsWith('--expression=')) {
      scripts.push(a.slice('--expression='.length));
      script = true;
    }
    else if (/^-[nErsuz]*i$/.test(a)) {
      // BSD takes the next word as the backup suffix: empty, or one that starts with a dot.
      if (args[i + 1] === '' || /^\.[\w.-]*$/.test(args[i + 1] ?? '')) i++;
    } else if (/^-[nErsuz]*i[\w.-]+$/.test(a) || /^-[nErsuz]+$/.test(a) || /^--in-place(=[\w.-]*)?$/.test(a)) continue;
    else if (a.startsWith('-') && a !== '-') return null;
    else if (!script && first) {
      first = false;
      scripts.push(a);
    } else files.push(a);
  }
  return { files, scripts };
}

function readSed(args: string[]): Reading | null {
  const line = sedLine(args);
  return line && sedSteady(args) !== null ? { places: line.files } : null;
}

function readGit(args: string[]): Reading | null {
  let i = 0;
  while (i < args.length && args[i].startsWith('-')) {
    if (args[i] !== '-C' || i + 1 >= args.length) return null;
    i += 2;
  }
  const sub = args[i];
  const rest = args.slice(i + 1);
  if (sub === 'rm') {
    const r = operands(rest, /^(-[rfq]+|--cached|--force|--quiet)$/);
    return r && { places: r.operands };
  }
  if (sub === 'mv') {
    const r = operands(rest, /^(-[fkvn]+|--force|--verbose)$/);
    return r && moving(r.operands);
  }
  if (sub === 'checkout') {
    const dashes = rest.indexOf('--');
    if (dashes === -1) return null;
    const before = rest.slice(0, dashes);
    if (before.some((a) => a.startsWith('-') && !/^(-[fq]+|--force|--quiet)$/.test(a))) return null;
    if (before.filter((a) => !a.startsWith('-')).length > 1) return null;
    return { places: rest.slice(dashes + 1) };
  }
  if (sub === 'restore') {
    const r = operands(rest, /^(-[SWq]+|--staged|--worktree|--quiet|--source=[^\s]+)$/, ['-s', '--source']);
    return r && { places: r.operands };
  }
  return null;
}

/** What a writer the rules know writes, read from its words; null when the reading cannot place them. */
function readWriter(program: string[]): Reading | null {
  const name = basename(program[0] ?? '');
  const args = program.slice(1);
  const plain = (flags: RegExp, valued: string[] = []) => {
    const r = operands(args, flags, valued);
    return r && r.operands.length > 0 ? { places: r.operands } : null;
  };
  switch (name) {
    case 'rm':
      return plain(/^(-[rRfivdI]+|--force|--recursive|--verbose|--dir)$/);
    case 'unlink':
      return plain(/^$/);
    case 'rmdir':
      return plain(/^-v$/);
    case 'shred':
      return plain(/^-[fuvxz]+$/, ['-n', '-s']);
    case 'tee':
      return plain(/^(-[aip]+|--append|--ignore-interrupts)$/);
    case 'truncate':
      return plain(/^(-[co]+|--size=[^\s]+|--no-create)$/, ['-s']);
    case 'chmod': {
      const r = operands(args, /^-[Rfvh]+$/);
      // The first word is the mode.
      return r && r.operands.length > 1 ? { places: r.operands.slice(1) } : null;
    }
    case 'dd': {
      if (!args.every((a) => /^[a-z]+=/.test(a))) return null;
      return { places: args.filter((a) => a.startsWith('of=')).map((a) => a.slice(3)) };
    }
    case 'mv': {
      const r = operands(args, /^(-[finv]+|--force|--no-clobber|--verbose)$/);
      return r && moving(r.operands);
    }
    case 'cp': {
      const r = operands(args, /^(-[finpv]+|--force|--no-clobber|--verbose)$/);
      return r && moving(r.operands);
    }
    case 'ln': {
      const r = operands(args, /^(-[sfvn]+|--symbolic|--force|--verbose)$/);
      return r && moving(r.operands);
    }
    case 'install': {
      const r = operands(args, /^-[cpvCD]+$/, ['-m', '-o', '-g']);
      return r && moving(r.operands);
    }
    case 'rsync': {
      const r = operands(args, /^(-[vchzt]+|--checksum|--verbose|--times)$/);
      return r && moving(r.operands);
    }
    case 'sed':
    case 'gsed':
      return readSed(args);
    case 'git':
      return readGit(args);
    default:
      return null;
  }
}

/**
 * Programs that cannot make a link, move or copy a path, or run code of their own: on a
 * command line of these, a fixture write is judged against the disk as the line finds it.
 */
const STEADY = ['echo', 'printf', 'cat', 'true', 'false', 'test', '[', 'ls', 'grep', 'head', 'tail', 'wc', 'sort', 'uniq', 'cut', 'tr', 'touch', 'mkdir', 'cd', 'pwd', 'sleep', 'rm', 'rmdir', 'unlink', 'tee', 'truncate', 'chmod', 'shred', 'dd'];
/** Writers the rules know that make a link, or move or copy a path, which a later write on the line could go through. */
const LINKERS = ['ln', 'mv', 'cp', 'install', 'rsync', 'git'];
/** An assignment that changes which program a name runs, or what a shell reads first. */
export const SETS_PATH = /^(PATH|BASH_ENV|ENV|CDPATH|LD_PRELOAD|LD_LIBRARY_PATH|DYLD_[A-Z_]+)=/;

/**
 * What a program of a command line is to the fixture case: steady, a writer that links,
 * moves or copies, or null for one the rule cannot read (an interpreter, an archive, a
 * program named by its path, sed with a script that runs or writes).
 */
export function lineRole(program: string[]): 'steady' | 'linker' | null {
  const name = program[0] ?? '';
  if (name.includes('/') || name.includes('\\')) return null;
  if (LINKERS.includes(name)) return 'linker';
  if (name === 'sed' || name === 'gsed') return sedSteady(program.slice(1));
  return STEADY.includes(name) ? 'steady' : null;
}

function sedSteady(args: string[]): 'steady' | null {
  const line = sedLine(args);
  return line && line.scripts.every((script) => script.split(/[;\n]/).every((item) => SED_ITEM.test(item))) ? 'steady' : null;
}

/** The writers `readWriter` reads, the ones the shell rule knows. */
const KNOWN = ['rm', 'unlink', 'rmdir', 'shred', 'tee', 'truncate', 'chmod', 'dd', 'mv', 'cp', 'ln', 'install', 'rsync', 'sed', 'gsed', 'git'];

export const REDIRECT = /^\d*(?:>>?|>\||&>>?)(.*)$/;
/** An input redirect from a file: not a here-document or here-string, not `<>`, not `<&`. */
const INPUT = /^\d*<(?![<>&])(.*)$/;
/** The null device, as a redirect of the command may name it (fixture-dev-null). */
const NULL_DEVICE = '/dev/null';

/**
 * The simple commands of a line as the shell runs them: a command the reader split at a
 * redirect's `&` (`2>&1`, `>&2`, `&>`) joined again with the one before. Only the fixture
 * case reads a line so; every other rule reads it as the reader gives it.
 */
export function joinRedirects(commands: Words[]): Map<Words, Words> {
  const out = new Map<Words, Words>();
  let last: Words | null = null;
  for (const words of commands) {
    if (words.joins && last !== null && joinable(words)) {
      const dup = words.joins === 'dup';
      const head = dup ? [...last.slice(0, -1), `${last.at(-1)}&${words[0]}`] : [...last, `&${words[0]}`];
      // Where each word of the piece lands in the joined command: with `dup` its first word ends the last one.
      const at = dup ? last.length - 1 : last.length;
      const joined: Words = Object.assign([...head, ...words.slice(1)], {
        heredocs: [...(last.heredocs ?? []), ...(words.heredocs ?? [])],
        substitutions: [...(last.substitutions ?? []), ...(words.substitutions ?? [])],
        quoted: [...(last.quoted ?? []), ...(words.quoted ?? []).map((k) => at + k)],
      });
      for (const [plain, group] of out) if (group === last) out.set(plain, joined);
      out.set(words, joined);
      last = joined;
    } else {
      out.set(words, words);
      last = words;
    }
  }
  return out;
}

/**
 * Whether a piece the reader marked may join the command before it. After `>&` only a
 * descriptor may follow, and after `&>` only its target: where `sh` reads that `&` as a separator, any other word would run as a
 * command of its own, which the line rule must see.
 */
function joinable(piece: Words): boolean {
  if (piece.quoted?.includes(0)) return false;
  // `2>&1`, `>&2`, `2>&-`: a descriptor. Any other word after `>&` is read as the reader splits it.
  if (piece.joins === 'dup') return /^(\d+|-)$/.test(piece[0]);
  return piece.length === 1 ? /^>>?[^>&|]/.test(piece[0]) : piece.length === 2 && /^>>?$/.test(piece[0]) && !piece.quoted?.includes(1);
}

/** What a redirect's target names: null for a descriptor it duplicates or closes, else the file. */
function redirectFile(target: string): string | null {
  if (!target.startsWith('&')) return target;
  const rest = target.slice(1);
  return /^(\d+|-)$/.test(rest) ? null : rest;
}

/** Whether `/dev/null` is the null device: a character device, not a link, not the project's config.yaml. */
function nullDevice(projects: Protected[]): boolean {
  try {
    if (lstatSync(NULL_DEVICE).isSymbolicLink()) return false;
    const stat = statSync(NULL_DEVICE);
    return stat.isCharacterDevice() && !projects.some(({ place }) => place.rest.length === 0 && sameEntry(place.found, stat));
  } catch {
    return false;
  }
}


/**
 * Whether a simple command that writes a `config.yaml` is the one case that passes: a
 * fixture's settings written inside the system temporary folder (see the top of this file).
 */
export function writesFixtureConfig(words: Words, root: string): boolean {
  const temp = tempFolder();
  const projects = temp === null ? null : projectConfigs(root);
  if (temp === null || projects === null) return false;
  let silent: boolean | undefined;
  /** `/dev/null` as a redirect's target is no place when it is the null device (fixture-dev-null). */
  const isNull = (target: string) => target === NULL_DEVICE && (silent ??= nullDevice(projects));
  const read = readPlaces(words, isNull);
  if (read === null) return false;
  if (!read.places.every((place) => fits(place, temp, projects))) return false;
  // Every word that names a config.yaml is one of those places: no script, source or value hides another.
  const named = new Set(read.places);
  return words.every((word, i) => {
    if (!NAMES_CONFIG.test(word)) return true;
    const value = placeWord(words, i, read.program);
    return value !== undefined && value !== null && named.has(value);
  });
}

/** What a simple command names as places, with its program and the words before it. */
export interface PlacesRead {
  /** Each place it writes, removes, checks out, moves or links from, a folder destination also joined with each source's name. */
  places: string[];
  program: string[];
  /** The assignments before the program. */
  before: string[];
}

/**
 * The places a simple command names: the targets of its redirects and, for a writer the rules
 * know, what `readWriter` reads; null when the reading cannot place them (a wrapper before the
 * program, an option it does not know).
 */
export function readPlaces(words: Words, isNull: (target: string) => boolean = () => false): PlacesRead | null {
  const places: string[] = [];
  const rest: string[] = [];
  const quoted = new Set(words.quoted ?? []);
  for (let i = 0; i < words.length; i++) {
    // A quoted or escaped word is never a redirect: the shell passes it to the program.
    if (quoted.has(i)) {
      rest.push(words[i]);
      continue;
    }
    const input = INPUT.exec(words[i]);
    if (input) {
      const target = input[1] !== '' ? input[1] : words[i + 1];
      if (target !== undefined && isNull(target)) {
        if (input[1] === '') i++;
        continue;
      }
    }
    const m = REDIRECT.exec(words[i]);
    if (!m) {
      rest.push(words[i]);
      continue;
    }
    const target = m[1] !== '' ? m[1] : words[++i];
    if (target === undefined) return null;
    const file = redirectFile(target);
    if (file !== null && !isNull(file)) places.push(file);
  }
  const program = commandWords(rest);
  // Only assignments may stand before the program: a wrapper such as xargs adds words the rule cannot see.
  const before = rest.slice(0, rest.length - program.length);
  if (!before.every((w) => /^[A-Za-z_][A-Za-z0-9_]*=/.test(w))) return null;
  // A program that is no writer the rules know writes only through its redirects.
  if (KNOWN.includes(basename(program[0] ?? ''))) {
    const reading = readWriter(program);
    if (reading === null) return null;
    places.push(...reading.places);
    if (reading.joins) {
      const { folder, sources } = reading.joins;
      const asFolder = folder.endsWith('/') || (literal(folder) && isFolder(folder));
      if (asFolder) places.push(...sources.map((source) => join(folder, basename(source))));
    }
  }
  return { places, program, before };
}

/**
 * The path a word of a simple command stands for: a redirect's target (null for a descriptor it
 * duplicates or closes), dd's `of=`, or the word itself. A quoted word is never a redirect.
 */
export function placeWord(words: Words, i: number, program: string[]): string | null | undefined {
  const word = words[i];
  const m = words.quoted?.includes(i) ? null : REDIRECT.exec(word);
  if (m) {
    const target = m[1] !== '' ? m[1] : words[i + 1];
    return target === undefined ? undefined : redirectFile(target);
  }
  return word.startsWith('of=') && basename(program[0] ?? '') === 'dd' ? word.slice(3) : word;
}

function isFolder(path: string): boolean {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}
