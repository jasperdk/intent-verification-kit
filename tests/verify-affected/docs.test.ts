import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { REPO } from '../helpers/build.js';

const read = (path: string) => readFileSync(join(REPO, path), 'utf8').replace(/\s+/g, ' ');
const PAGES = ['CLAUDE.md', 'docs/development.md', 'README.md', 'docs/commands/verify.md'];

/** The section of a page that starts at the heading holding `title`, up to the next heading of its level or higher. */
function section(path: string, title: string): string {
  const text = readFileSync(join(REPO, path), 'utf8');
  const lines = text.split('\n');
  const start = lines.findIndex((l) => /^#+ /.test(l) && l.includes(title));
  if (start < 0) return '';
  const level = lines[start]!.match(/^#+/)![0].length;
  const end = lines.findIndex((l, i) => i > start && /^#+ /.test(l) && l.match(/^#+/)![0].length <= level);
  return lines.slice(start, end < 0 ? undefined : end).join('\n');
}

test('the done condition names the affected run', () => {
  for (const page of PAGES) {
    const text = read(page);
    expect(text.includes('ivk.js verify --affected'), `${page} names the affected run`).toBe(true);
    expect(/full suite and the full `?(ivk )?verify`? are CI's/.test(text), `${page} says the full runs are CI's`).toBe(true);
    expect(/pull request lists what (its|the) local run left out/.test(text), `${page} says the pull request lists what was left out`).toBe(true);
  }
  // The done condition of this repository no longer asks for the full local run.
  expect(read('CLAUDE.md').includes('Before saying a task is done: `npm run build`, `npm test`,'), 'the old done condition is gone').toBe(false);
});

test('the option and the key are documented', () => {
  const verify = read('docs/commands/verify.md');
  expect(verify).toContain('--affected');
  expect(verify).toContain('--since <ref>');
  expect(verify).toMatch(/selected checks passed; <n> not run/);
  const formats = read('docs/file-formats.md');
  expect(formats).toContain('verify.affected');
  expect(formats).toMatch(/`paths`.*`tests`/);
});

test('the page states the selection and the full run of CI', () => {
  const part = section('docs/development.md', 'The affected run');
  expect(part).not.toBe('');
  for (const kind of ['documentation-only', 'test-only', '`src/`']) {
    const row = part.split('\n').find((l) => l.startsWith('|') && l.includes(kind));
    expect(row, kind).toBeDefined();
    // The checks and the test files the affected run selects, and the full run's time in CI.
    expect(row!, kind).toMatch(/\| \d+ of \d+ \| \d+ \| \d+ of \d+ \|/);
    expect(row!.match(/\d+ min \d+ s/g)?.length ?? 0, kind).toBeGreaterThanOrEqual(1);
  }
  // The full run's time comes from CI's record, its runs named.
  expect(part).toMatch(/\[run \d+\]\(https:\/\/github\.com\/jasperdk\/intent-verification-kit\/actions\/runs\/\d+\)/);
  // The affected run's own time is not claimed: the page says it was not measured, and why.
  expect(part).toMatch(/not measured/);
  expect(part).toMatch(/one `vitest` process per check/);
  expect(part).toMatch(/no saving is shown for a `src\/` change/);
});
