// opencode-adapter: the record of the one live opencode session (outcome "Tried once against
// opencode itself").
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { REPO } from '../helpers/build.js';
import { section } from '../helpers/docs.js';

const RECORD = join(REPO, 'ivk/changes/opencode-adapter/opencode-session.md');

test('the session record shows the calls and the version', () => {
  expect(existsSync(RECORD), 'ivk/changes/opencode-adapter/opencode-session.md').toBe(true);
  const text = readFileSync(RECORD, 'utf8');
  const version = /opencode (?:version )?v?(\d+)\.(\d+)\.(\d+)/i.exec(text);
  expect(version, 'an opencode version').not.toBeNull();
  expect(Number(version![1])).toBeGreaterThanOrEqual(2);
  for (const heading of [
    'A refused command',
    'A refused edit',
    'An allowed edit',
    'The plugin cannot reach ivk',
    'The plugin fails to load',
  ]) {
    const body = section(text, `## ${heading}`);
    expect(body, heading).not.toBe('');
    // What the agent was told, quoted.
    expect(body, heading).toMatch(/^> |```/m);
  }
});
