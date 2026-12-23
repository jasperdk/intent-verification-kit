import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { parse } from 'yaml';
import { changeHashes } from '../../src/change/hashes.js';
import { loadChange } from '../../src/change/load.js';
import { runVerify } from '../../src/commands/verify.js';
import type { CheckResult, CheckStatus, Runner } from '../../src/verify/run.js';
import { checkedState } from '../../src/verify/state.js';
import { approveIntentAs, cli } from '../helpers/cli.js';
import { REPO } from '../helpers/build.js';
import { earlierFiles, flow2Files, INTENT_OK, project, snapshot, SPEC_OK, STANDARD_OK, write } from '../helpers/project.js';
import { writeReport } from '../helpers/reports.js';
import { withoutHint } from '../helpers/hints.js';

const C = 'ivk/changes/c1';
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
      state: checkedState(root, 'c1'),
      checks: 2,
      passed: 2,
      failed: 0,
      unchecked: 0,
      ok: true,
      results: [
        { command: 'check-s', status: 'passed', exit_code: 0, duration_ms: 5, tests: null },
        { command: 'check-a', status: 'passed', exit_code: 0, duration_ms: 5, tests: null },
      ],
    },
  ]);
});

test('a verify run opens the archive gate it records', () => {
  const root = project(flow2Files('c1'));
  approveIntentAs(root, 'c1');
  expect(withoutHint(cli(root, ['gate', 'c1', 'archive']).stdout).trim()).toBe('c1 archive: closed (no verify run)');
  verify(root, fake().runner);
  expect(cli(root, ['gate', 'c1', 'archive']).stdout.trim()).toBe(`c1 archive: open (verify run 1 passed at ${NOW.toISOString()})`);
}, 30_000);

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
  // An intent with a constraint only: a changed outcome would need a criterion, and a scenario may not use `none`.
  const intent = '# T\n## Intent\nwhy\n## Constraints\n### Constraint: A\nx\n';
  const spec = '# Spec: cap\n## Criteria\n## Constraint Checks\n### Constraint: A\n- CHECK: none (by hand)\n';
  const root = project(flow2Files('c1', { risk: 'low', intent, spec }));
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
  expect({ ...r, stderr: withoutHint(r.stderr) }).toEqual({
    exitCode: 1,
    stdout: '',
    stderr:
      `cap has an intent but no spec: write ${C}/specs/cap/spec.md\n` +
      `cap: outcome "O" is changed by c1 but no criterion of the change's own spec serves it: write ${C}/specs/cap/spec.md\n` +
      `cap: constraint "A" is changed by c1 but the change's own spec has no criterion that serves it and no constraint check for it: write ${C}/specs/cap/spec.md`,
  });
  expect(calls).toEqual([]);
  expect(existsSync(join(root, C, 'verify.yaml'))).toBe(false);
});

test('a modified outcome that only the canonical spec serves is refused: nothing runs, nothing is written', () => {
  const files = flow2Files('c1', { spec: null });
  delete files[`${C}/intents/cap/intent.md`];
  const root = project({
    ...files,
    [`${C}/intents/cap/delta.md`]: '# Delta: cap\n## MODIFIED Outcomes\n### Outcome: O\nSomething else is true.\n',
    'ivk/intents/cap/intent.md': INTENT_OK,
    'ivk/intents/cap/spec.md': SPEC_OK,
  });
  const before = snapshot(root);
  const { calls, runner } = fake();
  const r = verify(root, runner);
  expect({ ...r, stderr: withoutHint(r.stderr) }).toEqual({
    exitCode: 1,
    stdout: '',
    stderr:
      `cap: outcome "O" is changed by c1 but no criterion of the change's own spec serves it: ` +
      `add or modify one in ${C}/specs/cap/delta.md (or a complete spec.md)`,
  });
  expect(calls).toEqual([]);
  expect(snapshot(root)).toEqual(before);
});

test('a change that only changes the spec of an existing capability still verifies', () => {
  const files = flow2Files('c1', { spec: null });
  delete files[`${C}/intents/cap/intent.md`];
  const root = project({
    ...files,
    [`${C}/specs/cap/delta.md`]:
      '# Spec delta: cap\n## ADDED Criteria\n### Criterion: D\nServes: O\nIt SHALL also work.\n' +
      '#### Scenario: T\n- WHEN d\n- THEN e\n- CHECK: `check-t`\n',
    'ivk/intents/cap/intent.md': INTENT_OK,
    'ivk/intents/cap/spec.md': SPEC_OK,
  });
  expect(verify(root, fake().runner).exitCode).toBe(0);
});

test('an old-flow change is refused', () => {
  const root = project(earlierFiles('c1'));
  const { calls, runner } = fake();
  const r = verify(root, runner);
  expect(r.exitCode).toBe(2);
  expect(withoutHint(r.stderr)).toContain('"c1" is a change of the earlier workflow, which is removed');
  expect(calls).toEqual([]);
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
    'ivk/intents/cap/intent.md': INTENT_OK,
    'ivk/intents/cap/spec.md': SPEC_OK,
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
    write(root, { 'ivk/config.yaml': `version: 1\nverify:\n  timeout_seconds: ${bad}\n` });
    const { calls, runner } = fake();
    const r = verify(root, runner);
    expect(r.exitCode).toBe(2);
    expect(r.stderr).toContain('verify.timeout_seconds');
    expect(calls).toEqual([]);
  }
});

test('--json', () => {
  // An outcome that names something observable: an unapproved draft of the helper's text gets a draft finding (draft-checks).
  const root = project(flow2Files('c1', { intent: INTENT_OK.replace('Something is true.', 'It prints `o`.') }));
  const r = verify(root, fake({ 'check-a': 'failed' }).runner, true);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toBe('');
  const out = JSON.parse(r.stdout);
  expect(out).toMatchObject({ change: 'c1', ok: false, run: { n: 1, passed: 1, failed: 1 }, issues: [] });
  expect(out.rows).toHaveLength(4);
  expect(out.failures).toEqual([expect.objectContaining({ command: 'check-a', status: 'failed', tail: 'tail of check-a' })]);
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

// Project-wide: `verify` without a change.

const SPEC_2 = SPEC_OK.replace('# Spec: cap', '# Spec: cap2').replace('`check-s`', '`check-s2`');
const canonical = (capability: string, spec: string | null = SPEC_OK, intent = INTENT_OK): Record<string, string> => ({
  [`ivk/intents/${capability}/intent.md`]: intent,
  ...(spec === null ? {} : { [`ivk/intents/${capability}/spec.md`]: spec }),
});
const verifyAll = (root: string, runner: Runner, json = false) => runVerify({ cwd: root, now: NOW, runner, json });

test('project: canonical checks pass, each distinct command runs once, exit 0', () => {
  const root = project({ ...canonical('cap'), ...canonical('cap2', SPEC_2) });
  const { calls, runner } = fake();
  const r = verifyAll(root, runner);
  expect(r.exitCode).toBe(0);
  expect(calls.map((c) => c.command)).toEqual(['check-s', 'check-a', 'check-s2']);
  expect(calls.every((c) => c.cwd === root && c.timeoutMs === 600_000)).toBe(true);
  expect(r.stdout).toBe('cap: passed\ncap2: passed\n3 of 3 checks passed');
  expect(r.stderr).toBe('');
});

test('project: a failing canonical check fails it and is named with its tail', () => {
  const root = project({ ...canonical('cap'), ...canonical('cap2', SPEC_2) });
  const r = verifyAll(root, fake({ 'check-s2': 'failed' }).runner);
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toContain('cap: passed\ncap2: failed');
  expect(r.stdout).toContain('2 of 3 checks passed');
  expect(withoutHint(r.stderr)).toBe('`check-s2`: failed (exit 1)\n    tail of check-s2');
});

test('project: a shared failing command fails every capability that uses it', () => {
  const root = project({ ...canonical('cap'), ...canonical('cap2', SPEC_2) });
  const r = verifyAll(root, fake({ 'check-a': 'timed out' }).runner);
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toContain('cap: failed\ncap2: failed');
});

test('project: a failure in a capability an approved flow-2 change touches is pending', () => {
  const root = project({ ...canonical('cap'), ...canonical('cap2', SPEC_2), ...flow2Files('c1', { capability: 'cap2' }) });
  approveIntentAs(root, 'c1');
  const r = verifyAll(root, fake({ 'check-s2': 'failed' }).runner);
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toContain('cap2: pending c1');
  expect(r.stderr).toContain('`check-s2`: failed (exit 1)');
});

test('project: with that change unapproved, or not flow 2, the failure fails', () => {
  const unapproved = project({ ...canonical('cap'), ...flow2Files('c1') });
  const a = verifyAll(unapproved, fake({ 'check-s': 'failed' }).runner);
  expect(a.exitCode).toBe(1);
  expect(a.stdout).toContain('cap: failed');

  const stale = project({ ...canonical('cap'), ...flow2Files('c1') });
  approveIntentAs(stale, 'c1');
  write(stale, { [`${C}/intents/cap/intent.md`]: `${INTENT_OK}\nedited after approval\n` });
  expect(verifyAll(stale, fake({ 'check-s': 'failed' }).runner).exitCode).toBe(1);

  const oldFlow = project({ ...canonical('cap'), ...earlierFiles('c1') });
  expect(verifyAll(oldFlow, fake({ 'check-s': 'failed' }).runner).exitCode).toBe(1);
});

test('project: old-format and spec-less capabilities are skipped and said so', () => {
  const root = project({
    ...canonical('cap'),
    ...canonical('legacy', null, STANDARD_OK),
    ...canonical('nospec', null),
  });
  const { calls, runner } = fake();
  const r = verifyAll(root, runner);
  expect(r.exitCode).toBe(0);
  expect(calls.map((c) => c.command)).toEqual(['check-s', 'check-a']);
  expect(r.stdout).toBe('cap: passed\nlegacy: skipped (old format)\nnospec: skipped (no spec)\n2 of 2 checks passed');
});

test('project: nothing to verify exits 0', () => {
  const empty = verifyAll(project(), fake().runner);
  expect(empty).toEqual({ exitCode: 0, stdout: 'Nothing to verify.', stderr: '' });

  const { calls, runner } = fake();
  const old = verifyAll(project(canonical('legacy', null, STANDARD_OK)), runner);
  expect(old.exitCode).toBe(0);
  expect(old.stdout).toBe('legacy: skipped (old format)\nNothing to verify.');
  expect(calls).toEqual([]);
});

test('project: nothing is written, even when a check fails', () => {
  const root = project({ ...canonical('cap'), ...flow2Files('c1') });
  const before = snapshot(root);
  verifyAll(root, fake({ 'check-s': 'failed' }).runner);
  verifyAll(root, fake().runner);
  expect(snapshot(root)).toEqual(before);
});

test('project: --json', () => {
  const root = project({ ...canonical('cap'), ...canonical('legacy', null, STANDARD_OK) });
  const r = verifyAll(root, fake({ 'check-a': 'failed' }).runner, true);
  expect(r.exitCode).toBe(1);
  const out = JSON.parse(r.stdout);
  expect(out).toMatchObject({
    ok: false,
    capabilities: [
      { capability: 'cap', state: 'failed' },
      { capability: 'legacy', state: 'skipped', note: 'old format' },
    ],
    failures: [expect.objectContaining({ command: 'check-a', status: 'failed' })],
  });
});

test('project: through the built binary, with the real runner', () => {
  const pass = project(canonical('cap', SPEC_OK.replace('`check-s`', '`node -e 0`').replace('`check-a`', '`node -e 0`')));
  const a = cli(pass, ['verify']);
  expect(a.exitCode).toBe(0);
  expect(a.stdout).toContain('1 of 1 checks passed');
  const fail = project(canonical('cap', SPEC_OK.replace('`check-s`', '`node -e "process.exit(3)"`').replace('`check-a`', '`node -e 0`')));
  const b = cli(fail, ['verify']);
  expect(b.exitCode).toBe(1);
  expect(b.stderr).toContain('failed (exit 3)');
}, 30_000);

// The canonical `evals` spec has fifteen checks, each a vitest run: a few minutes on a slow machine.
// In CI (IVK_TEST_RESULTS set) the job's own `verify --results` step answers this
// from the suite's results; running it here as well would run every selected test again.
test.skipIf(Boolean(process.env.IVK_TEST_RESULTS ?? process.env.OPENINTEND_TEST_RESULTS))('project: this repository verifies', () => {
  const r = cli(REPO, ['verify']);
  expect(withoutHint(r.stderr)).toBe('');
  expect(r.exitCode).toBe(0);
}, 600_000);

// verify --results: selections answered from test reports.
const SEL = 'npx vitest run tests/a.test.ts';
const SEL2 = 'npx vitest run tests/b.test.ts -t "two"';
const specWith = (s: string, a: string, title = 'cap') =>
  SPEC_OK.replace('# Spec: cap', `# Spec: ${title}`).replace('`check-s`', `\`${s}\``).replace('`check-a`', `\`${a}\``);
const verifyResults = (root: string, runner: Runner, results = 'out', json = false) =>
  runVerify({ cwd: root, now: NOW, runner, json, results });
const PASSING = { 'tests/a.test.ts': [['one', 'passed']], 'tests/b.test.ts': [['d > two', 'passed']] } as const;

test('results: a selection is answered from the reports and not run', () => {
  const root = project({ ...canonical('cap', specWith(SEL, 'other-check')), ...canonical('cap2', specWith(SEL2, SEL, 'cap2')) });
  writeReport(root, 'out/suite.json', { 'tests/a.test.ts': [['one', 'passed']], 'tests/b.test.ts': [['d > two', 'passed']] });
  const { calls, runner } = fake();
  const r = verifyResults(root, runner);
  expect(calls.map((c) => c.command)).toEqual(['other-check']);
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toBe('cap: passed\ncap2: passed\n3 of 3 checks passed, 2 answered from the test results, 1 run');
  expect(r.stderr).toBe('');
});

test('results: the reports are read after the other checks ran', () => {
  const root = project(canonical('cap', specWith(SEL, 'other-check')));
  const runner: Runner = (command) => {
    writeReport(root, 'out/from-check.json', { 'tests/a.test.ts': [['one', 'passed']] });
    return { command, status: 'passed', exitCode: 0, durationMs: 1, tail: '' };
  };
  expect(verifyResults(root, runner).exitCode).toBe(0);
});

test('results: a test in two reports fails the run', () => {
  const root = project(canonical('cap', specWith(SEL, 'other-check')));
  writeReport(root, 'out/1.json', { 'tests/a.test.ts': [['one', 'passed']] });
  writeReport(root, 'out/2.json', { 'tests/a.test.ts': [['one', 'passed']] });
  const r = verifyResults(root, fake().runner);
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toContain('cap: passed');
  expect(withoutHint(r.stderr)).toBe('tests/a.test.ts > one: in more than one test report');
});

test('results: a selected test that failed fails its capability and is named', () => {
  const root = project({ ...canonical('cap', specWith(SEL, 'other-check')), ...canonical('cap2', specWith(SEL2, 'other-check', 'cap2')) });
  writeReport(root, 'out/suite.json', { 'tests/a.test.ts': [['one', 'passed']], 'tests/b.test.ts': [['d > two', 'failed']] });
  const r = verifyResults(root, fake().runner);
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toContain('cap: passed\ncap2: failed\n2 of 3 checks passed, 2 answered from the test results, 1 run');
  expect(withoutHint(r.stderr)).toBe(
    `\`${SEL2}\`: failed (exit 1)\n    tests/b.test.ts > d > two: failed\ntests/b.test.ts > d > two: failed`,
  );
});

test('results: an other check that fails or times out fails the run', () => {
  const root = project({ ...canonical('cap', specWith(SEL, 'fails')), ...canonical('cap2', specWith(SEL, 'hangs', 'cap2')) });
  writeReport(root, 'out/suite.json', PASSING as never);
  const { calls, runner } = fake({ fails: 'failed', hangs: 'timed out' });
  const r = verifyResults(root, runner);
  expect(calls.map((c) => c.command)).toEqual(['fails', 'hangs']);
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toContain('cap: failed\ncap2: failed');
  expect(withoutHint(r.stderr)).toBe('`fails`: failed (exit 1)\n    tail of fails\n`hangs`: timed out\n    tail of hangs');
});

test('results: a failed test fails the run even when no check selects it', () => {
  const root = project(canonical('cap', specWith(SEL, 'other-check')));
  writeReport(root, 'out/suite.json', { 'tests/a.test.ts': [['one', 'passed']], 'tests/z.test.ts': [['zed', 'failed']] });
  const r = verifyResults(root, fake().runner);
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toContain('cap: passed');
  expect(withoutHint(r.stderr)).toBe('tests/z.test.ts > zed: failed');
});

test('results: a selection that matches no test fails', () => {
  const root = project(canonical('cap', specWith('npx vitest run tests/a.test.ts -t "renamed"', 'other-check')));
  writeReport(root, 'out/suite.json', PASSING as never);
  const r = verifyResults(root, fake().runner);
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toContain('cap: failed');
  expect(withoutHint(r.stderr)).toBe('`npx vitest run tests/a.test.ts -t "renamed"`: failed (exit 1)\n    selects no test of the suite');
});

test('results: a failing selection of a pending capability is pending', () => {
  const root = project({ ...canonical('cap', specWith('npx vitest run tests/gone.test.ts', 'other-check')), ...flow2Files('c1') });
  approveIntentAs(root, 'c1');
  writeReport(root, 'out/suite.json', PASSING as never);
  const r = verifyResults(root, fake().runner);
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toContain('cap: pending c1');
  expect(r.stderr).toContain('selects no test of the suite');
});

test('results: a check that cannot be placed fails, even when pending', () => {
  const bad = 'npx vitest run tests/a.test.ts --bail';
  const root = project({ ...canonical('cap', specWith(bad, 'other-check')), ...flow2Files('c1') });
  approveIntentAs(root, 'c1');
  writeReport(root, 'out/suite.json', PASSING as never);
  const { calls, runner } = fake();
  const r = verifyResults(root, runner);
  expect(calls.map((c) => c.command)).toEqual(['other-check']);
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toContain('cap: failed');
  expect(withoutHint(r.stderr)).toBe(`\`${bad}\`: failed\n    cannot be placed: option --bail is not read; it was not run`);
});

test('results: usage errors', () => {
  const root = project({ ...canonical('cap', specWith(SEL, 'other-check')), ...flow2Files('c1') });
  const { calls, runner } = fake();
  const withChange = runVerify({ cwd: root, change: 'c1', now: NOW, runner, results: 'out' });
  expect({ ...withChange, stderr: withoutHint(withChange.stderr) }).toEqual({ exitCode: 2, stdout: '', stderr: '--results works only without a change' });
  const missing = verifyResults(root, runner, 'missing');
  expect({ ...missing, stderr: withoutHint(missing.stderr) }).toMatchObject({ exitCode: 2, stderr: '--results: missing does not exist' });
  write(root, { 'out/x.json': '{"a":1}' });
  expect(verifyResults(root, runner, 'out/x.json').exitCode).toBe(2);
  expect(calls.filter((c) => c.command !== 'other-check')).toEqual([]);
});

test('results: --json adds what the reports answered', () => {
  const root = project(canonical('cap', specWith(SEL, 'other-check')));
  writeReport(root, 'out/suite.json', PASSING as never);
  const out = JSON.parse(verifyResults(root, fake().runner, 'out', true).stdout);
  expect(out).toMatchObject({ ok: true, checks: 2, capabilities: [{ capability: 'cap', state: 'passed' }], failures: [] });
  expect(out.results).toEqual({ reports: 1, tests: 2, answered: 1, run: 1, unplaceable: [], duplicates: [], failedTests: [] });
});

test('results: through the built binary', () => {
  const root = project(canonical('cap', specWith(SEL, 'node -e 0')));
  writeReport(root, 'out/suite.json', PASSING as never);
  const r = cli(root, ['verify', '--results', 'out']);
  expect(r.stdout).toContain('2 of 2 checks passed, 1 answered from the test results, 1 run');
  expect(r.exitCode).toBe(0);
}, 30_000);

// The intent-only state (draft-checks): validate lets an intent stand alone; a build still does not count.
test('an intent without its spec is refused by verify', () => {
  const files = flow2Files('c1', { spec: null });
  delete files[`${C}/intents/cap/intent.md`];
  const root = project({
    ...files,
    [`${C}/intents/cap/delta.md`]:
      '# Delta: cap\n## ADDED Outcomes\n### Outcome: B\nThe command prints `b`.\n## ADDED Constraints\n### Constraint: C\nIt exits 0.\n',
    'ivk/intents/cap/intent.md': INTENT_OK,
    'ivk/intents/cap/spec.md': SPEC_OK,
  });
  expect(cli(root, ['gate', 'c1', 'intent']).exitCode).toBe(1);
  approveIntentAs(root, 'c1');
  expect(cli(root, ['gate', 'c1', 'intent']).exitCode).toBe(0);
  const before = snapshot(root);
  for (const red of [false, true]) {
    const { calls, runner } = fake();
    const r = runVerify({ cwd: root, change: 'c1', now: NOW, runner, red });
    expect(r.exitCode, String(red)).toBe(1);
    expect(r.stderr).toContain(`cap: outcome "B" is changed by c1 but no criterion of the change's own spec serves it`);
    expect(r.stderr).toContain(`cap: constraint "C" is changed by c1 but the change's own spec has no criterion that serves it and no constraint check for it`);
    expect(r.stderr).toContain(`${C}/specs/cap/delta.md`);
    expect(calls).toEqual([]);
  }
  expect(snapshot(root)).toEqual(before);
}, 30_000);
