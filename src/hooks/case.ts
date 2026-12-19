import { statSync } from 'node:fs';

/**
 * Whether the file system at a folder ignores letter case, as
 * macOS and Windows do by default. It compares the folder with the same path in the
 * other case: the same file there means case is ignored. A path with no letter, or a
 * probe that fails, reads as case-aware, so the rules then compare paths exactly as
 * they always did. The answer is kept per folder.
 */
const known = new Map<string, boolean>();

export function caseBlind(dir: string): boolean {
  const kept = known.get(dir);
  if (kept !== undefined) return kept;
  const flipped = [...dir].map((c) => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())).join('');
  let blind = false;
  if (flipped !== dir) {
    try {
      const a = statSync(dir);
      const b = statSync(flipped);
      blind = a.ino === b.ino && a.dev === b.dev;
    } catch {
      blind = false;
    }
  }
  known.set(dir, blind);
  return blind;
}
