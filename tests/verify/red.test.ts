import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { parse } from 'yaml';
import { runArchive } from '../../src/commands/archive.js';
import { runVerify } from '../../src/commands/verify.js';
import { readRedRuns, readRuns } from '../../src/verify/record.js';
import type { CheckResult, CheckStatus, Runner } from '../../src/verify/run.js';
import { UsageError } from '../../src/project.js';
import { approveIntentAs, cli } from '../helpers/cli.js';
import { flow2Files, INTENT_OK, project, SPEC_OK, SPEC_UNCHECKED, write } from '../helpers/project.js';
import { withoutHint } from '../helpers/hints.js';

// These tests start processes (git, the CLI, a stub): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

const C = 'openintend/changes/c1';
const NOW = new Date('2026-12-09T10:00:00.000Z');
const BOUND = 'red: required\n';
const HIGH_INTENT = `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;

/** `SPEC_OK` with constraint `A` declared a baseline. */
const SPEC_A_BASELINE = SPEC_OK.replace('- CHECK: `check-a`', '- BASELINE: the code does this already\n- CHECK: `check-a`');
/** `SPEC_OK` with a second scenario `S2` under criterion `C`. */
const SPEC_S2 = SPEC_OK.replace('## Constraint Checks', '#### Scenario: S2\n- GIVEN a\n- WHEN b\n- THEN d\n- CHECK: `check-s2`\n## Constraint Checks');

/** A runner that answers from a table and records every call; unknown commands pass. */
function fake(statuses: Record<string, CheckStatus> = {}) {
  const calls: string[] = [];
  const runner: Runner = (command): CheckResult => {
    calls.push(command);
    const status = statuses[command] ?? 'passed';
    return { command, status, exitCode: status === 'passed' ? 0 : status === 'failed' ? 1 : null, durationMs: 5, tail: '' };
  };
  return { calls, runner };
}

const FAIL_ALL: Record<string, CheckStatus> = { 'check-s': 'failed', 'check-s2': 'failed', 'check-a': 'failed' };

const red = (root: string, statuses: Record<string, CheckStatus> = FAIL_ALL, extra: object = {}) =>
  runVerify({ cwd: root, change: 'c1', now: NOW, runner: fake(statuses).runner, red: true, ...extra });
const green = (root: string, statuses: Record<string, CheckStatus> = {}) =>
  runVerify({ cwd: root, change: 'c1', now: NOW, runner: fake(statuses).runner });
const archive = (root: string, runner: Runner = fake().runner) => runArchive({ cwd: root, change: 'c1', now: NOW, runner });
const yamlRuns = (root: string) => parse(readFileSync(join(root, C, 'verify.yaml'), 'utf8')).runs;
const fidelity = (root: string) => readFileSync(join(root, C, 'fidelity.md'), 'utf8');
const ledgerLines = (root: string) =>
  readFileSync(join(root, 'openintend/ledger.jsonl'), 'utf8')
    .split('\n')
    .filter((l) => l.trim() !== '')
    .map((l) => JSON.parse(l));

function bound(options: { spec?: string; risk?: string; intent?: string; files?: Record<string, string> } = {}): string {
  return project({ ...flow2Files('c1', { spec: options.spec, risk: options.risk, intent: options.intent, extra: BOUND }), ...options.files });
}

/** A project whose canonical spec is `SPEC_OK`, so the change's unchanged items are regressions. */
const CANONICAL = { 'openintend/intents/cap/intent.md': INTENT_OK, 'openintend/intents/cap/spec.md': SPEC_OK };

// ----- The agent can record a red run -----

test('a red run records each item', () => {
  const root = bound({ spec: SPEC_A_BASELINE });
  const r = red(root, { 'check-s': 'failed', 'check-a': 'passed' });
  expect(r.stderr).toBe('');
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toBe('c1: run 1 is a red run; 2 of 2 items did what their class says');
  const [run] = yamlRuns(root);
  expect(run).toMatchObject({ n: 1, kind: 'red', by: 'verify', checks: 2, passed: 1, failed: 1, unchecked: 0, ok: true });
  expect(run.items).toEqual([
    { capability: 'cap', kind: 'scenario', criterion: 'C', name: 'S', class: 'new', hash: expect.stringMatching(/^[0-9a-f]{64}$/), red: true },
    { capability: 'cap', kind: 'constraint', criterion: null, name: 'A', class: 'baseline', hash: expect.stringMatching(/^[0-9a-f]{64}$/), red: true },
  ]);
  // A red run is read as a red run, never as a green one.
  expect(readRuns(join(root, C))).toEqual([]);
  expect(readRedRuns(join(root, C)).map((x) => x.n)).toEqual([1]);
  // --json carries the red run and its items.
  const j = JSON.parse(red(root, { 'check-s': 'failed', 'check-a': 'passed' }, { json: true }).stdout);
  expect(j.red.run).toBe(2);
  expect(j.red.items).toHaveLength(2);
});

test('a red run writes no fidelity report', () => {
  const root = bound();
  expect(red(root).exitCode).toBe(0);
  expect(existsSync(join(root, C, 'fidelity.md'))).toBe(false);
  green(root);
  const before = fidelity(root);
  expect(red(root).exitCode).toBe(0);
  expect(fidelity(root)).toBe(before);
});

test('red is wrong usage with list, results or no change', () => {
  const root = bound();
  expect(runVerify({ cwd: root, change: 'c1', red: true, list: true }).exitCode).toBe(2);
  expect(runVerify({ cwd: root, change: 'c1', red: true, results: 'reports' }).exitCode).toBe(2);
  expect(runVerify({ cwd: root, red: true, runner: fake().runner }).exitCode).toBe(2);
  expect(existsSync(join(root, C, 'verify.yaml'))).toBe(false);
  expect(cli(root, ['verify', '--red']).exitCode).toBe(2);
});

test('a red run with nothing to run records nothing', () => {
  const root = bound({ files: CANONICAL });
  const r = red(root);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('no new or baseline item has a check to run');
  expect(existsSync(join(root, C, 'verify.yaml'))).toBe(false);
});

// ----- A new check that passes before the code is a finding -----

test('a new check that passes is a finding', () => {
  const root = bound();
  const r = red(root, { 'check-s': 'passed', 'check-a': 'failed' });
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toBe('c1: run 1 is a red run; 1 of 2 items did what their class says');
  expect(r.stderr).toContain('cap > S: new, but `check-s` passed before the code');
  expect(r.stderr).toContain('the behaviour exists already (declare a baseline with a reason) or the check tests nothing');
  expect(r.stderr).not.toContain('cap > A');
  expect(yamlRuns(root)[0]).toMatchObject({ kind: 'red', ok: false });
});

test('timed out and no tests are not red', () => {
  const root = bound();
  const r = red(root, { 'check-s': 'timed out', 'check-a': 'no tests' });
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('cap > S: new, but `check-s` timed out: a check that timed out is not red');
  expect(r.stderr).toContain('cap > A: new, but `check-a` ran no test: the check tests nothing');
  expect(yamlRuns(root)[0].items.map((i: { red: boolean }) => i.red)).toEqual([false, false]);
});

test('a failing baseline is a finding', () => {
  const root = bound({ spec: SPEC_OK.replace('- CHECK: `check-s`', '- BASELINE: it exists\n- CHECK: `check-s`') });
  const r = red(root, { 'check-s': 'failed', 'check-a': 'failed' });
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('cap > S: baseline, but `check-s` failed: it is not a baseline');
  expect(r.stderr).not.toContain('cap > A');
});

// ----- A bound change is not verified or archived without red -----

test('verify of a bound change without red exits 1', () => {
  const root = bound();
  const r = green(root);
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toContain('c1: run 1, 2 of 2 checks passed');
  expect(yamlRuns(root)[0]).toMatchObject({ ok: true });
  expect(existsSync(join(root, C, 'fidelity.md'))).toBe(true);
  expect(r.stderr).toContain('cap > S: new, no red on record');
  expect(r.stderr).toContain('cap > A: new, no red on record');
  expect(r.stderr).toContain('openintend verify c1 --red');
  expect(JSON.parse(runVerify({ cwd: root, change: 'c1', runner: fake().runner, json: true }).stdout).missing_red).toHaveLength(2);
});

test('verify after red passes', () => {
  const root = bound();
  expect(red(root).exitCode).toBe(0);
  const r = green(root);
  expect(r.stderr).toBe('');
  expect(r.exitCode).toBe(0);
});

test('archive gate and archive refuse without red', () => {
  const root = bound();
  approveIntentAs(root, 'c1');
  // S is seen red, A is not: its check passed before the code.
  expect(red(root, { 'check-s': 'failed', 'check-a': 'passed' }).exitCode).toBe(1);
  green(root);
  expect(withoutHint(cli(root, ['gate', 'c1', 'archive']).stdout).trim()).toBe('c1 archive: closed (no red: 1 new item(s))');
  const { calls, runner } = fake();
  const r = archive(root, runner);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('cap > A: new, no red on record');
  expect(r.stderr).not.toContain('cap > S');
  expect(calls).toEqual([]);
});

test('a bound change with red archives', () => {
  const root = bound();
  approveIntentAs(root, 'c1');
  expect(red(root).exitCode).toBe(0);
  expect(green(root).exitCode).toBe(0);
  expect(cli(root, ['gate', 'c1', 'archive']).exitCode).toBe(0);
  const r = archive(root);
  expect(r.stderr).toBe('');
  expect(r.exitCode).toBe(0);
  expect(ledgerLines(root)[0]).toMatchObject({ red: 2, red_to_baseline: 0 });
});

// ----- An edit after red takes the red away -----

test('an edit after red makes it stale', () => {
  const root = bound();
  approveIntentAs(root, 'c1');
  expect(red(root).exitCode).toBe(0);
  write(root, { [`${C}/specs/cap/spec.md`]: SPEC_OK.replace('`check-s`', '`check-s --other`') });
  const r = green(root);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('cap > S: new, its red is stale: its text or a CHECK line changed after red run 1');
  expect(r.stderr).not.toContain('cap > A');
  const status = cli(root, ['status', 'c1']);
  expect(status.stdout).toContain('stale');
  expect(archive(root).stderr).toContain('cap > S: new, its red is stale');
});

test('a new item turned baseline is counted', () => {
  const root = bound();
  approveIntentAs(root, 'c1');
  // S passes before the code: the behaviour exists. It is declared a baseline with a reason.
  expect(red(root, { 'check-s': 'passed', 'check-a': 'failed' }).exitCode).toBe(1);
  write(root, { [`${C}/specs/cap/spec.md`]: SPEC_OK.replace('- CHECK: `check-s`', '- BASELINE: the code had it\n- CHECK: `check-s`') });
  expect(green(root).exitCode).toBe(0);
  expect(archive(root).exitCode).toBe(0);
  expect(ledgerLines(root)[0]).toMatchObject({ red: 1, red_to_baseline: 1, baselines: 1 });
});

// ----- status and loop name the red run before the code -----

test('status and loop name the red run', () => {
  const root = bound();
  approveIntentAs(root, 'c1');
  const status = cli(root, ['status', 'c1']);
  expect(status.stdout).toContain('Next (implementer): openintend verify c1 --red');
  expect(status.stdout).toContain('before writing product code');
  const json = JSON.parse(cli(root, ['status', 'c1', '--json']).stdout);
  expect(json.next).toMatchObject({ command: 'openintend verify c1 --red', who: 'implementer' });
  expect(json.next.note).toContain('before writing product code');
  const loop = cli(root, ['loop', 'c1']);
  expect(loop.exitCode).toBe(1);
  expect(loop.stdout + loop.stderr).toContain('openintend verify c1 --red');
  expect(loop.stdout + loop.stderr).toContain('before writing product code');
  // Once every new item is seen red, the next step is verify.
  expect(red(root).exitCode).toBe(0);
  expect(cli(root, ['status', 'c1']).stdout).toContain('Next (implementer): openintend verify c1\n');
});

// ----- The owner reads red where they read the result -----

test('fidelity shows the red column', () => {
  const root = bound({ spec: SPEC_S2.replace('- CHECK: `check-a`', '- BASELINE: the code does this already\n- CHECK: `check-a`') });
  // S fails (red), S2 passes (a finding, no red), A is a baseline and passes.
  red(root, { 'check-s': 'failed', 'check-s2': 'passed', 'check-a': 'passed' });
  green(root);
  const text = fidelity(root);
  expect(text).toContain('| Capability | Kind | Item | Served by | Status | Changed | Class | Red |');
  expect(text).toContain('| cap | scenario | S | `check-s` | passed | yes | new | run 1 |');
  expect(text).toContain('| cap | scenario | S2 | `check-s2` | passed | yes | new | no red |');
  expect(text).toContain('| cap | constraint | A | `check-a` | passed | yes | baseline | baseline |');
  expect(text).toContain('| cap | outcome | O | C | passed | yes |  |  |');
  expect(text).toContain('A red run is a record the agent writes, not proof that it came before the code.');
});

test('show and status carry red', () => {
  const root = bound();
  red(root, { 'check-s': 'failed', 'check-a': 'passed' });
  expect(cli(root, ['show', 'c1']).stdout).toContain('[new, red in run 1]');
  expect(cli(root, ['show', 'c1']).stdout).toContain('[new, no red]');
  const show = JSON.parse(cli(root, ['show', 'c1', '--json']).stdout);
  expect(JSON.stringify(show)).toContain('"red":"run 1"');
  const status = JSON.parse(cli(root, ['status', 'c1', '--json']).stdout);
  expect(status.classes.map((c: { name: string; red: string }) => [c.name, c.red])).toEqual([
    ['S', 'run 1'],
    ['A', 'no red'],
  ]);
});

// ----- Constraints -----

test('regressions and baselines need no red', () => {
  // S stays as in the canonical spec (a regression); A is changed and declared a baseline.
  const spec = SPEC_OK.replace('- CHECK: `check-a`', '- BASELINE: the code does this already\n- CHECK: `check-a --strict`');
  const root = bound({ spec, files: CANONICAL });
  const { calls, runner } = fake({ 'check-a --strict': 'passed' });
  expect(runVerify({ cwd: root, change: 'c1', now: NOW, runner, red: true }).exitCode).toBe(0);
  // The red run runs the baseline, never the regression.
  expect(calls).toEqual(['check-a --strict']);
  // No new item: verify needs no red at all.
  expect(green(root).exitCode).toBe(0);

  // A constraint whose only check is "none" has nothing to run and needs no red.
  const unchecked = bound({ spec: SPEC_UNCHECKED });
  expect(red(unchecked).exitCode).toBe(0);
  expect(yamlRuns(unchecked)[0].items.map((i: { name: string }) => i.name)).toEqual(['S']);
  expect(green(unchecked).exitCode).toBe(0);
});

test('a red run is never the passing run', () => {
  const root = project(flow2Files('c1'));
  approveIntentAs(root, 'c1');
  expect(green(root).exitCode).toBe(0);
  const report = fidelity(root);
  // A red run in which every item did what its class says: ok true, yet never a passing run.
  expect(red(root).exitCode).toBe(0);
  expect(yamlRuns(root)[1]).toMatchObject({ n: 2, kind: 'red', ok: true });
  expect(fidelity(root)).toBe(report);
  expect(cli(root, ['gate', 'c1', 'archive']).stdout).toContain('verify run 1 passed');
  const status = JSON.parse(cli(root, ['status', 'c1', '--json']).stdout);
  expect(status.run.n).toBe(1);
  expect(status.dropped).toEqual([]);
  // Archive publishes on the green run, not the red one.
  const { calls, runner } = fake();
  expect(archive(root, runner).exitCode).toBe(0);
  expect(calls).toEqual([]);
  expect(ledgerLines(root)[0]).toMatchObject({ run: 1, run_by: 'verify', verify_runs: 1, failed_runs: 0, red: 2 });
  // A red run alone is never a run to archive on.
  const only = project(flow2Files('c1'));
  approveIntentAs(only, 'c1');
  red(only);
  expect(withoutHint(cli(only, ['gate', 'c1', 'archive']).stdout).trim()).toBe('c1 archive: closed (no verify run)');
});

test('an unbound change needs no red', () => {
  const root = project(flow2Files('c1'));
  approveIntentAs(root, 'c1');
  expect(green(root).exitCode).toBe(0);
  expect(cli(root, ['gate', 'c1', 'archive']).exitCode).toBe(0);
  expect(cli(root, ['status', 'c1']).stdout).toContain('Next (implementer): openintend archive c1');
  expect(fidelity(root)).toContain('| cap | scenario | S | `check-s` | passed | yes | new | - |');
  // --red may be run on it, and is recorded and shown.
  const r = red(root);
  expect(r.exitCode).toBe(0);
  expect(yamlRuns(root)[1].kind).toBe('red');
  expect(archive(root).exitCode).toBe(0);
});

test('the rule binds at every risk', () => {
  for (const risk of ['low', 'standard', 'high']) {
    const root = bound({ risk, intent: HIGH_INTENT });
    const r = green(root);
    expect(r.exitCode, risk).toBe(1);
    expect(r.stderr, risk).toContain('no red on record');
    expect(red(root).exitCode, risk).toBe(0);
    expect(green(root).exitCode, risk).toBe(0);
  }
});

test('runs without kind read as before', () => {
  const root = bound();
  const file = join(root, C, 'verify.yaml');
  // A run recorded before red runs existed, without results: a green run.
  writeFileSync(
    file,
    'runs:\n  - n: 1\n    at: 2026-12-01T10:00:00.000Z\n    by: verify\n    intent: x\n    spec: y\n' +
      '    checks: 2\n    passed: 2\n    failed: 0\n    unchecked: 0\n    ok: true\n',
  );
  expect(readRuns(join(root, C)).map((r) => r.n)).toEqual([1]);
  expect(readRedRuns(join(root, C))).toEqual([]);
  // A run of an unknown kind, or a red run without items, is a broken file.
  writeFileSync(file, readFileSync(file, 'utf8').replace('    by: verify', '    kind: amber\n    by: verify'));
  expect(() => readRuns(join(root, C))).toThrow(UsageError);
  writeFileSync(file, readFileSync(file, 'utf8').replace('kind: amber', 'kind: red'));
  expect(() => readRuns(join(root, C))).toThrow(/items/);
  // A red run whose ok disagrees with its items is a broken file too.
  writeFileSync(file, '');
  expect(red(root, { 'check-s': 'passed', 'check-a': 'failed' }).exitCode).toBe(1);
  writeFileSync(file, readFileSync(file, 'utf8').replace('ok: false', 'ok: true'));
  expect(() => readRedRuns(join(root, C))).toThrow(/ok is true but/);
});

test('red adds no owner step', () => {
  for (const risk of ['low', 'high']) {
    const root = bound({ risk, intent: HIGH_INTENT });
    approveIntentAs(root, 'c1');
    // Without red, the next step is the implementer's.
    expect(JSON.parse(cli(root, ['status', 'c1', '--json']).stdout).next.who, risk).toBe('implementer');
    green(root);
    expect(JSON.parse(cli(root, ['status', 'c1', '--json']).stdout).next.who, risk).toBe('implementer');
    // With every row checked nobody is asked at any risk, whatever the red runs say.
    red(root, { 'check-s': 'passed', 'check-a': 'failed' });
    const status = JSON.parse(cli(root, ['status', 'c1', '--json']).stdout);
    expect(status.next.who, risk).toBe('implementer');
    expect(status.gates.accept.open, risk).toBe(true);
  }
});
