// untrusted-pull-requests, "Weaker defaults are visible": lowering the default risk or ending a
// replay requirement is a finding the owner's label covers.
import { cpSync, mkdtempSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { guard } from '../../src/guard/guard.js';
import { project, write } from '../helpers/project.js';

const REPLAY = 'verify:\n  test_paths: ["tests/**"]\n  replay_required: true\n';

/** The guard on a base with `before` as its config and a head with `after`. */
function judged(before: string, after: string, allowOwnerStep = false) {
  const base = project({}, before);
  const head = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-head-')));
  cpSync(base, head, { recursive: true });
  write(head, { 'ivk/config.yaml': after });
  return guard({ base, head, allowOwnerStep });
}

test('a weaker default is a finding the label covers', () => {
  const base = `version: 1\ndefault_risk: high\n${REPLAY}`;
  const cases: Array<[string, string, RegExp]> = [
    ['one class lower', `version: 1\ndefault_risk: standard\n${REPLAY}`, /default_risk.*high.*standard/],
    ['taken out', `version: 1\n${REPLAY}`, /default_risk.*high.*standard/],
    ['replays off', `version: 1\ndefault_risk: high\n${REPLAY.replace('true', 'false')}`, /replay/],
    ['test paths gone', 'version: 1\ndefault_risk: high\nverify:\n  replay_required: true\n', /replay/],
  ];
  for (const [name, after, said] of cases) {
    const without = judged(base, after);
    expect(without.violations, name).toHaveLength(1);
    expect(without.violations[0], name).toMatch(said);
    const withLabel = judged(base, after, true);
    expect(withLabel.violations, name).toEqual([]);
    expect(withLabel.notices, name).toEqual(without.violations);
  }
});

test('a stronger or equal default is no finding', () => {
  for (const [before, after] of [
    ['version: 1\ndefault_risk: standard\n', 'version: 1\ndefault_risk: high\n'],
    ['version: 1\ndefault_risk: high\n', 'version: 1\ndefault_risk: "high"\n'],
    ['version: 1\n', `version: 1\n${REPLAY}`],
  ]) {
    expect(judged(before, after).violations).toEqual([]);
  }
});
