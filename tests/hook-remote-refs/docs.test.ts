// hook-remote-refs: the pages that list what the hook refuses name the refused edits of the
// default branch's local view, the way to update it, what the hook does not see, and that the
// guard binds.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { REPO } from '../helpers/build.js';

const read = (path: string) => readFileSync(join(REPO, path), 'utf8');

/** The paragraph (blank-line separated) of a page that speaks of the default branch's local view. */
function paragraph(path: string): string {
  const found = read(path)
    .split(/\n\s*\n/)
    .filter((p) => /local view of the default branch/i.test(p));
  expect(found.length, `${path} has a paragraph on the local view of the default branch`).toBeGreaterThan(0);
  return found.join('\n\n');
}

test('the documentation names the refused ref edits and what the hook does not see', () => {
  for (const path of ['docs/hooks.md', 'docs/commands/hook.md', 'README.md', 'CLAUDE.md']) {
    const text = paragraph(path);
    for (const form of ['git remote set-head', 'git update-ref', 'git symbolic-ref', 'origin/', 'git fetch origin']) {
      expect(text, `${path} names ${form}`).toContain(form);
    }
    expect(text, `${path} names a branch or tag that shadows the view`).toMatch(/branch or tag/);
  }
  for (const path of ['docs/hooks.md', 'README.md']) {
    const text = paragraph(path);
    expect(text, `${path}: a refspec from another source`).toMatch(/refspec/);
    expect(text, `${path}: a change of the origin remote`).toMatch(/`origin` remote/);
    expect(text, `${path}: a file under .git/`).toContain('.git/');
    expect(text, `${path}: a program`).toMatch(/program/);
    expect(text, `${path}: the guard binds`).toMatch(/guard[^.]*base branch[^.]*binds|guard[^.]*binds/);
  }
});
