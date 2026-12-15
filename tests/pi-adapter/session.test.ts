import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { REPO } from '../helpers/build.js';
import { section } from '../helpers/docs.js';

test('the session record shows the four steps and the version', () => {
  const record = readFileSync(join(REPO, 'ivk/changes/pi-adapter/pi-session.md'), 'utf8');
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
