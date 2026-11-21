import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runGate } from '../../src/commands/gate.js';
import { approveAs, cli } from '../helpers/cli.js';
import { changeFiles, project } from '../helpers/project.js';

test('no approval exits 1 and names the step and reason', () => {
  const r = runGate({ cwd: project(changeFiles('c1')), change: 'c1', step: 'intent' });
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toBe('c1 intent: closed (no approval)');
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
  expect(r.stdout).toBe('c1 design: closed (stale)');
});

test('json output', () => {
  const root = project(changeFiles('c1'));
  const closed = JSON.parse(runGate({ cwd: root, change: 'c1', step: 'intent', json: true }).stdout);
  expect(closed).toEqual({ change: 'c1', step: 'intent', open: false, reason: 'no approval' });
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
  expect(r.stdout.trim()).toBe('c1 intent: closed (no approval)');
});
