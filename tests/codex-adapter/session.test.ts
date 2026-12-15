import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { REPO } from '../helpers/build.js';
import { section } from '../helpers/docs.js';

/** The record, in the open change or, once it is archived, in the archive. */
function recordPath(): string {
  const open = join(REPO, 'ivk/changes/codex-adapter/codex-session.md');
  if (existsSync(open)) return open;
  const archived = readdirSync(join(REPO, 'ivk/changes/archive')).find((name) => /^\d{4}-\d{2}-\d{2}-codex-adapter$/.test(name));
  return join(REPO, 'ivk/changes/archive', archived ?? 'codex-adapter', 'codex-session.md');
}

test('the session record shows the four calls and the version', () => {
  const record = readFileSync(recordPath(), 'utf8');
  expect(record).toMatch(/codex-cli \d+\.\d+\.\d+/);
  const parts: Array<[string, RegExp]> = [
    ['A refused command', /Refused/],
    ['A refused patch', /Refused/],
    ['An allowed edit', /exit 0|allowed|passed/i],
    ['A stop kept going', /continue/],
  ];
  for (const [heading, answer] of parts) {
    const text = section(record, `## ${heading}`);
    expect(text, heading).not.toBe('');
    // The hook's answer, quoted as it was.
    expect(text, heading).toMatch(/```[\s\S]+```/);
    expect(text, heading).toMatch(answer);
  }
});
