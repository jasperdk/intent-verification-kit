import { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { isPerformer } from '../../src/archive/preflight.js';
import { runArchive } from '../../src/commands/archive.js';
import { readLedger } from '../../src/ledger.js';
import { approveIntentAs, cli } from '../helpers/cli.js';
import { flow2Files, INTENT_OK, project, snapshot, SPEC_OK, write } from '../helpers/project.js';
import { passingRunner } from '../helpers/workflow.js';

const NOW = new Date('2026-11-22T09:00:00Z');
/** `INTENT_OK` with the two elements `high` adds. */
const HIGH_INTENT = `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;
const archive = (root: string, id = 'c1') => runArchive({ cwd: root, change: id, now: NOW, runner: passingRunner });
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

test('archiving again exits 0 and writes nothing', () => {
  const root = project(flow2Files('c1'));
  approveIntentAs(root, 'c1');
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

test('refused when a performer is not "human" or "agent:<name>"', () => {
  const root = project(flow2Files('c1'));
  write(root, {
    'openintend/changes/c1/change.yaml': read(root, 'openintend/changes/c1/change.yaml').replace('intent: human', 'intent: Ada Lovelace'),
  });
  approveIntentAs(root, 'c1');
  refused(root, /performer/);
});

test.each(['agent:x Jane Doe', 'agent:x\nreviews: []', 'agent:', 'agent: x', 'Jane Doe', 'human ', ''])(
  'isPerformer refuses %j',
  (value) => expect(isPerformer(value)).toBe(false),
);

test.each(['human', 'agent:claude'])('isPerformer accepts %j', (value) => expect(isPerformer(value)).toBe(true));

test('refused when the implementer has a name after the agent name', () => {
  const root = project(flow2Files('c1'));
  write(root, {
    'openintend/changes/c1/change.yaml': read(root, 'openintend/changes/c1/change.yaml').replace(
      'implementer: agent:test',
      'implementer: "agent:x Jane Doe"',
    ),
  });
  approveIntentAs(root, 'c1');
  refused(root, /implementer in change.yaml must be "human" or "agent:<name>"/);
});

test('replacing one capability and adding another', () => {
  const replacement = INTENT_OK.replace('why', 'a better why');
  const root = project({
    ...flow2Files('c1', { capability: 'old', intent: replacement }),
    'openintend/changes/c1/intents/group/new/intent.md': INTENT_OK,
    'openintend/changes/c1/specs/group/new/spec.md': SPEC_OK,
    'openintend/intents/old/intent.md': INTENT_OK,
  });
  approveIntentAs(root, 'c1');
  expect(archive(root).exitCode).toBe(0);
  expect(read(root, 'openintend/intents/old/intent.md')).toBe(replacement);
  expect(read(root, 'openintend/intents/group/new/intent.md')).toBe(INTENT_OK);
  expect(ledger(root)).toHaveLength(1);
});

test('stored risk never falls when a capability is replaced', () => {
  const root = project({
    ...flow2Files('c1', { risk: 'low' }),
    'openintend/intents/cap/intent.md': INTENT_OK,
    'openintend/intents/cap/capability.yaml': 'risk: high\n',
  });
  write(root, {
    'openintend/changes/c1/intents/cap/intent.md': HIGH_INTENT,
  });
  approveIntentAs(root, 'c1');
  expect(archive(root).exitCode).toBe(0);
  expect(read(root, 'openintend/intents/cap/capability.yaml')).toBe('risk: high\n');
});

test('a replaced capability with no stored risk keeps at least the project default', () => {
  const root = project({ ...flow2Files('c1', { risk: 'low' }), 'openintend/intents/cap/intent.md': INTENT_OK });
  approveIntentAs(root, 'c1');
  expect(archive(root).exitCode).toBe(0);
  expect(read(root, 'openintend/intents/cap/capability.yaml')).toBe('risk: standard\n');
});

test('existing ledger lines are untouched and a legacy row with the same name counts as archived', () => {
  const legacy = '{"date":"2026-11-21","change":"old","risk":"standard","overall":90}\n';
  const root = project({ ...flow2Files('c1'), 'openintend/ledger.jsonl': legacy });
  approveIntentAs(root, 'c1');
  archive(root);
  expect(read(root, 'openintend/ledger.jsonl').startsWith(legacy)).toBe(true);
  expect(ledger(root)).toHaveLength(2);
  expect(archive(root, 'old').stdout).toContain('already archived');
});

test('json output and the built binary', () => {
  const root = project(flow2Files('c1', { spec: SPEC_OK.replace('check-s', 'true').replace('check-a', 'true') }));
  const refusedRun = cli(root, ['archive', 'c1', '--json']);
  expect(refusedRun.exitCode).toBe(1);
  expect(JSON.parse(refusedRun.stdout)).toMatchObject({ change: 'c1', archived: false });
  expect(JSON.parse(refusedRun.stdout).refusals.length).toBeGreaterThan(0);
  approveIntentAs(root, 'c1');
  const ok = cli(root, ['archive', 'c1', '--json']);
  expect(ok.exitCode).toBe(0);
  expect(JSON.parse(ok.stdout)).toMatchObject({ change: 'c1', archived: true, capabilities: ['cap'] });
}, 30_000);

const ADD_NEW = '# Delta: cap\n## ADDED Outcomes\n### Outcome: New\nSomething new is true.\n';
const ADD_NEW_SPEC =
  '# Spec delta: cap\n## ADDED Criteria\n### Criterion: New\nServes: New\nIt SHALL be new.\n#### Scenario: N\n- WHEN x\n- THEN y\n- CHECK: `check-n`\n';

/** An open change whose only capability `cap` is a delta against a canonical intent and its spec. */
function deltaProject(canonical = INTENT_OK, storedRisk = 'standard') {
  const files = flow2Files('c1', { spec: null });
  delete files['openintend/changes/c1/intents/cap/intent.md'];
  return project({
    ...files,
    'openintend/intents/cap/intent.md': canonical,
    'openintend/intents/cap/spec.md': SPEC_OK,
    'openintend/intents/cap/capability.yaml': `risk: ${storedRisk}\n`,
    'openintend/changes/c1/intents/cap/delta.md': ADD_NEW,
    'openintend/changes/c1/specs/cap/delta.md': ADD_NEW_SPEC,
  });
}

/** The names of the outcomes of an intent. */
const outcomes = (text: string) => [...text.matchAll(/^### Outcome: (.+)$/gm)].map((m) => m[1]);

test('a delta adding an outcome archives the merged text with the earlier text byte-identical', () => {
  const root = deltaProject();
  approveIntentAs(root, 'c1');
  const r = archive(root);
  expect(r.exitCode).toBe(0);
  const merged = read(root, 'openintend/intents/cap/intent.md');
  const at = INTENT_OK.indexOf('## Constraints');
  expect(merged.startsWith(INTENT_OK.slice(0, at))).toBe(true);
  expect(merged.endsWith(INTENT_OK.slice(at))).toBe(true);
  expect(outcomes(merged)).toEqual(['O', 'New']);
  expect(ledger(root)).toHaveLength(1);
});

test('a delta that no longer fits is refused by name and leaves the project unchanged', () => {
  const root = deltaProject();
  approveIntentAs(root, 'c1');
  // Another archive published an outcome of the same name since.
  write(root, { 'openintend/intents/cap/intent.md': INTENT_OK.replace('### Outcome: O\n', '### Outcome: New\nAlready here.\n### Outcome: O\n') });
  refused(root, /cap: delta-item-exists: Outcome "New" already exists/);
});

test('an intent that does not validate at the risk it would be stored with is refused', () => {
  // Valid at the change's own risk, `standard`; the capability is stored at `high`, which asks for two more elements.
  const root = project({ ...flow2Files('c1'), 'openintend/intents/cap/intent.md': HIGH_INTENT, 'openintend/intents/cap/capability.yaml': 'risk: high\n' });
  approveIntentAs(root, 'c1');
  refused(root, /missing-element "## Ethical Considerations" is required at risk "high"[\s\S]*validation failed; no check was run/);
});

test('stored risk never falls when a delta is archived', () => {
  const root = deltaProject(HIGH_INTENT, 'high');
  approveIntentAs(root, 'c1');
  expect(archive(root).exitCode).toBe(0);
  expect(read(root, 'openintend/intents/cap/capability.yaml')).toBe('risk: high\n');
});

test('one change with a delta for one capability and a complete file for another', () => {
  const files = flow2Files('c1', { capability: 'b' });
  const root = project({
    ...files,
    'openintend/intents/a/intent.md': INTENT_OK,
    'openintend/intents/a/capability.yaml': 'risk: standard\n',
    'openintend/intents/a/spec.md': SPEC_OK,
    'openintend/changes/c1/intents/a/delta.md': ADD_NEW.replace('Delta: cap', 'Delta: a'),
    'openintend/changes/c1/specs/a/delta.md': ADD_NEW_SPEC.replace('delta: cap', 'delta: a'),
  });
  approveIntentAs(root, 'c1');
  expect(archive(root).exitCode).toBe(0);
  expect(outcomes(read(root, 'openintend/intents/a/intent.md'))).toEqual(['O', 'New']);
  expect(read(root, 'openintend/intents/b/intent.md')).toBe(INTENT_OK);
  expect(read(root, 'openintend/intents/b/capability.yaml')).toBe('risk: standard\n');
  expect(existsSync(join(root, 'openintend/intents/a/delta.md'))).toBe(false);
  expect(ledger(root)).toHaveLength(1);
});

test('the archived change folder keeps the delta, not the merge', () => {
  const root = deltaProject();
  approveIntentAs(root, 'c1');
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
  const root = project({ ...flow2Files('c1'), 'openintend/changes/c1/intents/cap/delta.md/intent.md': INTENT_OK });
  approveIntentAs(root, 'c1');
  refused(root, reservedRefusal('cap/delta.md', 'delta.md'));
  expect(existsSync(join(root, 'openintend/intents/cap'))).toBe(false);
});

test('capability zed and a nested zed/capability.yaml with no canonical file: refused, nothing written', () => {
  const root = project({
    ...flow2Files('c1', { capability: 'zed' }),
    'openintend/changes/c1/intents/zed/capability.yaml/intent.md': INTENT_OK,
    'openintend/changes/c1/specs/zed/capability.yaml/spec.md': SPEC_OK,
  });
  approveIntentAs(root, 'c1');
  refused(root, reservedRefusal('zed/capability.yaml', 'capability.yaml'));
  expect(existsSync(join(root, 'openintend/intents/zed'))).toBe(false);
});

test.each(['intent.md', 'delta.md', 'spec.md', 'capability.yaml'])(
  'a capability with a segment named %s is refused with the other refusals',
  (name) => {
    const root = project({
      ...flow2Files('c1', { capability: 'abc' }),
      [`openintend/changes/c1/intents/${name}/x/intent.md`]: INTENT_OK,
      [`openintend/changes/c1/specs/${name}/x/spec.md`]: SPEC_OK,
    });
    approveIntentAs(root, 'c1');
    const before = snapshot(root);
    const r = archive(root);
    expect(r.exitCode).toBe(1);
    expect(r.stderr).toMatch(reservedRefusal(`${name}/x`, name));
    expect(snapshot(root)).toEqual(before);
  },
);

test('a reserved name in another case is refused', () => {
  const root = project({
    ...flow2Files('c1', { capability: 'zed' }),
    'openintend/changes/c1/intents/zed/CAPABILITY.yaml/intent.md': INTENT_OK,
    'openintend/changes/c1/specs/zed/CAPABILITY.yaml/spec.md': SPEC_OK,
  });
  approveIntentAs(root, 'c1');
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
  const root = project({ ...flow2Files('c1'), 'openintend/intents/cap/intent.md/intent.md': INTENT_OK });
  approveIntentAs(root, 'c1');
  refused(root, /cap: openintend\/intents\/cap\/intent\.md is a folder, not a file/);
});

test('a folder in the way of one capability refuses the whole archive, even capabilities sorted before it', () => {
  const root = project({
    'openintend/intents/zed/intent.md/intent.md': INTENT_OK,
    ...flow2Files('c1', { capability: 'zed' }),
    'openintend/changes/c1/intents/abc/intent.md': INTENT_OK,
    'openintend/changes/c1/specs/abc/spec.md': SPEC_OK,
  });
  approveIntentAs(root, 'c1');
  refused(root, /zed: openintend\/intents\/zed\/intent\.md is a folder/);
  expect(existsSync(join(root, 'openintend/intents/abc'))).toBe(false);
});

test.each([
  ['a replaced capability', { 'openintend/intents/cap/intent.md': INTENT_OK }],
  ['a new capability', {}],
])('refused when capability.yaml of %s is a folder', (_, canonical) => {
  const root = project({
    ...canonical,
    'openintend/intents/cap/capability.yaml/intent.md': INTENT_OK,
    ...flow2Files('c1'),
  });
  approveIntentAs(root, 'c1');
  refused(root, /cap: openintend\/intents\/cap\/capability\.yaml is a folder, not a file/);
});

test('a dangling link at a publish target refuses the whole archive, even capabilities sorted before it', () => {
  const root = project({
    ...flow2Files('c1', { capability: 'zed' }),
    'openintend/changes/c1/intents/abc/intent.md': INTENT_OK,
    'openintend/changes/c1/specs/abc/spec.md': SPEC_OK,
  });
  mkdirSync(join(root, 'openintend/intents/zed'), { recursive: true });
  symlinkSync(join(root, 'missing/parent/intent.md'), join(root, 'openintend/intents/zed/intent.md'));
  approveIntentAs(root, 'c1');
  refused(root, /zed: openintend\/intents\/zed\/intent\.md is a link to nothing, not a file/);
  expect(existsSync(join(root, 'openintend/intents/abc'))).toBe(false);
});

test('a looped link at a publish target is refused with its path and the scan goes on', () => {
  const root = project({
    ...flow2Files('c1', { capability: 'zed' }),
    'openintend/changes/c1/intents/abc/intent.md': INTENT_OK,
    'openintend/changes/c1/specs/abc/spec.md': SPEC_OK,
    'openintend/intents/abc/capability.yaml/intent.md': INTENT_OK,
  });
  mkdirSync(join(root, 'openintend/intents/zed'), { recursive: true });
  const loop = join(root, 'openintend/intents/zed/intent.md');
  symlinkSync(loop, loop);
  approveIntentAs(root, 'c1');
  refused(root, /abc: openintend\/intents\/abc\/capability\.yaml is a folder[\s\S]*zed: openintend\/intents\/zed\/intent\.md cannot be inspected \(ELOOP\)/);
});

/** A change that writes "zed" and a new capability "abc", which sorts first. */
const twoCapabilities = (extra: Record<string, string> = {}) =>
  project({
    ...flow2Files('c1', { capability: 'zed' }),
    'openintend/changes/c1/intents/abc/intent.md': INTENT_OK,
    'openintend/changes/c1/specs/abc/spec.md': SPEC_OK,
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
  approveIntentAs(root, 'c1');
  mkdirSync(join(root, 'openintend/intents'), { recursive: true });
  symlinkSync(join(root, 'nowhere'), join(root, 'openintend/intents/zed'));
  refused(root, /zed: openintend\/intents\/zed is a link to nothing, not a folder; archive cannot write the capability there/);
  expect(existsSync(join(root, 'openintend/intents/abc'))).toBe(false);
});

test('a dangling link as an ancestor of a nested capability folder is refused with its path', () => {
  const root = project({
    ...flow2Files('c1', { capability: 'zed/inner' }),
    'openintend/changes/c1/intents/abc/intent.md': INTENT_OK,
    'openintend/changes/c1/specs/abc/spec.md': SPEC_OK,
  });
  approveIntentAs(root, 'c1');
  mkdirSync(join(root, 'openintend/intents'), { recursive: true });
  symlinkSync(join(root, 'nowhere'), join(root, 'openintend/intents/zed'));
  refused(root, /zed\/inner: openintend\/intents\/zed is a link to nothing, not a folder/);
  expect(existsSync(join(root, 'openintend/intents/abc'))).toBe(false);
});

test('a file as an ancestor of the capability folder is refused once, as not a folder', () => {
  const root = twoCapabilities({ 'openintend/intents/zed': 'not a folder\n' });
  approveIntentAs(root, 'c1');
  const before = snapshot(root);
  const r = archive(root);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toMatch(/zed: openintend\/intents\/zed is a file, not a folder; archive cannot write the capability there/);
  expect(r.stderr).not.toMatch(/ENOTDIR/);
  expect(snapshot(root)).toEqual(before);
});

test('a link to a folder counts as the folder', () => {
  const root = twoCapabilities({ 'elsewhere/zed/intent.md': INTENT_OK, 'elsewhere/zed/capability.yaml': 'risk: standard\n' });
  mkdirSync(join(root, 'openintend/intents'), { recursive: true });
  symlinkSync(join(root, 'elsewhere/zed'), join(root, 'openintend/intents/zed'));
  approveIntentAs(root, 'c1');
  expect(archive(root).exitCode).toBe(0);
  expect(read(root, 'elsewhere/zed/intent.md')).toBe(INTENT_OK);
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
  approveIntentAs(root, 'c1');
  refused(root, /zed: openintend\/intents\/zed\/intent\.md is a link to a path outside the project; archive writes only inside it/);
  expect(readFileSync(join(away, 'shared.md'), 'utf8')).toBe('NOT PART OF THIS PROJECT\n');
  expect(existsSync(join(root, 'openintend/intents/abc'))).toBe(false);
});

test('a canonical capability.yaml that links outside the project is refused, and so is intent.md in one run', () => {
  const away = outside({ 'risk.yaml': 'risk: standard\n', 'intent.md': INTENT_OK });
  const root = twoCapabilities();
  mkdirSync(join(root, 'openintend/intents/zed'), { recursive: true });
  symlinkSync(join(away, 'risk.yaml'), join(root, 'openintend/intents/zed/capability.yaml'));
  symlinkSync(join(away, 'intent.md'), join(root, 'openintend/intents/zed/intent.md'));
  approveIntentAs(root, 'c1');
  refused(root, /zed: openintend\/intents\/zed\/capability\.yaml is a link to a path outside the project/);
  expect(archive(root).stderr).toMatch(/zed: openintend\/intents\/zed\/intent\.md is a link to a path outside the project/);
});

test('a capability folder that links to a folder outside the project is refused', () => {
  const away = outside();
  const root = twoCapabilities();
  mkdirSync(join(root, 'openintend/intents'), { recursive: true });
  symlinkSync(away, join(root, 'openintend/intents/zed'));
  approveIntentAs(root, 'c1');
  refused(root, /zed: openintend\/intents\/zed is a link to a path outside the project; archive writes only inside it/);
  expect(snapshot(away)).toEqual({});
});

test('openintend/intents linked to a folder outside the project refuses every capability', () => {
  const away = outside();
  const root = twoCapabilities();
  symlinkSync(away, join(root, 'openintend/intents'));
  approveIntentAs(root, 'c1');
  const r = archive(root);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toMatch(/abc: openintend\/intents is a link to a path outside the project; archive writes only inside it/);
  expect(r.stderr).toMatch(/zed: openintend\/intents is a link to a path outside the project; archive writes only inside it/);
  expect(snapshot(away)).toEqual({});
});

test('openintend itself linked to a folder outside the project is refused', () => {
  const away = outside();
  const root = twoCapabilities();
  approveIntentAs(root, 'c1');
  renameSync(join(root, 'openintend'), join(away, 'openintend'));
  symlinkSync(join(away, 'openintend'), join(root, 'openintend'));
  const before = snapshot(away);
  refused(root, /zed: openintend is a link to a path outside the project; archive writes only inside it/);
  expect(snapshot(away)).toEqual(before);
});

test('an ancestor of a nested capability folder linked outside the project is refused with its path', () => {
  const away = outside();
  const root = project(flow2Files('c1', { capability: 'zed/inner' }));
  mkdirSync(join(root, 'openintend/intents'), { recursive: true });
  symlinkSync(away, join(root, 'openintend/intents/zed'));
  approveIntentAs(root, 'c1');
  refused(root, /zed\/inner: openintend\/intents\/zed is a link to a path outside the project/);
  expect(snapshot(away)).toEqual({});
});

test('a link at a publish target to a file inside the project still works', () => {
  const root = twoCapabilities({
    'elsewhere/zed-intent.md': INTENT_OK,
    'openintend/intents/zed/capability.yaml': 'risk: standard\n',
  });
  symlinkSync(join(root, 'elsewhere/zed-intent.md'), join(root, 'openintend/intents/zed/intent.md'));
  approveIntentAs(root, 'c1');
  expect(archive(root).exitCode).toBe(0);
  expect(read(root, 'elsewhere/zed-intent.md')).toBe(INTENT_OK);
});

test('a project reached through a linked path is not refused as outside itself', () => {
  const root = twoCapabilities();
  approveIntentAs(root, 'c1');
  const via = join(outside(), 'linked-project');
  symlinkSync(root, via);
  const r = runArchive({ cwd: via, change: 'c1', now: NOW, runner: passingRunner });
  expect(r.stderr).not.toMatch(OUTSIDE);
  expect(r.exitCode).toBe(0);
  expect(read(root, 'openintend/intents/zed/intent.md')).toBe(INTENT_OK);
});

test.skipIf(asRoot)('a read-only canonical intent.md refuses the whole archive', () => {
  const root = twoCapabilities({
    'openintend/intents/zed/intent.md': INTENT_OK,
    'openintend/intents/zed/capability.yaml': 'risk: standard\n',
  });
  approveIntentAs(root, 'c1');
  withMode(root, 'openintend/intents/zed/intent.md', 0o444, () => {
    refused(root, /zed: openintend\/intents\/zed\/intent\.md is not writable; archive cannot write the capability's intent there/);
  });
  expect(existsSync(join(root, 'openintend/intents/abc'))).toBe(false);
});

test.skipIf(asRoot)('a read-only capability folder with capability.yaml missing refuses the whole archive', () => {
  const root = twoCapabilities({ 'openintend/intents/zed/intent.md': INTENT_OK });
  approveIntentAs(root, 'c1');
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
    'openintend/intents/abc/capability.yaml/intent.md': INTENT_OK,
    'openintend/intents/keep/intent.md': INTENT_OK,
  });
  approveIntentAs(root, 'c1');
  withMode(root, 'openintend/intents', 0o555, () => {
    refused(root, /abc: openintend\/intents\/abc\/capability\.yaml is a folder[\s\S]*zed: openintend\/intents is not writable; archive cannot write the capability's intent there/);
  });
});
