import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { findProjectRoot } from '../../src/project.js';
import { README_PATH, renderReadme } from '../../src/readme/render.js';

/**
 * Write the project README the tool writes for the project's canonical files as they are
 * (`project-readme`), so that a test about other files sees no README warning and no README
 * line. The README's own behaviour is tested in `tests/project-readme/`. Nothing when `cwd`
 * is in no project. Kept out of `project.ts`, which the checks of other changes load on code
 * without this module when they are replayed.
 */
export function withCurrentReadme(cwd: string): string {
  const root = findProjectRoot(cwd);
  if (root !== null) writeFileSync(join(root, README_PATH), renderReadme(root));
  return cwd;
}
