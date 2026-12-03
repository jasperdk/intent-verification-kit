import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { parse } from 'yaml';
import { changeHashes } from '../../src/change/hashes.js';
import { loadChange } from '../../src/change/load.js';
import { runVerify } from '../../src/commands/verify.js';
import type { CheckResult, CheckStatus, Runner } from '../../src/verify/run.js';
import { approveIntentAs, cli } from '../helpers/cli.js';
import { changeFiles, flow2Files, INTENT_OK, project, snapshot, SPEC_OK, write } from '../helpers/project.js';

const C = 'openintend/changes/c1';
const NOW = new Date('2026-12-01T10:00:00.000Z');

/** A runner that answers from a table and records every call; unknown commands pass. */
function fake(statuses: Record<string, CheckStatus> = {}) {
  const calls: Array<{ command: string; cwd: string; timeoutMs: number }> = [];
  const runner: Runner = (command, cwd, timeoutMs): CheckResult => {
    calls.push({ command, cwd, timeoutMs });
    const status = statuses[command] ?? 'passed';
    return {
      command,
      status,
      exitCode: status === 'passed' ? 0 : status === 'failed' ? 1 : null,
      durationMs: 5,
      tail: status === 'passed' ? '' : `tail of ${command}`,
    };
  };
  return { calls, runner };
}

const verify = (root: string, runner: Runner, json = false) =>
  runVerify({ cwd: root, change: 'c1', now: NOW, runner, json });
const runs = (root: string) => parse(readFileSync(join(root, C, 'verify.yaml'), 'utf8')).runs;
const fidelity = (root: string) => readFileSync(join(root, C, 'fidelity.md'), 'utf8');

test('all checks pass: exit 0, fidelity.md and run 1 in verify.yaml', () => {
  const root = project(flow2Files('c1'));
  const { calls, runner } = fake();
  const r = verify(root, runner);
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toContain('c1: run 1, 2 of 2 checks passed');
  expect(calls).toEqual([
    { command: 'check-s', cwd: root, timeoutMs: 600_000 },
    { command: 'check-a', cwd: root, timeoutMs: 600_000 },
  ]);
  const text = fidelity(root);
  for (const row of ['| cap | outcome | O |', '| cap | criterion | C |', '| cap | scenario | S |', '| cap | constraint | A |']) {
    expect(text).toContain(row);
  }
  expect(text).toContain('None.');
  const hashes = changeHashes(loadChange(root, 'c1'));
  expect(runs(root)).toEqual([
    {
      n: 1,
      at: NOW.toISOString(),
      by: 'verify',
      intent: hashes.intent,
      spec: hashes.spec,
      checks: 2,
      passed: 2,
      failed: 0,
      unchecked: 0,
      ok: true,
    },
  ]);
});

test('a verify run opens the archive gate it records', () => {
  const root = project(flow2Files('c1'));
  approveIntentAs(root, 'c1');
  expect(cli(root, ['gate', 'c1', 'archive']).stdout.trim()).toBe('c1 archive: closed (no verify run)');
  verify(root, fake().runner);
  expect(cli(root, ['gate', 'c1', 'archive']).stdout.trim()).toBe(`c1 archive: open (verify run 1 passed at ${NOW.toISOString()})`);
});

test('one failing check: exit 1, the failure rolls up, its tail is shown', () => {
  const root = project(flow2Files('c1'));
  const r = verify(root, fake({ 'check-s': 'failed' }).runner);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('`check-s`: failed (exit 1)');
  expect(r.stderr).toContain('tail of check-s');
  const text = fidelity(root);
  expect(text).toContain('| cap | outcome | O | C | failed | yes |');
  expect(text).toContain('| cap | criterion | C | S | failed | yes |');
  expect(text).toContain('| cap | scenario | S | `check-s` | failed | yes |');
  expect(text).toContain('tail of check-s');
  expect(runs(root)[0]).toMatchObject({ checks: 2, passed: 1, failed: 1, ok: false });
});

test('a timed-out check fails the run', () => {
  const root = project(flow2Files('c1'));
  const r = verify(root, fake({ 'check-a': 'timed out' }).runner);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('`check-a`: timed out');
  expect(fidelity(root)).toContain('| cap | constraint | A | `check-a` | timed out | yes |');
});

test('one command named by three scenarios runs once and every row shows it', () => {
  const spec =
    '# Spec: cap\n## Criteria\n### Criterion: C\nServes: O\nIt SHALL work.\n' +
    '#### Scenario: S1\n- WHEN a\n- THEN b\n- CHECK: `npm test`\n' +
    '#### Scenario: S2\n- WHEN a\n- THEN b\n- CHECK: `npm test`\n' +
    '#### Scenario: S3\n- WHEN a\n- THEN b\n- CHECK: `npm test`\n' +
    '## Constraint Checks\n### Constraint: A\n- CHECK: `npm test`\n';
  const root = project(flow2Files('c1', { spec }));
  const { calls, runner } = fake({ 'npm test': 'failed' });
  expect(verify(root, runner).exitCode).toBe(1);
  expect(calls.map((c) => c.command)).toEqual(['npm test']);
  for (const s of ['S1', 'S2', 'S3']) expect(fidelity(root)).toContain(`| cap | scenario | ${s} | \`npm test\` | failed |`);
  expect(runs(root)[0]).toMatchObject({ checks: 1, passed: 0, failed: 1 });
});

test('a constraint with CHECK: none is unchecked and does not fail the run', () => {
  const spec = SPEC_OK.replace('- CHECK: `check-a`', '- CHECK: none (read by a person)');
  const root = project(flow2Files('c1', { spec }));
  const r = verify(root, fake().runner);
  expect(r.exitCode).toBe(0);
  expect(fidelity(root)).toContain('| cap | constraint | A | none (read by a person) | unchecked | yes |');
  expect(runs(root)[0]).toMatchObject({ checks: 1, passed: 1, unchecked: 1, ok: true });
});

test('a spec whose only check is none: no check ran, exit 1', () => {
  const spec = '# Spec: cap\n## Criteria\n## Constraint Checks\n### Constraint: A\n- CHECK: none (by hand)\n';
  const root = project(flow2Files('c1', { risk: 'low', spec }));
  const { calls, runner } = fake();
  const r = verify(root, runner);
  expect(calls).toEqual([]);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('no check ran');
  expect(runs(root)[0]).toMatchObject({ checks: 0, ok: false });
});

test('a validation error runs nothing and writes nothing', () => {
  const spec = SPEC_OK.replace('- CHECK: `check-s`', '- CHECK: check-s without backticks');
  const root = project(flow2Files('c1', { spec }));
  const before = snapshot(root);
  const { calls, runner } = fake();
  const r = verify(root, runner);
  expect(r.exitCode).toBe(1);
  expect(calls).toEqual([]);
  expect(r.stderr).toContain(`${C}/specs/cap/spec.md:`);
  expect(r.stderr).toContain('check-malformed');
  expect(snapshot(root)).toEqual(before);
});

test('a capability with an intent and no spec is refused', () => {
  const root = project(flow2Files('c1', { spec: null }));
  const { calls, runner } = fake();
  const r = verify(root, runner);
  expect(r).toEqual({
    exitCode: 1,
    stdout: '',
    stderr: `cap has an intent but no spec: write ${C}/specs/cap/spec.md`,
  });
  expect(calls).toEqual([]);
  expect(existsSync(join(root, C, 'verify.yaml'))).toBe(false);
});

test('an old-flow change is refused', () => {
  const root = project(changeFiles('c1'));
  const r = verify(root, fake().runner);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toBe('"c1" is not an intent-first change: use "openintend fidelity c1"');
});

test('a delta runs the checks of the whole merged spec and marks only what it changed', () => {
  const files = flow2Files('c1', { spec: null });
  delete files[`${C}/intents/cap/intent.md`];
  const root = project({
    ...files,
    [`${C}/intents/cap/delta.md`]: '# Delta: cap\n## MODIFIED Outcomes\n### Outcome: O\nSomething else is true.\n',
    [`${C}/specs/cap/delta.md`]:
      '# Spec delta: cap\n## ADDED Criteria\n### Criterion: D\nServes: O\nIt SHALL also work.\n' +
      '#### Scenario: T\n- WHEN d\n- THEN e\n- CHECK: `check-t`\n',
    'openintend/intents/cap/intent.md': INTENT_OK,
    'openintend/intents/cap/spec.md': SPEC_OK,
  });
  const { calls, runner } = fake({ 'check-s': 'failed' });
  const r = verify(root, runner);
  expect(calls.map((c) => c.command)).toEqual(['check-s', 'check-t', 'check-a']);
  expect(r.exitCode).toBe(1);
  const text = fidelity(root);
  expect(text).toContain('| cap | outcome | O | C, D | failed | yes |');
  expect(text).toContain('| cap | criterion | C | S | failed |  |');
  expect(text).toContain('| cap | criterion | D | T | passed | yes |');
  expect(text).toContain('| cap | constraint | A | `check-a` | passed |  |');
});

test('a second run is appended as run 2', () => {
  const root = project(flow2Files('c1'));
  verify(root, fake({ 'check-s': 'failed' }).runner);
  const r = verify(root, fake().runner);
  expect(r.exitCode).toBe(0);
  expect(runs(root).map((run: { n: number; ok: boolean }) => [run.n, run.ok])).toEqual([[1, false], [2, true]]);
  expect(fidelity(root)).toContain('Verified: run 2 at');
});

test('verify.timeout_seconds sets the limit; an invalid one is exit 2 and runs nothing', () => {
  const root = project(flow2Files('c1'), 'version: 1\nverify:\n  timeout_seconds: 5\n');
  const ok = fake();
  verify(root, ok.runner);
  expect(ok.calls[0].timeoutMs).toBe(5000);
  for (const bad of ['0', '-1', 'soon']) {
    write(root, { 'openintend/config.yaml': `version: 1\nverify:\n  timeout_seconds: ${bad}\n` });
    const { calls, runner } = fake();
    const r = verify(root, runner);
    expect(r.exitCode).toBe(2);
    expect(r.stderr).toContain('verify.timeout_seconds');
    expect(calls).toEqual([]);
  }
});

test('--json', () => {
  const root = project(flow2Files('c1'));
  const r = verify(root, fake({ 'check-a': 'failed' }).runner, true);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toBe('');
  const out = JSON.parse(r.stdout);
  expect(out).toMatchObject({ change: 'c1', ok: false, run: { n: 1, passed: 1, failed: 1 }, issues: [] });
  expect(out.rows).toHaveLength(4);
  expect(out.failures).toEqual([expect.objectContaining({ command: 'check-a', status: 'failed', tail: 'tail of check-a' })]);
});

test('without a change it is a usage error, through the built binary', () => {
  const r = cli(project(flow2Files('c1')), ['verify']);
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toContain('openintend verify <change>');
});

test('the run records the hashes of the files its commands came from, not of files edited during it', () => {
  const root = project(flow2Files('c1'));
  const before = changeHashes(loadChange(root, 'c1'));
  const { runner } = fake();
  const editing: Runner = (command, cwd, timeoutMs) => {
    write(root, { [`${C}/specs/cap/spec.md`]: `${SPEC_OK}\nedited during the run\n` });
    return runner(command, cwd, timeoutMs);
  };
  expect(verify(root, editing).exitCode).toBe(0);
  expect(runs(root)[0]).toMatchObject({ intent: before.intent, spec: before.spec, ok: true });
  expect(changeHashes(loadChange(root, 'c1')).spec).not.toBe(before.spec);
});
