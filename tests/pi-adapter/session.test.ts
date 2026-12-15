import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { REPO } from '../helpers/build.js';
import { section } from '../helpers/docs.js';

/** The record, in the open change or, once it is archived, in the archive. */
function recordPath(): string {
  const open = join(REPO, 'ivk/changes/pi-adapter/pi-session.md');
  if (existsSync(open)) return open;
  const archived = readdirSync(join(REPO, 'ivk/changes/archive')).find((name) => /^\d{4}-\d{2}-\d{2}-pi-adapter$/.test(name));
  return join(REPO, 'ivk/changes/archive', archived ?? 'pi-adapter', 'pi-session.md');
}

test('the session record shows the four steps and the version', () => {
  const record = readFileSync(recordPath(), 'utf8');
  expect(record).toMatch(/pi[^\n]*\b\d+\.\d+\.\d+/i);
  const parts: Array<[string, RegExp]> = [
    ['A refused command', /Refused/],
    ['A refused edit', /Refused/],
    ['An allowed edit', /allowed|ran|passed/i],
    ['A finish kept going', /continue/],
  ];
  for (const [heading, answer] of parts) {
    const text = section(record, `## ${heading}`);
    expect(text, heading).not.toBe('');
    // The answer, quoted as the agent saw it.
    expect(text, heading).toMatch(/```[\s\S]+```/);
    expect(text, heading).toMatch(answer);
  }
});
