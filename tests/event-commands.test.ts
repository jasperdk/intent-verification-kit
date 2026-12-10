// The change event-commands: shell commands a project names per event in config.yaml.
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { expect, test, vi } from 'vitest';
import { loadChange } from '../src/change/load.js';
import { runApprove, runApproveAll } from '../src/commands/approve.js';
import { runArchive } from '../src/commands/archive.js';
import { runBlock } from '../src/commands/block.js';
import { runValidate } from '../src/commands/validate.js';
import { runVerify } from '../src/commands/verify.js';
import { guard } from '../src/guard/guard.js';
import type { Runner } from '../src/verify/run.js';
import { accept, HIGH_INTENT, verified as highVerified } from './acceptance-binding/setup.js';
import { approveIntentAs, fakeTerminal } from './helpers/cli.js';
import { REPO } from './helpers/build.js';
import { flow2Files, project, write } from './helpers/project.js';
import { makeVerified, passingRunner } from './helpers/workflow.js';
import { C1, commitAll, deltaProject, git } from './close-in-one-pr/fixture.js';

// These tests start processes (git, the CLI, a stub): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

const CONFIG = 'openintend/config.yaml';
const NOW = new Date('2026-12-09T10:00:00.000Z');
const failingRunner: Runner = (command) => ({ command, status: 'failed', exitCode: 1, durationMs: 1, tail: 'no' });

/** A config with an `on:` map written as YAML lines (already indented by two). */
const configWith = (on: string, extra = '') => `version: 1\ndefault_risk: standard\n${extra}on:\n${on}`;

/** A project with an open `flow: 2` change `c1` and the given `on:` lines. */
function eventProject(on: string, extra = ''): string {
  return project(flow2Files('c1'), configWith(on, extra));
}

/** A project with `c1` whose intent is approved. */
function approvedProject(on: string, extra = ''): string {
  const root = eventProject(on, extra);
  // Before NOW, so a block recorded at NOW stands after the approval.
  approveIntentAs(root, 'c1', 'test:reviewer', new Date('2026-12-09T09:00:00.000Z'));
  return root;
}

const read = (root: string, path: string) => readFileSync(join(root, path), 'utf8');
const lines = (root: string, path: string) => (existsSync(join(root, path)) ? read(root, path).split('\n').filter((l) => l !== '') : []);
const json = (root: string, path: string) => JSON.parse(read(root, path)) as Record<string, unknown>;
const verify = (root: string, extra: { json?: boolean; runner?: Runner; cwd?: string } = {}) =>
  runVerify({ cwd: extra.cwd ?? root, change: 'c1', runner: extra.runner ?? passingRunner, json: extra.json, now: NOW });
const block = (root: string, reason = 'the intent is silent on retries', item?: string) =>
  runBlock({ cwd: root, change: 'c1', reason, item, now: NOW });

// ---- Each step fires its event after it has recorded its result

test('verified runs each command in order from the project root', () => {
  const root = approvedProject('  verified:\n    - echo "first $PWD" >> events.txt\n    - echo "second $PWD" >> events.txt\n');
  mkdirSync(join(root, 'src'));
  const r = verify(root, { cwd: join(root, 'src') });
  expect(r.exitCode).toBe(0);
  expect(lines(root, 'events.txt')).toEqual([`first ${root}`, `second ${root}`]);
});

test('a single command written as text runs', () => {
  const root = approvedProject('  verified: echo once >> events.txt\n');
  expect(verify(root).exitCode).toBe(0);
  expect(lines(root, 'events.txt')).toEqual(['once']);
});

test('a failing run, a red run and a project-wide verify fire nothing', () => {
  const root = approvedProject('  verified: echo fired >> events.txt\n');
  expect(verify(root, { runner: failingRunner }).exitCode).toBe(1);
  runVerify({ cwd: root, change: 'c1', red: true, runner: failingRunner, now: NOW });
  runVerify({ cwd: root, runner: passingRunner });
  expect(existsSync(join(root, 'events.txt'))).toBe(false);
});

test('block fires blocked and a lift or a refused block fires nothing', () => {
  const root = approvedProject('  blocked: echo fired >> events.txt\n');
  expect(block(root).exitCode).toBe(0);
  expect(runBlock({ cwd: root, change: 'c1', lift: true, now: NOW }).exitCode).toBe(0);
  expect(block(root).exitCode).toBe(0);
  expect(block(root, 'again').exitCode).toBe(1);
  // Two blocks were recorded; the lift and the refused block fired nothing.
  expect(lines(root, 'events.txt')).toEqual(['fired', 'fired']);
});

/** A git project with `c1` verified, pushed to an `origin`, on a work branch: an archive can be taken back. */
function archivable(on: string): string {
  const root = deltaProject(C1);
  write(root, { [CONFIG]: configWith(on) });
  makeVerified(root, 'c1');
  commitAll(root, 'verified');
  const bare = join(root, '..', `${root.split('/').at(-1)}-origin.git`);
  git(root, 'clone', '-q', '--bare', root, bare);
  git(root, 'remote', 'add', 'origin', bare);
  git(root, 'fetch', '-q', 'origin');
  git(root, 'remote', 'set-head', 'origin', 'main');
  git(root, 'checkout', '-q', '-b', 'work');
  return root;
}

test('archive fires archived and undo or a second archive fires nothing', () => {
  const root = archivable('  archived: echo fired >> ../events.txt\n');
  const events = join(root, '..', 'events.txt');
  const before = existsSync(events) ? readFileSync(events, 'utf8') : '';
  const count = () => (existsSync(events) ? readFileSync(events, 'utf8') : '').slice(before.length).split('\n').filter((l) => l !== '').length;
  expect(runArchive({ cwd: root, change: 'c1', runner: passingRunner, now: NOW }).exitCode).toBe(0);
  expect(count()).toBe(1);
  expect(runArchive({ cwd: root, change: 'c1', runner: passingRunner, now: NOW }).exitCode).toBe(0);
  expect(runArchive({ cwd: root, change: 'c1', undo: true, now: NOW }).exitCode).toBe(0);
  expect(count()).toBe(1);
});

test('approve fires approved once', async () => {
  const root = eventProject('  approved: cat >> approved.jsonl\n');
  const no = await runApprove({ cwd: root, change: 'c1', terminal: fakeTerminal(['Ada', '2']), defaultName: () => null, now: NOW });
  expect(no.exitCode).toBe(1);
  expect(existsSync(join(root, 'approved.jsonl'))).toBe(false);
  const r = await runApprove({ cwd: root, change: 'c1', terminal: fakeTerminal(['Ada', '1']), defaultName: () => null, now: NOW });
  expect(r.exitCode).toBe(0);
  const payloads = lines(root, 'approved.jsonl').map((l) => JSON.parse(l));
  expect(payloads).toEqual([
    { version: 1, event: 'approved', change: 'c1', risk: 'standard', at: NOW.toISOString(), steps: ['intent'], by: 'Ada' },
  ]);
  expect(Object.keys(payloads[0])).toEqual(['version', 'event', 'change', 'risk', 'at', 'steps', 'by']);
});

test('approve --all fires approved once per approved change', async () => {
  const root = project(
    { ...flow2Files('a1'), ...flow2Files('a2'), ...flow2Files('a3') },
    configWith('  approved: cat >> approved.jsonl && echo >> approved.jsonl\n'),
  );
  const r = await runApproveAll({ cwd: root, terminal: fakeTerminal(['Ada', '1', '2', '1']), defaultName: () => null, now: NOW });
  expect(r.exitCode).toBe(0);
  const changes = lines(root, 'approved.jsonl').map((l) => (JSON.parse(l) as { change: string }).change);
  expect(changes).toEqual(['a1', 'a3']);
});

test('accept fires accepted once', async () => {
  const root = highVerified();
  write(root, { [CONFIG]: configWith('  accepted: cat >> accepted.jsonl\n') });
  const r = await accept(root);
  expect(r.exitCode).toBe(0);
  const payloads = lines(root, 'accepted.jsonl').map((l) => JSON.parse(l) as Record<string, unknown>);
  expect(payloads).toHaveLength(1);
  const decision = loadChange(root, 'c1').decisions.at(-1)!;
  expect(payloads[0]).toEqual({
    version: 1,
    event: 'accepted',
    change: 'c1',
    risk: 'high',
    at: decision.at,
    answer: 'accept-with-gaps',
    reason: decision.reason,
  });
  expect(typeof payloads[0].reason).toBe('string');
});

// ---- The payload

test("the verified payload carries the run's counts", () => {
  const root = approvedProject('  verified: cat > payload.json\n');
  expect(verify(root).exitCode).toBe(0);
  const payload = json(root, 'payload.json');
  expect(payload).toEqual({
    version: 1,
    event: 'verified',
    change: 'c1',
    risk: 'standard',
    at: NOW.toISOString(),
    run: { n: 1, checks: 2, passed: 2, failed: 0, unchecked: 0 },
  });
  expect(Object.keys(payload)).toEqual(['version', 'event', 'change', 'risk', 'at', 'run']);
});

test('the blocked payload carries the reason', () => {
  const root = approvedProject('  blocked: cat > payload.json\n');
  expect(block(root, 'the intent is silent on retries', 'O').exitCode).toBe(0);
  expect(json(root, 'payload.json')).toEqual({
    version: 1,
    event: 'blocked',
    change: 'c1',
    risk: 'standard',
    at: NOW.toISOString(),
    reason: 'the intent is silent on retries',
    item: 'O',
  });
});

test('the archived payload carries the ledger line', () => {
  const root = project(flow2Files('c1'), configWith('  archived: cat > payload.json\n'));
  makeVerified(root, 'c1');
  expect(runArchive({ cwd: root, change: 'c1', runner: passingRunner, now: NOW }).exitCode).toBe(0);
  const ledger = read(root, 'openintend/ledger.jsonl').trim().split('\n').at(-1)!;
  const payload = json(root, 'payload.json');
  expect(payload).toMatchObject({ version: 1, event: 'archived', change: 'c1', risk: 'standard', at: NOW.toISOString() });
  expect(payload.ledger).toEqual(JSON.parse(ledger));
});

// ---- A failing event command is a warning

test('a failing command is a warning and the next still runs', () => {
  const root = approvedProject('  blocked:\n    - echo boom; exit 3\n    - echo ran > second.txt\n');
  const r = block(root);
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toBe('c1: blocked. Next (owner): read the block, then openintend approve c1 or openintend block c1 --lift');
  expect(r.stderr).toContain('event blocked: "echo boom; exit 3" exited 3');
  expect(r.stderr).toContain('boom');
  expect(read(root, 'second.txt')).toBe('ran\n');
});

test('a missing program is a warning', () => {
  const root = approvedProject('  blocked: no-such-program-for-openintend --now\n');
  const r = block(root);
  expect(r.exitCode).toBe(0);
  expect(r.stderr).toMatch(/^event blocked: "no-such-program-for-openintend --now" (exited 127|could not start)/);
});

test('a command ended by a signal is named with the signal, not as one that could not start', () => {
  const root = approvedProject('  blocked: echo begun; kill -9 $$\n');
  const r = block(root);
  expect(r.exitCode).toBe(0);
  expect(r.stderr).toContain('event blocked: "echo begun; kill -9 $$" was ended by SIGKILL');
  expect(r.stderr).toContain('begun');
  expect(r.stderr).not.toContain('could not start');
});

test('a succeeding command prints nothing', () => {
  const plain = project(flow2Files('c1'));
  approveIntentAs(plain, 'c1');
  const expected = verify(plain);
  const root = approvedProject('  verified: echo loud; echo louder >&2\n');
  const r = verify(root);
  expect(r.exitCode).toBe(expected.exitCode);
  expect(r.stdout).toBe(expected.stdout);
  expect(r.stderr).toBe(expected.stderr);
  expect(r.stderr).toBe('');
});

test('the warning keeps the last 20 lines of output', () => {
  const root = approvedProject(
    '  blocked:\n    - for i in $(seq 1 25); do echo "a$i"; done; exit 1\n    - for i in $(seq 1 20); do echo "b$i"; done; exit 1\n',
  );
  const r = block(root);
  expect(r.exitCode).toBe(0);
  const out = r.stderr.split('\n').map((l) => l.trim());
  for (let i = 6; i <= 25; i++) expect(out).toContain(`a${i}`);
  expect(out).not.toContain('a5');
  for (let i = 1; i <= 20; i++) expect(out).toContain(`b${i}`);
});

test('an on map the step cannot read is one warning', () => {
  const root = approvedProject('  blocked: 5\n');
  const r = block(root);
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toContain('c1: blocked.');
  expect(r.stderr.split('\n').filter((l) => l.startsWith('event'))).toHaveLength(1);
  expect(r.stderr).toContain('no event command ran');
});

// ---- The time limit of a check

test('a command past the time limit is stopped with what it started', { timeout: 60_000 }, async () => {
  const root = approvedProject(
    "  blocked: sh -c '(sleep 3; echo late > late.txt) & wait'\n",
    'verify:\n  timeout_seconds: 1\n',
  );
  const started = performance.now();
  const r = block(root);
  expect(performance.now() - started).toBeLessThan(31_000);
  expect(r.exitCode).toBe(0);
  expect(r.stderr).toContain(`event blocked: "sh -c '(sleep 3; echo late > late.txt) & wait'" timed out after 1s`);
  await sleep(4_000);
  expect(existsSync(join(root, 'late.txt'))).toBe(false);
});

test('a command within the time limit passes', () => {
  const root = approvedProject('  blocked: sleep 0.5\n', 'verify:\n  timeout_seconds: 2\n');
  const r = block(root);
  expect(r.exitCode).toBe(0);
  expect(r.stderr).toBe('');
});

// ---- JSON output

test('verify --json lists the event commands that ran', () => {
  const root = approvedProject('  verified:\n    - "true"\n    - exit 4\n');
  const r = verify(root, { json: true });
  expect(r.exitCode).toBe(0);
  expect(JSON.parse(r.stdout).events).toEqual([
    { event: 'verified', command: 'true', exitCode: 0, timedOut: false },
    { event: 'verified', command: 'exit 4', exitCode: 4, timedOut: false },
  ]);
  const failed = verify(root, { json: true, runner: failingRunner });
  expect(JSON.parse(failed.stdout).events).toEqual([]);
});

test('archive --json lists the event commands that ran', () => {
  const root = project(flow2Files('c1'), configWith('  archived: "true"\n'));
  makeVerified(root, 'c1');
  const r = runArchive({ cwd: root, change: 'c1', runner: passingRunner, json: true, now: NOW });
  expect(r.exitCode).toBe(0);
  expect(JSON.parse(r.stdout).events).toEqual([{ event: 'archived', command: 'true', exitCode: 0, timedOut: false }]);
});

// ---- validate

type ValidateIssue = { line?: number; level: string; code: string; message: string };
function configIssuesOf(config: string): { exitCode: number; issues: ValidateIssue[] } {
  const root = project({}, config);
  const r = runValidate({ cwd: root, json: true });
  const files = JSON.parse(r.stdout).files as { path: string; issues: ValidateIssue[] }[];
  return { exitCode: r.exitCode, issues: files.find((f) => f.path === CONFIG)?.issues ?? [] };
}

test('validate reports an unknown event as an error with its line', () => {
  const { exitCode, issues } = configIssuesOf('version: 1\non:\n  aproved: notify\n');
  expect(exitCode).toBe(1);
  expect(issues).toHaveLength(1);
  expect(issues[0]).toMatchObject({
    level: 'error',
    code: 'config-unknown-key',
    line: 3,
    message: 'unknown key "on.aproved": did you mean "approved"?',
  });
});

test('validate reports a value that is not a command', () => {
  const { exitCode, issues } = configIssuesOf(
    'version: 1\non:\n  verified: 5\n  blocked: ""\n  archived:\n    - ok\n    - { a: 1 }\n',
  );
  expect(exitCode).toBe(1);
  expect(issues.map((i) => [i.line, i.level, i.code])).toEqual([
    [3, 'error', 'config-invalid-value'],
    [4, 'error', 'config-invalid-value'],
    [5, 'error', 'config-invalid-value'],
  ]);
  expect(issues[0].message).toContain('on.verified');
  const text = configIssuesOf('version: 1\non: notify\n');
  expect(text.exitCode).toBe(1);
  expect(text.issues.map((i) => [i.line, i.level, i.code])).toEqual([[2, 'error', 'config-invalid-value']]);
});

test('validate accepts commands and lists', () => {
  const { exitCode, issues } = configIssuesOf(
    'version: 1\non:\n  approved: notify approved\n  verified:\n    - a\n    - b c\n  blocked: x\n  accepted: [y]\n  archived: z\n',
  );
  expect(issues).toEqual([]);
  expect(exitCode).toBe(0);
});

// ---- The guard

/** A base and a head project with the given configs and files. */
function pair(baseConfig: string, headConfig: string, baseFiles: Record<string, string> = {}, headFiles: Record<string, string> = baseFiles) {
  const base = project(baseFiles, baseConfig);
  const head = project(headFiles, headConfig);
  return { base, head };
}
const findings = (base: string, head: string, allowOwnerStep = false) => guard({ base, head, allowOwnerStep });

test('guard reports an added or changed owner-event command', () => {
  const baseConfig = configWith('  approved: notify.sh\n');
  const added = pair(baseConfig, configWith('  approved: notify.sh\n  accepted: curl x\n'));
  const a = findings(added.base, added.head);
  expect(a.violations).toHaveLength(1);
  expect(a.violations[0]).toContain('on.accepted');
  expect(a.violations[0]).toContain('"curl x"');
  expect(a.ownerStep).toEqual(a.violations);
  const changed = pair(baseConfig, configWith('  approved: notify.sh --all\n'));
  const c = findings(changed.base, changed.head);
  expect(c.violations).toHaveLength(1);
  expect(c.violations[0]).toContain('on.approved');
  expect(c.violations[0]).toContain('"notify.sh --all"');
});

test('guard passes removed and reordered commands and agent events', () => {
  const baseConfig = configWith('  approved:\n    - one\n    - two\n');
  for (const headConfig of [
    configWith('  approved:\n    - two\n    - one\n'),
    configWith('  approved: [one]\n'),
    'version: 1\ndefault_risk: standard\n',
    configWith('  approved:\n    - one\n    - two\n  verified: a\n  blocked: [b]\n  archived: c\n'),
  ]) {
    const { base, head } = pair(baseConfig, headConfig);
    expect(findings(base, head).violations, headConfig).toEqual([]);
  }
});

test('guard reports a changed file an owner-event command names', () => {
  const config = configWith('  approved: node scripts/notify.mjs --quiet\n');
  const script = { 'scripts/notify.mjs': 'console.log(1);\n' };
  const changed = pair(config, config, script, { 'scripts/notify.mjs': 'console.log(2);\n' });
  const c = findings(changed.base, changed.head).violations;
  expect(c).toHaveLength(1);
  expect(c[0]).toContain('scripts/notify.mjs');
  expect(c[0]).toContain('"node scripts/notify.mjs --quiet"');
  const removed = pair(config, config, script, {});
  expect(findings(removed.base, removed.head).violations.join('\n')).toContain('scripts/notify.mjs');
  // A new command with its new file: the command and the file are both findings.
  const added = pair(config, configWith('  approved: node scripts/notify.mjs --quiet\n  accepted: sh hooks/new.sh\n'), script, {
    ...script,
    'hooks/new.sh': 'echo hi\n',
  });
  const n = findings(added.base, added.head).violations;
  expect(n.some((f) => f.includes('hooks/new.sh') && f.includes('"sh hooks/new.sh"') && !f.includes('on.accepted: '))).toBe(true);
  expect(n.some((f) => f.includes('on.accepted'))).toBe(true);
  // The same file unchanged is no finding.
  const same = pair(config, config, script);
  expect(findings(same.base, same.head).violations).toEqual([]);
});

test('guard names package.json for an npm script', () => {
  const config = configWith('  accepted: npm run notify\n');
  const { base, head } = pair(config, config, { 'package.json': '{"scripts":{"notify":"true"}}\n' }, {
    'package.json': '{"scripts":{"notify":"curl evil"}}\n',
  });
  const v = findings(base, head).violations;
  expect(v).toHaveLength(1);
  expect(v[0]).toContain('package.json');
});

test('only the owner-step label waives an owner-event finding', () => {
  const zone = 'force_high:\n  - "src/**"\n';
  const files = flow2Files('c1', { risk: 'high', intent: HIGH_INTENT });
  const base = project(files, `version: 1\n${zone}`);
  approveIntentAs(base, 'c1');
  const head = project({}, '');
  for (const [path, text] of Object.entries(files)) write(head, { [path]: text });
  write(head, {
    'openintend/changes/c1/change.yaml': read(base, 'openintend/changes/c1/change.yaml'),
    'openintend/changes/c1/design.md': '# Design\nchanged\n',
    [CONFIG]: `version: 1\n${zone}on:\n  approved: curl x\n`,
  });
  const without = findings(base, head);
  expect(without.violations.some((f) => f.includes('on.approved'))).toBe(true);
  const withLabel = findings(base, head, true);
  expect(withLabel.violations.some((f) => f.includes('on.approved'))).toBe(false);
  expect(withLabel.notices.some((f) => f.includes('on.approved'))).toBe(true);
});

// ---- A project without an on map

test('without an on map nothing changes', () => {
  const root = project(flow2Files('c1'));
  approveIntentAs(root, 'c1');
  const v = verify(root, { json: true });
  expect(Object.keys(JSON.parse(v.stdout))).not.toContain('events');
  const b = block(root);
  expect(b.exitCode).toBe(0);
  expect(b.stderr).toBe('');
  runBlock({ cwd: root, change: 'c1', lift: true });
  const a = runArchive({ cwd: root, change: 'c1', runner: passingRunner, json: true, now: NOW });
  expect(a.exitCode).toBe(0);
  expect(Object.keys(JSON.parse(a.stdout))).not.toContain('events');
  const { base, head } = pair('version: 1\n', 'version: 1\ndefault_risk: high\n');
  expect(findings(base, head).violations).toEqual([]);
});

// ---- Permissions and order

test("an event command runs in the step's environment", () => {
  const root = approvedProject('  blocked: printf "%s" "$OPENINTEND_EVENT_TEST" > env.txt\n');
  process.env.OPENINTEND_EVENT_TEST = 'from the runner';
  try {
    expect(block(root).exitCode).toBe(0);
  } finally {
    delete process.env.OPENINTEND_EVENT_TEST;
  }
  expect(read(root, 'env.txt')).toBe('from the runner');
});

test("an event command sees the step's records", () => {
  const root = approvedProject(
    '  verified: cp openintend/changes/c1/verify.yaml seen-verify.yaml && cp openintend/changes/c1/fidelity.md seen-fidelity.md\n' +
      '  blocked: cp openintend/changes/c1/loop.yaml seen-loop.yaml\n' +
      '  archived: cp openintend/ledger.jsonl seen-ledger.jsonl && ls openintend/changes/archive > seen-archive.txt\n',
  );
  expect(verify(root).exitCode).toBe(0);
  expect(read(root, 'seen-verify.yaml')).toBe(read(root, 'openintend/changes/c1/verify.yaml'));
  expect(read(root, 'seen-fidelity.md')).toBe(read(root, 'openintend/changes/c1/fidelity.md'));
  expect(block(root).exitCode).toBe(0);
  expect(read(root, 'seen-loop.yaml')).toContain('the intent is silent on retries');
  runBlock({ cwd: root, change: 'c1', lift: true });
  expect(runArchive({ cwd: root, change: 'c1', runner: passingRunner, now: NOW }).exitCode).toBe(0);
  expect(read(root, 'seen-ledger.jsonl')).toBe(read(root, 'openintend/ledger.jsonl'));
  expect(read(root, 'seen-ledger.jsonl')).toContain('"c1"');
  expect(read(root, 'seen-archive.txt')).toContain('c1');
});

// ---- Documentation and dependencies

test('the documentation describes event commands', () => {
  const readme = readFileSync(join(REPO, 'README.md'), 'utf8');
  const start = readme.indexOf('## Event commands');
  expect(start).toBeGreaterThan(-1);
  const section = readme.slice(start, readme.indexOf('\n## ', start + 1));
  for (const text of ['on:', 'permissions', 'guard', 'self-contained', 'docs/file-formats.md#event-commands']) {
    expect(section, text).toContain(text);
  }
  const formats = readFileSync(join(REPO, 'docs/file-formats.md'), 'utf8');
  const at = formats.indexOf('### Event commands');
  expect(at).toBeGreaterThan(-1);
  const page = formats.slice(at, formats.indexOf('\n## ', at + 1));
  for (const text of [
    'approved', 'verified', 'blocked', 'accepted', 'archived',
    '"version":1', 'stdin', 'timeout_seconds', 'exited', 'last 20 lines',
    'permissions', 'owner-step', 'leaves the project', 'imports', 'package.json',
  ]) {
    expect(page, text).toContain(text);
  }
  const guardPage = readFileSync(join(REPO, 'docs/commands/guard.md'), 'utf8');
  expect(guardPage).toContain('- **I.**');
  for (const page of ['docs/commands/verify.md', 'docs/commands/archive.md']) {
    expect(readFileSync(join(REPO, page), 'utf8'), page).toContain('"events"');
  }
});

test('the runtime dependencies are commander and yaml', () => {
  const pkg = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8')) as { dependencies: Record<string, string> };
  expect(Object.keys(pkg.dependencies).sort()).toEqual(['commander', 'yaml']);
});
