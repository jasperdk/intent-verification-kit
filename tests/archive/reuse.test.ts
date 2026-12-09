import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { parse, stringify } from 'yaml';
import { runArchive } from '../../src/commands/archive.js';
import { runVerify } from '../../src/commands/verify.js';
import { readLedger } from '../../src/ledger.js';
import type { CheckResult, CheckStatus, Runner } from '../../src/verify/run.js';
import { approveIntentAs } from '../helpers/cli.js';
import { changeFiles, flow2Files, INTENT_OK, project, snapshot, SPEC_OK, SPEC_UNCHECKED, write } from '../helpers/project.js';
import { makeReady, makeVerified, passingRunner } from '../helpers/workflow.js';

const NOW = new Date('2026-12-02T09:00:00Z');
const C = 'openintend/changes/c1';
const DEST = 'openintend/changes/archive/2026-12-02-c1';
const HIGH_INTENT = `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;

/** A runner that records every call; `status` is what every check answers. */
function fake(status: CheckStatus = 'passed', during?: () => void) {
  const calls: string[] = [];
  const runner: Runner = (command): CheckResult => {
    calls.push(command);
    during?.();
    return { command, status, exitCode: status === 'passed' ? 0 : 1, durationMs: 1, tail: status === 'passed' ? '' : 'boom' };
  };
  return { calls, runner };
}

const read = (root: string, path: string) => readFileSync(join(root, path), 'utf8');
const ledger = (root: string) => readLedger(read(root, 'openintend/ledger.jsonl'));
const record = (root: string, dir = C) =>
  parse(read(root, `${dir}/verify.yaml`)) as { runs: Array<{ n: number; ok: boolean; by: string; state?: string }>; published?: number };
const archive = (root: string, runner: Runner, extra: { json?: boolean; fresh?: boolean } = {}) =>
  runArchive({ cwd: root, change: 'c1', now: NOW, runner, ...extra });

/** A project whose change `c1` has a passing run, and a file outside the change. */
function verified(): string {
  const root = project({ ...flow2Files('c1'), 'src/a.ts': 'export const a = 1;\n' });
  makeVerified(root, 'c1');
  return root;
}

/** Archive expecting the checks to run: both are called, and the change is published on the run archive made. */
function runsTheChecks(root: string, extra: { fresh?: boolean } = {}) {
  const before = record(root).runs.length;
  const { calls, runner } = fake();
  const r = archive(root, runner, extra);
  expect(r.exitCode).toBe(0);
  expect(calls.sort()).toEqual(['check-a', 'check-s']);
  expect(r.stdout).toContain(`verify run ${before + 1} passed; one ledger line written`);
  expect(record(root, DEST).runs.at(-1)).toMatchObject({ n: before + 1, by: 'archive', ok: true });
  expect(record(root, DEST).published).toBe(before + 1);
  expect(ledger(root).at(-1)?.data).toMatchObject({ run: before + 1, run_by: 'archive', verify_runs: before + 1 });
}

// A run records the checked state.

test('a run records the checked state it was made of', () => {
  const root = verified();
  expect(record(root).runs[0].state).toMatch(/^[0-9a-f]{64}$/);
});

test('a run whose checks changed a file records no checked state', () => {
  const root = project({ ...flow2Files('c1'), 'src/a.ts': 'export const a = 1;\n' });
  approveIntentAs(root, 'c1');
  const { runner } = fake('passed', () => writeFileSync(join(root, 'src/a.ts'), `// ${Math.random()}\n`));
  expect(runVerify({ cwd: root, change: 'c1', runner }).exitCode).toBe(0);
  expect(record(root).runs[0]).not.toHaveProperty('state');
  runsTheChecks(root);
});

// Reuse.

test('archive reuses a passing run when no file has changed: no check runs', () => {
  const root = verified();
  // A runner under which every check would fail: it is never asked.
  const { calls, runner } = fake('failed');
  const r = archive(root, runner);
  expect(r.exitCode).toBe(0);
  expect(calls).toEqual([]);
  expect(r.stdout).toBe(
    'c1: archived 1 capability(ies) (cap); verify run 1 passed earlier and no file has changed since, so no check was run again; one ledger line written',
  );
  expect(read(root, 'openintend/intents/cap/spec.md')).toBe(SPEC_OK);
  expect(existsSync(join(root, C))).toBe(false);
});

test('a reused run is the run the record names: verify.yaml and the ledger line', () => {
  const root = verified();
  expect(archive(root, fake('failed').runner).exitCode).toBe(0);
  const rec = record(root, DEST);
  expect(rec.runs.map((run) => run.by)).toEqual(['verify']);
  expect(rec.published).toBe(1);
  expect(ledger(root)[0].data).toMatchObject({ run: 1, run_by: 'verify', verify_runs: 1, failed_runs: 0 });
  expect(read(root, 'openintend/ledger.jsonl')).toMatch(/"corrects":\[\],"run":1,"run_by":"verify","removed":0,"no_progress_stops":0,"red":0,"red_to_baseline":0,"content":\{"cap":\{"intent":"[0-9a-f]{64}","spec":"[0-9a-f]{64}"\}\},"prev":null\}\n$/);
});

test('archive --json says whether the run was reused', () => {
  const reused = JSON.parse(archive(verified(), passingRunner, { json: true }).stdout);
  expect(reused).toMatchObject({ archived: true, run: 1, reused: true, event: { run: 1, run_by: 'verify' } });
  const fresh = JSON.parse(archive(verified(), passingRunner, { json: true, fresh: true }).stdout);
  expect(fresh).toMatchObject({ archived: true, run: 2, reused: false, event: { run: 2, run_by: 'archive' } });
});

test('a high change is reused after its review, and the review is on the line', () => {
  const root = project({ ...flow2Files('c1', { risk: 'high', intent: HIGH_INTENT, spec: SPEC_UNCHECKED }), 'src/a.ts': 'export const a = 1;\n' });
  // Approve, verify, then the review decision: change.yaml and reviews/ are written after the run.
  makeVerified(root, 'c1');
  const { calls, runner } = fake('failed');
  expect(archive(root, runner).exitCode).toBe(0);
  expect(calls).toEqual([]);
  expect(ledger(root)[0].data).toMatchObject({ run: 1, run_by: 'verify', review: { decision: 'accept-with-gaps', revisions: 1 } });
});

test('a high change without a review is refused whether or not a run could be reused', () => {
  const root = project(flow2Files('c1', { risk: 'high', intent: HIGH_INTENT, spec: SPEC_UNCHECKED }));
  approveIntentAs(root, 'c1');
  expect(runVerify({ cwd: root, change: 'c1', runner: passingRunner }).exitCode).toBe(0);
  const before = snapshot(root);
  const { calls, runner } = fake();
  const r = archive(root, runner);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toMatch(/accept: /);
  expect(calls).toEqual([]);
  expect(snapshot(root)).toEqual(before);
});

// The checks run when the checked state differs.

test.each([
  ['changed', (root: string) => write(root, { 'src/a.ts': 'export const a = 2;\n' })],
  ['added', (root: string) => write(root, { 'src/b.ts': 'export const b = 1;\n' })],
  ['removed', (root: string) => rmSync(join(root, 'src/a.ts'))],
])('archive runs the checks when a file was %s since the run', (_what, edit) => {
  const root = verified();
  edit(root);
  runsTheChecks(root);
});

test('archive runs the checks when the design of the change was edited since the run', () => {
  const root = verified();
  write(root, { [`${C}/design.md`]: '# Design\nAnother way.\n' });
  runsTheChecks(root);
});

test('archive runs the checks when the spec was edited since the run', () => {
  const root = verified();
  write(root, { [`${C}/specs/cap/spec.md`]: SPEC_OK.replace('It SHALL work.', 'It SHALL work every time.') });
  runsTheChecks(root);
});

test('a failed latest run is never reused, and neither is the passing run before it', () => {
  const root = verified();
  expect(runVerify({ cwd: root, change: 'c1', runner: fake('failed').runner }).exitCode).toBe(1);
  runsTheChecks(root);
  expect(ledger(root)[0].data).toMatchObject({ verify_runs: 3, failed_runs: 1 });
});

test('a failed latest run is not published on: archive runs the checks and refuses when they fail', () => {
  const root = verified();
  expect(runVerify({ cwd: root, change: 'c1', runner: fake('failed').runner }).exitCode).toBe(1);
  const r = archive(root, fake('failed').runner);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toMatch(/c1: archive refused; verify run 3 is recorded/);
  expect(read(root, 'openintend/ledger.jsonl')).toBe('');
});

test('a run recorded without a checked state is read as before and never reused', () => {
  const root = verified();
  const file = join(root, C, 'verify.yaml');
  const old = record(root);
  for (const run of old.runs) delete run.state;
  writeFileSync(file, stringify(old));
  // Read as before: the archive gate is open on it.
  runsTheChecks(root);
});

test('archive --fresh runs the checks although the latest run could be reused', () => {
  runsTheChecks(verified(), { fresh: true });
});

test('archive --fresh refuses on a failing check although an earlier run passed', () => {
  const root = verified();
  const r = archive(root, fake('failed').runner, { fresh: true });
  expect(r.exitCode).toBe(1);
  expect(record(root).runs.map((run) => [run.by, run.ok])).toEqual([['verify', true], ['archive', false]]);
  expect(record(root)).not.toHaveProperty('published');
});

// Unaffected.

test('a change without flow: 2 archives as before: no run, no checked state, no run keys', () => {
  const root = project(changeFiles('c1'));
  makeReady(root, 'c1');
  const { calls, runner } = fake();
  expect(archive(root, runner).exitCode).toBe(0);
  expect(calls).toEqual([]);
  expect(existsSync(join(root, DEST, 'verify.yaml'))).toBe(false);
  expect(ledger(root)[0].data).not.toHaveProperty('run');
  expect(ledger(root)[0].data).not.toHaveProperty('run_by');
});
