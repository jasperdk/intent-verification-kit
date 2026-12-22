// The change draft-checks: `validate` names a draft's mechanical faults as warnings, and
// `status` and `new` list the other open changes that share a capability or a zone.
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { runArchive } from '../src/commands/archive.js';
import { runGate } from '../src/commands/gate.js';
import { runInstructions } from '../src/commands/instructions.js';
import { runLoop } from '../src/commands/loop.js';
import { runNew } from '../src/commands/new.js';
import { runStatus } from '../src/commands/status.js';
import { type FileReport, runValidate } from '../src/commands/validate.js';
import { runVerify } from '../src/commands/verify.js';
import { AFTER_MERGE_WORDS, VAGUE_WORDS } from '../src/probes.js';
import { BIN, REPO } from './helpers/build.js';
import { approveIntentAs, cli } from './helpers/cli.js';
import { flow2Files, INTENT_OK, project, snapshot, write } from './helpers/project.js';

// Some of these tests start processes (git, the CLI): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 60_000 });

const CODES = ['outcome-not-observable', 'vague-word', 'outcome-after-merge', 'zone-path-not-high'];
const INTENT = 'ivk/changes/c1/intents/cap/intent.md';
const ZONES = 'version: 1\ndefault_risk: standard\nforce_high:\n  - src/guard/**\n';
const GUARD_FILE = { 'src/guard/zones.ts': 'export {};\n', 'src/other/x.ts': 'export {};\n' };

/** A `standard`-valid intent: outcome `O` on line 7, constraint `A` on line 10. */
const intent = (outcome: string, constraint = 'It exits `1`.') =>
  `# T\n## Intent\nwhy\n## Domain Context\nd\n## Outcomes\n### Outcome: O\n${outcome}\n## Constraints\n### Constraint: A\n${constraint}\n`;
/** The same with the sections `high` requires. */
const highIntent = (outcome: string) => `${intent(outcome)}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;

/** A draft: an open change `c1` with one intent, no spec and no approval. */
const draft = (text: string, options: { risk?: string; id?: string; capability?: string } = {}) => {
  const files = flow2Files(options.id ?? 'c1', { intent: text, spec: null, risk: options.risk, capability: options.capability });
  delete files[`ivk/changes/${options.id ?? 'c1'}/design.md`];
  return files;
};

type Found = { path: string; level: string; code: string; message: string; line?: number; hint?: string };

/** The draft findings `validate --json` reports, with the file of each. */
function findings(root: string, risk?: 'low' | 'standard' | 'high'): Found[] {
  const r = runValidate({ cwd: root, json: true, risk });
  const { files } = JSON.parse(r.stdout) as { files: FileReport[] };
  return files.flatMap((f) => f.issues.filter((i) => CODES.includes(i.code)).map((i) => ({ ...i, path: f.path })));
}
const codes = (found: Found[]) => found.map((f) => f.code).sort();

// --- Outcome: A draft's mechanical faults are named ---------------------------

test('draft finding: an outcome that names nothing observable', () => {
  const found = findings(project(draft(intent('The handover is in a known state.'))));
  expect(codes(found)).toEqual(['outcome-not-observable']);
  expect(found[0]).toMatchObject({ level: 'warning', path: INTENT, line: 7 });
  expect(found[0].message).toContain('Outcome "O"');
  expect(found[0].message).toMatch(/nothing observable/);
});

test('draft finding: a term in backticks, a number or a seen word is observable', () => {
  for (const outcome of [
    'The state is `ready`.',
    'At most 3 remain.',
    'The command prints the state.',
    'The request is refused.',
    'The page shows who is next.',
    'It exits when nothing is left.',
  ]) {
    expect(findings(project(draft(intent(outcome)))), outcome).toEqual([]);
  }
  // The same sentence without the term, the number or the word is reported.
  for (const outcome of ['The state is ready.', 'At most three remain.', 'The command has the state.']) {
    expect(codes(findings(project(draft(intent(outcome))))), outcome).toEqual(['outcome-not-observable']);
  }
});

test('draft finding: a vague word in an outcome or a constraint', () => {
  const found = findings(project(draft(intent('The command prints the state quickly.', 'It must be reliable and fast.'))));
  expect(codes(found)).toEqual(['vague-word', 'vague-word']);
  const [outcome, constraint] = [...found].sort((a, b) => (a.line ?? 0) - (b.line ?? 0));
  expect(outcome).toMatchObject({ level: 'warning', path: INTENT, line: 7 });
  expect(outcome.message).toContain('Outcome "O"');
  expect(outcome.message).toContain('"quickly"');
  expect(constraint).toMatchObject({ level: 'warning', path: INTENT, line: 10 });
  expect(constraint.message).toContain('Constraint "A"');
  expect(constraint.message).toContain('"reliable"');
  expect(constraint.message).toContain('"fast"');
  // A word of the list that is quoted as a term, in backticks, is a name, not a vague word.
  expect(findings(project(draft(intent('The option `fast` prints the state.'))))).toEqual([]);
  // A word that only holds one of the list is none.
  expect(findings(project(draft(intent('The command prints the breakfast list.'))))).toEqual([]);
});

test('draft finding: an outcome whose only result shows after the merge', () => {
  const found = findings(project(draft(intent('Adoption of the handover rises.'))));
  expect(codes(found)).toContain('outcome-after-merge');
  const after = found.find((f) => f.code === 'outcome-after-merge')!;
  expect(after).toMatchObject({ level: 'warning', path: INTENT, line: 7 });
  expect(after.message).toContain('Outcome "O"');
  expect(after.message).toMatch(/after the merge/);
  // A result a check can see beside it is enough, as in the guided dialogue.
  const beside = findings(project(draft(intent('There are fewer tickets. The command prints `ok`.'))));
  expect(codes(beside)).not.toContain('outcome-after-merge');
  // A constraint is not asked for a result.
  expect(codes(findings(project(draft(intent('The command prints `ok`.', 'Adoption is not measured.')))))).toEqual([]);
});

test('draft finding: a zone path in a draft below high risk', () => {
  const inZone = 'The guard in `src/guard/zones.ts` refuses the pull request.';
  const found = findings(project({ ...GUARD_FILE, ...draft(intent(inZone)) }, ZONES));
  expect(codes(found)).toEqual(['zone-path-not-high']);
  expect(found[0]).toMatchObject({ level: 'warning', path: INTENT, line: 8 });
  expect(found[0].message).toContain('src/guard/zones.ts');
  expect(found[0].message).toContain('src/guard/**');
  expect(found[0].message).toMatch(/standard/);
  // At high risk, the limit, there is nothing to say; nor for a path no zone matches, nor without zones.
  expect(findings(project({ ...GUARD_FILE, ...draft(highIntent(inZone), { risk: 'high' }) }, ZONES))).toEqual([]);
  expect(findings(project({ ...GUARD_FILE, ...draft(intent('The file `src/other/x.ts` prints it.')) }, ZONES))).toEqual([]);
  expect(findings(project({ ...GUARD_FILE, ...draft(intent(inZone)) }))).toEqual([]);
  // The risk that counts is the effective one: a capability stored at high raises a standard change.
  const files = draft('');
  delete files[INTENT];
  const raised = project(
    {
      ...GUARD_FILE,
      ...files,
      'ivk/intents/cap/intent.md': highIntent('The command prints `ok`.'),
      'ivk/intents/cap/capability.yaml': 'risk: high\n',
      'ivk/changes/c1/intents/cap/delta.md': `# Delta: cap\n\n## ADDED Outcomes\n\n### Outcome: B\n${inZone}\n`,
    },
    ZONES,
  );
  expect(findings(raised)).toEqual([]);
});

test('draft finding: a delta is checked for what it adds or modifies', () => {
  const files = draft('');
  delete files[INTENT];
  const DELTA = 'ivk/changes/c1/intents/cap/delta.md';
  const root = project({
    ...files,
    // The canonical outcome P names nothing observable either, and the delta leaves it alone.
    'ivk/intents/cap/intent.md': INTENT_OK.replace('## Constraints', '### Outcome: P\nSomething else is true.\n### Outcome: Q\nIt prints `q`.\n## Constraints'),
    [DELTA]:
      '# Delta: cap\n\n## ADDED Outcomes\n\n### Outcome: B\nThe handover is in a known state.\n\n' +
      '## MODIFIED Outcomes\n\n### Outcome: O\nThe command prints a nice state.\n\n' +
      '## REMOVED Outcomes\n\n### Outcome: Q\nReason: it was never reliable.\n',
  });
  const found = findings(root);
  expect(found.map((f) => `${f.code} ${f.path}:${f.line}`).sort()).toEqual([`outcome-not-observable ${DELTA}:5`, `vague-word ${DELTA}:10`]);
  expect(found.find((f) => f.code === 'outcome-not-observable')!.message).toContain('Outcome "B"');
  expect(found.find((f) => f.code === 'vague-word')!.message).toContain('Outcome "O"');
});

test('draft finding: an approved intent and a canonical intent get none', () => {
  const faulty = intent('The handover is in a good state.');
  const root = project({ ...draft(faulty), 'ivk/intents/other/intent.md': faulty });
  // Only the draft is checked: the canonical intent with the same text gets nothing.
  const found = findings(root);
  expect(codes(found)).toEqual(['outcome-not-observable', 'vague-word']);
  expect(new Set(found.map((f) => f.path))).toEqual(new Set([INTENT]));
  // Once an approval of the intent is recorded the files are the owner's to change.
  approveIntentAs(root, 'c1');
  expect(findings(root)).toEqual([]);
  // Also when an edit has closed the gate again.
  write(root, { [INTENT]: intent('The handover is in a better state.') });
  expect(runGate({ cwd: root, change: 'c1', step: 'intent' }).exitCode).toBe(1);
  expect(findings(root)).toEqual([]);
});

test('draft finding: each finding has its code, its item and the agent\'s step, also with --json', () => {
  const root = project({ ...GUARD_FILE, ...draft(intent('Adoption of `src/guard/zones.ts` is good.')) }, ZONES);
  const found = findings(root);
  expect(codes(found)).toEqual([...CODES].sort());
  for (const f of found) {
    expect(f.level, f.code).toBe('warning');
    expect(f.hint, f.code).toMatch(/^Next \(agent\): /);
    expect(f.hint, f.code).not.toMatch(/owner\)|ivk approve/);
    expect(typeof f.line, f.code).toBe('number');
  }
  const r = runValidate({ cwd: root });
  expect(r.exitCode, r.stdout).toBe(0);
  const lines = r.stdout.split('\n');
  for (const f of found) {
    const at = lines.indexOf(`${INTENT}:${f.line} warning ${f.code} ${f.message}`);
    expect(at, f.code).toBeGreaterThanOrEqual(0);
    expect(lines[at + 1], f.code).toBe(`  ${f.hint}`);
  }
  expect(r.stdout).toMatch(/0 error\(s\), [4-9] warning\(s\)$/);
  // Validating the one file, or the change's folder, reports the same findings.
  for (const path of [INTENT, 'ivk/changes/c1']) {
    const { files } = JSON.parse(runValidate({ cwd: root, json: true, path }).stdout) as { files: FileReport[] };
    expect(files.flatMap((f) => f.issues.map((i) => i.code).filter((c) => CODES.includes(c))).sort(), path).toEqual([...CODES].sort());
  }
});

// --- Outcome: The changes in flight are listed -------------------------------

type InFlight = Array<{ change: string; capabilities: string[]; zones: string[] }>;
const status = (root: string, id = 'c1') => runStatus({ cwd: root, change: id });
const inFlight = (root: string, id = 'c1') => (JSON.parse(runStatus({ cwd: root, change: id, json: true }).stdout) as { in_flight: InFlight }).in_flight;
const OK = intent('The command prints `ok`.');

test('in flight: a change that touches the same capability is listed', () => {
  const root = project({
    ...draft(OK),
    ...draft(OK, { id: 'c2' }),
    ...draft(OK, { id: 'c3', capability: 'other' }),
    // A change that only writes a spec for the capability touches it too.
    'ivk/changes/c4/change.yaml': 'id: c4\nflow: 2\nrisk: standard\nimplementer: agent:test\n',
    'ivk/changes/c4/specs/cap/spec.md': '# Spec: cap\n',
    // An archived change is not in flight.
    'ivk/changes/archive/2026-01-01-old/change.yaml': 'id: old\nflow: 2\nrisk: standard\n',
    'ivk/changes/archive/2026-01-01-old/intents/cap/intent.md': OK,
  });
  expect(inFlight(root)).toEqual([
    { change: 'c2', capabilities: ['cap'], zones: [] },
    { change: 'c4', capabilities: ['cap'], zones: [] },
  ]);
  const r = status(root);
  expect(r.exitCode).toBe(0);
  const lines = r.stdout.split('\n');
  const at = lines.findIndex((l) => l.startsWith('In flight'));
  expect(at).toBeGreaterThan(0);
  expect(lines.slice(at + 1, at + 3)).toEqual(['  c2: capability cap', '  c4: capability cap']);
  expect(r.stdout).not.toMatch(/^\s+c3:/m);
  expect(r.stdout).not.toMatch(/^\s+old:/m);
  // A list to read: it does not say whether two changes conflict.
  expect(lines[at]).toMatch(/does not say whether they conflict/);
  // The other change sees this one.
  expect(inFlight(root, 'c2').map((c) => c.change)).toEqual(['c1', 'c4']);
  expect(inFlight(root, 'c3')).toEqual([]);
});

test('in flight: a change that names a path in the same zone is listed', () => {
  const names = (file: string) => `The file \`src/guard/${file}\` prints it.`;
  const config = 'version: 1\ndefault_risk: standard\nforce_high:\n  - src/guard/**\n  - docs/ci.md\n';
  const root = project(
    {
      ...GUARD_FILE,
      'docs/ci.md': '# CI\n',
      ...draft(highIntent(names('zones.ts')), { risk: 'high', capability: 'a' }),
      // The path may be in the intent, the spec, the design or the task list.
      ...draft(OK, { id: 'c2', capability: 'b' }),
      'ivk/changes/c2/design.md': '# Design\nIt changes `src/guard/other.ts`.\n',
      ...draft(OK, { id: 'c3', capability: 'c' }),
      'ivk/changes/c3/tasks.md': '# Tasks\n1. Edit `src/guard/a/b.ts` and `docs/ci.md`.\n',
      ...draft(OK, { id: 'c4', capability: 'd' }),
      'ivk/changes/c4/specs/d/spec.md': '# Spec: d\n## Criteria\n### Criterion: C\nServes: O\n`src/guard/zones.ts` SHALL print it.\n',
      // A path no zone matches, a zone this change does not name, and a path that is not in backticks.
      ...draft(intent('The file `src/other/x.ts` prints it.'), { id: 'c5', capability: 'e' }),
      ...draft(intent('The page `docs/ci.md` shows it.'), { id: 'c6', capability: 'f' }),
      ...draft(intent('The file src/guard/zones.ts prints it.'), { id: 'c7', capability: 'g' }),
    },
    config,
  );
  expect(inFlight(root)).toEqual([
    { change: 'c2', capabilities: [], zones: ['src/guard/**'] },
    { change: 'c3', capabilities: [], zones: ['src/guard/**'] },
    { change: 'c4', capabilities: [], zones: ['src/guard/**'] },
  ]);
  const r = status(root);
  expect(r.stdout).toContain('  c2: zone src/guard/**');
  expect(r.stdout).not.toMatch(/^\s+c[567]:/m);
  // c3 shares one zone with c1 and another with c6.
  expect(inFlight(root, 'c3')).toEqual([
    { change: 'c1', capabilities: [], zones: ['src/guard/**'] },
    { change: 'c2', capabilities: [], zones: ['src/guard/**'] },
    { change: 'c4', capabilities: [], zones: ['src/guard/**'] },
    { change: 'c6', capabilities: [], zones: ['docs/ci.md'] },
  ]);
  // A capability and a zone shared with the same change are both named.
  write(root, { 'ivk/changes/c2/intents/a/intent.md': OK });
  expect(inFlight(root)[0]).toEqual({ change: 'c2', capabilities: ['a'], zones: ['src/guard/**'] });
  expect(status(root).stdout).toContain('  c2: capability a; zone src/guard/**');
});

test('in flight: status says when there are none', () => {
  const root = project({ ...draft(OK), ...draft(OK, { id: 'c2', capability: 'other' }) });
  expect(inFlight(root)).toEqual([]);
  expect(status(root).stdout.split('\n')).toContain('In flight: no other open change shares a capability or a zone');
  // A change that cannot be read is not a reason to fail: it is listed by what its folders name.
  write(root, { 'ivk/changes/c3/change.yaml': 'id: [\n', 'ivk/changes/c3/intents/cap/intent.md': OK });
  const r = status(root);
  expect(r.exitCode, r.stderr).toBe(0);
  expect(inFlight(root)).toEqual([{ change: 'c3', capabilities: ['cap'], zones: [] }]);
});

test('in flight: new prints the list after writing the change', () => {
  const root = project({ 'ivk/intents/cap/intent.md': OK, ...draft(OK, { id: 'c2' }), ...draft(OK, { id: 'c3', capability: 'other' }) });
  const r = runNew({ cwd: root, id: 'c9', capabilities: ['cap'] });
  expect(r.exitCode, r.stderr).toBe(0);
  const lines = r.stdout.split('\n');
  const at = lines.findIndex((l) => l.startsWith('In flight'));
  // After the files it wrote.
  expect(at).toBeGreaterThan(lines.findIndex((l) => l.startsWith('ivk/changes/c9/')));
  expect(lines[at]).toMatch(/does not say whether they conflict/);
  expect(lines[at + 1]).toBe('  c2: capability cap');
  expect(r.stdout).not.toMatch(/^\s+c3:/m);
  // The list is that of status.
  expect(inFlight(root, 'c9')).toEqual([{ change: 'c2', capabilities: ['cap'], zones: [] }]);
  // With nothing in flight for it, new prints its files as before.
  const alone = runNew({ cwd: root, id: 'c8', capabilities: ['fresh'] });
  expect(alone.stdout).not.toMatch(/In flight/);
  // Through the binary too.
  const viaCli = cli(root, ['new', 'c7', '--capability', 'cap', '--no-guide']);
  expect(viaCli.stdout).toMatch(/^In flight.*\n {2}c2: capability cap\n {2}c9: capability cap$/m);
});

// --- Outcome: The guides say what to run before review -----------------------

test('guides: intent and elicit say what to run before review', () => {
  const root = project();
  for (const artefact of ['intent', 'elicit']) {
    const text = runInstructions({ cwd: root, artefact }).stdout;
    const { rules } = JSON.parse(runInstructions({ cwd: root, artefact, json: true }).stdout) as { rules: string[] };
    const rule = rules.find((r) => /before (you ask|asking) for review/i.test(r)) ?? '';
    expect(rule, artefact).toContain('"ivk validate"');
    expect(rule, artefact).toContain('"ivk status <change>"');
    expect(rule, artefact).toMatch(/fix each draft finding or answer it in the pull request/i);
    expect(rule, artefact).toMatch(/never quiet (one|it|a finding) by taking information out of the draft/i);
    expect(rule, artefact).toMatch(/name each change in flight in the pull request, with how the draft fits beside it/i);
    expect(text, artefact).toContain(rule);
  }
});

// --- Outcome: The documentation says what the check cannot judge -------------

test('docs: the pages list the findings and the in-flight list and say what they cannot judge', () => {
  const page = (path: string) => readFileSync(join(REPO, path), 'utf8').replace(/\s+/g, ' ');
  const validate = page('docs/commands/validate.md');
  const statusPage = page('docs/commands/status.md');
  const readme = page('README.md');
  for (const code of CODES) expect(validate, code).toMatch(new RegExp(`\\| \`${code}\` \\| warning \\|`));
  expect(validate).toMatch(/draft finding/i);
  expect(statusPage).toMatch(/In flight/);
  expect(statusPage).toContain('in_flight');
  expect(readme).toMatch(/draft finding/i);
  expect(readme).toMatch(/in flight/i);
  for (const [name, text] of [['validate.md', validate], ['status.md', statusPage], ['README.md', readme]] as const) {
    expect(text, name).toMatch(/a draft with no finding is not a reviewed draft/i);
    expect(text, name).toMatch(/whether a promise can be kept/i);
    expect(text, name).toMatch(/whether two changes really conflict/i);
    expect(text, name).toMatch(/whether an outcome can be evaded/i);
    expect(text, name).toMatch(/worded around/i);
  }
});

// --- Constraint: A warning is never a gate -----------------------------------

const git = (cwd: string, ...args: string[]) =>
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd, encoding: 'utf8' });

test('never a gate: a draft with every finding is decided like one with none', () => {
  const FAULTY = 'Adoption of `src/guard/zones.ts` is good.';
  const CLEAN = 'The command prints `ok`.';
  const other = draft(intent('The file `src/guard/zones.ts` prints it.'), { id: 'c2' });
  const make = (outcome: string, withOther: boolean) => project({ ...GUARD_FILE, ...draft(intent(outcome)), ...(withOther ? other : {}) }, ZONES);
  const faulty = make(FAULTY, true);
  const clean = make(CLEAN, false);
  expect(codes(findings(faulty))).toEqual([...CODES].sort());
  expect(findings(clean)).toEqual([]);
  expect(inFlight(faulty)).toHaveLength(1);

  const next = (root: string) => (JSON.parse(runStatus({ cwd: root, change: 'c1', json: true }).stdout) as { next: unknown }).next;
  const decisions = (root: string) => ({
    validate: runValidate({ cwd: root }).exitCode,
    validateJson: runValidate({ cwd: root, json: true }).exitCode,
    status: runStatus({ cwd: root, change: 'c1' }).exitCode,
    next: next(root),
    gate: runGate({ cwd: root, change: 'c1', step: 'intent' }).exitCode,
    verify: runVerify({ cwd: root, change: 'c1' }).exitCode,
    red: runVerify({ cwd: root, change: 'c1', red: true }).exitCode,
    loop: runLoop({ cwd: root, change: 'c1' }).exitCode,
    archive: runArchive({ cwd: root, change: 'c1' }).exitCode,
    queue: runArchive({ cwd: root, change: 'c1', queue: true }).exitCode,
    hook: cli(root, ['hook', 'claude-code', 'pre-tool-use'], JSON.stringify({ hook_event_name: 'PreToolUse', cwd: root, tool_name: 'Write', tool_input: { file_path: join(root, INTENT), content: intent(FAULTY) } })).exitCode,
  });
  const before = decisions(faulty);
  expect(before).toEqual(decisions(clean));
  expect(before).toMatchObject({ validate: 0, validateJson: 0, status: 0, gate: 1, hook: 0 });
  expect(before.next).toMatchObject({ who: 'owner', command: 'ivk approve c1' });

  // The owner's approval is taken as for any draft, and every later step is decided alike.
  for (const root of [faulty, clean]) {
    approveIntentAs(root, 'c1');
    expect(runGate({ cwd: root, change: 'c1', step: 'intent' }).exitCode).toBe(0);
  }
  expect(decisions(faulty)).toEqual(decisions(clean));

  // The guard reads a pull request that adds such a draft as it reads any other.
  const guard = (outcome: string) => {
    const root = project({ ...GUARD_FILE, ...other }, ZONES);
    git(root, 'init', '--quiet', '--initial-branch', 'main');
    git(root, 'add', '.');
    git(root, 'commit', '--quiet', '-m', 'base');
    git(root, 'switch', '--quiet', '-c', 'work');
    write(root, draft(intent(outcome)));
    git(root, 'add', '.');
    git(root, 'commit', '--quiet', '-m', 'draft');
    const r = spawnSync('node', [BIN, 'guard', 'main'], { cwd: root, env: { ...process.env, GITHUB_ACTIONS: '', GUARD_ALLOW_OWNER_STEP: '' }, encoding: 'utf8' });
    return { exitCode: r.status, stdout: r.stdout };
  };
  const guarded = guard(FAULTY);
  expect(guarded).toEqual(guard(CLEAN));
  expect(guarded.exitCode, guarded.stdout).toBe(0);
});

test('never a gate: no option makes a finding an error', () => {
  const faulty = project({ ...GUARD_FILE, ...draft(intent('Adoption of `src/guard/zones.ts` is good.')) }, ZONES);
  const clean = project({ ...GUARD_FILE, ...draft(intent('The command prints `ok`.')) }, ZONES);
  for (const risk of ['low', 'standard', 'high'] as const) {
    const found = findings(faulty, risk);
    expect(found.length, risk).toBeGreaterThan(0);
    for (const f of found) expect(f.level, `${risk} ${f.code}`).toBe('warning');
    for (const json of [false, true]) {
      expect(runValidate({ cwd: faulty, risk, json }).exitCode, risk).toBe(runValidate({ cwd: clean, risk, json }).exitCode);
    }
  }
  // Every option of validate is one it had: none asks for a strict run.
  const help = cli(faulty, ['validate', '--help']).stdout;
  expect(help).not.toMatch(/strict|--error|--fail/i);
  expect([...help.matchAll(/^\s+(--[a-z-]+)/gm)].map((m) => m[1]).sort()).toEqual(['--json', '--risk']);
});

// --- Constraint: Fixed rules from the checkout -------------------------------

test('fixed rules: every word of the dialogue\'s lists is found', () => {
  expect(VAGUE_WORDS.length).toBeGreaterThan(10);
  expect(AFTER_MERGE_WORDS.length).toBeGreaterThan(5);
  const constraints = VAGUE_WORDS.map((word, i) => `### Constraint: V${i}\nIt is ${word} here and exits 1.\n`).join('');
  const outcomes = AFTER_MERGE_WORDS.map((word, i) => `### Outcome: M${i}\nThere is ${word} of it.\n`).join('');
  const text = `# T\n## Intent\nwhy\n## Domain Context\nd\n## Outcomes\n${outcomes}## Constraints\n${constraints}`;
  const found = findings(project(draft(text)));
  VAGUE_WORDS.forEach((word, i) => {
    const hit = found.find((f) => f.code === 'vague-word' && f.message.includes(`Constraint "V${i}"`));
    expect(hit?.message ?? '', word).toContain(`"${word}"`);
  });
  AFTER_MERGE_WORDS.forEach((word, i) => {
    expect(found.some((f) => f.code === 'outcome-after-merge' && f.message.includes(`Outcome "M${i}"`)), word).toBe(true);
  });
});

test('fixed rules: validate and status write nothing', () => {
  const root = project({ ...GUARD_FILE, ...draft(intent('Adoption of `src/guard/zones.ts` is good.')), ...draft(OK, { id: 'c2' }) }, ZONES);
  const before = snapshot(root);
  // The runs that are compared are runs that found something to report.
  expect(runValidate({ cwd: root }).stdout).toMatch(/warning zone-path-not-high/);
  expect(runValidate({ cwd: root, json: true }).stdout).toContain('outcome-after-merge');
  expect(runValidate({ cwd: root, path: INTENT }).stdout).toMatch(/warning vague-word/);
  expect(runStatus({ cwd: root, change: 'c1' }).stdout).toContain('  c2: capability cap');
  expect(inFlight(root)).toHaveLength(1);
  expect(snapshot(root)).toEqual(before);
});

test('fixed rules: no model, no network, no new dependency', () => {
  const pkg = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8')) as { dependencies: Record<string, string> };
  expect(Object.keys(pkg.dependencies).sort()).toEqual(['commander', 'yaml']);
  const rules = readFileSync(join(REPO, 'src/intent/draft-findings.ts'), 'utf8');
  const list = readFileSync(join(REPO, 'src/change/in-flight.ts'), 'utf8');
  for (const [name, text] of [['draft-findings.ts', rules], ['in-flight.ts', list]] as const) {
    // Every import is a file of the tool or a Node built-in that reads files.
    const imports = [...text.matchAll(/from '([^']+)'/g)].map((m) => m[1]);
    expect(imports.length, name).toBeGreaterThan(0);
    for (const from of imports) expect(from, name).toMatch(/^(\.{1,2}\/.+\.js|node:(fs|path))$/);
    expect(text, name).not.toMatch(/\bfetch\(|https?:\/\/|child_process|node:(http|https|net|dns)/);
  }
  // The vague-word and after-the-merge lists are the guided dialogue's own, not copies.
  expect(rules).toMatch(/from '\.\.\/probes\.js'/);
  for (const word of ['user-friendly', 'seamlessly', 'retention', 'in production']) expect(rules, word).not.toContain(`'${word}'`);
});
