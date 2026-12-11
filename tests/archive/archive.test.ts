import { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { loadChange, saveChange } from '../../src/change/load.js';
import { isPerformer } from '../../src/archive/preflight.js';
import { runArchive } from '../../src/commands/archive.js';
import { runValidate } from '../../src/commands/validate.js';
import { applyDelta, parseDelta } from '../../src/intent/delta.js';
import { parseIntent } from '../../src/intent/parse.js';
import { readLedger } from '../../src/ledger.js';
import { approveAs, cli } from '../helpers/cli.js';
import { changeFiles, flow2Files, HIGH_OK, LOW_OK, project, snapshot, STANDARD_OK, write } from '../helpers/project.js';
import { fillReport, makeReady, reviewAs } from '../helpers/workflow.js';

const NOW = new Date('2026-11-22T09:00:00Z');
const archive = (root: string, id = 'c1') => runArchive({ cwd: root, change: id, now: NOW });
const ledger = (root: string) => readLedger(readFileSync(join(root, 'openintend/ledger.jsonl'), 'utf8'));
const read = (root: string, path: string) => readFileSync(join(root, path), 'utf8');

/** Run archive expecting a refusal that leaves the project byte-identical. */
function refused(root: string, pattern: RegExp) {
  const before = snapshot(root);
  const r = archive(root);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toMatch(pattern);
  expect(snapshot(root)).toEqual(before);
}

test('a new capability is published with its risk, history and one ledger event', () => {
  const root = project(changeFiles('c1'));
  makeReady(root, 'c1');
  const r = archive(root);
  expect(r.exitCode).toBe(0);
  expect(read(root, 'openintend/intents/cap/intent.md')).toBe(STANDARD_OK);
  expect(read(root, 'openintend/intents/cap/capability.yaml')).toBe('risk: standard\n');
  expect(existsSync(join(root, 'openintend/changes/c1'))).toBe(false);
  const archived = 'openintend/changes/archive/2026-11-22-c1';
  expect(existsSync(join(root, archived, 'reviews/01/fidelity.md'))).toBe(true);
  expect(existsSync(join(root, archived, 'change.yaml'))).toBe(true);
  expect(ledger(root)).toEqual([
    expect.objectContaining({
      kind: 'event', id: 'c1',
      data: {
        v: 2, id: 'c1', date: '2026-11-22', risk: 'standard', implementer: 'agent:test',
        performers: { intent: 'human', design: 'agent:test', tasks: 'agent:test', implement: 'agent:test' },
        completeness: 100, correctness: 100, consistency: 90, alignment: 95, overall: 90,
        decision: 'accept', revisions: 1, prev: null,
      },
    }),
  ]);
  expect(runValidate({ cwd: root }).exitCode).toBe(0);
}, 30_000);

test('the ledger holds no reviewer names', () => {
  const root = project(changeFiles('c1'));
  makeReady(root, 'c1');
  archive(root);
  expect(read(root, 'openintend/ledger.jsonl')).not.toContain('test:reviewer');
});

test('archiving again exits 0 and writes nothing', () => {
  const root = project(changeFiles('c1'));
  makeReady(root, 'c1');
  archive(root);
  const before = snapshot(root);
  const again = archive(root);
  expect(again.exitCode).toBe(0);
  expect(again.stdout).toContain('already archived');
  expect(snapshot(root)).toEqual(before);
});

test('unknown change exits 2', () => {
  expect(archive(project(), 'nope').exitCode).toBe(2);
});

test.each(['intent', 'design', 'tasks', 'fidelity', 'archive'] as const)(
  'refused without a current %s approval',
  (step) => {
    const root = project(changeFiles('c1'));
    makeReady(root, 'c1');
    const change = loadChange(root, 'c1');
    change.approvals = change.approvals.filter((a) => a.step !== step);
    saveChange(change);
    refused(root, new RegExp(step));
  },
);

test('refused with no review', () => {
  const root = project(changeFiles('c1'));
  approveAs(root, 'c1', ['intent', 'design', 'tasks']);
  refused(root, /review/);
});

test.each(['correct', 'reopen'] as const)('refused when the latest review decided %s', (decision) => {
  const root = project(changeFiles('c1'));
  makeReady(root, 'c1');
  write(root, {
    'openintend/changes/c1/fidelity.md': read(root, 'openintend/changes/c1/fidelity.md').replace('commit 1', 'commit 2'),
  });
  reviewAs(root, 'c1', decision);
  refused(root, /latest review/);
});

test('refused when the canonical base changed after archive approval', () => {
  const root = project({ ...changeFiles('c1'), 'openintend/intents/cap/intent.md': STANDARD_OK });
  makeReady(root, 'c1');
  writeFileSync(join(root, 'openintend/intents/cap/intent.md'), STANDARD_OK.replace('why', 'edited elsewhere'));
  refused(root, /base changed/);
});

test('refused when an intent does not validate at the risk it would be stored with', () => {
  const root = project(changeFiles('c1', { intent: LOW_OK, risk: 'standard' }));
  makeReady(root, 'c1');
  refused(root, /missing-element/);
});

test('refused when a performer is not "human" or "agent:<name>"', () => {
  const root = project(changeFiles('c1'));
  write(root, {
    'openintend/changes/c1/change.yaml': read(root, 'openintend/changes/c1/change.yaml').replace('intent: human', 'intent: Ada Lovelace'),
  });
  makeReady(root, 'c1');
  refused(root, /performer/);
});

test.each(['agent:x Jane Doe', 'agent:x\nreviews: []', 'agent:', 'agent: x', 'Jane Doe', 'human ', ''])(
  'isPerformer refuses %j',
  (value) => expect(isPerformer(value)).toBe(false),
);

test.each(['human', 'agent:claude'])('isPerformer accepts %j', (value) => expect(isPerformer(value)).toBe(true));

test('refused when the implementer has a name after the agent name', () => {
  const root = project(changeFiles('c1'));
  write(root, {
    'openintend/changes/c1/change.yaml': read(root, 'openintend/changes/c1/change.yaml').replace(
      'implementer: agent:test',
      'implementer: "agent:x Jane Doe"',
    ),
  });
  makeReady(root, 'c1');
  refused(root, /implementer in change.yaml must be "human" or "agent:<name>"/);
});

test('replacing one capability and adding another', () => {
  const replacement = STANDARD_OK.replace('why', 'a better why');
  const root = project({
    ...changeFiles('c1', { capability: 'old', intent: replacement }),
    'openintend/changes/c1/intents/group/new/intent.md': STANDARD_OK,
    'openintend/intents/old/intent.md': STANDARD_OK,
  });
  makeReady(root, 'c1');
  expect(archive(root).exitCode).toBe(0);
  expect(read(root, 'openintend/intents/old/intent.md')).toBe(replacement);
  expect(read(root, 'openintend/intents/group/new/intent.md')).toBe(STANDARD_OK);
  expect(ledger(root)).toHaveLength(1);
});

test('stored risk never falls when a capability is replaced', () => {
  const root = project({
    ...changeFiles('c1', { risk: 'low' }),
    'openintend/intents/cap/intent.md': STANDARD_OK,
    'openintend/intents/cap/capability.yaml': 'risk: high\n',
  });
  write(root, {
    'openintend/changes/c1/intents/cap/intent.md': STANDARD_OK + '## Ethical Considerations\nNone.\n',
  });
  makeReady(root, 'c1');
  expect(archive(root).exitCode).toBe(0);
  expect(read(root, 'openintend/intents/cap/capability.yaml')).toBe('risk: high\n');
});

test('a replaced capability with no stored risk keeps at least the project default', () => {
  const root = project({ ...changeFiles('c1', { risk: 'low' }), 'openintend/intents/cap/intent.md': STANDARD_OK });
  makeReady(root, 'c1');
  expect(archive(root).exitCode).toBe(0);
  expect(read(root, 'openintend/intents/cap/capability.yaml')).toBe('risk: standard\n');
});

test('low risk without scenarios archives unscored and validates in a standard project', () => {
  const root = project(changeFiles('c1', { intent: LOW_OK, risk: 'low' }));
  makeReady(root, 'c1');
  expect(archive(root).exitCode).toBe(0);
  expect(read(root, 'openintend/intents/cap/capability.yaml')).toBe('risk: low\n');
  expect(ledger(root)[0].data).toMatchObject({ correctness: null, overall: null, completeness: 100 });
  const validated = runValidate({ cwd: root });
  expect(validated.exitCode).toBe(0);
  expect(validated.stdout).toContain('1 file(s), 0 error(s)');
}, 30_000);

test('an accepted deviation is in the event and the archived review', () => {
  const root = project(changeFiles('c1'));
  approveAs(root, 'c1', ['intent', 'design', 'tasks']);
  fillReport(root, 'c1');
  const file = join(root, 'openintend/changes/c1/fidelity.md');
  writeFileSync(file, readFileSync(file, 'utf8').replace('| C › S | met | test |', '| C › S | unmet | fails on empty input |'));
  reviewAs(root, 'c1', 'accept-deviation', 'empty input is out of scope for now');
  approveAs(root, 'c1', ['fidelity', 'archive']);
  expect(archive(root).exitCode).toBe(0);
  expect(ledger(root)[0].data).toMatchObject({ decision: 'accept-deviation', correctness: 0, overall: 0 });
  expect(read(root, 'openintend/changes/archive/2026-11-22-c1/fidelity.md')).toContain(
    '- Reason: empty input is out of scope for now',
  );
});

test('both revisions are archived after a reopen', () => {
  const root = project(changeFiles('c1'));
  approveAs(root, 'c1', ['intent', 'design', 'tasks']);
  fillReport(root, 'c1');
  reviewAs(root, 'c1', 'reopen', 'misses the goal');
  refused(root, /./);
  write(root, { 'openintend/changes/c1/intents/cap/intent.md': STANDARD_OK.replace('why', 'the real why') });
  approveAs(root, 'c1', ['intent', 'design', 'tasks']);
  fillReport(root, 'c1', 'commit 2');
  reviewAs(root, 'c1');
  approveAs(root, 'c1', ['fidelity', 'archive']);
  expect(archive(root).exitCode).toBe(0);
  const archived = join(root, 'openintend/changes/archive/2026-11-22-c1');
  expect(readdirSync(join(archived, 'reviews'))).toEqual(['01', '02']);
  expect(readFileSync(join(archived, 'reviews/01/intents/cap/intent.md'), 'utf8')).toBe(STANDARD_OK);
  expect(ledger(root)[0].data).toMatchObject({ revisions: 2, decision: 'accept' });
});

test('existing ledger lines are untouched and a legacy row with the same name counts as archived', () => {
  const legacy = '{"date":"2026-11-21","change":"old","risk":"standard","overall":90}\n';
  const root = project({ ...changeFiles('c1'), 'openintend/ledger.jsonl': legacy });
  makeReady(root, 'c1');
  archive(root);
  expect(read(root, 'openintend/ledger.jsonl').startsWith(legacy)).toBe(true);
  expect(ledger(root)).toHaveLength(2);
  expect(archive(root, 'old').stdout).toContain('already archived');
});

test('json output and the built binary', () => {
  const root = project(changeFiles('c1'));
  const refusedRun = cli(root, ['archive', 'c1', '--json']);
  expect(refusedRun.exitCode).toBe(1);
  expect(JSON.parse(refusedRun.stdout)).toMatchObject({ change: 'c1', archived: false });
  expect(JSON.parse(refusedRun.stdout).refusals.length).toBeGreaterThan(0);
  makeReady(root, 'c1');
  const ok = cli(root, ['archive', 'c1', '--json']);
  expect(ok.exitCode).toBe(0);
  expect(JSON.parse(ok.stdout)).toMatchObject({ change: 'c1', archived: true, capabilities: ['cap'] });
}, 30_000);

const ADD_NEW = '# Delta: cap\n## ADDED Criteria\n### Criterion: New\nIt SHALL be new.\n#### Scenario: N\nWHEN x THEN y\n';
const MODIFY_C = '# Delta: cap\n## MODIFIED Criteria\n### Criterion: C\nIt SHALL work better.\n#### Scenario: S\nWHEN a THEN c\n';

/** An open change whose only capability `cap` is a delta against a canonical intent. */
function deltaProject(delta: string, canonical = STANDARD_OK, storedRisk = 'standard', changeRisk = 'standard') {
  const files = changeFiles('c1', { risk: changeRisk });
  delete files['openintend/changes/c1/intents/cap/intent.md'];
  return project({
    ...files,
    'openintend/intents/cap/intent.md': canonical,
    'openintend/intents/cap/capability.yaml': `risk: ${storedRisk}\n`,
    'openintend/changes/c1/intents/cap/delta.md': delta,
  });
}

test('a delta adding a criterion archives the merged text with earlier criteria byte-identical', () => {
  const root = deltaProject(ADD_NEW);
  makeReady(root, 'c1');
  const r = archive(root);
  expect(r.exitCode).toBe(0);
  const merged = read(root, 'openintend/intents/cap/intent.md');
  expect(merged).toBe(applyDelta(STANDARD_OK, parseDelta(ADD_NEW)));
  const upToInsertion = STANDARD_OK.slice(0, STANDARD_OK.indexOf('## Validation'));
  expect(merged.startsWith(upToInsertion)).toBe(true);
  expect(parseIntent(merged).criteria.map((c) => c.name)).toEqual(['C', 'New']);
  expect(ledger(root)).toHaveLength(1);
});

test('a delta that no longer fits is refused and leaves the project unchanged', () => {
  const root = deltaProject(MODIFY_C);
  makeReady(root, 'c1');
  write(root, { 'openintend/intents/cap/intent.md': STANDARD_OK.replace('Criterion: C', 'Criterion: Renamed') });
  refused(root, /cap: delta-item-missing/);
});

test('a delta is refused when the canonical base changed after archive approval', () => {
  const root = deltaProject(ADD_NEW);
  makeReady(root, 'c1');
  write(root, { 'openintend/intents/cap/intent.md': STANDARD_OK.replace('why', 'edited elsewhere') });
  refused(root, /the canonical base changed/);
});

test('stored risk never falls when a delta is archived', () => {
  const root = deltaProject(ADD_NEW, HIGH_OK, 'high', 'standard');
  makeReady(root, 'c1');
  expect(archive(root).exitCode).toBe(0);
  expect(read(root, 'openintend/intents/cap/capability.yaml')).toBe('risk: high\n');
});

test('a merged intent that does not validate at its stored risk is refused', () => {
  const root = deltaProject(ADD_NEW, STANDARD_OK, 'high', 'standard');
  makeReady(root, 'c1');
  refused(root, /cap: missing-element at risk "high"/);
});

test('one change with a delta for one capability and a complete file for another', () => {
  const files = changeFiles('c1', { capability: 'b' });
  const root = project({
    ...files,
    'openintend/intents/a/intent.md': STANDARD_OK,
    'openintend/intents/a/capability.yaml': 'risk: standard\n',
    'openintend/changes/c1/intents/a/delta.md': ADD_NEW.replace('Delta: cap', 'Delta: a'),
  });
  makeReady(root, 'c1');
  expect(archive(root).exitCode).toBe(0);
  expect(parseIntent(read(root, 'openintend/intents/a/intent.md')).criteria.map((c) => c.name)).toEqual(['C', 'New']);
  expect(read(root, 'openintend/intents/b/intent.md')).toBe(STANDARD_OK);
  expect(read(root, 'openintend/intents/b/capability.yaml')).toBe('risk: standard\n');
  expect(existsSync(join(root, 'openintend/intents/a/delta.md'))).toBe(false);
  expect(ledger(root)).toHaveLength(1);
});

test('the archived change folder keeps the delta, not the merge', () => {
  const root = deltaProject(ADD_NEW);
  makeReady(root, 'c1');
  expect(archive(root).exitCode).toBe(0);
  const archived = 'openintend/changes/archive/2026-11-22-c1/intents/cap';
  expect(read(root, `${archived}/delta.md`)).toBe(ADD_NEW);
  expect(existsSync(join(root, archived, 'intent.md'))).toBe(false);
});

const reservedRefusal = (capability: string, name: string) =>
  new RegExp(
    `${capability.replace(/\./g, '\\.')}: "${name.replace(/\./g, '\\.')}" is a file name Intent Verification Kit uses in a capability folder and cannot be a capability name`,
  );

test('a nested capability named delta.md is refused', () => {
  const root = project({ ...changeFiles('c1'), 'openintend/changes/c1/intents/cap/delta.md/intent.md': STANDARD_OK });
  makeReady(root, 'c1');
  refused(root, reservedRefusal('cap/delta.md', 'delta.md'));
  expect(existsSync(join(root, 'openintend/intents/cap'))).toBe(false);
});

test('capability zed and a nested zed/capability.yaml with no canonical file: refused, nothing written', () => {
  const root = project({
    ...changeFiles('c1', { capability: 'zed' }),
    'openintend/changes/c1/intents/zed/capability.yaml/intent.md': STANDARD_OK,
  });
  makeReady(root, 'c1');
  refused(root, reservedRefusal('zed/capability.yaml', 'capability.yaml'));
  expect(existsSync(join(root, 'openintend/intents/zed'))).toBe(false);
});

test.each(['intent.md', 'delta.md', 'spec.md', 'capability.yaml'])(
  'a capability with a segment named %s is refused with the other refusals',
  (name) => {
    const root = project({
      ...changeFiles('c1', { capability: 'abc' }),
      [`openintend/changes/c1/intents/${name}/x/intent.md`]: STANDARD_OK,
    });
    makeReady(root, 'c1');
    const before = snapshot(root);
    const r = archive(root);
    expect(r.exitCode).toBe(1);
    expect(r.stderr).toMatch(reservedRefusal(`${name}/x`, name));
    expect(snapshot(root)).toEqual(before);
  },
);

test('a reserved name in another case is refused', () => {
  const root = project({
    ...changeFiles('c1', { capability: 'zed' }),
    'openintend/changes/c1/intents/zed/CAPABILITY.yaml/intent.md': STANDARD_OK,
  });
  makeReady(root, 'c1');
  refused(root, reservedRefusal('zed/CAPABILITY.yaml', 'CAPABILITY.yaml'));
});

test('a reserved segment only in specs/ or capabilities: of a flow-2 change is refused too', () => {
  const root = project({
    ...flow2Files('c1', { extra: 'capabilities: [cap/delta.md]\n' }),
    'openintend/changes/c1/specs/cap/capability.yaml/spec.md': 'x\n',
  });
  const before = snapshot(root);
  const r = archive(root);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toMatch(reservedRefusal('cap/capability.yaml', 'capability.yaml'));
  expect(r.stderr).toMatch(reservedRefusal('cap/delta.md', 'delta.md'));
  expect(snapshot(root)).toEqual(before);
});

test('refused when the canonical intent.md of a capability is a folder', () => {
  const root = project({ ...changeFiles('c1'), 'openintend/intents/cap/intent.md/intent.md': STANDARD_OK });
  makeReady(root, 'c1');
  refused(root, /cap: openintend\/intents\/cap\/intent\.md is a folder, not a file/);
});

test('a folder in the way of one capability refuses the whole archive, even capabilities sorted before it', () => {
  const root = project({
    'openintend/intents/zed/intent.md/intent.md': STANDARD_OK,
    ...changeFiles('c1', { capability: 'zed' }),
    'openintend/changes/c1/intents/abc/intent.md': STANDARD_OK,
  });
  makeReady(root, 'c1');
  refused(root, /zed: openintend\/intents\/zed\/intent\.md is a folder/);
  expect(existsSync(join(root, 'openintend/intents/abc'))).toBe(false);
});

test.each([
  ['a replaced capability', { 'openintend/intents/cap/intent.md': STANDARD_OK }],
  ['a new capability', {}],
])('refused when capability.yaml of %s is a folder', (_, canonical) => {
  const root = project({
    ...canonical,
    'openintend/intents/cap/capability.yaml/intent.md': STANDARD_OK,
    ...changeFiles('c1'),
  });
  makeReady(root, 'c1');
  refused(root, /cap: openintend\/intents\/cap\/capability\.yaml is a folder, not a file/);
});

test('a dangling link at a publish target refuses the whole archive, even capabilities sorted before it', () => {
  const root = project({
    ...changeFiles('c1', { capability: 'zed' }),
    'openintend/changes/c1/intents/abc/intent.md': STANDARD_OK,
  });
  mkdirSync(join(root, 'openintend/intents/zed'), { recursive: true });
  symlinkSync(join(root, 'missing/parent/intent.md'), join(root, 'openintend/intents/zed/intent.md'));
  makeReady(root, 'c1');
  refused(root, /zed: openintend\/intents\/zed\/intent\.md is a link to nothing, not a file/);
  expect(existsSync(join(root, 'openintend/intents/abc'))).toBe(false);
});

test('a blocked intent.md and an intent that does not validate are both refused in one run', () => {
  const root = project({
    ...changeFiles('c1', { intent: LOW_OK, risk: 'standard' }),
    'openintend/intents/cap/intent.md/intent.md': STANDARD_OK,
  });
  makeReady(root, 'c1');
  refused(root, /intent\.md is a folder[\s\S]*cap: missing-element|cap: missing-element[\s\S]*intent\.md is a folder/);
});

test('a blocked capability.yaml and a delta that no longer fits are both refused in one run', () => {
  const root = deltaProject(MODIFY_C);
  makeReady(root, 'c1');
  write(root, { 'openintend/intents/cap/intent.md': STANDARD_OK.replace('Criterion: C', 'Criterion: Renamed') });
  rmSync(join(root, 'openintend/intents/cap/capability.yaml'));
  write(root, { 'openintend/intents/cap/capability.yaml/intent.md': STANDARD_OK });
  refused(root, /capability\.yaml is a folder[\s\S]*cap: delta-item-missing|cap: delta-item-missing[\s\S]*capability\.yaml is a folder/);
});

test('a looped link at a publish target is refused with its path and the scan goes on', () => {
  const root = project({
    ...changeFiles('c1', { capability: 'zed' }),
    'openintend/changes/c1/intents/abc/intent.md': STANDARD_OK,
    'openintend/intents/abc/capability.yaml/intent.md': STANDARD_OK,
  });
  mkdirSync(join(root, 'openintend/intents/zed'), { recursive: true });
  const loop = join(root, 'openintend/intents/zed/intent.md');
  symlinkSync(loop, loop);
  makeReady(root, 'c1');
  refused(root, /abc: openintend\/intents\/abc\/capability\.yaml is a folder[\s\S]*zed: openintend\/intents\/zed\/intent\.md cannot be inspected \(ELOOP\)/);
});

/** A change that writes "zed" and a new capability "abc", which sorts first. */
const twoCapabilities = (extra: Record<string, string> = {}) =>
  project({
    ...changeFiles('c1', { capability: 'zed' }),
    'openintend/changes/c1/intents/abc/intent.md': STANDARD_OK,
    ...extra,
  });

/** Root ignores permission bits, so the write-access tests cannot fail there. */
const asRoot = process.getuid?.() === 0;

/** Run `body` with `path` set to `mode`, then put the old mode back so cleanup works. */
function withMode(root: string, path: string, mode: number, body: () => void) {
  const full = join(root, path);
  const old = lstatSync(full).mode & 0o777;
  chmodSync(full, mode);
  try {
    body();
  } finally {
    chmodSync(full, old);
  }
}

test('a dangling link as the canonical capability folder refuses the whole archive', () => {
  const root = twoCapabilities();
  makeReady(root, 'c1');
  mkdirSync(join(root, 'openintend/intents'), { recursive: true });
  symlinkSync(join(root, 'nowhere'), join(root, 'openintend/intents/zed'));
  refused(root, /zed: openintend\/intents\/zed is a link to nothing, not a folder; archive cannot write the capability there/);
  expect(existsSync(join(root, 'openintend/intents/abc'))).toBe(false);
});

test('a dangling link as an ancestor of a nested capability folder is refused with its path', () => {
  const root = project({
    ...changeFiles('c1', { capability: 'zed/inner' }),
    'openintend/changes/c1/intents/abc/intent.md': STANDARD_OK,
  });
  makeReady(root, 'c1');
  mkdirSync(join(root, 'openintend/intents'), { recursive: true });
  symlinkSync(join(root, 'nowhere'), join(root, 'openintend/intents/zed'));
  refused(root, /zed\/inner: openintend\/intents\/zed is a link to nothing, not a folder/);
  expect(existsSync(join(root, 'openintend/intents/abc'))).toBe(false);
});

test('a file as an ancestor of the capability folder is refused once, as not a folder', () => {
  const root = twoCapabilities({ 'openintend/intents/zed': 'not a folder\n' });
  makeReady(root, 'c1');
  const before = snapshot(root);
  const r = archive(root);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toMatch(/zed: openintend\/intents\/zed is a file, not a folder; archive cannot write the capability there/);
  expect(r.stderr).not.toMatch(/ENOTDIR/);
  expect(snapshot(root)).toEqual(before);
});

test('a link to a folder counts as the folder', () => {
  const root = twoCapabilities({ 'elsewhere/zed/intent.md': STANDARD_OK, 'elsewhere/zed/capability.yaml': 'risk: standard\n' });
  mkdirSync(join(root, 'openintend/intents'), { recursive: true });
  symlinkSync(join(root, 'elsewhere/zed'), join(root, 'openintend/intents/zed'));
  makeReady(root, 'c1');
  expect(archive(root).exitCode).toBe(0);
  expect(read(root, 'elsewhere/zed/intent.md')).toBe(STANDARD_OK);
});

/** A folder outside any project, with `files` written into it. */
function outside(files: Record<string, string> = {}): string {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'outside-')));
  write(dir, files);
  return dir;
}

const OUTSIDE = /archive writes only inside it/;

test('a canonical intent.md that links to a file outside the project refuses the whole archive', () => {
  const away = outside({ 'shared.md': 'NOT PART OF THIS PROJECT\n' });
  const root = twoCapabilities({ 'openintend/intents/zed/capability.yaml': 'risk: standard\n' });
  symlinkSync(join(away, 'shared.md'), join(root, 'openintend/intents/zed/intent.md'));
  makeReady(root, 'c1');
  refused(root, /zed: openintend\/intents\/zed\/intent\.md is a link to a path outside the project; archive writes only inside it/);
  expect(readFileSync(join(away, 'shared.md'), 'utf8')).toBe('NOT PART OF THIS PROJECT\n');
  expect(existsSync(join(root, 'openintend/intents/abc'))).toBe(false);
});

test('a canonical capability.yaml that links outside the project is refused, and so is intent.md in one run', () => {
  const away = outside({ 'risk.yaml': 'risk: standard\n', 'intent.md': STANDARD_OK });
  const root = twoCapabilities();
  mkdirSync(join(root, 'openintend/intents/zed'), { recursive: true });
  symlinkSync(join(away, 'risk.yaml'), join(root, 'openintend/intents/zed/capability.yaml'));
  symlinkSync(join(away, 'intent.md'), join(root, 'openintend/intents/zed/intent.md'));
  makeReady(root, 'c1');
  refused(root, /zed: openintend\/intents\/zed\/capability\.yaml is a link to a path outside the project/);
  expect(archive(root).stderr).toMatch(/zed: openintend\/intents\/zed\/intent\.md is a link to a path outside the project/);
});

test('a capability folder that links to a folder outside the project is refused', () => {
  const away = outside();
  const root = twoCapabilities();
  mkdirSync(join(root, 'openintend/intents'), { recursive: true });
  symlinkSync(away, join(root, 'openintend/intents/zed'));
  makeReady(root, 'c1');
  refused(root, /zed: openintend\/intents\/zed is a link to a path outside the project; archive writes only inside it/);
  expect(snapshot(away)).toEqual({});
});

test('openintend/intents linked to a folder outside the project refuses every capability', () => {
  const away = outside();
  const root = twoCapabilities();
  symlinkSync(away, join(root, 'openintend/intents'));
  makeReady(root, 'c1');
  const r = archive(root);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toMatch(/abc: openintend\/intents is a link to a path outside the project; archive writes only inside it/);
  expect(r.stderr).toMatch(/zed: openintend\/intents is a link to a path outside the project; archive writes only inside it/);
  expect(snapshot(away)).toEqual({});
});

test('openintend itself linked to a folder outside the project is refused', () => {
  const away = outside();
  const root = twoCapabilities();
  makeReady(root, 'c1');
  renameSync(join(root, 'openintend'), join(away, 'openintend'));
  symlinkSync(join(away, 'openintend'), join(root, 'openintend'));
  const before = snapshot(away);
  refused(root, /zed: openintend is a link to a path outside the project; archive writes only inside it/);
  expect(snapshot(away)).toEqual(before);
});

test('an ancestor of a nested capability folder linked outside the project is refused with its path', () => {
  const away = outside();
  const root = project(changeFiles('c1', { capability: 'zed/inner' }));
  mkdirSync(join(root, 'openintend/intents'), { recursive: true });
  symlinkSync(away, join(root, 'openintend/intents/zed'));
  makeReady(root, 'c1');
  refused(root, /zed\/inner: openintend\/intents\/zed is a link to a path outside the project/);
  expect(snapshot(away)).toEqual({});
});

test('a link at a publish target to a file inside the project still works', () => {
  const root = twoCapabilities({
    'elsewhere/zed-intent.md': STANDARD_OK,
    'openintend/intents/zed/capability.yaml': 'risk: standard\n',
  });
  symlinkSync(join(root, 'elsewhere/zed-intent.md'), join(root, 'openintend/intents/zed/intent.md'));
  makeReady(root, 'c1');
  expect(archive(root).exitCode).toBe(0);
  expect(read(root, 'elsewhere/zed-intent.md')).toBe(STANDARD_OK);
});

test('a project reached through a linked path is not refused as outside itself', () => {
  const root = twoCapabilities();
  makeReady(root, 'c1');
  const via = join(outside(), 'linked-project');
  symlinkSync(root, via);
  const r = runArchive({ cwd: via, change: 'c1', now: NOW });
  expect(r.stderr).not.toMatch(OUTSIDE);
  expect(r.exitCode).toBe(0);
  expect(read(root, 'openintend/intents/zed/intent.md')).toBe(STANDARD_OK);
});

test.skipIf(asRoot)('a read-only canonical intent.md refuses the whole archive', () => {
  const root = twoCapabilities({
    'openintend/intents/zed/intent.md': STANDARD_OK,
    'openintend/intents/zed/capability.yaml': 'risk: standard\n',
  });
  makeReady(root, 'c1');
  withMode(root, 'openintend/intents/zed/intent.md', 0o444, () => {
    refused(root, /zed: openintend\/intents\/zed\/intent\.md is not writable; archive cannot write the capability's intent there/);
  });
  expect(existsSync(join(root, 'openintend/intents/abc'))).toBe(false);
});

test.skipIf(asRoot)('a read-only capability folder with capability.yaml missing refuses the whole archive', () => {
  const root = twoCapabilities({ 'openintend/intents/zed/intent.md': STANDARD_OK });
  makeReady(root, 'c1');
  withMode(root, 'openintend/intents/zed', 0o555, () => {
    const before = snapshot(root);
    const r = archive(root);
    expect(r.exitCode).toBe(1);
    expect(r.stderr).toMatch(/zed: openintend\/intents\/zed is not writable; archive cannot write the capability's risk there/);
    // intent.md exists and is writable itself; only the missing capability.yaml is blocked.
    expect(r.stderr).not.toMatch(/intent\.md is not writable/);
    expect(snapshot(root)).toEqual(before);
  });
  expect(existsSync(join(root, 'openintend/intents/abc'))).toBe(false);
});

test.skipIf(asRoot)('an unwritable folder above a new capability is refused, and other refusals are still listed', () => {
  const root = twoCapabilities({
    'openintend/intents/abc/capability.yaml/intent.md': STANDARD_OK,
    'openintend/intents/keep/intent.md': STANDARD_OK,
  });
  makeReady(root, 'c1');
  withMode(root, 'openintend/intents', 0o555, () => {
    refused(root, /abc: openintend\/intents\/abc\/capability\.yaml is a folder[\s\S]*zed: openintend\/intents is not writable; archive cannot write the capability's intent there/);
  });
});
