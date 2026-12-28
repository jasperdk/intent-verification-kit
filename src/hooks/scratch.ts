import { tmpdir } from 'node:os';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { isOrHolds, literal, placeOf, placeWord, type Protected, protectedOf, readPlaces, REDIRECT, tempFolder } from './fixture.js';
import { adapters } from './harness.js';
import type { Words } from './shell.js';
import { hookConfigFiles, ownedHookFile, prePushPath, treeHookFiles } from './installed.js';

/**
 * scratch-copies: the one shell write to a hook file the hook lets through. A reviewer checks
 * a fix against the code from before it, and a builder tries a weakened workflow, in a clone
 * in the system temporary folder; its hook files wire nothing of this project. A writer the
 * rules know passes when every place it names is a literal absolute path that neither is nor
 * holds one of the project's hook files, and every place that is a hook file, a hook folder
 * or any folder lies inside the temporary folder the hook's own process reports. Anything the
 * reading cannot place leaves the command refused, as today. An allow-list, read as
 * `fixture.ts` reads a fixture's config.yaml: the rule never has to know where a call runs.
 */

/**
 * The project's hook files, as absolute paths: those in the project folder (each harness's,
 * the guard workflow under either name, the archive job's, and those an adapter owns anywhere
 * in the tree), the pre-push hook git runs for the project wherever its git data sits, and
 * each settings file an adapter finds outside the project from the hook's own environment.
 * The case compares a place with this list last, once every cheaper test has passed (`fits`).
 */
export function projectHookFiles(root: string): string[] {
  const inside = [...hookConfigFiles(), ...treeHookFiles(root)].map((path) => join(root, path));
  // Outside a git repository there is no hook git runs; the place one would take is still the project's.
  const prePush = prePushPath(root) ?? join(root, '.git', 'hooks', 'pre-push');
  const outside = adapters().flatMap((a) => a.machineFiles?.(process.env) ?? []);
  return [...new Set([...inside, prePush, ...outside])];
}

/**
 * A place word of the case: plain path characters only. A shell or PowerShell can read any other
 * character (a redirect sign, a comma, a bracket, a `#`, a `!`) as the start of a second place the
 * rule never sees, so a word with one leaves the command refused, as on the default branch.
 */
const PLAIN = /^[A-Za-z0-9._\/@+:%=-]+$/;
const plainPath = (word: string) => PLAIN.test(word) && literal(word);

/** An assignment that tells git where its work tree or its git data is, or changes how it runs. */
export const GIT_ENV = /^GIT_[A-Za-z0-9_]*=/;

interface Scratch {
  temp: string;
  /** The project folder, and the settings a harness reads for it from outside, found from the environment. */
  files: Protected[];
  /** The project folder, real path resolved. */
  root: string;
  /** The project as given, for the full list of its hook files. */
  given: string;
}

/**
 * What one call is judged against, computed once: the hook judges a call before it runs, so nothing
 * these read changes while it does. `newCall` clears it; a call that never clears it still gets
 * answers as fresh as its own first one.
 */
let call: { temp?: string | null; scratch: Map<string, Scratch | null>; full: Map<string, Protected[] | null> } = { scratch: new Map(), full: new Map() };

/** Start a new call: what an earlier call placed is placed again. */
export function newCall(): void {
  call = { scratch: new Map(), full: new Map() };
}

/**
 * Every hook file of the project (`projectHookFiles`), placed; once per call, and only for a place
 * that passed every cheaper test, so a call that has nothing to do with a scratch copy never asks.
 */
function fullListOf(root: string): Protected[] | null {
  if (!call.full.has(root)) call.full.set(root, protectedOf(projectHookFiles(root)));
  return call.full.get(root)!;
}

function tempOfCall(): string | null {
  if (call.temp === undefined) call.temp = tempFolder();
  return call.temp;
}

function scratchOf(root: string): Scratch | null {
  if (!call.scratch.has(root)) call.scratch.set(root, placeScratch(root));
  return call.scratch.get(root)!;
}

/**
 * What the case is judged against before the full list: the temporary folder, the project folder
 * and the settings outside it; null when one of them cannot be placed.
 */
function placeScratch(root: string): Scratch | null {
  const temp = tempOfCall();
  const at = temp === null ? null : placeOf(root);
  if (temp === null || at === null) return null;
  // Every place inside the project folder is judged by its path (`fits`): by identity only the folder itself, which
  // covers each folder above it, and the settings outside it.
  const outside = adapters().flatMap((a) => a.machineFiles?.(process.env) ?? []);
  const files = protectedOf([root, ...outside]);
  return files === null ? null : { temp, files, root: at.real, given: root };
}

/** Whether a project path names a hook file: a fixed one, git's pre-push hook, or one an adapter owns in any folder. */
function namesHookFile(rel: string): boolean {
  const lower = rel.toLowerCase();
  return [...hookConfigFiles(), '.git/hooks/pre-push'].some((file) => file.toLowerCase() === lower) || ownedHookFile(rel);
}

/**
 * Whether a place may be named by a command of the case: a literal absolute path whose landing
 * can be told, that neither is nor holds one of the project's hook files, and that lies inside
 * the temporary folder when the rule names it as a hook file or hook folder, or when it is a
 * folder, which could hold one. Inside the project folder a folder counts as holding one, and a
 * file with another name for it (a hard link) counts as one whose identity cannot be told.
 */
function fits(word: string, scratch: Scratch, names: (word: string) => boolean): boolean {
  if (!plainPath(word)) return false;
  const place = placeOf(word);
  if (place === null || isOrHolds(place, scratch.files)) return false;
  // The rule's predicate asked of the word and of where it really lands: a doubled slash, or a link, names no other place.
  const named = names(word) || names(place.real);
  const folder = place.rest.length === 0 && place.found.isDirectory();
  if (place.rest.length === 0 && !folder && place.found.nlink > 1) return false;
  // Inside the project folder: a folder, a place the rule names (a hook folder that is not there yet among them),
  // or a path that names a hook file, is the project's; the project path is asked too.
  const inProject = relative(scratch.root, place.real);
  const projectPath = inProject.split(sep).join('/');
  if (inProject !== '' && !inProject.startsWith('..') && !isAbsolute(inProject) && (folder || named || names(projectPath) || namesHookFile(projectPath))) return false;
  if (!place.real.startsWith(scratch.temp + sep) && (named || folder)) return false;
  // Last, the exact comparison with every hook file of the project: its pre-push hook wherever its git data sits,
  // a hook file that is a link to a file elsewhere, and the folders that hold them.
  const all = fullListOf(scratch.given);
  return all !== null && !isOrHolds(place, all);
}

/**
 * Whether a simple command that writes a hook file is the one case that passes (see the top of
 * this file). `names` is the rule's own predicate: whether a word names a hook file or folder.
 */
export function writesScratchHookFile(words: Words, root: string, names: (word: string) => boolean): boolean {
  // The command's own words first, reading nothing on disk: most commands leave the case here.
  const read = readPlaces(words);
  if (read === null || read.before.some((word) => GIT_ENV.test(word)) || strayRedirect(words)) return false;
  // A quoted word with a redirect sign: the shell may still redirect (`>".c"laude/settings.json`), so the reading
  // cannot place it. And a write of a hook file with no place the reading found is one it cannot judge.
  if ((words.quoted ?? []).some((i) => /[<>]/.test(words[i] ?? '')) || read.places.length === 0) return false;
  // Every word the rule names is one of those places: no option value or script hides another.
  const judged = new Set(read.places);
  const hidden = words.some((_, i) => {
    const value = placeWord(words, i, read.program);
    return value !== undefined && value !== null && !judged.has(value) && names(value);
  });
  if (hidden) return false;
  const named = new Map(read.places.map((place) => [place, names(place)]));
  // A place in plain path characters, and one the rule names not inside the project folder as written.
  if (!read.places.every((place) => plainPath(place) && !(named.get(place)! && within(place, root)))) return false;
  // Then the temporary folder: a place the rule names lies inside it, as written.
  const temp = tempOfCall();
  if (temp === null || !read.places.every((place) => !named.get(place)! || lexicallyScratch(place, temp, root))) return false;
  if (!read.places.every((place) => roughlyFits(place, temp, named.get(place)!))) return false;
  const scratch = scratchOf(root);
  return scratch !== null && read.places.every((place) => fits(place, scratch, names));
}

/**
 * Whether a word holds a `<` or `>` that is no redirect the reading recognises: glued to a path,
 * an option or a value, the shell could take it as a redirect the rule never placed.
 */
function strayRedirect(words: string[]): boolean {
  for (let i = 0; i < words.length; i++) {
    const m = REDIRECT.exec(words[i]);
    if (m) {
      if (m[1] === '') i++;
      else if (/[<>]/.test(m[1])) return true;
      continue;
    }
    if (/[<>]/.test(words[i])) return true;
  }
  return false;
}

/**
 * Whether a path, as written, lies inside the temporary folder (as the process reports it, or
 * with links resolved) and outside the project folder as given. Only a first sieve that reads
 * nothing on disk: what passes it is placed and judged by `fits`.
 */
function lexicallyScratch(path: string, temp: string, root: string): boolean {
  return (within(path, temp, false) || within(path, tmpdir(), false)) && !within(path, root);
}

/** Whether a path, as written, lies below a folder, or (with `self`) is that folder. */
function within(path: string, folder: string, self = true): boolean {
  if (folder === '') return false;
  return (self && path === folder) || path.startsWith(folder.endsWith(sep) ? folder : folder + sep);
}

/** What `fits` asks of a place before the project's hook files are known: a literal path that lands, inside the temporary folder where it must. */
function roughlyFits(word: string, temp: string, named: boolean): boolean {
  if (!plainPath(word)) return false;
  const place = placeOf(word);
  if (place === null) return false;
  if (place.real.startsWith(temp + sep)) return true;
  return !named && !(place.rest.length === 0 && place.found.isDirectory());
}

/**
 * The absolute path a refusal may name for a relative word: resolved against the folder the
 * harness says the call starts in, and only when that path would pass as a hook file of a
 * scratch copy. Null for a path the shell expands, one that is the project's, or one whose
 * identity cannot be told. For the message only: the allow decision never asks this.
 */
export function scratchPath(word: string, root: string, startsIn: string): string | null {
  if (word === '' || isAbsolute(word) || /[$`~*?[\]{}]/.test(word) || !isAbsolute(startsIn)) return null;
  const abs = resolve(startsIn, word);
  // By the words alone first: a path in the project folder, or outside the temporary folder, names nothing.
  if (within(abs, root)) return null;
  const temp = tempOfCall();
  if (temp === null || !lexicallyScratch(abs, temp, root) || !roughlyFits(abs, temp, true)) return null;
  const scratch = scratchOf(root);
  // The refusal names a path only for a word the rule names: every place counts as named.
  return scratch !== null && fits(abs, scratch, () => true) ? abs : null;
}
