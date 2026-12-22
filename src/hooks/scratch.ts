import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { isOrHolds, literal, placeOf, placeWord, type Protected, protectedOf, readPlaces, tempFolder } from './fixture.js';
import { adapters } from './harness.js';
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
 */
export function projectHookFiles(root: string): string[] {
  const inside = [...hookConfigFiles(), ...treeHookFiles(root)].map((path) => join(root, path));
  // Outside a git repository there is no hook git runs; the place one would take is still the project's.
  const prePush = prePushPath(root) ?? join(root, '.git', 'hooks', 'pre-push');
  const outside = adapters().flatMap((a) => a.machineFiles?.(process.env) ?? []);
  return [...new Set([...inside, prePush, ...outside])];
}

/** An assignment that tells git where its work tree or its git data is, or changes how it runs. */
export const GIT_ENV = /^GIT_[A-Za-z0-9_]*=/;

interface Scratch {
  temp: string;
  files: Protected[];
  /** The project folder, real path resolved. */
  root: string;
}

/** What the case is judged against; null when the temporary folder, the project folder or one of its hook files cannot be placed. */
function scratchOf(root: string): Scratch | null {
  const temp = tempFolder();
  const at = temp === null ? null : placeOf(root);
  const files = at === null ? null : protectedOf(projectHookFiles(root));
  return temp === null || at === null || files === null ? null : { temp, files, root: at.real };
}

/**
 * Whether a place may be named by a command of the case: a literal absolute path whose landing
 * can be told, that neither is nor holds one of the project's hook files, and that lies inside
 * the temporary folder when the rule names it as a hook file or hook folder, or when it is a
 * folder, which could hold one.
 */
function fits(word: string, scratch: Scratch, named: boolean): boolean {
  if (!literal(word)) return false;
  const place = placeOf(word);
  if (place === null || isOrHolds(place, scratch.files)) return false;
  // A hook file an adapter owns in any folder of the project, also one that is not there yet.
  const inProject = relative(scratch.root, place.real);
  if (inProject !== '' && !inProject.startsWith('..') && !isAbsolute(inProject) && ownedHookFile(inProject.split(sep).join('/'))) return false;
  if (place.real.startsWith(scratch.temp + sep)) return true;
  const folder = place.rest.length === 0 && place.found.isDirectory();
  return !named && !folder;
}

/**
 * Whether a simple command that writes a hook file is the one case that passes (see the top of
 * this file). `names` is the rule's own predicate: whether a word names a hook file or folder.
 */
export function writesScratchHookFile(words: string[], root: string, names: (word: string) => boolean): boolean {
  // The command's own words first: most commands leave the case here, before the project's hook files are listed.
  const temp = tempFolder();
  const read = readPlaces(words);
  if (temp === null || read === null || read.before.some((word) => GIT_ENV.test(word))) return false;
  // Every word the rule names is one of those places: no option value or script hides another.
  const judged = new Set(read.places);
  const hidden = words.some((_, i) => {
    const value = placeWord(words, i, read.program);
    return value !== undefined && names(value) && !judged.has(value);
  });
  if (hidden || !read.places.every((place) => roughlyFits(place, temp, names(place)))) return false;
  const scratch = scratchOf(root);
  return scratch !== null && read.places.every((place) => fits(place, scratch, names(place)));
}

/** What `fits` asks of a place before the project's hook files are known: a literal path that lands, inside the temporary folder where it must. */
function roughlyFits(word: string, temp: string, named: boolean): boolean {
  if (!literal(word)) return false;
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
  const temp = tempFolder();
  const abs = resolve(startsIn, word);
  if (temp === null || !roughlyFits(abs, temp, true)) return null;
  const scratch = scratchOf(root);
  return scratch !== null && fits(abs, scratch, true) ? abs : null;
}
