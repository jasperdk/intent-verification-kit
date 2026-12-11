import { appendFileSync, chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { parse } from 'yaml';
import { mergedCapabilities } from '../../src/change/capabilities.js';
import { loadChange } from '../../src/change/load.js';
import { runArchive } from '../../src/commands/archive.js';
import { runVerify } from '../../src/commands/verify.js';
import { type ArchiveEvent3, formatLine, readLedger } from '../../src/ledger.js';
import { appendEvent } from '../../src/loop/record.js';
import type { CheckResult, CheckStatus, Runner } from '../../src/verify/run.js';
import { approveIntentAs } from '../helpers/cli.js';
import { changeFiles, flow2Files, INTENT_OK, project, snapshot, SPEC_OK, write, SPEC_UNCHECKED } from '../helpers/project.js';
import { decideAs, makeReady, makeVerified, passingRunner } from '../helpers/workflow.js';

const NOW = new Date('2026-12-02T09:00:00Z');
const C = 'openintend/changes/c1';
const DEST = 'openintend/changes/archive/2026-12-02-c1';
const isRoot = process.getuid?.() === 0;

/** An intent valid at `high`: INTENT_OK with the two elements `high` adds. */
const HIGH_INTENT = `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;

/** A runner that answers from a table and records every call; unknown commands pass. */
function fake(statuses: Record<string, CheckStatus> = {}, during?: () => void) {
  const calls: string[] = [];
  const runner: Runner = (command): CheckResult => {
    calls.push(command);
    during?.();
    const status = statuses[command] ?? 'passed';
    return { command, status, exitCode: status === 'passed' ? 0 : 1, durationMs: 1, tail: status === 'passed' ? '' : 'boom' };
  };
  return { calls, runner };
}

const archive = (root: string, runner: Runner, json = false, fresh = false) =>
  runArchive({ cwd: root, change: 'c1', now: NOW, runner, json, fresh });
/** Archive with `--fresh`: the checks run whatever the earlier runs say. */
const archiveFresh = (root: string, runner: Runner) => archive(root, runner, false, true);
const read = (root: string, path: string) => readFileSync(join(root, path), 'utf8');
const ledger = (root: string) => readLedger(read(root, 'openintend/ledger.jsonl'));
const runs = (root: string, dir = C) => parse(read(root, `${dir}/verify.yaml`)).runs as Array<{ ok: boolean; by: string }>;

/** Archive expecting a refusal before anything runs: the runner is never called and nothing is written. */
function refusedBeforeRunning(root: string, ...patterns: RegExp[]) {
  const before = snapshot(root);
  const { calls, runner } = fake();
  const r = archive(root, runner);
  expect(r.exitCode).toBe(1);
  for (const pattern of patterns) expect(r.stderr).toMatch(pattern);
  expect(r.stderr).toContain('nothing written');
  expect(calls).toEqual([]);
  expect(snapshot(root)).toEqual(before);
  return r;
}

test('a standard change archives: merged files published, folder moved, one v 3 line', () => {
  const root = project(flow2Files('c1'));
  makeVerified(root, 'c1');
  const merged = mergedCapabilities(loadChange(root, 'c1'));
  const { calls, runner } = fake();
  const r = archiveFresh(root, runner);
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toContain('c1: archived 1 capability(ies) (cap); verify run 2 passed; one ledger line written');
  expect(calls.sort()).toEqual(['check-a', 'check-s']);
  expect(read(root, 'openintend/intents/cap/intent.md')).toBe(merged[0].intent.text);
  expect(read(root, 'openintend/intents/cap/spec.md')).toBe(merged[0].spec.text);
  expect(read(root, 'openintend/intents/cap/capability.yaml')).toBe('risk: standard\n');
  expect(existsSync(join(root, C))).toBe(false);
  expect(existsSync(join(root, DEST, 'change.yaml'))).toBe(true);
  // The run archive made is recorded with the change, in the archive.
  expect(runs(root, DEST).map((run) => run.by)).toEqual(['verify', 'archive']);
  expect(ledger(root)).toEqual([
    expect.objectContaining({
      kind: 'event',
      id: 'c1',
      data: {
        v: 3, type: 'archive', id: 'c1', date: '2026-12-02', risk: 'standard', implementer: 'agent:test',
        performers: { intent: 'human', spec: 'agent:test', implement: 'agent:test' },
        outcomes: 1, criteria: 1, checks: 2, unchecked: 0, assumptions: 0, baselines: 0,
        verify_runs: 2, failed_runs: 0, rounds: 0, approvals: 1, blocks: 0, spec_versions: 1, review: null, corrects: [],
        run: 2, run_by: 'archive', removed: 0, no_progress_stops: 0, red: 0, red_to_baseline: 0,
        content: { cap: { intent: expect.stringMatching(/^[0-9a-f]{64}$/), spec: expect.stringMatching(/^[0-9a-f]{64}$/) } },
        prev: null,
      },
    }),
  ]);
  expect(read(root, 'openintend/ledger.jsonl')).not.toContain('test:reviewer');
});

test('--json reports the event', () => {
  const root = project(flow2Files('c1'));
  makeVerified(root, 'c1');
  const r = archive(root, passingRunner, true);
  expect(r.exitCode).toBe(0);
  expect(JSON.parse(r.stdout)).toMatchObject({ change: 'c1', archived: true, capabilities: ['cap'], event: { v: 3, checks: 2 } });
});

test('a failed earlier run is counted', () => {
  const root = project(flow2Files('c1'));
  approveIntentAs(root, 'c1');
  expect(runVerify({ cwd: root, change: 'c1', runner: fake({ 'check-s': 'failed' }).runner }).exitCode).toBe(1);
  makeVerified(root, 'c1');
  expect(archiveFresh(root, passingRunner).exitCode).toBe(0);
  expect(ledger(root)[0].data).toMatchObject({ verify_runs: 3, failed_runs: 1 });
});

test('a check failing at archive time: exit 1, the run recorded, canonical files and ledger untouched', () => {
  const root = project(flow2Files('c1'));
  makeVerified(root, 'c1');
  const r = archiveFresh(root, fake({ 'check-a': 'failed' }).runner);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toMatch(/c1: archive refused; verify run 2 is recorded in verify\.yaml and fidelity\.md, nothing else written/);
  expect(r.stderr).toMatch(/check-a.*failed/);
  expect(existsSync(join(root, 'openintend/intents/cap'))).toBe(false);
  expect(read(root, 'openintend/ledger.jsonl')).toBe('');
  expect(existsSync(join(root, C, 'change.yaml'))).toBe(true);
  expect(runs(root).map((run) => [run.by, run.ok])).toEqual([['verify', true], ['archive', false]]);
  expect(read(root, `${C}/fidelity.md`)).toContain('failed');
});

test('nothing verified yet is no obstacle: archive runs the checks itself', () => {
  const root = project(flow2Files('c1'));
  approveIntentAs(root, 'c1');
  expect(archive(root, passingRunner).exitCode).toBe(0);
  expect(ledger(root)[0].data).toMatchObject({ verify_runs: 1, failed_runs: 0 });
});

test('a high change with every row checked archives without a review and is recorded as not reviewed', () => {
  const root = project(flow2Files('c1', { risk: 'high', intent: HIGH_INTENT }));
  approveIntentAs(root, 'c1');
  expect(archive(root, passingRunner).exitCode).toBe(0);
  expect(ledger(root)[0].data).toMatchObject({ risk: 'high', review: null, unchecked: 0 });
  expect(read(root, 'openintend/ledger.jsonl')).not.toContain('test:reviewer');
  expect(read(root, `${DEST}/change.yaml`)).not.toMatch(/decision:|decisions:/);
  expect(existsSync(join(root, DEST, 'reviews'))).toBe(false);
});

test('a high change whose checks fail is not archived, review or not', () => {
  const failing: Runner = (command) => ({ command, status: 'failed', exitCode: 1, durationMs: 1, tail: 'boom' });
  for (const spec of [SPEC_OK, SPEC_UNCHECKED]) {
    const root = project(flow2Files('c1', { risk: 'high', intent: HIGH_INTENT, spec }));
    makeVerified(root, 'c1');
    const r = archiveFresh(root, failing);
    expect(r.exitCode).toBe(1);
    expect(existsSync(join(root, C))).toBe(true);
    expect(read(root, 'openintend/ledger.jsonl')).toBe('');
  }
});

test('a high change with an unchecked row archives with its review', () => {
  const root = project(flow2Files('c1', { risk: 'high', intent: HIGH_INTENT, spec: SPEC_UNCHECKED }));
  makeVerified(root, 'c1');
  expect(archive(root, passingRunner).exitCode).toBe(0);
  expect(ledger(root)[0].data).toMatchObject({ risk: 'high', review: { decision: 'accept-with-gaps', revisions: 1 } });
  expect(read(root, 'openintend/intents/cap/capability.yaml')).toBe('risk: high\n');
});

test('a standard change on a capability stored high is a high change', () => {
  const root = project({
    ...flow2Files('c1', { intent: HIGH_INTENT, spec: SPEC_UNCHECKED }),
    'openintend/intents/cap/intent.md': HIGH_INTENT,
    'openintend/intents/cap/spec.md': SPEC_OK,
    'openintend/intents/cap/capability.yaml': 'risk: high\n',
  });
  approveIntentAs(root, 'c1');
  expect(runVerify({ cwd: root, change: 'c1', runner: passingRunner }).exitCode).toBe(0);
  refusedBeforeRunning(root, /accept: no acceptance/);
  decideAs(root, 'c1', 'accept-with-gaps');
  expect(archive(root, passingRunner).exitCode).toBe(0);
  expect(ledger(root)[0].data).toMatchObject({ risk: 'high', review: { decision: 'accept-with-gaps', revisions: 1 } });
  expect(read(root, 'openintend/intents/cap/capability.yaml')).toBe('risk: high\n');
});

test('high with an unchecked row and no decision is refused before anything runs', () => {
  const root = project(flow2Files('c1', { risk: 'high', intent: HIGH_INTENT, spec: SPEC_UNCHECKED }));
  approveIntentAs(root, 'c1');
  expect(runVerify({ cwd: root, change: 'c1', runner: passingRunner }).exitCode).toBe(0);
  refusedBeforeRunning(root, /accept: no acceptance/);
});

test('a decision that is not an acceptance is refused', () => {
  const root = project(flow2Files('c1', { risk: 'high', intent: HIGH_INTENT, spec: SPEC_UNCHECKED }));
  makeVerified(root, 'c1');
  decideAs(root, 'c1', 'fix');
  refusedBeforeRunning(root, /accept: answered fix/);
});

test('without an approval is refused before anything runs', () => {
  const root = project(flow2Files('c1'));
  refusedBeforeRunning(root, /intent: no approval/);
});

test('an edit to the intent after approval is refused', () => {
  const root = project(flow2Files('c1'));
  makeVerified(root, 'c1');
  appendFileSync(join(root, C, 'intents/cap/intent.md'), '\nMore.\n');
  refusedBeforeRunning(root, /intent: stale/);
});

test('corrects naming a change that is not archived is refused', () => {
  const root = project(flow2Files('c1', { extra: 'corrects: [nope]\n' }));
  makeVerified(root, 'c1');
  refusedBeforeRunning(root, /"nope" is not an archived change/);
});

test('corrects naming an archived change is written to the line', () => {
  const root = project({
    ...flow2Files('c1', { extra: 'corrects: [done]\n' }),
    'openintend/ledger.jsonl': '{"v":2,"id":"done","date":"2026-11-30"}\n',
  });
  makeVerified(root, 'c1');
  expect(archive(root, passingRunner).exitCode).toBe(0);
  expect(ledger(root)[1].data).toMatchObject({ corrects: ['done'] });
});

test('a verdict line alone does not make a change archived for corrects', () => {
  const root = project({
    ...flow2Files('c1', { extra: 'corrects: [done]\n' }),
    'openintend/ledger.jsonl': '{"v":3,"type":"verdict","id":"done","date":"2026-11-30","verdict":"met","note":""}\n',
  });
  makeVerified(root, 'c1');
  refusedBeforeRunning(root, /"done" is not an archived change/);
});

// The title starts as it does so that the check of "A human and an agent" in the `openintend` spec selects it.
test('isPerformer accepts a human and an agent: a change of each archives with the same checks and the same line', () => {
  const [byAgent, byHuman] = ['agent:test', 'human'].map((implementer) => {
    const root = project(flow2Files('c1'));
    write(root, {
      [`${C}/change.yaml`]: read(root, `${C}/change.yaml`)
        .replace('implementer: agent:test', `implementer: ${implementer}`)
        .replace('implement: agent:test', `implement: ${implementer}`),
    });
    makeVerified(root, 'c1');
    const { calls, runner } = fake();
    expect(archiveFresh(root, runner).exitCode).toBe(0);
    expect(ledger(root)).toHaveLength(1);
    const line = ledger(root)[0].data as ArchiveEvent3;
    expect(line).toMatchObject({ implementer, performers: { implement: implementer } });
    const { implementer: _who, performers, ...rest } = line;
    return { calls, rest, performers: { ...performers, implement: '' } };
  });
  expect(byAgent.calls.sort()).toEqual(['check-a', 'check-s']);
  expect(byHuman).toEqual({ ...byAgent, calls: expect.arrayContaining(byAgent.calls) });
});

test('a performer named as a person is refused', () => {
  const root = project(flow2Files('c1'));
  write(root, { [`${C}/change.yaml`]: read(root, `${C}/change.yaml`).replace('spec: agent:test', 'spec: Ada') });
  makeVerified(root, 'c1');
  refusedBeforeRunning(root, /the spec performer must be "human" or "agent:<name>"/);
});

test('an implementer with a name after the agent name is refused', () => {
  const root = project(flow2Files('c1'));
  write(root, {
    [`${C}/change.yaml`]: read(root, `${C}/change.yaml`).replace('implementer: agent:test', 'implementer: "agent:x Jane Doe"'),
  });
  makeVerified(root, 'c1');
  refusedBeforeRunning(root, /implementer in change.yaml must be "human" or "agent:<name>"/);
});

test.skipIf(isRoot)('a spec-only change leaves the canonical intent.md byte-identical and does not check it', () => {
  const root = project({
    'openintend/intents/cap/intent.md': INTENT_OK,
    'openintend/intents/cap/spec.md': SPEC_OK,
    'openintend/intents/cap/capability.yaml': 'risk: standard\n',
    [`${C}/change.yaml`]:
      'id: c1\nflow: 2\nrisk: standard\nimplementer: agent:test\n' +
      'performers:\n  intent: human\n  spec: agent:test\n  implement: agent:test\ncapabilities: [cap]\n',
    [`${C}/specs/cap/spec.md`]: `${SPEC_OK}## Assumptions\n### Assumption: Z\nWhy.\n`,
  });
  const intent = join(root, 'openintend/intents/cap/intent.md');
  chmodSync(intent, 0o444);
  try {
    makeVerified(root, 'c1');
    const r = archive(root, passingRunner);
    expect(r.exitCode).toBe(0);
    expect(read(root, 'openintend/intents/cap/intent.md')).toBe(INTENT_OK);
    expect(read(root, 'openintend/intents/cap/spec.md')).toBe(`${SPEC_OK}## Assumptions\n### Assumption: Z\nWhy.\n`);
    expect(ledger(root)[0].data).toMatchObject({ outcomes: 0, criteria: 0, checks: 0, assumptions: 1 });
  } finally {
    chmodSync(intent, 0o644);
  }
});

test('a second archive is a no-op', () => {
  const root = project(flow2Files('c1'));
  makeVerified(root, 'c1');
  expect(archive(root, passingRunner).exitCode).toBe(0);
  const before = snapshot(root);
  const { calls, runner } = fake();
  const again = archive(root, runner);
  expect(again.exitCode).toBe(0);
  expect(again.stdout).toContain('already archived');
  expect(calls).toEqual([]);
  expect(snapshot(root)).toEqual(before);
});

test('a change without flow: 2 archives as before and runs no check', () => {
  const root = project(changeFiles('c1'));
  makeReady(root, 'c1');
  const { calls, runner } = fake();
  const r = archive(root, runner);
  expect(r.exitCode).toBe(0);
  expect(calls).toEqual([]);
  expect(ledger(root)[0].data).toMatchObject({ v: 2, decision: 'accept' });
  expect(existsSync(join(root, 'openintend/intents/cap/spec.md'))).toBe(false);
});

// Bound to what was verified and reviewed: files that change while the checks run are not published.

test('a spec edited while the checks run is refused and nothing is published', () => {
  const root = project(flow2Files('c1'));
  makeVerified(root, 'c1');
  let edited = false;
  const { runner } = fake({}, () => {
    if (edited) return;
    edited = true;
    appendFileSync(join(root, C, 'specs/cap/spec.md'), '## Assumptions\n### Assumption: Z\nWhy.\n');
  });
  const r = archiveFresh(root, runner);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toMatch(/changed while the checks ran/);
  expect(existsSync(join(root, 'openintend/intents/cap'))).toBe(false);
  expect(read(root, 'openintend/ledger.jsonl')).toBe('');
  expect(existsSync(join(root, C, 'change.yaml'))).toBe(true);
});

test('change.yaml edited while the checks run is refused', () => {
  const root = project(flow2Files('c1'));
  makeVerified(root, 'c1');
  const file = join(root, C, 'change.yaml');
  const { runner } = fake({}, () => writeFileSync(file, read(root, `${C}/change.yaml`).replace('implementer: agent:test', 'implementer: agent:other')));
  const r = archiveFresh(root, runner);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toMatch(/changed while the checks ran/);
  expect(read(root, 'openintend/ledger.jsonl')).toBe('');
});

test('a publish target blocked while the checks run is refused', () => {
  const root = project(flow2Files('c1'));
  makeVerified(root, 'c1');
  const { runner } = fake({}, () => mkdirSync(join(root, 'openintend/intents/cap/spec.md'), { recursive: true }));
  const r = archiveFresh(root, runner);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toMatch(/openintend\/intents\/cap\/spec\.md is a folder/);
  expect(read(root, 'openintend/ledger.jsonl')).toBe('');
  expect(existsSync(join(root, C, 'change.yaml'))).toBe(true);
});

// Publish targets and the destination, checked before anything runs.

test.each([
  ['intent.md', 'intent'],
  ['spec.md', 'spec'],
  ['capability.yaml', 'risk'],
])('a folder at the canonical %s is refused before anything runs', (name, what) => {
  const root = project(flow2Files('c1'));
  makeVerified(root, 'c1');
  write(root, { [`openintend/intents/cap/${name}/x`]: 'x\n' });
  refusedBeforeRunning(
    root,
    new RegExp(`cap: openintend/intents/cap/${name.replace('.', '\\.')} is a folder, not a file; archive cannot write the capability's ${what} there`),
  );
});

test('a link to nothing at the canonical spec.md is refused', () => {
  const root = project(flow2Files('c1'));
  makeVerified(root, 'c1');
  mkdirSync(join(root, 'openintend/intents/cap'), { recursive: true });
  symlinkSync(join(root, 'missing'), join(root, 'openintend/intents/cap/spec.md'));
  refusedBeforeRunning(root, /cap: openintend\/intents\/cap\/spec\.md is a link to nothing, not a file; archive cannot write the capability's spec there/);
});

test('a canonical spec.md that links outside the project is refused and the outside file is kept', () => {
  const away = realpathSync(mkdtempSync(join(tmpdir(), 'outside-')));
  writeFileSync(join(away, 'spec.md'), 'NOT PART OF THIS PROJECT\n');
  const root = project(flow2Files('c1'));
  makeVerified(root, 'c1');
  mkdirSync(join(root, 'openintend/intents/cap'), { recursive: true });
  symlinkSync(join(away, 'spec.md'), join(root, 'openintend/intents/cap/spec.md'));
  refusedBeforeRunning(root, /cap: openintend\/intents\/cap\/spec\.md is a link to a path outside the project; archive writes only inside it/);
  expect(readFileSync(join(away, 'spec.md'), 'utf8')).toBe('NOT PART OF THIS PROJECT\n');
});

test('openintend/intents linked outside the project is refused before anything runs', () => {
  const away = realpathSync(mkdtempSync(join(tmpdir(), 'outside-')));
  const root = project(flow2Files('c1'));
  makeVerified(root, 'c1');
  symlinkSync(away, join(root, 'openintend/intents'));
  refusedBeforeRunning(root, /cap: openintend\/intents is a link to a path outside the project; archive writes only inside it/);
  expect(snapshot(away)).toEqual({});
});

test('a folder at capability.yaml and a missing decision on a high change are both reported', () => {
  const root = project({
    ...flow2Files('c1', { risk: 'high', intent: HIGH_INTENT, spec: SPEC_UNCHECKED }),
    'openintend/intents/cap/intent.md': HIGH_INTENT,
    'openintend/intents/cap/spec.md': SPEC_OK,
    'openintend/intents/cap/capability.yaml/x': 'x\n',
  });
  approveIntentAs(root, 'c1');
  refusedBeforeRunning(root, /capability\.yaml is a folder/, /accept: no acceptance/);
});

test('a folder at capability.yaml on a standard change touching a capability stored high: both reported', () => {
  const root = project({
    ...flow2Files('c1'),
    [`${C}/intents/other/intent.md`]: HIGH_INTENT,
    [`${C}/specs/other/spec.md`]: SPEC_UNCHECKED,
    'openintend/intents/cap/intent.md': INTENT_OK,
    'openintend/intents/cap/spec.md': SPEC_OK,
    'openintend/intents/cap/capability.yaml/x': 'x\n',
    'openintend/intents/other/intent.md': HIGH_INTENT,
    'openintend/intents/other/spec.md': SPEC_OK,
    'openintend/intents/other/capability.yaml': 'risk: high\n',
  });
  approveIntentAs(root, 'c1');
  refusedBeforeRunning(root, /cap\/capability\.yaml is a folder/, /accept: no acceptance/);
});

test('a folder at capability.yaml on a standard change: the review is reported as not checked', () => {
  const root = project({
    ...flow2Files('c1'),
    'openintend/intents/cap/intent.md': INTENT_OK,
    'openintend/intents/cap/spec.md': SPEC_OK,
    'openintend/intents/cap/capability.yaml/x': 'x\n',
  });
  approveIntentAs(root, 'c1');
  const r = refusedBeforeRunning(
    root,
    /cap\/capability\.yaml is a folder/,
    /accept not checked: the risk stored for cap cannot be read/,
  );
  expect(r.stderr).not.toMatch(/no review/);
});

test('a capability folder that is a file is refused and its risk is not read', () => {
  const root = project({ ...flow2Files('c1'), 'openintend/intents/cap': 'x\n' });
  approveIntentAs(root, 'c1');
  refusedBeforeRunning(root, /cap: openintend\/intents\/cap is a file, not a folder/, /accept not checked: the risk stored for cap cannot be read/);
});

test.skipIf(isRoot)('an unwritable openintend/changes is refused with the old message', () => {
  const root = project(flow2Files('c1'));
  makeVerified(root, 'c1');
  const dir = join(root, 'openintend/changes');
  chmodSync(dir, 0o500);
  try {
    refusedBeforeRunning(root, /openintend\/changes cannot be written \(EACCES\); archive cannot move the change out of it/);
  } finally {
    chmodSync(dir, 0o755);
  }
});

test('an occupied dated archive folder is refused with the old message', () => {
  const root = project(flow2Files('c1'));
  makeVerified(root, 'c1');
  write(root, { [`${DEST}/x`]: 'x\n' });
  refusedBeforeRunning(root, /the archive folder for 2026-12-02-c1 already exists/);
});

test('an intent without a spec is refused before anything runs', () => {
  const root = project(flow2Files('c1', { spec: null }));
  approveIntentAs(root, 'c1');
  refusedBeforeRunning(root, /cap has an intent but no spec/);
});

test('a modified outcome that only the canonical spec serves is refused before anything runs', () => {
  const files = flow2Files('c1', { spec: null });
  delete files[`${C}/intents/cap/intent.md`];
  const root = project({
    ...files,
    [`${C}/intents/cap/delta.md`]: '# Delta: cap\n## MODIFIED Outcomes\n### Outcome: O\nSomething else is true.\n',
    'openintend/intents/cap/intent.md': INTENT_OK,
    'openintend/intents/cap/spec.md': SPEC_OK,
  });
  approveIntentAs(root, 'c1');
  refusedBeforeRunning(root, /cap: outcome "O" is changed by c1 but no criterion of the change's own spec serves it/);
  expect(read(root, 'openintend/intents/cap/intent.md')).toBe(INTENT_OK);
});

test('the archive line records what the loop cost', () => {
  const root = project(flow2Files('c1'));
  const dir = join(root, C);
  const at = (minute: number) => `2026-12-01T10:0${minute}:00.000Z`;
  approveIntentAs(root, 'c1', 'test:reviewer', new Date(at(0)));
  appendEvent(dir, { at: at(1), type: 'round', run: null });
  expect(runVerify({ cwd: root, change: 'c1', runner: passingRunner }).exitCode).toBe(0);
  appendEvent(dir, { at: at(2), type: 'round', run: 1 });
  // A second version of the spec: the same criterion, reworded.
  write(root, { [`${C}/specs/cap/spec.md`]: SPEC_OK.replace('It SHALL work.', 'It SHALL work every time.') });
  expect(runVerify({ cwd: root, change: 'c1', runner: passingRunner }).exitCode).toBe(0);
  appendEvent(dir, { at: at(3), type: 'block', reason: 'O and A cannot both hold', item: 'A' });
  appendEvent(dir, { at: at(3), type: 'stop', reason: 'blocked' });
  approveIntentAs(root, 'c1', 'test:reviewer', new Date(at(4)));
  // Every round is counted, those before the second approval too.
  appendEvent(dir, { at: at(5), type: 'round', run: 2 });

  expect(archiveFresh(root, passingRunner).exitCode).toBe(0);
  const line = read(root, 'openintend/ledger.jsonl').trimEnd();
  // The archive's own run is on the second version of the spec: still two versions.
  expect(line).toContain('"verify_runs":3,"failed_runs":0,"rounds":3,"approvals":2,"blocks":1,"spec_versions":2,"review":null');
  expect(formatLine(ledger(root)[0].data as unknown as ArchiveEvent3)).toBe(line);
  // The loop record moves to the archive with the change.
  expect(read(root, `${DEST}/loop.yaml`)).toContain('type: block');
});

test('a change that never asked the loop has zero rounds and blocks', () => {
  const root = project(flow2Files('c1'));
  makeVerified(root, 'c1');
  expect(existsSync(join(root, C, 'loop.yaml'))).toBe(false);
  expect(archive(root, passingRunner).exitCode).toBe(0);
  expect(read(root, 'openintend/ledger.jsonl')).toContain('"failed_runs":0,"rounds":0,"approvals":1,"blocks":0,"spec_versions":1,"review":null');
  expect(ledger(root)[0].data).toMatchObject({ rounds: 0, approvals: 1, blocks: 0, spec_versions: 1 });
});

// --- scenario classes ---------------------------------------------------------

const BASELINE_SPEC = SPEC_OK.replace('- CHECK: `check-s`\n', '- CHECK: `check-s`\n- BASELINE: an existing test shows it already\n');

test('archive line counts the baselines', () => {
  const root = project(flow2Files('c1', { spec: BASELINE_SPEC }));
  makeVerified(root, 'c1');
  expect(archive(root, passingRunner).exitCode).toBe(0);
  expect(ledger(root)[0].data).toMatchObject({ assumptions: 0, baselines: 1 });
  expect(read(root, 'openintend/ledger.jsonl')).toContain('"assumptions":0,"baselines":1,"verify_runs"');
});

test('a first archive adopts a passing test as a baseline', () => {
  const root = project(flow2Files('c1', { spec: BASELINE_SPEC }));
  approveIntentAs(root, 'c1');
  const verified = runVerify({ cwd: root, change: 'c1', runner: passingRunner });
  expect(verified.exitCode).toBe(0);
  expect(read(root, `${C}/fidelity.md`)).toContain('| cap | scenario | S | `check-s` | passed | yes | baseline |');
  expect(archive(root, passingRunner).exitCode).toBe(0);
  expect(read(root, 'openintend/intents/cap/spec.md')).toContain('- BASELINE: an existing test shows it already\n');
});

test('any mix of classes verifies and archives', () => {
  // On the canonical capability: S kept (regression), A's check changed with a BASELINE line, T added (new).
  const files = flow2Files('c1', { spec: null });
  delete files[`${C}/intents/cap/intent.md`];
  const delta =
    '# Spec delta: cap\n## MODIFIED Criteria\n### Criterion: C\nServes: O\nIt SHALL work.\n' +
    '#### Scenario: S\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: `check-s`\n' +
    '#### Scenario: T\n- WHEN d\n- THEN e\n- CHECK: `check-t`\n' +
    '## MODIFIED Constraint Checks\n### Constraint: A\n- CHECK: `check-a2`\n- BASELINE: already held\n';
  const root = project({
    ...files,
    'openintend/intents/cap/intent.md': INTENT_OK,
    'openintend/intents/cap/spec.md': SPEC_OK,
    'openintend/intents/cap/capability.yaml': 'risk: standard\n',
    [`${C}/specs/cap/delta.md`]: delta,
  });
  makeVerified(root, 'c1');
  const fidelity = read(root, `${C}/fidelity.md`);
  expect(fidelity).toContain('| regression |');
  expect(fidelity).toContain('| new |');
  expect(fidelity).toContain('| baseline |');
  const { calls, runner } = fake();
  expect(archiveFresh(root, runner).exitCode).toBe(0);
  expect(calls.sort()).toEqual(['check-a2', 'check-s', 'check-t']);
  expect(ledger(root)[0].data).toMatchObject({ baselines: 1, review: null });
});
