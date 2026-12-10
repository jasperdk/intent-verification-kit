import { cpSync, mkdtempSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { guard } from '../../src/guard/guard.js';
import { project, write } from '../helpers/project.js';

const CONFIG = 'openintend/config.yaml';
const SIX = 'Intent, Domain Context, Outcomes, Constraints, Out of Scope, Ethical Considerations';
const STRONG =
  `version: 1\ndefault_risk: standard\nrisk:\n  high:\n    sections: [${SIX}, Security]\n    acceptance: always\n` +
  '  standard:\n    acceptance: when-unchecked\n';

function baseOf(head: string): string {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'openintend-base-')));
  cpSync(head, base, { recursive: true });
  return base;
}

/** The guard on a pull request that rewrites config.yaml to `after`. */
function pr(before: string, after: string, allowOwnerStep = false) {
  const head = project({}, before);
  const base = baseOf(head);
  write(head, { [CONFIG]: after });
  return guard({ base, head, allowOwnerStep });
}

test('weaker policy: a dropped section and a lower acceptance rule are findings, one per class and field', () => {
  const weaker = STRONG.replace(', Security', '').replace('acceptance: always', 'acceptance: never');
  const { violations, ownerStep } = pr(STRONG, weaker);
  expect(violations).toHaveLength(1);
  expect(violations[0]).toMatch(
    new RegExp(
      `^${CONFIG}: the risk policy is weaker: high: no longer requires "Security"; high: acceptance always -> never\\. ` +
        'The risk policy \\(risk: in config\\.yaml\\) is lowered only by the owner, with the label "owner-step"\\. ',
    ),
  );
  // It says what to do next, as the other findings do.
  expect(violations[0]).toContain('Next (agent): take the change to openintend/config.yaml out of the pull request');
  expect(ownerStep).toEqual(violations);
});

test('weaker policy: removing the risk map is weaker when the map was stronger than today\'s rules', () => {
  const { violations } = pr(STRONG, 'version: 1\ndefault_risk: standard\n');
  expect(violations).toHaveLength(1);
  expect(violations[0]).toContain('high: no longer requires "Security"');
  expect(violations[0]).toContain('high: acceptance always -> when-unchecked');
  expect(violations[0]).toContain('standard: acceptance when-unchecked -> never');
});

test('weaker policy: a stronger policy, or a rewrite with the same effect, is not a finding', () => {
  expect(pr('version: 1\n', STRONG).violations).toEqual([]);
  const rewritten =
    'version: 1\ndefault_risk: standard\nrisk:\n  standard: { acceptance: when-unchecked }\n' +
    `  high:\n    acceptance: always\n    sections: [security, ${SIX.toLowerCase()}]\n`;
  expect(pr(STRONG, rewritten).violations).toEqual([]);
  // Without a risk map on either side nothing is reported.
  expect(pr('version: 1\n', 'version: 1\nproject: x\n').violations).toEqual([]);
});

test('weaker policy: a value the head cannot use counts as today\'s rule for it', () => {
  const broken = STRONG.replace('acceptance: always', 'acceptance: sometimes');
  expect(pr(STRONG, broken).violations[0]).toContain('high: acceptance always -> when-unchecked');
});

test('weaker policy: only the owner label turns the finding into a notice', () => {
  const r = pr(STRONG, 'version: 1\n', true);
  expect(r.violations).toEqual([]);
  expect(r.notices).toHaveLength(1);
  expect(r.notices[0]).toContain('the risk policy is weaker');
});
