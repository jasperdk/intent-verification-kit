import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runGate } from '../../src/commands/gate.js';
import { stringify } from 'yaml';
import { changeHashes } from '../../src/change/hashes.js';
import { loadChange } from '../../src/change/load.js';
import { approveAs, approveIntentAs, cli } from '../helpers/cli.js';
import { changeFiles, flow2Files, INTENT_OK, project, write, SPEC_UNCHECKED } from '../helpers/project.js';

test('no approval exits 1 and names the step and reason', () => {
  const r = runGate({ cwd: project(changeFiles('c1')), change: 'c1', step: 'intent' });
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toBe('c1 intent: closed (no approval)\nNext (owner): openintend approve c1. An agent stops here and says so.');
});

test('current approval exits 0', () => {
  const root = project(changeFiles('c1'));
  approveAs(root, 'c1', ['intent']);
  const r = runGate({ cwd: root, change: 'c1', step: 'intent' });
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toMatch(/^c1 intent: open \(approved by test:reviewer at /);
});

test('stale approval exits 1', () => {
  const root = project(changeFiles('c1'));
  approveAs(root, 'c1', ['intent', 'design']);
  writeFileSync(join(root, 'openintend/changes/c1/design.md'), 'edited\n');
  const r = runGate({ cwd: root, change: 'c1', step: 'design' });
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toBe('c1 design: closed (stale)\nNext (owner): openintend approve c1. An agent stops here and says so.');
});

test('json output', () => {
  const root = project(changeFiles('c1'));
  const closed = JSON.parse(runGate({ cwd: root, change: 'c1', step: 'intent', json: true }).stdout);
  expect(closed).toEqual({
    change: 'c1',
    step: 'intent',
    open: false,
    reason: 'no approval',
    hint: 'Next (owner): openintend approve c1. An agent stops here and says so.',
  });
  approveAs(root, 'c1', ['intent']);
  const open = JSON.parse(runGate({ cwd: root, change: 'c1', step: 'intent', json: true }).stdout);
  expect(open).toMatchObject({ change: 'c1', step: 'intent', open: true, by: 'test:reviewer' });
});

test('unknown step and unknown change exit 2', () => {
  const root = project(changeFiles('c1'));
  expect(runGate({ cwd: root, change: 'c1', step: 'implement' }).exitCode).toBe(2);
  expect(runGate({ cwd: root, change: 'nope', step: 'intent' }).exitCode).toBe(2);
});

test('the built binary reports a closed gate', () => {
  const r = cli(project(changeFiles('c1')), ['gate', 'c1', 'intent']);
  expect(r.exitCode).toBe(1);
  expect(r.stdout.trim()).toBe('c1 intent: closed (no approval)\nNext (owner): openintend approve c1. An agent stops here and says so.');
}, 30_000);

// Intent-driven changes (`flow: 2`)

const gate2 = (root: string, step: string, json = false) => runGate({ cwd: root, change: 'c1', step, json });

test('flow 2: the intent gate, closed and open', () => {
  const root = project(flow2Files('c1'));
  expect(gate2(root, 'intent')).toEqual({ exitCode: 1, stdout: 'c1 intent: closed (no approval)\nNext (owner): openintend approve c1. An agent stops here and says so.', stderr: '' });
  approveIntentAs(root, 'c1');
  const r = gate2(root, 'intent');
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toMatch(/^c1 intent: open \(approved by test:reviewer at .+\)$/);
});

test('flow 2: design and tasks answer as intent', () => {
  const root = project(flow2Files('c1'));
  const as = (step: string) => {
    const r = gate2(root, step);
    return { ...r, stdout: r.stdout.replace(`c1 ${step}:`, 'c1 intent:') };
  };
  for (const step of ['design', 'tasks']) expect(as(step)).toEqual(gate2(root, 'intent'));
  approveIntentAs(root, 'c1');
  for (const step of ['design', 'tasks']) {
    expect(as(step)).toEqual(gate2(root, 'intent'));
    expect(gate2(root, step).exitCode).toBe(0);
  }
  write(root, { 'openintend/changes/c1/intents/cap/intent.md': `${INTENT_OK}more\n` });
  expect(gate2(root, 'tasks')).toEqual({ exitCode: 1, stdout: 'c1 tasks: closed (stale)\nNext (owner): openintend approve c1. An agent stops here and says so.', stderr: '' });
});

test('flow 2: fidelity is not a step, and an unknown step names the flow 2 steps', () => {
  const root = project(flow2Files('c1'));
  expect(gate2(root, 'fidelity')).toEqual({
    exitCode: 2,
    stdout: '',
    stderr: '"fidelity" is not a step of this change: use intent, accept or archive\nNext (agent): ask for one of the steps intent, accept or archive',
  });
  const r = gate2(root, 'implement');
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toBe('Unknown step "implement": use intent, accept or archive\nNext (agent): ask for one of the steps intent, accept or archive');
});

test('flow 2: accept below high risk is open and says it is not asked', () => {
  const root = project(flow2Files('c1'));
  expect(gate2(root, 'accept')).toEqual({ exitCode: 0, stdout: 'c1 accept: open (not asked at this risk)', stderr: '' });
  expect(JSON.parse(gate2(root, 'accept', true).stdout)).toEqual({
    change: 'c1',
    step: 'accept',
    open: true,
    note: 'not asked at this risk',
  });
});

test('flow 2: accept at high risk without an approval', () => {
  const root = project(flow2Files('c1', { risk: 'high' }));
  expect(gate2(root, 'accept').stdout).toBe('c1 accept: closed (intent closed)\nNext (owner): openintend approve c1. An agent stops here and says so.');
});

/** Write verify.yaml with one run against the current hashes. */
function verified(root: string, ok: boolean, spec?: string) {
  const hashes = changeHashes(loadChange(root, 'c1'));
  const run = { n: 1, at: '2026-11-26T10:00:00.000Z', by: 'verify', intent: hashes.intent, spec: spec ?? hashes.spec,
    checks: 2, passed: ok ? 2 : 1, failed: ok ? 0 : 1, unchecked: 0, ok };
  write(root, { 'openintend/changes/c1/verify.yaml': stringify({ runs: [run] }) });
}

test('flow 2: the archive gate reads the last recorded verify run', () => {
  const root = project(flow2Files('c1'));
  expect(gate2(root, 'archive').stdout).toBe('c1 archive: closed (no approval)\nNext (owner): openintend approve c1. An agent stops here and says so.');
  approveIntentAs(root, 'c1');
  expect(gate2(root, 'archive').stdout).toBe('c1 archive: closed (no verify run)\nNext (agent): run openintend verify c1 until it passes, then openintend archive c1');
  verified(root, false);
  expect(gate2(root, 'archive').stdout).toBe('c1 archive: closed (last verify run failed)\nNext (agent): run openintend verify c1 until it passes, then openintend archive c1');
  verified(root, true, 'other');
  expect(gate2(root, 'archive').stdout).toBe('c1 archive: closed (verified against other files)\nNext (agent): run openintend verify c1 until it passes, then openintend archive c1');
  verified(root, true);
  const r = gate2(root, 'archive');
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toBe('c1 archive: open (verify run 1 passed at 2026-11-26T10:00:00.000Z)');
  expect(JSON.parse(gate2(root, 'archive', true).stdout)).toEqual({
    change: 'c1',
    step: 'archive',
    open: true,
    at: '2026-11-26T10:00:00.000Z',
    note: 'verify run 1 passed at 2026-11-26T10:00:00.000Z',
  });
});

test('flow 2: a broken verify.yaml is a broken project file', () => {
  const root = project(flow2Files('c1'));
  approveIntentAs(root, 'c1');
  write(root, { 'openintend/changes/c1/verify.yaml': 'runs: [\n' });
  const r = gate2(root, 'archive');
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toContain('openintend/changes/c1/verify.yaml');
});

test('flow 2: json for a closed gate', () => {
  const root = project(flow2Files('c1'));
  expect(JSON.parse(gate2(root, 'intent', true).stdout)).toEqual({
    change: 'c1',
    step: 'intent',
    open: false,
    reason: 'no approval',
    hint: 'Next (owner): openintend approve c1. An agent stops here and says so.',
  });
});

test('flow 2: the built binary answers the tasks gate', () => {
  const root = project(flow2Files('c1'));
  approveIntentAs(root, 'c1');
  expect(cli(root, ['gate', 'c1', 'tasks']).exitCode).toBe(0);
  expect(cli(root, ['gate', 'c1', 'fidelity']).exitCode).toBe(2);
}, 30_000);

test('flow 2: a malformed verify.yaml affects only the archive gate', () => {
  const root = project(flow2Files('c1', { risk: 'high', spec: SPEC_UNCHECKED }));
  approveIntentAs(root, 'c1');
  write(root, { 'openintend/changes/c1/verify.yaml': 'runs: [\n' });
  for (const step of ['intent', 'design', 'tasks']) expect(gate2(root, step).exitCode).toBe(0);
  expect(gate2(root, 'accept')).toEqual({ exitCode: 1, stdout: 'c1 accept: closed (no acceptance)\nNext (owner): openintend accept c1, after a passing openintend verify c1. An agent stops here and says so.', stderr: '' });
  const r = gate2(root, 'archive');
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toContain('openintend/changes/c1/verify.yaml');
});
