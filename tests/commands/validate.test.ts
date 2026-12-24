import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { runHooksInstall } from '../../src/commands/hooks.js';
import { runGate } from '../../src/commands/gate.js';
import { runStatus } from '../../src/commands/status.js';
import { runValidate as validate } from '../../src/commands/validate.js';
import { withCurrentReadme } from '../helpers/readme.js';
import { MATCHER as CLAUDE_MATCHER, SETTINGS } from '../../adapters/claude-code/index.mjs';
import { WORKFLOW } from '../../src/hooks/installed.js';
import { findProjectRoot, loopMaxRounds, loopNoProgressRounds, UsageError, verifyTimeoutMs } from '../../src/project.js';
import { earlierFiles, flow2Files, INTENT_OK, project as helperProject, SPEC_OK, write } from '../helpers/project.js';
import { withoutHint } from '../helpers/hints.js';
import { runArchive } from '../../src/commands/archive.js';
import { makeVerified, passingRunner } from '../helpers/workflow.js';
import { agentNext, ISSUE_FIXES } from '../../src/hints.js';

/** validate, with a current project README (project-readme): the issues are those of the files each test is about. */
const runValidate = (opts: Parameters<typeof validate>[0]) => {
  withCurrentReadme(opts.cwd);
  return validate(opts);
};

// These tests start processes (git, the CLI, a stub): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

const LOW_OK = '# T\n## Intent\nwhy\n## Constraints\n### Constraint: A\nx\n';
/** `INTENT_OK` with an outcome that names something observable: a draft of it gets no draft finding (draft-checks). */
const OBSERVABLE_OK = INTENT_OK.replace('Something is true.', 'It prints `o`.');
/** An intent-driven intent that lacks an element `standard` requires. */
const NO_CONTEXT = '# T\n## Intent\nwhy\n## Outcomes\n### Outcome: O\nx\n';
/** A canonical intent in the old format. */
const OLD_CANONICAL =
  '# T\n## Intent\nwhy\n## Domain Context\nd\n## Success Criteria\n' +
  '### Criterion: C\nIt SHALL work.\n#### Scenario: S\nWHEN a THEN b\n' +
  '## Validation\nv\n## Constraints\n### Constraint: A\nx\n';

function project(files: Record<string, string>, config = 'version: 1\ndefault_risk: standard\n') {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-')));
  const all = { 'ivk/config.yaml': config, ...files };
  for (const [path, content] of Object.entries(all)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }
  return root;
}

test('findProjectRoot walks up to the folder holding openintend/config.yaml', () => {
  const root = project({ 'src/deep/file.txt': '' });
  expect(findProjectRoot(join(root, 'src/deep'))).toBe(root);
  expect(findProjectRoot(tmpdir())).toBeNull();
});

test('clean project exits 0', () => {
  const root = project({ 'ivk/intents/a/intent.md': INTENT_OK });
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toContain('1 file(s), 0 error(s), 0 warning(s)');
  expect(r.stderr).toBe('');
});

test('errors exit 1 and name the file', () => {
  const root = project({ 'ivk/intents/a/intent.md': NO_CONTEXT });
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toContain('ivk/intents/a/intent.md');
  expect(r.stdout).toContain('missing-element');
});

test('issue lines carry path, line, level and code', () => {
  const root = project({
    'ivk/intents/a/intent.md': `${INTENT_OK}#### Scenario: S\n`,
  });
  const r = runValidate({ cwd: root });
  expect(r.stdout.split('\n')[0]).toMatch(
    /^ivk\/intents\/a\/intent\.md:12 error scenario-in-intent /,
  );
});

test('warnings alone exit 0', () => {
  const root = project({
    'ivk/intents/a/intent.md': INTENT_OK,
    'ivk/intents/a/spec.md': SPEC_OK.replace('It SHALL work.', 'It works.'),
  });
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toContain('criterion-not-normative');
  expect(r.stdout).toContain('0 error(s), 1 warning(s)');
});

test('risk comes from change.yaml', () => {
  const root = project({
    'ivk/changes/c/change.yaml': 'id: c\nflow: 2\nrisk: low\n',
    'ivk/changes/c/intents/a/intent.md': LOW_OK,
  });
  expect(runValidate({ cwd: root }).exitCode).toBe(0);
});

test('--risk overrides change.yaml', () => {
  const root = project({
    'ivk/changes/c/change.yaml': 'id: c\nflow: 2\nrisk: low\n',
    'ivk/changes/c/intents/a/intent.md': LOW_OK,
  });
  expect(runValidate({ cwd: root, risk: 'high' }).exitCode).toBe(1);
});

test('default risk comes from config.yaml', () => {
  const root = project(
    { 'ivk/intents/a/intent.md': LOW_OK },
    'version: 1\ndefault_risk: low\n',
  );
  expect(runValidate({ cwd: root }).exitCode).toBe(0);
});

test('archive folder is skipped', () => {
  const root = project({
    'ivk/intents/a/intent.md': INTENT_OK,
    'ivk/changes/archive/2026-01-01-old/intents/a/intent.md': NO_CONTEXT,
  });
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toContain('1 file(s)');
});

test('json shape is stable and files are sorted', () => {
  const root = project({
    'ivk/intents/b/intent.md': INTENT_OK,
    'ivk/intents/a/intent.md': NO_CONTEXT,
  });
  const r = runValidate({ cwd: root, json: true });
  const out = JSON.parse(r.stdout);
  expect(Object.keys(out)).toEqual(['files', 'errors', 'warnings']);
  expect(out.files.map((f: { path: string }) => f.path)).toEqual([
    'ivk/intents/a/intent.md',
    'ivk/intents/b/intent.md',
  ]);
  expect(out.files[0].risk).toBe('standard');
  expect(out.files[0].issues[0]).toMatchObject({ level: 'error', code: 'missing-element' });
  expect(out.errors).toBe(1);
  expect(r.exitCode).toBe(1);
});

test('a single path can be validated from a subfolder', () => {
  const root = project({
    'ivk/intents/a/intent.md': INTENT_OK,
    'ivk/intents/b/intent.md': NO_CONTEXT,
  });
  const r = runValidate({ cwd: join(root, 'ivk/intents'), path: 'a/intent.md' });
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toContain('1 file(s)');
});

test('a project with no intent files is reported, not an error', () => {
  const r = runValidate({ cwd: project({}) });
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toContain('0 file(s)');
});

test('outside a project exits 2', () => {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'not-a-project-')));
  const r = runValidate({ cwd: dir });
  expect(r.exitCode).toBe(2);
  expect(withoutHint(r.stderr)).toBe('No Intent Verification Kit project found (looked for ivk/config.yaml)');
  expect(r.stdout).toBe('');
});

test('missing path exits 2', () => {
  const root = project({ 'ivk/intents/a/intent.md': INTENT_OK });
  const r = runValidate({ cwd: root, path: 'nope.md' });
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toContain('nope.md');
});

test('invalid --risk exits 2', () => {
  const root = project({ 'ivk/intents/a/intent.md': INTENT_OK });
  const r = runValidate({ cwd: root, risk: 'extreme' as never });
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toContain('extreme');
});

test('unreadable config exits 2 without a stack trace', () => {
  const root = project({ 'ivk/intents/a/intent.md': INTENT_OK }, 'default_risk: [oops\n');
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(2);
  expect(withoutHint(r.stderr).split('\n')).toHaveLength(1);
});

test('invalid risk in change.yaml exits 2 and names the file', () => {
  const root = project({
    'ivk/changes/c/change.yaml': 'id: c\nflow: 2\nrisk: severe\n',
    'ivk/changes/c/intents/a/intent.md': LOW_OK,
  });
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toContain('change.yaml');
});

test('a canonical capability is validated at its stored risk', () => {
  const root = project({
    'ivk/intents/a/intent.md': LOW_OK,
    'ivk/intents/a/capability.yaml': 'risk: low\n',
  });
  expect(runValidate({ cwd: root }).exitCode).toBe(0);
  expect(JSON.parse(runValidate({ cwd: root, json: true }).stdout).files[0].risk).toBe('low');
  expect(runValidate({ cwd: root, risk: 'standard' }).exitCode).toBe(1);
});

test('a canonical capability without stored risk uses the project default', () => {
  const root = project({ 'ivk/intents/a/intent.md': LOW_OK });
  expect(JSON.parse(runValidate({ cwd: root, json: true }).stdout).files[0].risk).toBe('standard');
});

test('stored risk that is not a risk class exits 2 and names the file', () => {
  const root = project({
    'ivk/intents/a/intent.md': LOW_OK,
    'ivk/intents/a/capability.yaml': 'risk: severe\n',
  });
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toContain('ivk/intents/a/capability.yaml');
});

// --- delta.md --------------------------------------------------------------

const DELTA_DIR = 'ivk/changes/x/intents/cap';
const ADD_B = '# Delta: cap\n\n## ADDED Constraints\n\n### Constraint: B\ny\n';

/** Canonical `cap` at standard risk, and a change `x` holding the given files. */
function deltaProject(files: Record<string, string>, changeRisk = 'standard', canonicalRisk = 'standard') {
  return project({
    'ivk/intents/cap/intent.md': INTENT_OK,
    'ivk/intents/cap/capability.yaml': `risk: ${canonicalRisk}\n`,
    'ivk/changes/x/change.yaml': `id: x\nflow: 2\nrisk: ${changeRisk}\n`,
    ...files,
  });
}
const json = (root: string) => JSON.parse(runValidate({ cwd: root, json: true }).stdout);
const deltaReport = (root: string) =>
  json(root).files.find((f: { path: string }) => f.path.endsWith('/delta.md'));

test('a change holding only delta.md is found', () => {
  const root = deltaProject({ [`${DELTA_DIR}/delta.md`]: ADD_B });
  const deltas = json(root).files.filter((f: { path: string }) => f.path.endsWith('/delta.md'));
  expect(deltas).toEqual([{ path: `${DELTA_DIR}/delta.md`, risk: 'standard', issues: [] }]);
  expect(runValidate({ cwd: root }).exitCode).toBe(0);
});

test('delta issues are reported against the delta file with their line', () => {
  const root = deltaProject({
    [`${DELTA_DIR}/delta.md`]: '# Delta: cap\n## MODIFIED Outcomes\n### Outcome: Nope\nIt is x.\n',
  });
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(1);
  const line = r.stdout.split('\n').find((l) => l.includes('delta-item-missing'));
  expect(line).toMatch(/^ivk\/changes\/x\/intents\/cap\/delta\.md:3 error delta-item-missing /);
  expect(line).toContain('"Nope"');
});

test('the merged intent is validated at the higher of change and stored risk', () => {
  const root = deltaProject({ [`${DELTA_DIR}/delta.md`]: ADD_B }, 'low', 'high');
  const report = deltaReport(root);
  expect(report.risk).toBe('high');
  const missing = report.issues.filter((i: { code: string }) => i.code === 'missing-element');
  expect(missing.map((i: { message: string }) => /"## (.*?)"/.exec(i.message)?.[1])).toEqual(['Out of Scope', 'Ethical Considerations']);
  for (const issue of missing) {
    expect(issue.message).toMatch(/is required at risk "high" and is missing\. \(in the merged intent\)$/);
    expect(issue.line).toBeUndefined();
  }
});

test('--risk overrides the risk a delta is validated at', () => {
  const root = deltaProject({ [`${DELTA_DIR}/delta.md`]: ADD_B }, 'low', 'high');
  const r = runValidate({ cwd: root, json: true, risk: 'standard' });
  const report = JSON.parse(r.stdout).files.find((f: { path: string }) => f.path.endsWith('/delta.md'));
  expect(report).toMatchObject({ risk: 'standard', issues: [] });
});

test('a delta that removes the only outcome is reported for the merged intent', () => {
  const root = deltaProject({
    [`${DELTA_DIR}/delta.md`]: '# Delta: cap\n\n## REMOVED Outcomes\n\n### Outcome: O\nNo longer needed.\n',
  });
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(1);
  const errors = deltaReport(root).issues.filter((i: { level: string }) => i.level === 'error');
  expect(errors.length).toBeGreaterThan(0);
  for (const issue of errors) {
    expect(issue.line).toBeUndefined();
    expect(issue.message).toMatch(/ \(in the merged intent\)$/);
  }
  expect(r.stdout).toMatch(/^ivk\/changes\/x\/intents\/cap\/delta\.md error /m);
});

test('the merged intent is not validated while the delta has errors', () => {
  const root = deltaProject({
    [`${DELTA_DIR}/delta.md`]: '# Delta: cap\n## MODIFIED Outcomes\n### Outcome: Nope\nIt is x.\n',
  });
  for (const issue of deltaReport(root).issues) expect(issue.message).not.toContain('(in the merged intent)');
});

test('intent.md and delta.md together are reported', () => {
  const root = deltaProject({ [`${DELTA_DIR}/intent.md`]: INTENT_OK, [`${DELTA_DIR}/delta.md`]: ADD_B });
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toMatch(/^ivk\/changes\/x\/intents\/cap\/delta\.md error intent-and-delta /m);
});

test('a delta for a capability that does not exist is reported', () => {
  const root = deltaProject({ 'ivk/changes/x/intents/ghost/delta.md': ADD_B.replace('cap', 'ghost') });
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toMatch(/^ivk\/changes\/x\/intents\/ghost\/delta\.md(:\d+)? error delta-for-new-capability /m);
});

test('a delta.md under the canonical intents is ignored', () => {
  const root = deltaProject({ 'ivk/intents/cap/delta.md': '# Delta: cap\n## Nonsense\n' });
  // Only the canonical intent.md is read; the change of this fixture holds nothing, which is reported apart (first-run).
  const paths = json(root).files.map((f: { path: string }) => f.path);
  expect(paths).toContain('ivk/intents/cap/intent.md');
  expect(paths.filter((path: string) => path.endsWith('delta.md'))).toEqual([]);
});

test('a delta.md or its folder can be validated by path', () => {
  const root = deltaProject({ [`${DELTA_DIR}/delta.md`]: ADD_B });
  for (const path of [`${DELTA_DIR}/delta.md`, DELTA_DIR]) {
    const r = runValidate({ cwd: root, path, json: true });
    expect(JSON.parse(r.stdout).files).toEqual([{ path: `${DELTA_DIR}/delta.md`, risk: 'standard', issues: [] }]);
  }
});

const RESERVED_CODE = 'reserved-capability-name';
const reservedMessage = (capability: string, name: string) =>
  `"${capability}" has a segment "${name}", a file name Intent Verification Kit uses in a capability folder; rename the capability`;

test('a nested capability named delta.md is validated as a complete file and reported as reserved', () => {
  const root = deltaProject({ [`${DELTA_DIR}/intent.md`]: OBSERVABLE_OK, [`${DELTA_DIR}/delta.md/intent.md`]: OBSERVABLE_OK });
  const r = runValidate({ cwd: root, json: true });
  expect(r.exitCode).toBe(1);
  const files = JSON.parse(r.stdout).files;
  expect(files.map((f: { path: string }) => f.path)).toEqual([
    `${DELTA_DIR}/delta.md/intent.md`,
    `${DELTA_DIR}/intent.md`,
    'ivk/intents/cap/intent.md',
  ]);
  expect(files[0].issues).toEqual([
    { level: 'error', code: RESERVED_CODE, message: reservedMessage('cap/delta.md', 'delta.md'), hint: expect.stringMatching(/^Next \(agent\): rename the capability/) },
  ]);
  expect(files[1].issues).toEqual([]);
});

test('capability zed and a nested zed/capability.yaml in one change: an error before archive', () => {
  const root = project({
    'ivk/changes/c1/change.yaml': 'id: c1\nflow: 2\nrisk: standard\n',
    'ivk/changes/c1/intents/zed/intent.md': OBSERVABLE_OK,
    'ivk/changes/c1/intents/zed/capability.yaml/intent.md': OBSERVABLE_OK,
  });
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(1);
  expect(r.stdout.split('\n')).toEqual([
    `ivk/changes/c1/intents/zed/capability.yaml/intent.md error ${RESERVED_CODE} ${reservedMessage('zed/capability.yaml', 'capability.yaml')}`,
    `  ${agentNext(ISSUE_FIXES[RESERVED_CODE])}`,
    '2 file(s), 1 error(s), 0 warning(s)',
  ]);
});

test('a reserved name in another case is an error', () => {
  const root = project({
    'ivk/changes/c1/change.yaml': 'id: c1\nflow: 2\nrisk: standard\n',
    'ivk/changes/c1/intents/zed/intent.md': INTENT_OK,
    'ivk/changes/c1/intents/zed/Spec.MD/intent.md': INTENT_OK,
  });
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toContain(
    `ivk/changes/c1/intents/zed/Spec.MD/intent.md error ${RESERVED_CODE} ${reservedMessage('zed/Spec.MD', 'Spec.MD')}`,
  );
});

test.each(['intent.md', 'delta.md', 'spec.md', 'capability.yaml'])(
  'a canonical capability with a segment named %s is an error',
  (name) => {
    const root = project({ [`ivk/intents/${name}/x/intent.md`]: INTENT_OK });
    const r = runValidate({ cwd: root, json: true });
    expect(r.exitCode).toBe(1);
    const errors = JSON.parse(r.stdout).files[0].issues.filter((i: { level: string }) => i.level === 'error');
    expect(errors).toEqual([
      {
        level: 'error',
        code: RESERVED_CODE,
        message: reservedMessage(`${name}/x`, name),
        hint: expect.stringMatching(/^Next \(owner\): open a change for .*rename the capability/),
      },
    ]);
  },
);

// --- flow 2: intents in the intent-driven format and specs ---------------------------------

const F2 = 'ivk/changes/f';
const issueLines = (root: string) => runValidate({ cwd: root }).stdout.split('\n');
const codesOf = (root: string, path: string): string[] =>
  json(root)
    .files.find((f: { path: string }) => f.path === path)
    ?.issues.map((i: { code: string }) => i.code) ?? [];

test('flow 2: an intent and a spec validate and both are listed', () => {
  const root = helperProject(flow2Files('f', { intent: OBSERVABLE_OK }));
  const r = runValidate({ cwd: root, json: true });
  expect(r.exitCode).toBe(0);
  expect(JSON.parse(r.stdout)).toEqual({
    files: [
      { path: `${F2}/intents/cap/intent.md`, risk: 'standard', issues: [] },
      { path: `${F2}/specs/cap/spec.md`, risk: 'standard', issues: [] },
    ],
    errors: 0,
    warnings: 0,
  });
});

test('flow 2: a scenario in the intent is an error on its line', () => {
  const intent = INTENT_OK.replace('Something is true.\n', 'Something is true.\n- GIVEN a\n');
  const root = helperProject(flow2Files('f', { intent }));
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toMatch(new RegExp(`^${F2}/intents/cap/intent\\.md:9 error scenario-in-intent `, 'm'));
});

test('flow 2: spec issues are reported against the spec with their line', () => {
  const root = helperProject(flow2Files('f', { spec: SPEC_OK.replace('Serves: O', 'Serves: Nope') }));
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toMatch(new RegExp(`^${F2}/specs/cap/spec\\.md:4 error unknown-serves `, 'm'));
});

test('flow 2: the intent is validated at the higher of change and stored risk', () => {
  const root = helperProject({
    'ivk/intents/cap/intent.md': INTENT_OK,
    'ivk/intents/cap/capability.yaml': 'risk: high\n',
    ...flow2Files('f', { risk: 'low', intent: INTENT_OK, spec: null }),
  });
  const report = json(root).files.find((f: { path: string }) => f.path === `${F2}/intents/cap/intent.md`);
  expect(report.risk).toBe('high');
  expect(report.issues.map((i: { code: string }) => i.code)).toContain('missing-element');
});

test('flow 2: an intent delta is validated merged, at the stored risk', () => {
  const root = helperProject({
    'ivk/intents/cap/intent.md': INTENT_OK,
    'ivk/intents/cap/spec.md': SPEC_OK,
    'ivk/intents/cap/capability.yaml': 'risk: high\n',
    [`${F2}/change.yaml`]: 'id: f\nflow: 2\nrisk: low\n',
    [`${F2}/intents/cap/delta.md`]: '# Delta: cap\n\n## ADDED Constraints\n\n### Constraint: B\ny\n',
  });
  const report = json(root).files.find((f: { path: string }) => f.path === `${F2}/intents/cap/delta.md`);
  expect(report.risk).toBe('high');
  const missing = report.issues.find((i: { code: string }) => i.code === 'missing-element');
  expect(missing.message).toMatch(/ \(in the merged intent\)$/);
  expect(missing.line).toBeUndefined();
});

test('flow 2: delta issues are reported against the delta with their line', () => {
  const root = helperProject({
    'ivk/intents/cap/intent.md': INTENT_OK,
    'ivk/intents/cap/spec.md': SPEC_OK,
    [`${F2}/change.yaml`]: 'id: f\nflow: 2\nrisk: standard\n',
    [`${F2}/intents/cap/delta.md`]: '# Delta: cap\n\n## MODIFIED Outcomes\n\n### Outcome: Nope\nx\n',
  });
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toMatch(new RegExp(`^${F2}/intents/cap/delta\\.md:5 error delta-item-missing `, 'm'));
});

test('flow 2: a spec delta that leaves an outcome unserved is reported for the merged spec', () => {
  const root = helperProject({
    'ivk/intents/cap/intent.md': INTENT_OK,
    'ivk/intents/cap/spec.md': SPEC_OK,
    [`${F2}/change.yaml`]: 'id: f\nflow: 2\nrisk: standard\ncapabilities: [cap]\n',
    [`${F2}/specs/cap/delta.md`]: '# Spec delta: cap\n\n## REMOVED Criteria\n\n### Criterion: C\nGone.\n',
  });
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(1);
  const report = json(root).files.find((f: { path: string }) => f.path === `${F2}/specs/cap/delta.md`);
  const unserved = report.issues.find((i: { code: string }) => i.code === 'outcome-not-served');
  expect(unserved.message).toMatch(/ \(in the merged spec\)$/);
  expect(unserved.line).toBeUndefined();
});

test('flow 2: an intent-only delta is not asked to be served by the inherited canonical spec', () => {
  // The intent-only state (draft-checks): the change has no spec file of its own for the capability.
  const root = helperProject({
    'ivk/intents/cap/intent.md': INTENT_OK,
    'ivk/intents/cap/spec.md': SPEC_OK,
    [`${F2}/change.yaml`]: 'id: f\nflow: 2\nrisk: standard\n',
    [`${F2}/intents/cap/delta.md`]: '# Delta: cap\n\n## ADDED Outcomes\n\n### Outcome: P\nAnother thing is true.\n',
  });
  const r = runValidate({ cwd: root });
  expect(r.exitCode, r.stdout).toBe(0);
  expect(codesOf(root, `${F2}/intents/cap/delta.md`)).not.toContain('outcome-not-served');
});

test('flow 2: a complete intent is checked against the inherited canonical spec', () => {
  const root = helperProject({
    'ivk/intents/cap/intent.md': INTENT_OK,
    'ivk/intents/cap/spec.md': SPEC_OK,
    ...flow2Files('f', { intent: INTENT_OK.replace('### Outcome: O', '### Outcome: Q'), spec: null }),
  });
  expect(runValidate({ cwd: root }).exitCode).toBe(1);
  // The criterion that served the outcome the intent no longer has is reported. The outcome the change adds is
  // not reported as unserved while the change has no spec file of its own (the intent-only state, draft-checks).
  expect(codesOf(root, `${F2}/intents/cap/intent.md`)).toContain('unknown-serves');
  expect(codesOf(root, `${F2}/intents/cap/intent.md`)).not.toContain('outcome-not-served');
});

test('flow 2: an intent-only delta that keeps the canonical spec valid passes', () => {
  const root = helperProject({
    'ivk/intents/cap/intent.md': INTENT_OK,
    'ivk/intents/cap/spec.md': SPEC_OK,
    [`${F2}/change.yaml`]: 'id: f\nflow: 2\nrisk: standard\n',
    [`${F2}/intents/cap/delta.md`]: '# Delta: cap\n\n## REPLACED Domain Context\n\nnew words\n',
  });
  const r = runValidate({ cwd: root });
  expect(r.stdout).not.toMatch(/ error /);
  expect(r.exitCode).toBe(0);
});

test('flow 2: a spec-only change checks the inherited intent at the effective risk', () => {
  const root = helperProject({
    'ivk/intents/cap/intent.md': INTENT_OK,
    'ivk/intents/cap/spec.md': SPEC_OK,
    'ivk/intents/cap/capability.yaml': 'risk: standard\n',
    [`${F2}/change.yaml`]: 'id: f\nflow: 2\nrisk: high\ncapabilities: [cap]\n',
    [`${F2}/specs/cap/spec.md`]: SPEC_OK,
  });
  expect(runValidate({ cwd: root }).exitCode).toBe(1);
  const report = json(root).files.find((f: { path: string }) => f.path === `${F2}/specs/cap/spec.md`);
  expect(report.risk).toBe('high');
  const missing = report.issues.find(
    (i: { code: string; message: string }) => i.code === 'missing-element' && i.message.includes('Ethical Considerations'),
  );
  expect(missing.message).toMatch(/ \(in the merged intent\)$/);
  expect(missing.line).toBeUndefined();
});

test('flow 2: a capability touched only through capabilities: is checked at the effective risk on change.yaml', () => {
  const root = helperProject({
    'ivk/intents/cap/intent.md': INTENT_OK,
    'ivk/intents/cap/spec.md': SPEC_OK,
    'ivk/intents/cap/capability.yaml': 'risk: standard\n',
    [`${F2}/change.yaml`]: 'id: f\nflow: 2\nrisk: high\ncapabilities: [cap]\n',
  });
  expect(runValidate({ cwd: root }).exitCode).toBe(1);
  const report = json(root).files.find((f: { path: string }) => f.path === `${F2}/change.yaml`);
  expect(report.risk).toBe('high');
  expect(report.issues.map((i: { code: string }) => i.code)).toContain('missing-element');
  // the same change at standard risk is fine
  write(root, { [`${F2}/change.yaml`]: 'id: f\nflow: 2\nrisk: standard\ncapabilities: [cap]\n' });
  expect(runValidate({ cwd: root }).exitCode).toBe(0);
});

test('flow 2: a replacement intent for an old-format capability without a spec keeps the migration error', () => {
  const root = helperProject({ 'ivk/intents/cap/intent.md': OLD_CANONICAL, ...flow2Files('f', { spec: null, intent: OBSERVABLE_OK }) });
  expect(runValidate({ cwd: root }).exitCode).toBe(1);
  expect(codesOf(root, `${F2}/intents/cap/intent.md`)).toEqual(['old-format-needs-complete-files']);
});

test('flow 2: change.yaml issues are reported only when change.yaml is in scope', () => {
  const root = helperProject(flow2Files('f', { extra: 'capabilities: [ghost]\n' }));
  const r = runValidate({ cwd: root, path: `${F2}/intents/cap/intent.md`, json: true });
  expect(r.exitCode).toBe(0);
  expect(JSON.parse(r.stdout).files.map((f: { path: string }) => f.path)).toEqual([`${F2}/intents/cap/intent.md`]);
});

test('flow 2: validating a change folder includes its change.yaml', () => {
  const root = helperProject({ [`${F2}/change.yaml`]: 'id: f\nflow: 2\nrisk: standard\ncapabilities: [ghost]\n' });
  for (const path of [F2, 'ivk/changes', 'ivk']) {
    const r = runValidate({ cwd: root, path, json: true });
    expect(r.exitCode).toBe(1);
    expect(JSON.parse(r.stdout).files.map((f: { path: string }) => f.path)).toEqual([`${F2}/change.yaml`]);
  }
});

test('a canonical intent with a spec beside it is checked by the intent-driven rules', () => {
  const intent = '# T\n## Intent\nwhy\n- GIVEN a\n## Constraints\n### Constraint: A\nx\n';
  const spec = '# Spec: cap\n## Constraint Checks\n### Constraint: A\n- CHECK: `check-a`\n';
  const root = helperProject({
    'ivk/intents/cap/intent.md': intent,
    'ivk/intents/cap/spec.md': spec,
    'ivk/intents/cap/capability.yaml': 'risk: low\n',
  });
  expect(runValidate({ cwd: root }).exitCode).toBe(1);
  expect(issueLines(root)).toContainEqual(
    expect.stringMatching(/^ivk\/intents\/cap\/intent\.md:4 error scenario-in-intent /),
  );
  write(root, { 'ivk/intents/cap/intent.md': intent.replace('- GIVEN a\n', '') });
  const r = runValidate({ cwd: root });
  expect(r.stdout).not.toMatch(/ (error|warning) /);
  expect(r.exitCode).toBe(0);
});

test('flow 2: a delta against an old-format canonical intent is refused', () => {
  const root = helperProject({
    'ivk/intents/cap/intent.md': OLD_CANONICAL,
    [`${F2}/change.yaml`]: 'id: f\nflow: 2\nrisk: standard\n',
    [`${F2}/intents/cap/delta.md`]: '# Delta: cap\n\n## ADDED Constraints\n\n### Constraint: B\ny\n',
  });
  expect(runValidate({ cwd: root }).exitCode).toBe(1);
  expect(codesOf(root, `${F2}/intents/cap/delta.md`)).toEqual(['delta-against-old-format']);
});

test('flow 2: a spec-only change on an old-format capability needs a complete intent', () => {
  const root = helperProject({
    'ivk/intents/cap/intent.md': OLD_CANONICAL,
    [`${F2}/change.yaml`]: 'id: f\nflow: 2\nrisk: standard\ncapabilities: [cap]\n',
    [`${F2}/specs/cap/spec.md`]: SPEC_OK,
  });
  expect(runValidate({ cwd: root }).exitCode).toBe(1);
  expect(codesOf(root, `${F2}/specs/cap/spec.md`)).toContain('old-format-needs-complete-files');
});

test('flow 2: a complete intent may replace an old-format canonical intent', () => {
  const root = helperProject({ 'ivk/intents/cap/intent.md': OLD_CANONICAL, ...flow2Files('f', { intent: OBSERVABLE_OK }) });
  const r = runValidate({ cwd: root, json: true });
  expect(r.exitCode).toBe(0);
  const out = JSON.parse(r.stdout);
  expect(out.errors).toBe(0);
  expect(out.warnings).toBe(1); // the canonical file's old-format warning
});

test('flow 2: a change with an intent and no spec yet is valid', () => {
  const root = helperProject(flow2Files('f', { spec: null, intent: OBSERVABLE_OK }));
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toContain('1 file(s), 0 error(s), 0 warning(s)');
});

test('flow 2: a capability listed in change.yaml with no intent anywhere is reported against change.yaml', () => {
  const root = helperProject({ [`${F2}/change.yaml`]: 'id: f\nflow: 2\nrisk: standard\ncapabilities: [ghost]\n' });
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toMatch(new RegExp(`^${F2}/change\\.yaml error spec-without-intent `, 'm'));
});

test('flow 2: an old-format capability listed in change.yaml with no file is reported against change.yaml', () => {
  const root = helperProject({
    'ivk/intents/cap/intent.md': OLD_CANONICAL,
    [`${F2}/change.yaml`]: 'id: f\nflow: 2\nrisk: standard\ncapabilities: [cap]\n',
  });
  expect(runValidate({ cwd: root }).exitCode).toBe(1);
  expect(codesOf(root, `${F2}/change.yaml`)).toEqual(['old-format-needs-complete-files']);
});

test('flow 2: an old-format intent in the change is the wrong format for the flow', () => {
  const root = helperProject(flow2Files('f', { intent: OLD_CANONICAL, spec: null }));
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toMatch(new RegExp(`^${F2}/intents/cap/intent\\.md:1 error wrong-format-for-flow `, 'm'));
  expect(codesOf(root, `${F2}/intents/cap/intent.md`)).toEqual(['wrong-format-for-flow']);
});

test('an old-format canonical intent is validated as before, with one old-format warning', () => {
  const root = project({ 'ivk/intents/a/intent.md': OLD_CANONICAL });
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toContain('0 error(s), 1 warning(s)');
  expect(r.stdout).toContain(
    'ivk/intents/a/intent.md:1 warning old-format This intent is in the old format; the next change to it must supply a complete intent.md and spec.md.',
  );
});

test('a new-format canonical intent and its spec are validated at the stored risk', () => {
  const root = helperProject({
    'ivk/intents/cap/intent.md': INTENT_OK,
    'ivk/intents/cap/spec.md': SPEC_OK.replace('Serves: O', 'Serves: Nope'),
    'ivk/intents/cap/capability.yaml': 'risk: low\n',
  });
  const out = json(root);
  expect(out.files.map((f: { path: string; risk: string }) => [f.path, f.risk])).toEqual([
    ['ivk/intents/cap/intent.md', 'low'],
    ['ivk/intents/cap/spec.md', 'low'],
  ]);
  expect(issueLines(root)).toContainEqual(expect.stringMatching(/^ivk\/intents\/cap\/spec\.md:4 error unknown-serves /));
});

test('a canonical spec without a new-format intent beside it is reported', () => {
  const none = helperProject({ 'ivk/intents/cap/spec.md': SPEC_OK });
  expect(codesOf(none, 'ivk/intents/cap/spec.md')).toEqual(['spec-without-intent']);
  const old = helperProject({ 'ivk/intents/cap/intent.md': OLD_CANONICAL, 'ivk/intents/cap/spec.md': SPEC_OK });
  expect(codesOf(old, 'ivk/intents/cap/spec.md')).toEqual(['wrong-format-for-flow']);
});

test('a spec, a spec delta or a specs folder can be validated by path', () => {
  const root = helperProject(flow2Files('f'));
  for (const path of [`${F2}/specs/cap/spec.md`, `${F2}/specs`]) {
    const r = runValidate({ cwd: root, path, json: true });
    expect(JSON.parse(r.stdout).files).toEqual([{ path: `${F2}/specs/cap/spec.md`, risk: 'standard', issues: [] }]);
  }
});

test('a spec.md outside a capability folder of intents or specs is skipped', () => {
  const root = helperProject({ ...flow2Files('f'), [`${F2}/intents/cap/spec.md`]: SPEC_OK, 'docs/spec.md': 'x' });
  expect(json(root).files).toHaveLength(2);
});

test('a discovered spec.md that is a link to nothing exits 2 naming the file', () => {
  const root = helperProject(flow2Files('f', { spec: null }));
  mkdirSync(join(root, `${F2}/specs/cap`), { recursive: true });
  symlinkSync(join(root, 'nowhere.md'), join(root, `${F2}/specs/cap/spec.md`));
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(2);
  expect(withoutHint(r.stderr).split('\n')).toHaveLength(1);
  expect(r.stderr).toContain(`${F2}/specs/cap/spec.md`);
});

test('flow 2: a file in a capability folder discovery does not list exits 2 naming the path', () => {
  const root = helperProject(flow2Files('f'));
  symlinkSync(join(root, `${F2}/intents/cap`), join(root, `${F2}/intents/alias`), 'dir');
  const r = runValidate({ cwd: root, path: `${F2}/intents/alias/intent.md` });
  expect(r.exitCode).toBe(2);
  expect(withoutHint(r.stderr).split('\n')).toHaveLength(1);
  expect(r.stderr).toContain(`${F2}/intents/alias/intent.md`);
});

test('flow 2: a capability under capabilities: with a reserved segment is an error on change.yaml', () => {
  const root = helperProject(flow2Files('f', { extra: 'capabilities: [cap/spec.md]\n' }));
  const report = json(root).files.find((f: { path: string }) => f.path === 'ivk/changes/f/change.yaml');
  expect(report.issues).toContainEqual({
    level: 'error',
    code: 'reserved-capability-name',
    message: '"cap/spec.md" has a segment "spec.md", a file name Intent Verification Kit uses in a capability folder; rename the capability',
    hint: expect.stringContaining('rename the capability'),
  });
});

test('flow 2: a spec of a capability with a reserved segment is an error', () => {
  const root = helperProject({
    ...flow2Files('f'),
    'ivk/changes/f/specs/cap/intent.md/spec.md': SPEC_OK,
  });
  expect(codesOf(root, 'ivk/changes/f/specs/cap/intent.md/spec.md')).toContain('reserved-capability-name');
});

// Hooks (process-hooks): warnings once a project has installed a hook.

test('hook: a project with no installed hook gets no hook warning', () => {
  const root = helperProject();
  expect(json(root)).toEqual({ files: [], errors: 0, warnings: 0 });
});

test('hook: an out-of-date entry is a warning on the settings file, and validate still exits 0', () => {
  const root = helperProject();
  runHooksInstall({ cwd: root });
  const path = join(root, SETTINGS);
  writeFileSync(path, readFileSync(path, 'utf8').replace(CLAUDE_MATCHER, 'Bash'));
  const r = runValidate({ cwd: root, json: true });
  expect(r.exitCode).toBe(0);
  const out = JSON.parse(r.stdout);
  expect(out.warnings).toBe(1);
  expect(out.files).toEqual([
    { path: SETTINGS, risk: null, issues: [expect.objectContaining({ level: 'warning', code: 'hook-out-of-date' })] },
  ]);
});

test('hook: a removed workflow and disabled hooks are warnings too', () => {
  const root = helperProject();
  runHooksInstall({ cwd: root });
  rmSync(join(root, WORKFLOW));
  write(root, { '.claude/settings.local.json': '{"disableAllHooks": true}' });
  const codes = json(root).files.flatMap((f: { issues: { code: string }[] }) => f.issues.map((i) => i.code));
  expect(codes.sort()).toEqual(['hook-missing', 'hooks-disabled', 'hooks-disabled']);
  expect(runValidate({ cwd: root }).stdout).toContain(`${WORKFLOW} warning hook-missing`);
});

test('then-names-code is a warning', () => {
  const root = project({
    'ivk/changes/c/change.yaml': 'name: c\nrisk: standard\nflow: 2\n',
    'ivk/changes/c/intents/a/intent.md': `# A

## Intent
Why.

## Domain Context
Terms.

## Outcomes

### Outcome: It works
It works.

## Constraints

### Constraint: Quiet
No noise.
`,
    'ivk/changes/c/specs/a/spec.md': `# Spec: a

## Criteria

### Criterion: Works
Serves: It works, Quiet
It SHALL work.

#### Scenario: Once
- GIVEN a thing
- WHEN it runs
- THEN \`src/works.ts\` returns true
- CHECK: \`true\`
`,
  });
  const r = runValidate({ cwd: root });
  expect(r.exitCode, r.stdout).toBe(0);
  expect(r.stdout).toMatch(/ivk\/changes\/c\/specs\/a\/spec\.md:12 warning then-names-code .*src\/works\.ts/);
});

// --- BASELINE lines (scenario-classes) --------------------------------------

const BASE_C = 'ivk/changes/c1';
const issuesOf = (root: string, suffix: string) =>
  (JSON.parse(runValidate({ cwd: root, json: true }).stdout).files as Array<{ path: string; issues: Array<{ code: string; line?: number; level: string }> }>)
    .find((f) => f.path.endsWith(suffix))!
    .issues.map((i) => [i.code, i.line ?? null]);

test('a baseline without a reason is an error with its line', () => {
  const spec = SPEC_OK.replace('- CHECK: `check-s`\n', '- CHECK: `check-s`\n- BASELINE:   \n');
  const root = helperProject(flow2Files('c1', { spec }));
  expect(runValidate({ cwd: root }).exitCode).toBe(1);
  expect(issuesOf(root, 'specs/cap/spec.md')).toEqual([['baseline-without-reason', 11]]);
});

test('misplaced and repeated baselines are errors with their lines', () => {
  const spec = SPEC_OK.replace('It SHALL work.\n', 'It SHALL work.\n- BASELINE: here\n').replace(
    '- CHECK: `check-a`\n',
    '- CHECK: `check-a`\n- BASELINE: one\n- BASELINE: two\n',
  );
  const root = helperProject(flow2Files('c1', { spec }));
  expect(runValidate({ cwd: root }).exitCode).toBe(1);
  expect(issuesOf(root, 'specs/cap/spec.md')).toEqual([
    ['baseline-misplaced', 6],
    ['baseline-repeated', 16],
  ]);
});

test('a baseline with a reason on a new item is valid', () => {
  const spec = SPEC_OK.replace('- CHECK: `check-s`\n', '- CHECK: `check-s`\n- BASELINE: the code already does this\n');
  const root = helperProject(flow2Files('c1', { spec }));
  const r = runValidate({ cwd: root });
  expect(r.stdout).not.toContain('baseline');
  expect(r.exitCode).toBe(0);
});

test('a baseline on an unchanged item is an error at its line in the delta', () => {
  const files = flow2Files('c1', { spec: null });
  delete files[`${BASE_C}/intents/cap/intent.md`];
  const delta =
    '# Spec delta: cap\n## MODIFIED Criteria\n### Criterion: C\nServes: O\nIt SHALL work better.\n' +
    '#### Scenario: S\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: `check-s`\n- BASELINE: it always did\n'; // 11
  const root = helperProject({
    ...files,
    'ivk/intents/cap/intent.md': INTENT_OK,
    'ivk/intents/cap/spec.md': SPEC_OK,
    [`${BASE_C}/specs/cap/delta.md`]: delta,
  });
  expect(runValidate({ cwd: root }).exitCode).toBe(1);
  expect(issuesOf(root, 'specs/cap/delta.md')).toEqual([['baseline-on-regression', 11]]);
  // The same line on a changed scenario is a baseline, and valid.
  write(root, { [`${BASE_C}/specs/cap/delta.md`]: delta.replace('- THEN c\n', '- THEN c and d\n') });
  expect(runValidate({ cwd: root }).exitCode).toBe(0);
});

test('a change without flow 2 ignores BASELINE lines', () => {
  const intent = OLD_CANONICAL.replace('WHEN a THEN b\n', 'WHEN a THEN b\n- BASELINE:\n');
  const root = helperProject({ ...earlierFiles('old'), 'ivk/changes/old/intents/cap/intent.md': intent });
  expect(runValidate({ cwd: root }).stdout).not.toContain('baseline');
});

const CONFIG = 'ivk/config.yaml';
const zoned = (forceHigh: string, files: Record<string, string> = {}) =>
  project({ 'ivk/intents/a/intent.md': INTENT_OK, ...files }, `version: 1\ndefault_risk: standard\n${forceHigh}`);
const configIssues = (root: string) => {
  const r = runValidate({ cwd: root, json: true });
  const files = JSON.parse(r.stdout).files as { path: string; issues: { level: string; code: string; message: string }[] }[];
  return { exitCode: r.exitCode, issues: files.find((f) => f.path === CONFIG)?.issues ?? [] };
};

test.each([
  ['a string', 'force_high: "src/**"\n'],
  ['a map', 'force_high:\n  src: true\n'],
  ['a number entry', 'force_high:\n  - 3\n'],
  ['an empty string', 'force_high:\n  - ""\n'],
  ['an absolute path', 'force_high:\n  - "/abs"\n'],
  ['a dot-dot segment', 'force_high:\n  - "a/../b"\n'],
  ['an empty segment', 'force_high:\n  - "a//b"\n'],
])('force_high: not a list of patterns (%s) is an error on config.yaml', (_name, forceHigh) => {
  const { exitCode, issues } = configIssues(zoned(forceHigh, { 'a/b': 'x' }));
  expect(exitCode).toBe(1);
  expect(issues.map((i) => [i.level, i.code])).toEqual([['error', 'force-high-invalid']]);
  // The human output names the file.
  expect(runValidate({ cwd: zoned(forceHigh) }).stdout).toContain(`${CONFIG} error force-high-invalid`);
});

test('force_high: a pattern that matches no file is a warning naming it', () => {
  const { exitCode, issues } = configIssues(zoned('force_high:\n  - "src/guard/**"\n  - "src/gates/**"\n', { 'src/guard/guard.ts': 'x' }));
  expect(exitCode).toBe(0);
  expect(issues).toHaveLength(1);
  expect(issues[0]).toMatchObject({ level: 'warning', code: 'force-high-no-match' });
  expect(issues[0].message).toContain('src/gates/**');
});

test("force_high: a zone that matches no file is the agent's step to go on", () => {
  const root = zoned('force_high:\n  - "src/guard/**"\n  - "src/gates/**"\n', { 'src/guard/guard.ts': 'x' });
  const { exitCode, issues } = configIssues(root);
  expect(exitCode).toBe(0);
  expect(issues).toHaveLength(1);
  const [issue] = issues as { level: string; code: string; message: string; hint: string }[];
  // The code, level and message it has always had: a typo stays in sight.
  expect(issue).toMatchObject({
    level: 'warning',
    code: 'force-high-no-match',
    message: 'force_high: the zone "src/gates/**" matches no file of the project',
  });
  // The agent's step: go on, name the zone, change nothing, create no file to make it match.
  expect(issue.hint).toMatch(/^Next \(agent\): go on with the work/);
  expect(issue.hint).not.toContain('An agent stops');
  expect(issue.hint).not.toContain('Next (owner)');
  for (const text of ['name the zone in your report or pull request', 'change nothing in `force_high`', 'create no file only to make the zone match', 'a guard finding for the owner']) {
    expect(issue.hint, text).toContain(text);
  }
  // The human output gives the same warning and hint, and exits 0.
  const human = runValidate({ cwd: root });
  expect(human.exitCode).toBe(0);
  expect(human.stdout).toContain(`${CONFIG} warning force-high-no-match force_high: the zone "src/gates/**" matches no file of the project`);
  expect(human.stdout).toContain(issue.hint);
  expect(human.stdout).not.toContain('An agent stops');
});

test("intent_exempt: a pattern that matches no file stays the owner's step", () => {
  const root = zoned('require_intent: true\nintent_exempt:\n  - "nowhere/**"\n', { 'src/a.ts': 'x' });
  const { issues } = configIssues(root);
  const issue = (issues as { code: string; hint: string }[]).find((i) => i.code === 'intent-exempt-no-match');
  expect(issue, JSON.stringify(issues)).toBeDefined();
  expect(issue!.hint).toMatch(/^Next \(owner\): /);
  expect(issue!.hint).toContain('An agent stops here and says so.');
  // force-high-invalid keeps the owner's step too: only the no-match warning of a zone moves.
  const invalid = configIssues(zoned('force_high:\n  - "/abs"\n')).issues as { code: string; hint: string }[];
  expect(invalid.find((i) => i.code === 'force-high-invalid')!.hint).toContain('An agent stops here and says so.');
});

test.each([
  ['no key', ''],
  ['an empty value', 'force_high:\n'],
  ['an empty list', 'force_high: []\n'],
])('force_high: no zones (%s) adds nothing to validate', (_name, forceHigh) => {
  const before = runValidate({ cwd: zoned('') });
  const r = runValidate({ cwd: zoned(forceHigh) });
  expect(r).toEqual(before);
  expect(r.stdout).not.toContain(CONFIG);
});

test('force_high: validating one path does not report the config', () => {
  const root = zoned('force_high: "src/**"\n');
  expect(runValidate({ cwd: root, path: 'ivk/intents/a/intent.md' }).exitCode).toBe(0);
});

test('an unknown red value is an error', () => {
  const root = helperProject(flow2Files('f', { extra: 'red: optional\n' }));
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toMatch(new RegExp(`^${F2}/change\\.yaml error red-unknown `, 'm'));
  expect(runValidate({ cwd: helperProject(flow2Files('f', { extra: 'red: required\n' })) }).exitCode).toBe(0);
});

const configured = (config: string) => project({ 'ivk/intents/a/intent.md': INTENT_OK }, `version: 1\n${config}`);
const readerMessage = (read: () => unknown): string => {
  try {
    read();
  } catch (cause) {
    if (cause instanceof UsageError) return cause.reason;
    throw cause;
  }
  throw new Error('the reader accepted the value');
};

test('config: unknown keys at each level are warnings with their line and the nearest key', () => {
  const root = configured('defualt_risk: high\nverify:\n  timeout_second: 30\nloop:\n  max_round: 5\n');
  const r = runValidate({ cwd: root, json: true });
  expect(r.exitCode).toBe(0);
  const issues = (JSON.parse(r.stdout).files as { path: string; issues: { line?: number; level: string; code: string; message: string }[] }[])
    .find((f) => f.path === CONFIG)!.issues;
  expect(issues.map((i) => [i.line, i.level, i.code])).toEqual([
    [2, 'warning', 'config-unknown-key'],
    [4, 'warning', 'config-unknown-key'],
    [6, 'warning', 'config-unknown-key'],
  ]);
  expect(issues[0].message).toBe('unknown key "defualt_risk": did you mean "default_risk"?');
  expect(issues[1].message).toBe('unknown key "verify.timeout_second": did you mean "timeout_seconds"?');
  expect(issues[2].message).toBe('unknown key "loop.max_round": did you mean "max_rounds"?');
  expect(runValidate({ cwd: root }).stdout).toContain(`${CONFIG}:2 warning config-unknown-key`);
});

test.each([
  ['verify.timeout_seconds: 0', 'verify:\n  timeout_seconds: 0\n', 3, verifyTimeoutMs],
  ['verify: soon', 'verify: soon\n', 2, verifyTimeoutMs],
  ['loop.max_rounds: 2.5', 'loop:\n  max_rounds: 2.5\n', 3, loopMaxRounds],
  ['loop.no_progress_rounds: "x"', 'loop:\n  no_progress_rounds: "x"\n', 3, loopNoProgressRounds],
  ['loop: 5', 'loop: 5\n', 2, loopMaxRounds],
])('config: a wrong value (%s) is an error with the command\'s message', (_name, config, line, reader) => {
  const root = configured(config);
  const r = runValidate({ cwd: root, json: true });
  expect(r.exitCode).toBe(1);
  const files = JSON.parse(r.stdout).files as { path: string; issues: { line?: number; code: string; message: string }[] }[];
  const errors = files.find((f) => f.path === CONFIG)!.issues.filter((i) => i.code === 'config-invalid-value');
  expect(errors.map((e) => e.message)).toContain(readerMessage(() => reader(root)));
  expect(errors.every((e) => e.line === line)).toBe(true);
  // The intent files are still checked.
  expect(files.map((f) => f.path)).toContain('ivk/intents/a/intent.md');
});

test('config: a bad default_risk stops the project-wide run after the config report', () => {
  const root = helperProject({
    ...flow2Files('c1', { intent: INTENT_OK, spec: SPEC_OK }),
    'ivk/config.yaml': 'version: 1\ndefault_risk: hgh\nmax_round: 3\n',
  });
  write(root, { 'ivk/changes/c1/change.yaml': 'id: c1\nflow: 2\n' });
  for (const risk of [undefined, 'low' as const]) {
    const human = runValidate({ cwd: root, risk });
    expect(human.exitCode).toBe(1);
    expect(human.stderr).toBe('');
    const lines = human.stdout.split('\n');
    expect(lines.filter((l) => !l.startsWith(`${CONFIG}:`) && !l.startsWith('  Next ('))).toEqual([
      '1 file(s), 1 error(s), 1 warning(s), intent files not checked: fix default_risk first',
    ]);
    expect(human.stdout).toContain(
      `${CONFIG}:2 error config-invalid-value Invalid risk "hgh" in ivk/config.yaml: use low, standard or high`,
    );
    const json = runValidate({ cwd: root, risk, json: true });
    expect(json.exitCode).toBe(1);
    const data = JSON.parse(json.stdout);
    expect(data.skipped).toBe('default_risk');
    expect(data.files.map((f: { path: string }) => f.path)).toEqual([CONFIG]);
    expect([data.errors, data.warnings]).toEqual([1, 1]);
  }
});

test('config: version and project describe the project; another version is a warning', () => {
  const ok = runValidate({ cwd: project({ 'ivk/intents/a/intent.md': INTENT_OK }, 'version: 1\nproject: any text, here\n') });
  expect(ok.exitCode).toBe(0);
  expect(ok.stdout).not.toContain(CONFIG);
  const text = runValidate({ cwd: project({}, 'project: "Any [text]"\n') });
  expect(text.stdout).not.toContain(CONFIG);
  const r = runValidate({ cwd: project({ 'ivk/intents/a/intent.md': INTENT_OK }, 'version: 2\nproject: p\n'), json: true });
  expect(r.exitCode).toBe(0);
  const issues = (JSON.parse(r.stdout).files as { path: string; issues: { line?: number; level: string; code: string }[] }[]).find(
    (f) => f.path === CONFIG,
  )!.issues;
  expect(issues.map((i) => [i.line, i.level, i.code])).toEqual([[1, 'warning', 'config-unknown-version']]);
});

test('config: only a project-wide validate reports the config', () => {
  const files = flow2Files('c1', { intent: INTENT_OK, spec: SPEC_OK });
  const plain = helperProject(files);
  const unknown = helperProject({ ...files, 'ivk/config.yaml': 'version: 1\ndefault_risk: standard\nmax_round: 3\n' });
  const path = 'ivk/changes/c1/intents';
  expect(runValidate({ cwd: unknown, path })).toEqual(runValidate({ cwd: plain, path }));
  expect(runStatus({ cwd: unknown })).toEqual(runStatus({ cwd: plain }));
  expect(runGate({ cwd: unknown, change: 'c1', step: 'intent' })).toEqual(runGate({ cwd: plain, change: 'c1', step: 'intent' }));
  const badRisk = helperProject({ ...files, 'ivk/config.yaml': 'version: 1\ndefault_risk: hgh\n' });
  write(badRisk, { 'ivk/changes/c1/change.yaml': 'id: c1\nflow: 2\n' });
  const r = runValidate({ cwd: badRisk, path });
  expect(r.exitCode).toBe(2);
  expect(withoutHint(r.stderr)).toBe('Invalid risk "hgh" in ivk/config.yaml: use low, standard or high');
});

// archive-keeps-main-green (#618): an error an archive causes on a named item of an open draft
// is corrected after the archive, so validate reports it as a warning, when the archive is dated
// on or after the draft's `created`.
const MOVED_INTENT =
  '# T\n## Intent\nwhy\n## Domain Context\nd\n## Outcomes\n### Outcome: O\nSomething is true.\n' +
  '### Outcome: X\nSomething else is true.\n## Constraints\n### Constraint: A\nx\n';
const MOVED_SPEC = `${SPEC_OK.split('## Constraint Checks')[0]}### Criterion: CX\nServes: X\nIt SHALL also work.\n#### Scenario: SX\n- GIVEN a\n- WHEN b\n- THEN x\n- CHECK: \`check-x\`\n## Constraint Checks${SPEC_OK.split('## Constraint Checks')[1]}`;
const draftYaml = (id: string, created: string) =>
  `id: ${id}\nflow: 2\nrisk: standard\nimplementer: agent:test\ncreated: "${created}"\nperformers:\n  intent: human\n  spec: agent:test\n  implement: agent:test\n`;

/** A project whose change `q` (with these deltas) is archived on `archivedOn`, and an open draft `d` created on `created`. */
function movedProject(q: { intent: string; spec: string }, d: { intent: string; spec?: string }, archivedOn: string, created: string, canonical = INTENT_OK, canonicalSpec = SPEC_OK) {
  const root = helperProject({
    'ivk/intents/cap/intent.md': canonical,
    'ivk/intents/cap/spec.md': canonicalSpec,
    'ivk/intents/cap/capability.yaml': 'risk: standard\n',
    'ivk/changes/q/change.yaml': `${draftYaml('q', '2026-01-01')}${q.intent.includes('## REMOVED') ? 'items:\n  remove: [cap#O2]\n' : ''}`,
    'ivk/changes/q/intents/cap/delta.md': q.intent,
    'ivk/changes/q/specs/cap/delta.md': q.spec,
  });
  makeVerified(root, 'q');
  const archived = runArchive({ cwd: root, change: 'q', runner: passingRunner, now: new Date(`${archivedOn}T12:00:00Z`) });
  expect(archived.exitCode, `${archived.stdout}${archived.stderr}`).toBe(0);
  write(root, {
    'ivk/changes/d/change.yaml': draftYaml('d', created),
    'ivk/changes/d/intents/cap/delta.md': d.intent,
    ...(d.spec === undefined ? {} : { 'ivk/changes/d/specs/cap/delta.md': d.spec }),
  });
  return root;
}

const ADDS_X = {
  intent: '# Delta: cap\n## ADDED Outcomes\n### Outcome: X\nSomething else is true.\n',
  spec: '# Spec delta: cap\n## ADDED Criteria\n### Criterion: CX\nServes: X\nIt SHALL also work.\n#### Scenario: SX\n- GIVEN a\n- WHEN b\n- THEN x\n- CHECK: `check-x`\n',
};

test('an item an archive added after the draft is a warning', () => {
  const draft = {
    intent: '# Delta: cap\n## ADDED Outcomes\n### Outcome: X\nIn the draft\'s words.\n',
    spec: '# Spec delta: cap\n## ADDED Criteria\n### Criterion: DX\nServes: X\nIt SHALL hold.\n#### Scenario: SD\n- GIVEN a\n- WHEN b\n- THEN d\n- CHECK: `check-d`\n',
  };
  const root = movedProject(ADDS_X, draft, '2026-06-01', '2026-05-01');

  const r = runValidate({ cwd: root });
  expect(r.exitCode, r.stdout).toBe(0);
  expect(r.stdout).toMatch(/0 error\(s\)/);
  const warning = r.stdout.split('\n').find((line) => line.includes('delta-item-moved'));
  expect(warning, r.stdout).toBeDefined();
  expect(warning).toContain('ivk/changes/d/intents/cap/delta.md');
  expect(warning).toContain('warning');
  expect(warning).toContain('"X"');
  expect(warning).toContain('q');
  expect(r.stdout).toMatch(/Next \(owner\): .*ivk approve d/);
});

test('an item moved before the draft was created stays an error', () => {
  const removesX = {
    intent: '# Delta: cap\n## REMOVED Outcomes\n### Outcome: X\nNo longer wanted.\n',
    spec: '# Spec delta: cap\n## REMOVED Criteria\n### Criterion: CX\nIts outcome is removed.\n',
  };
  const draft = { intent: '# Delta: cap\n## MODIFIED Outcomes\n### Outcome: X\nSomething else is true, and more.\n' };
  const root = movedProject(removesX, draft, '2026-06-01', '2026-07-01', MOVED_INTENT, MOVED_SPEC);

  const r = runValidate({ cwd: root });
  expect(r.stdout).toContain('delta-item-missing');
  expect(r.stdout).not.toContain('delta-item-moved');
  expect(r.stdout).toMatch(/[1-9]\d* error\(s\)/);
});

// --- the intent-only state (draft-checks) ------------------------------------

test('an intent may stand without its spec', () => {
  const root = deltaProject({
    'ivk/intents/cap/spec.md': SPEC_OK,
    [`${DELTA_DIR}/delta.md`]:
      '# Delta: cap\n\n## ADDED Outcomes\n\n### Outcome: B\nThe command prints `b`.\n\n## ADDED Constraints\n\n### Constraint: C\nIt exits 0.\n',
  });
  const unserved = (stdout: string) => stdout.split('\n').filter((l) => /outcome-not-served|constraint-not-covered/.test(l));
  // No spec file of its own for the capability: neither added item is reported as unserved.
  const alone = runValidate({ cwd: root });
  expect(unserved(alone.stdout)).toEqual([]);
  expect(alone.exitCode, alone.stdout).toBe(0);
  const aloneJson = runValidate({ cwd: root, json: true });
  expect(aloneJson.exitCode).toBe(0);
  expect(aloneJson.stdout).not.toMatch(/outcome-not-served|constraint-not-covered/);
  // The change writes the spec file, and its criteria serve neither: both are errors again.
  write(root, {
    'ivk/changes/x/specs/cap/delta.md':
      '# Spec delta: cap\n\n## ADDED Criteria\n\n### Criterion: D\nServes: O\nIt SHALL also work.\n\n' +
      '#### Scenario: T\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: `check-t`\n',
  });
  const written = runValidate({ cwd: root });
  expect(written.exitCode, written.stdout).toBe(1);
  expect(unserved(written.stdout).join('\n')).toMatch(/error outcome-not-served Outcome "B"/);
  expect(unserved(written.stdout).join('\n')).toMatch(/error constraint-not-covered Constraint "C"/);
  const writtenJson = runValidate({ cwd: root, json: true });
  expect(writtenJson.exitCode).toBe(1);
  expect(writtenJson.stdout).toMatch(/outcome-not-served/);
  expect(writtenJson.stdout).toMatch(/constraint-not-covered/);
});

test('an intent without its spec still reports what the change leaves alone or removes', () => {
  // An outcome of the canonical intent that the canonical spec never served is not the change's: still an error.
  const root = deltaProject({
    'ivk/intents/cap/intent.md': INTENT_OK.replace('## Constraints', '### Outcome: P\nIt prints `p`.\n## Constraints'),
    'ivk/intents/cap/spec.md': SPEC_OK,
    [`${DELTA_DIR}/delta.md`]: '# Delta: cap\n\n## ADDED Outcomes\n\n### Outcome: B\nThe command prints `b`.\n',
  });
  const r = runValidate({ cwd: root });
  expect(r.stdout).toMatch(/delta\.md error outcome-not-served Outcome "P" of the intent is served by no criterion\. \(in the merged spec\)$/m);
  expect(r.stdout).not.toMatch(/outcome-not-served Outcome "B"/);
  // A delta that removes an item the canonical spec serves still needs a spec delta.
  const gone = deltaProject({
    'ivk/intents/cap/spec.md': SPEC_OK,
    [`${DELTA_DIR}/delta.md`]:
      '# Delta: cap\n\n## REMOVED Outcomes\n\n### Outcome: O\nReason: gone.\n\n## ADDED Outcomes\n\n### Outcome: B\nThe command prints `b`.\n',
  });
  const r2 = runValidate({ cwd: gone });
  expect(r2.exitCode, r2.stdout).toBe(1);
  expect(r2.stdout).toMatch(/unknown-serves/);
});
