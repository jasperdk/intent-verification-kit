import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { parse } from 'yaml';
import { runArchive } from '../../src/commands/archive.js';
import { runLedger } from '../../src/commands/ledger.js';
import { runStatus } from '../../src/commands/status.js';
import { runVerify } from '../../src/commands/verify.js';
import { droppedChecks, fewerTests, runChangeChecks, withReport } from '../../src/verify/evidence.js';
import type { VerifyRun } from '../../src/verify/record.js';
import type { CheckResult, Runner } from '../../src/verify/run.js';
import { formatLine, type LedgerLine, readLedger } from '../../src/ledger.js';
import { REPO } from '../helpers/build.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, INTENT_OK, project, SPEC_OK, write } from '../helpers/project.js';

const C = 'ivk/changes/c1';
const NOW = new Date('2026-12-01T10:00:00.000Z');
const SEL = 'npx vitest run tests/a.test.ts -t "works"';
const SEL_B = 'npx vitest run tests/b.test.ts';

/** The report file a selection was given, read from the command it was run with. */
const reportOf = (command: string) => /"--outputFile\.json=([^"]+)"$/.exec(command)?.[1];

/**
 * A runner that answers from a table: `tests` is how many tests a selection ran (written
 * to its report as passed tests; `undefined` writes no report). Every other command passes.
 */
function counting(tests: Record<string, number | undefined>, exit: Record<string, number> = {}) {
  const calls: string[] = [];
  const runner: Runner = (command): CheckResult => {
    calls.push(command);
    const original = Object.keys(tests).find((c) => command.startsWith(`${c} `)) ?? command;
    const file = reportOf(command);
    const n = tests[original];
    if (file !== undefined && n !== undefined) {
      const assertionResults = [
        ...Array.from({ length: n }, (_, i) => ({ ancestorTitles: [], title: `t${i}`, status: 'passed' })),
        { ancestorTitles: [], title: 'skipped one', status: 'skipped' },
      ];
      writeFileSync(file, JSON.stringify({ testResults: [{ name: '/x/tests/a.test.ts', status: 'passed', message: '', assertionResults }] }));
    }
    const code = exit[original] ?? 0;
    return { command, status: code === 0 ? 'passed' : 'failed', exitCode: code, durationMs: 7, tail: `output of ${original}` };
  };
  return { calls, runner };
}

const specWith = (scenario: string, constraint = 'check-a', extra = '') =>
  '# Spec: cap\n## Criteria\n### Criterion: C\nServes: O\nIt SHALL work.\n' +
  `#### Scenario: S\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: \`${scenario}\`\n${extra}` +
  `## Constraint Checks\n### Constraint: A\n- CHECK: \`${constraint}\`\n`;

const verify = (root: string, runner: Runner, json = false) => runVerify({ cwd: root, change: 'c1', now: NOW, runner, json });
const runs = (root: string) => parse(readFileSync(join(root, C, 'verify.yaml'), 'utf8')).runs;
const fidelity = (root: string) => readFileSync(join(root, C, 'fidelity.md'), 'utf8');

test('a selection is run with the json reporter writing outside the project', () => {
  expect(withReport(SEL, '/tmp/x/report.json')).toBe(
    `${SEL} --reporter=default --reporter=json "--outputFile.json=/tmp/x/report.json"`,
  );
  const { calls, runner } = counting({ [SEL]: 2 });
  const results = runChangeChecks([SEL, 'check-a'], '/somewhere', 1000, runner);
  expect(calls[0]).toMatch(/^npx vitest run tests\/a\.test\.ts -t "works" --reporter=default --reporter=json "--outputFile\.json=/);
  expect(reportOf(calls[0]!)!.startsWith('/somewhere')).toBe(false);
  expect(calls[1]).toBe('check-a');
  expect(results.get(SEL)).toMatchObject({ command: SEL, status: 'passed', tests: 2 });
  expect(results.get('check-a')).toMatchObject({ command: 'check-a', status: 'passed', tests: null });
});

test('a selection that ran no test has the status no tests', () => {
  const { runner } = counting({ [SEL]: 0 });
  const result = runChangeChecks([SEL], '/p', 1000, runner).get(SEL)!;
  expect(result).toMatchObject({ status: 'no tests', exitCode: 0, tests: 0 });
  expect(result.tail).toContain('ran no test');
});

test('a selection without a readable report is judged by its exit code, its count not known', () => {
  const { runner } = counting({ [SEL]: undefined });
  expect(runChangeChecks([SEL], '/p', 1000, runner).get(SEL)).toMatchObject({ status: 'passed', tests: null });
});

test('a command that mentions vitest but is no selection is run as written and never counted', () => {
  const odd = 'npx vitest run tests/a.test.ts --bail';
  const { calls, runner } = counting({});
  expect(runChangeChecks([odd], '/p', 1000, runner).get(odd)).toMatchObject({ status: 'passed', tests: null });
  expect(calls).toEqual([odd]);
});

test('verify records each check: command, status, exit code, duration and test count, and no output', () => {
  const root = project(flow2Files('c1', { spec: specWith(SEL) }));
  const { runner } = counting({ [SEL]: 3 });
  expect(verify(root, runner).exitCode).toBe(0);
  expect(runs(root)[0].results).toEqual([
    { command: SEL, status: 'passed', exit_code: 0, duration_ms: 7, tests: 3 },
    { command: 'check-a', status: 'passed', exit_code: 0, duration_ms: 7, tests: null },
  ]);
  expect(readFileSync(join(root, C, 'verify.yaml'), 'utf8')).not.toContain('output of');
  const text = fidelity(root);
  expect(text).toContain('## Checks');
  expect(text).toContain('| `npx vitest run tests/a.test.ts -t "works"` | passed | 0 | 7 ms | 3 |');
  expect(text).toContain('| `check-a` | passed | 0 | 7 ms | - |');
});

test('verify fails a selection that ran no test and says why', () => {
  const root = project(flow2Files('c1', { spec: specWith(SEL) }));
  const r = verify(root, counting({ [SEL]: 0 }).runner);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain(`\`${SEL}\`: no tests`);
  expect(r.stderr).toContain('ran no test');
  expect(runs(root)[0]).toMatchObject({ ok: false, passed: 1, failed: 1 });
  expect(fidelity(root)).toContain('| cap | scenario | S |');
  expect(fidelity(root)).toMatch(/\| cap \| scenario \| S \| [^\n]* \| no tests \|/);
});

test('archive refuses a change whose selection ran no test', () => {
  const root = project(flow2Files('c1', { spec: specWith(SEL) }));
  approveIntentAs(root, 'c1');
  const r = runArchive({ cwd: root, change: 'c1', now: NOW, runner: counting({ [SEL]: 0 }).runner });
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain(`\`${SEL}\`: no tests`);
});

const SPEC_TWO =
  '# Spec: cap\n## Criteria\n### Criterion: C\nServes: O\nIt SHALL work.\n' +
  '#### Scenario: S\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: `check-s`\n' +
  '#### Scenario: Gone\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: `check-gone`\n' +
  '### Criterion: Old\nServes: O\nIt SHALL hold.\n' +
  '#### Scenario: Old one\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: `check-old`\n' +
  '## Constraint Checks\n### Constraint: A\n- CHECK: `check-a`\n';

const HIGH_INTENT = `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;

const canonical = (spec: string) => ({
  'ivk/intents/cap/intent.md': INTENT_OK,
  'ivk/intents/cap/spec.md': spec,
  'ivk/intents/cap/capability.yaml': 'risk: standard\n',
});

test('the report has a row for every removed item, with the checks it had', () => {
  const root = project({ ...canonical(SPEC_TWO), ...flow2Files('c1') });
  expect(verify(root, counting({}).runner).exitCode).toBe(0);
  const text = fidelity(root);
  expect(text).toContain('Removed: 3 item(s)');
  expect(text).toContain('| cap | scenario | Gone | `check-gone` | removed |');
  expect(text).toContain('| cap | criterion | Old | Old one | removed |');
  expect(text).toContain('| cap | scenario | Old one | `check-old` | removed |');
  const json = JSON.parse(verify(root, counting({}).runner, true).stdout);
  expect(json.removed).toEqual([
    { capability: 'cap', kind: 'scenario', item: 'Gone', checks: ['check-gone'] },
    { capability: 'cap', kind: 'criterion', item: 'Old', checks: ['check-old'], scenarios: ['Old one'] },
    { capability: 'cap', kind: 'scenario', item: 'Old one', checks: ['check-old'] },
  ]);
});

test('a removed constraint check is a removed item', () => {
  const spec = `${SPEC_OK}### Constraint: B\n- CHECK: \`check-b\`\n`;
  const intent = `${INTENT_OK}### Constraint: B\ny\n`;
  // A removed constraint is named in change.yaml, which the owner approves (item-states).
  const root = project({ ...canonical(spec), 'ivk/intents/cap/intent.md': intent, ...flow2Files('c1', { extra: 'items:\n  remove: [cap#C2]\n' }) });
  expect(verify(root, counting({}).runner).exitCode).toBe(0);
  expect(fidelity(root)).toContain('| cap | constraint | B | `check-b` | removed |');
});

test('a report in which nothing was removed says so', () => {
  const root = project({ ...canonical(SPEC_OK), ...flow2Files('c1') });
  verify(root, counting({}).runner);
  expect(fidelity(root)).toContain('Removed: none');
  expect(fidelity(root)).toContain('## Dropped checks\n\nNone.');
});

test('the report lists a check an earlier run ran and the latest does not', () => {
  const root = project(flow2Files('c1', { spec: specWith('check-x') }));
  verify(root, counting({}, { 'check-x': 1 }).runner);
  write(root, { [`${C}/specs/cap/spec.md`]: specWith('check-y') });
  verify(root, counting({}).runner);
  expect(fidelity(root)).toContain('## Dropped checks\n\n- `check-x`: last run in run 1, failed');
  const json = JSON.parse(verify(root, counting({}).runner, true).stdout);
  expect(json.dropped).toEqual([{ command: 'check-x', run: 1, status: 'failed' }]);
});

test('the report shows both numbers when a check ran fewer tests than in the run before', () => {
  const root = project(flow2Files('c1', { spec: specWith(SEL) }));
  verify(root, counting({ [SEL]: 5 }).runner);
  const json = JSON.parse(verify(root, counting({ [SEL]: 2 }).runner, true).stdout);
  expect(json.fewer_tests).toEqual([{ command: SEL, run: 1, before: 5, after: 2 }]);
  expect(fidelity(root)).toContain(`| \`${SEL}\` | passed | 0 | 7 ms | 2 (5 in run 1) |`);
});

test('dropped and fewer are read only from runs that recorded results', () => {
  const run = (n: number, results?: VerifyRun['results']): VerifyRun => ({
    n, at: 'x', by: 'verify', intent: 'i', spec: 's', checks: 1, passed: 1, failed: 0, unchecked: 0, ok: true,
    ...(results ? { results } : {}),
  });
  const rec = (command: string, tests: number | null) => ({ command, status: 'passed' as const, exit_code: 0, duration_ms: 1, tests });
  expect(droppedChecks([run(1), run(2, [rec('a', null)])])).toEqual([]);
  expect(droppedChecks([run(1, [rec('a', null), rec('b', null)]), run(2, [rec('b', null)]), run(3, [rec('c', null)])])).toEqual([
    { command: 'a', run: 1, status: 'passed' },
    { command: 'b', run: 2, status: 'passed' },
  ]);
  expect(droppedChecks([run(1, [rec('a', null)]), run(2)])).toEqual([]);
  expect(fewerTests([run(1, [rec('a', 4)]), run(2), run(3, [rec('a', 1)])])).toEqual([{ command: 'a', run: 1, before: 4, after: 1 }]);
  expect(fewerTests([run(1, [rec('a', null)]), run(2, [rec('a', 1)])])).toEqual([]);
});

test('a removed item asks nobody for an acceptance and does not stop the archive', () => {
  const root = project({ ...canonical(SPEC_TWO), 'ivk/intents/cap/capability.yaml': 'risk: high\n', ...flow2Files('c1', { intent: HIGH_INTENT }) });
  approveIntentAs(root, 'c1');
  const r = runArchive({ cwd: root, change: 'c1', now: NOW, runner: counting({}).runner });
  expect(r.stderr).toBe('');
  expect(r.exitCode).toBe(0);
  const line = JSON.parse(readFileSync(join(root, 'ivk/ledger.jsonl'), 'utf8').trim());
  expect(line.removed).toBe(3);
  expect(line.review).toBeNull();
});

test('the ledger shows the removed count, and - on a line written before it existed', () => {
  const root = project({ ...canonical(SPEC_TWO), ...flow2Files('c1') });
  const before =
    '{"v":3,"type":"archive","id":"old","date":"2026-12-01","risk":"standard","implementer":"agent:x","performers":{},' +
    '"outcomes":1,"criteria":1,"checks":1,"unchecked":0,"assumptions":0,"verify_runs":1,"failed_runs":0,"review":null,"corrects":[]}\n';
  write(root, { 'ivk/ledger.jsonl': before });
  approveIntentAs(root, 'c1');
  expect(runArchive({ cwd: root, change: 'c1', now: NOW, runner: counting({}).runner }).exitCode).toBe(0);
  const out = runLedger({ cwd: root }).stdout.split('\n');
  expect(out[0]).toMatch(/ {2}removed - {2}no-progress stops - {2}red - {2}red to baseline - {2}-$/);
  expect(out[1]).toMatch(/ {2}removed 3 {2}no-progress stops 0 {2}red 0 {2}red to baseline 0 {2}-$/);
  const rows = JSON.parse(runLedger({ cwd: root, json: true }).stdout).rows;
  expect(rows.map((r: { removed: number | null }) => r.removed)).toEqual([null, 3]);
});

test('status --json carries the check results of the latest run, the removed items and the dropped checks', () => {
  const root = project({ ...canonical(SPEC_TWO), ...flow2Files('c1') });
  verify(root, counting({}).runner);
  const json = JSON.parse(runStatus({ cwd: root, change: 'c1', json: true }).stdout);
  expect(json.run.results).toEqual([
    { command: 'check-s', status: 'passed', exit_code: 0, duration_ms: 7, tests: null },
    { command: 'check-a', status: 'passed', exit_code: 0, duration_ms: 7, tests: null },
  ]);
  expect(json.removed.map((r: { item: string }) => r.item)).toEqual(['Gone', 'Old', 'Old one']);
  expect(json.dropped).toEqual([]);
  expect(json.fewer_tests).toEqual([]);
});

test('a run recorded before check results existed is shown as having none', () => {
  const root = project(flow2Files('c1'));
  write(root, {
    [`${C}/verify.yaml`]:
      'runs:\n  - n: 1\n    at: x\n    by: verify\n    intent: i\n    spec: s\n    checks: 1\n    passed: 1\n    failed: 0\n    unchecked: 0\n    ok: true\n',
  });
  const json = JSON.parse(runStatus({ cwd: root, change: 'c1', json: true }).stdout);
  expect(json.run.results).toBeNull();
  verify(root, counting({}).runner);
  expect(fidelity(root)).toContain('## Dropped checks\n\nNone.');
});

test('a high change whose only change is a removal still needs no acceptance when every row is checked', () => {
  const root = project({ ...canonical(SPEC_TWO), 'ivk/intents/cap/capability.yaml': 'risk: high\n', ...flow2Files('c1', { intent: HIGH_INTENT }) });
  approveIntentAs(root, 'c1');
  verify(root, counting({}).runner);
  const json = JSON.parse(runStatus({ cwd: root, change: 'c1', json: true }).stdout);
  expect(json.gates.accept.open).toBe(true);
});

test('an archive line with the removed key round-trips, the key last; a line without it is kept as it was', () => {
  const without =
    '{"v":3,"type":"archive","id":"a","date":"2026-12-01","risk":"standard","implementer":"agent:x","performers":{},' +
    '"outcomes":1,"criteria":1,"checks":1,"unchecked":0,"assumptions":0,"verify_runs":1,"failed_runs":0,"review":null,"corrects":[],' +
    '"run":1,"run_by":"verify"}';
  const withRemoved = without.replace('"run_by":"verify"}', '"run_by":"verify","removed":2}').replace('"id":"a"', '"id":"b"');
  for (const line of [without, withRemoved]) {
    const [entry] = readLedger(line);
    expect(formatLine(entry!.data as unknown as LedgerLine)).toBe(line);
  }
});

test('runtime dependencies stay commander and yaml', () => {
  const pkg = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8'));
  expect(Object.keys(pkg.dependencies).sort()).toEqual(['commander', 'yaml']);
});
