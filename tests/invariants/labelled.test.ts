import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

/**
 * The generated tests record approvals and review decisions only through the helpers
 * in `tests/helpers`, which label them as a test reviewer, and only in the temporary
 * folders `project()` makes. This test reads the files of this folder to hold that.
 */

const HERE = fileURLToPath(new URL('.', import.meta.url));
const SELF = fileURLToPath(import.meta.url);

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /\.(ts|mjs)$/.test(entry.name) && path !== SELF ? [path] : [];
  });
}

const FILES = sources(HERE).map((path) => ({ name: relative(HERE, path).split(sep).join('/'), text: readFileSync(path, 'utf8') }));

const using = (pattern: RegExp) => FILES.filter((file) => pattern.test(file.text)).map((file) => file.name);

test('there are files to read', () => {
  expect(FILES.map((file) => file.name)).toContain('support/steps.ts');
});

test('no file records an approval, a decision or a review itself', () => {
  expect(using(/\b(recordIntentApproval|recordDecision|recordApproval|recordReview)\b/)).toEqual([]);
});

test('approvals and decisions come from the labelled helpers', () => {
  for (const file of FILES) {
    if (/\bapproveIntentAs\b/.test(file.text)) expect(file.text, file.name).toMatch(/import \{[^}]*\bapproveIntentAs\b[^}]*\} from '(\.\.\/)+helpers\/cli\.js'/);
    if (/\bdecideAs\b/.test(file.text)) expect(file.text, file.name).toMatch(/import \{[^}]*\bdecideAs\b[^}]*\} from '(\.\.\/)+helpers\/workflow\.js'/);
  }
});

test('no file makes a project folder of its own or names this repository as one', () => {
  expect(using(/\b(mkdtemp|mkdtempSync|tmpdir)\b/)).toEqual([]);
  expect(using(/\b(cwd|root): process\.cwd\(\)/)).toEqual([]);
});

test('every file that runs a workflow step takes its folder from project()', () => {
  const steps = using(/\b(approveIntentAs|decideAs|runVerify|runArchive)\(/);
  expect(steps.length).toBeGreaterThan(0);
  for (const name of steps) {
    const text = FILES.find((file) => file.name === name)!.text;
    expect(text, name).toMatch(/import \{[^}]*\bproject\b[^}]*\} from '(\.\.\/)+helpers\/project\.js'/);
  }
});
