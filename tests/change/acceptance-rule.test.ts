import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { flowGates, reviewBlocker, reviewNeeded } from '../../src/change/gates.js';
import { changeHashes } from '../../src/change/hashes.js';
import { loadChange } from '../../src/change/load.js';
import { askedNext } from '../../src/commands/approve.js';
import { runArchive } from '../../src/commands/archive.js';
import { runStatus } from '../../src/commands/status.js';
import { runVerify } from '../../src/commands/verify.js';
import { readRuns } from '../../src/verify/record.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, INTENT_OK, project, SPEC_UNCHECKED } from '../helpers/project.js';
import { decideAs, passingRunner } from '../helpers/workflow.js';

const NOW = new Date('2026-12-09T10:00:00.000Z');
const HIGH_INTENT = `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;
const config = (risk: string) => `version: 1\ndefault_risk: standard\n${risk}`;

/** A change at `risk` with an approved intent and a passing verify run on the current files. */
function verified(risk: 'low' | 'standard' | 'high', policy: string, spec?: string) {
  const root = project(
    flow2Files('c1', { risk, intent: risk === 'high' ? HIGH_INTENT : INTENT_OK, ...(spec ? { spec } : {}) }),
    config(policy),
  );
  approveIntentAs(root, 'c1');
  expect(runVerify({ cwd: root, change: 'c1', runner: passingRunner, now: NOW }).exitCode).toBe(0);
  return root;
}

const acceptGate = (root: string) => {
  const change = loadChange(root, 'c1');
  return flowGates(change, changeHashes(change), readRuns(change.dir)).accept;
};
const blocker = (root: string) => {
  const change = loadChange(root, 'c1');
  return reviewBlocker(change, changeHashes(change), readRuns(change.dir))?.reason ?? null;
};
const status = (root: string) => JSON.parse(runStatus({ cwd: root, change: 'c1', json: true }).stdout);
const ledgerLine = (root: string) => {
  const lines = readFileSync(join(root, 'openintend/ledger.jsonl'), 'utf8').trim().split('\n');
  return JSON.parse(lines[lines.length - 1]);
};

test('acceptance always: asked even when every row is checked, at a class that had never', () => {
  const root = verified('standard', 'risk:\n  standard:\n    acceptance: always\n');
  const change = loadChange(root, 'c1');
  expect(reviewNeeded(change)).toBe(true);
  expect(acceptGate(root)).toEqual({ open: false, reason: 'no acceptance' });
  expect(blocker(root)).toBeNull();
  expect(status(root).next).toMatchObject({ command: 'openintend accept c1', who: 'owner' });
  expect(runStatus({ cwd: root, change: 'c1' }).stdout).toContain('asked: the risk policy asks at risk "standard"');
  expect(runArchive({ cwd: root, change: 'c1', now: NOW }).exitCode).toBe(1);

  decideAs(root, 'c1', 'accept', undefined, NOW);
  expect(acceptGate(root)).toMatchObject({ open: true, by: 'test:reviewer' });
  expect(status(root).next).toMatchObject({ command: 'openintend archive c1' });
  expect(runArchive({ cwd: root, change: 'c1', now: NOW }).exitCode).toBe(0);
  expect(ledgerLine(root).review).toMatchObject({ decision: 'accept', revisions: 1 });
});

test('acceptance never: not asked at high even when a row is unchecked', () => {
  const root = verified('high', 'risk:\n  high:\n    acceptance: never\n', SPEC_UNCHECKED);
  expect(reviewNeeded(loadChange(root, 'c1'))).toBe(false);
  expect(acceptGate(root)).toEqual({ open: true, note: 'not asked at this risk' });
  expect(blocker(root)).toBe('c1: no acceptance is asked at risk "high"');
  expect(status(root).next).toMatchObject({ command: 'openintend archive c1' });
  expect(runStatus({ cwd: root, change: 'c1' }).stdout).not.toContain('asked:');
  expect(runArchive({ cwd: root, change: 'c1', now: NOW }).exitCode).toBe(0);
  expect(ledgerLine(root).review).toBeNull();
});

test('acceptance when-unchecked at standard: asked only when a row is unchecked', () => {
  const policy = 'risk:\n  standard:\n    acceptance: when-unchecked\n';
  const unchecked = verified('standard', policy, SPEC_UNCHECKED);
  expect(acceptGate(unchecked)).toEqual({ open: false, reason: 'no acceptance' });
  expect(status(unchecked).next).toMatchObject({ command: 'openintend accept c1' });
  const checked = verified('standard', policy);
  expect(acceptGate(checked)).toEqual({ open: true, note: 'not asked: every row is checked' });
  expect(blocker(checked)).toBe('c1: no acceptance is asked: every row is checked');
});

test('acceptance: without a risk map the rule is today\'s', () => {
  expect(acceptGate(verified('standard', '', SPEC_UNCHECKED))).toEqual({ open: true, note: 'not asked at this risk' });
  expect(acceptGate(verified('high', '', SPEC_UNCHECKED))).toEqual({ open: false, reason: 'no acceptance' });
  expect(acceptGate(verified('high', ''))).toEqual({ open: true, note: 'not asked: every row is checked' });
});

test('approve says what else the person will be asked, by the rule', () => {
  const at = (risk: 'standard' | 'high', policy: string) =>
    askedNext(loadChange(project(flow2Files('c1', { risk }), config(policy)), 'c1'));
  expect(at('standard', '')).toBe('You will not be asked again: the change is archived when its checks pass.');
  expect(at('high', '')).toBe(
    'You will be asked once more only if the agent leaves something unchecked; otherwise the change is archived when its checks pass.',
  );
  expect(at('standard', 'risk:\n  standard:\n    acceptance: always\n')).toBe(
    'You will be asked once more, to accept the result after its checks pass.',
  );
  expect(at('high', 'risk:\n  high:\n    acceptance: never\n')).toBe(
    'You will not be asked again: the change is archived when its checks pass.',
  );
});
