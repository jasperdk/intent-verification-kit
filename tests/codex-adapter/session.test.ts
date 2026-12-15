import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { REPO } from '../helpers/build.js';
import { section } from '../helpers/docs.js';

test('the session record shows the four calls and the version', () => {
  const record = readFileSync(join(REPO, 'ivk/changes/codex-adapter/codex-session.md'), 'utf8');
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
