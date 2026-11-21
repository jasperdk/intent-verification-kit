import { mkdirSync, mkdtempSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { expect, test } from 'vitest';
import { runValidate } from '../../src/commands/validate.js';
import { findProjectRoot } from '../../src/project.js';

const LOW_OK = '# T\n## Intent\nwhy\n## Constraints\n### Constraint: A\nx\n';
const NO_CONSTRAINTS = '# T\n## Intent\nwhy\n';
const STANDARD_OK =
  '# T\n## Intent\nwhy\n## Domain Context\nd\n## Success Criteria\n' +
  '### Criterion: C\nIt SHALL work.\n#### Scenario: S\nWHEN a THEN b\n' +
  '## Validation\nv\n## Constraints\n### Constraint: A\nx\n';

function project(files: Record<string, string>, config = 'version: 1\ndefault_risk: standard\n') {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'openintend-')));
  const all = { 'openintend/config.yaml': config, ...files };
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
  const root = project({ 'openintend/intents/a/intent.md': STANDARD_OK });
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toContain('1 file(s), 0 error(s), 0 warning(s)');
  expect(r.stderr).toBe('');
});

test('errors exit 1 and name the file', () => {
  const root = project({ 'openintend/intents/a/intent.md': NO_CONSTRAINTS });
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toContain('openintend/intents/a/intent.md');
  expect(r.stdout).toContain('missing-element');
});

test('issue lines carry path, line, level and code', () => {
  const root = project({
    'openintend/intents/a/intent.md': '# T\n## Intent\nwhy\n## Constraints\nprose\n',
  });
  const r = runValidate({ cwd: root, risk: 'low' });
  expect(r.stdout.split('\n')[0]).toMatch(
    /^openintend\/intents\/a\/intent\.md:4 error no-constraint-items /,
  );
});

test('warnings alone exit 0', () => {
  const root = project({
    'openintend/intents/a/intent.md': LOW_OK + '## Success Criteria\n### Criterion: C\nIt works.\n',
  });
  const r = runValidate({ cwd: root, risk: 'low' });
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toContain('criterion-not-normative');
  expect(r.stdout).toContain('0 error(s), 1 warning(s)');
});

test('risk comes from change.yaml', () => {
  const root = project({
    'openintend/changes/c/change.yaml': 'name: c\nrisk: low\n',
    'openintend/changes/c/intents/a/intent.md': LOW_OK,
  });
  expect(runValidate({ cwd: root }).exitCode).toBe(0);
});

test('--risk overrides change.yaml', () => {
  const root = project({
    'openintend/changes/c/change.yaml': 'name: c\nrisk: low\n',
    'openintend/changes/c/intents/a/intent.md': LOW_OK,
  });
  expect(runValidate({ cwd: root, risk: 'high' }).exitCode).toBe(1);
});

test('default risk comes from config.yaml', () => {
  const root = project(
    { 'openintend/intents/a/intent.md': LOW_OK },
    'version: 1\ndefault_risk: low\n',
  );
  expect(runValidate({ cwd: root }).exitCode).toBe(0);
});

test('archive folder is skipped', () => {
  const root = project({
    'openintend/intents/a/intent.md': STANDARD_OK,
    'openintend/changes/archive/2026-01-01-old/intents/a/intent.md': NO_CONSTRAINTS,
  });
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toContain('1 file(s)');
});

test('json shape is stable and files are sorted', () => {
  const root = project({
    'openintend/intents/b/intent.md': STANDARD_OK,
    'openintend/intents/a/intent.md': NO_CONSTRAINTS,
  });
  const r = runValidate({ cwd: root, json: true });
  const out = JSON.parse(r.stdout);
  expect(Object.keys(out)).toEqual(['files', 'errors', 'warnings']);
  expect(out.files.map((f: { path: string }) => f.path)).toEqual([
    'openintend/intents/a/intent.md',
    'openintend/intents/b/intent.md',
  ]);
  expect(out.files[0].risk).toBe('standard');
  expect(out.files[0].issues[0]).toMatchObject({ level: 'error', code: 'missing-element' });
  expect(out.errors).toBe(4);
  expect(r.exitCode).toBe(1);
});

test('a single path can be validated from a subfolder', () => {
  const root = project({
    'openintend/intents/a/intent.md': STANDARD_OK,
    'openintend/intents/b/intent.md': NO_CONSTRAINTS,
  });
  const r = runValidate({ cwd: join(root, 'openintend/intents'), path: 'a/intent.md' });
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
  expect(r.stderr).toBe('No OpenIntend project found (looked for openintend/config.yaml)');
  expect(r.stdout).toBe('');
});

test('missing path exits 2', () => {
  const root = project({ 'openintend/intents/a/intent.md': STANDARD_OK });
  const r = runValidate({ cwd: root, path: 'nope.md' });
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toContain('nope.md');
});

test('invalid --risk exits 2', () => {
  const root = project({ 'openintend/intents/a/intent.md': STANDARD_OK });
  const r = runValidate({ cwd: root, risk: 'extreme' as never });
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toContain('extreme');
});

test('unreadable config exits 2 without a stack trace', () => {
  const root = project({ 'openintend/intents/a/intent.md': STANDARD_OK }, 'default_risk: [oops\n');
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(2);
  expect(r.stderr.split('\n')).toHaveLength(1);
});

test('invalid risk in change.yaml exits 2 and names the file', () => {
  const root = project({
    'openintend/changes/c/change.yaml': 'name: c\nrisk: severe\n',
    'openintend/changes/c/intents/a/intent.md': LOW_OK,
  });
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toContain('change.yaml');
});

test('a canonical capability is validated at its stored risk', () => {
  const root = project({
    'openintend/intents/a/intent.md': LOW_OK,
    'openintend/intents/a/capability.yaml': 'risk: low\n',
  });
  expect(runValidate({ cwd: root }).exitCode).toBe(0);
  expect(JSON.parse(runValidate({ cwd: root, json: true }).stdout).files[0].risk).toBe('low');
  expect(runValidate({ cwd: root, risk: 'standard' }).exitCode).toBe(1);
});

test('a canonical capability without stored risk uses the project default', () => {
  const root = project({ 'openintend/intents/a/intent.md': LOW_OK });
  expect(JSON.parse(runValidate({ cwd: root, json: true }).stdout).files[0].risk).toBe('standard');
});

test('stored risk that is not a risk class exits 2 and names the file', () => {
  const root = project({
    'openintend/intents/a/intent.md': LOW_OK,
    'openintend/intents/a/capability.yaml': 'risk: severe\n',
  });
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toContain('openintend/intents/a/capability.yaml');
});

// --- delta.md --------------------------------------------------------------

const DELTA_DIR = 'openintend/changes/x/intents/cap';
const ADD_B = '# Delta: cap\n\n## ADDED Constraints\n\n### Constraint: B\ny\n';

/** Canonical `cap` at standard risk, and a change `x` holding the given files. */
function deltaProject(files: Record<string, string>, changeRisk = 'standard', canonicalRisk = 'standard') {
  return project({
    'openintend/intents/cap/intent.md': STANDARD_OK,
    'openintend/intents/cap/capability.yaml': `risk: ${canonicalRisk}\n`,
    'openintend/changes/x/change.yaml': `id: x\nrisk: ${changeRisk}\n`,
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
    [`${DELTA_DIR}/delta.md`]: '# Delta: cap\n## MODIFIED Criteria\n### Criterion: Nope\nIt SHALL x.\n',
  });
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(1);
  const line = r.stdout.split('\n').find((l) => l.includes('delta-item-missing'));
  expect(line).toMatch(/^openintend\/changes\/x\/intents\/cap\/delta\.md:3 error delta-item-missing /);
  expect(line).toContain('"Nope"');
});

test('the merged intent is validated at the higher of change and stored risk', () => {
  const root = deltaProject({ [`${DELTA_DIR}/delta.md`]: ADD_B }, 'low', 'high');
  const report = deltaReport(root);
  expect(report.risk).toBe('high');
  const missing = report.issues.find((i: { code: string }) => i.code === 'missing-element');
  expect(missing.message).toContain('Ethical Considerations');
  expect(missing.message).toMatch(/ \(in the merged intent\)$/);
  expect(missing.line).toBeUndefined();
});

test('--risk overrides the risk a delta is validated at', () => {
  const root = deltaProject({ [`${DELTA_DIR}/delta.md`]: ADD_B }, 'low', 'high');
  const r = runValidate({ cwd: root, json: true, risk: 'standard' });
  const report = JSON.parse(r.stdout).files.find((f: { path: string }) => f.path.endsWith('/delta.md'));
  expect(report).toMatchObject({ risk: 'standard', issues: [] });
});

test('a delta that removes the only constraint is reported for the merged intent', () => {
  const root = deltaProject({
    [`${DELTA_DIR}/delta.md`]: '# Delta: cap\n\n## REMOVED Constraints\n\n### Constraint: A\nNo longer needed.\n',
  });
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(1);
  const errors = deltaReport(root).issues.filter((i: { level: string }) => i.level === 'error');
  expect(errors.length).toBeGreaterThan(0);
  for (const issue of errors) {
    expect(issue.line).toBeUndefined();
    expect(issue.message).toMatch(/ \(in the merged intent\)$/);
  }
  expect(r.stdout).toMatch(/^openintend\/changes\/x\/intents\/cap\/delta\.md error /m);
});

test('the merged intent is not validated while the delta has errors', () => {
  const root = deltaProject({
    [`${DELTA_DIR}/delta.md`]: '# Delta: cap\n## MODIFIED Criteria\n### Criterion: Nope\nIt SHALL x.\n',
  });
  for (const issue of deltaReport(root).issues) expect(issue.message).not.toContain('(in the merged intent)');
});

test('intent.md and delta.md together are reported', () => {
  const root = deltaProject({ [`${DELTA_DIR}/intent.md`]: STANDARD_OK, [`${DELTA_DIR}/delta.md`]: ADD_B });
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toMatch(/^openintend\/changes\/x\/intents\/cap\/delta\.md error intent-and-delta /m);
});

test('a delta for a capability that does not exist is reported', () => {
  const root = deltaProject({ 'openintend/changes/x/intents/ghost/delta.md': ADD_B.replace('cap', 'ghost') });
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toMatch(/^openintend\/changes\/x\/intents\/ghost\/delta\.md(:\d+)? error delta-for-new-capability /m);
});

test('a delta.md under the canonical intents is ignored', () => {
  const root = deltaProject({ 'openintend/intents/cap/delta.md': '# Delta: cap\n## Nonsense\n' });
  expect(json(root).files.map((f: { path: string }) => f.path)).toEqual(['openintend/intents/cap/intent.md']);
});

test('a delta.md or its folder can be validated by path', () => {
  const root = deltaProject({ [`${DELTA_DIR}/delta.md`]: ADD_B });
  for (const path of [`${DELTA_DIR}/delta.md`, DELTA_DIR]) {
    const r = runValidate({ cwd: root, path, json: true });
    expect(JSON.parse(r.stdout).files).toEqual([{ path: `${DELTA_DIR}/delta.md`, risk: 'standard', issues: [] }]);
  }
});

test('a nested capability named delta.md is validated as a complete file', () => {
  const root = deltaProject({ [`${DELTA_DIR}/intent.md`]: STANDARD_OK, [`${DELTA_DIR}/delta.md/intent.md`]: STANDARD_OK });
  const r = runValidate({ cwd: root, json: true });
  expect(r.exitCode).toBe(0);
  expect(JSON.parse(r.stdout).files.map((f: { path: string }) => f.path)).toEqual([
    `${DELTA_DIR}/delta.md/intent.md`,
    `${DELTA_DIR}/intent.md`,
    'openintend/intents/cap/intent.md',
  ]);
});
