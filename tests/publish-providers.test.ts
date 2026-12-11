// The change publish-providers: the route an owner step publishes by, `publish:` in config.yaml.
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import Ajv2020Module from 'ajv/dist/2020.js';
import { expect, test, vi } from 'vitest';
import { parse } from 'yaml';
import { configIssues } from '../src/config.js';
import { loadChange } from '../src/change/load.js';
import { runAccept } from '../src/commands/accept.js';
import { runApprove, runApproveAll } from '../src/commands/approve.js';
import { runFidelity } from '../src/commands/fidelity.js';
import { runOverride } from '../src/commands/override.js';
import { runValidate } from '../src/commands/validate.js';
import { runVerdict } from '../src/commands/verdict.js';
import { runVerify } from '../src/commands/verify.js';
import { guard } from '../src/guard/guard.js';
import { CONFIG_KEYS } from '../src/project.js';
import { HIGH_INTENT } from './acceptance-binding/setup.js';
import { approveAs, approveIntentAs, fakeTerminal } from './helpers/cli.js';
import { repoFile, section } from './helpers/docs.js';
import { changeFiles, flow2Files, HIGH_OK, project, SPEC_UNCHECKED, write } from './helpers/project.js';
import { branchesOf, checkoutState, commitsOn, onMain, type Repo, repo } from './helpers/remote.js';
import { fillReport, passingRunner } from './helpers/workflow.js';

// Each publish command is a shell started through a node process.
vi.setConfig({ testTimeout: 60_000 });

const CONFIG = 'openintend/config.yaml';
const CHANGE = 'openintend/changes/c1/change.yaml';
const NAME = 'Ada Lovelace';
/** A publish command that keeps each payload it reads on a line of its own. */
const RECORD = 'cat >> payloads.txt';

/** A config with a `publish:` map written as YAML lines (already indented by two). */
const configWith = (publish: string, extra = '') => `version: 1\ndefault_risk: standard\n${extra}publish:\n${publish}`;
const commandConfig = (command: string, extra = '') => configWith(`  via: command\n  command: ${JSON.stringify(command)}\n`, extra);

const read = (root: string, path: string) => readFileSync(join(root, path), 'utf8');

interface Payload {
  version: number;
  step: string;
  changes: string[];
  files: string[];
  subject: string;
  body: string;
  branch: string;
}
const payloads = (root: string): Payload[] =>
  existsSync(join(root, 'payloads.txt'))
    ? read(root, 'payloads.txt').split('\n').filter((l) => l !== '').map((l) => JSON.parse(l) as Payload)
    : [];

async function approve(r: { root: string; env?: NodeJS.ProcessEnv }, options: { answers?: string[]; noPr?: boolean; cwd?: string; isTTY?: boolean } = {}) {
  const terminal = fakeTerminal(options.answers ?? ['', '1'], options.isTTY ?? true);
  const result = await runApprove({
    cwd: options.cwd ?? r.root, change: 'c1', terminal, defaultName: () => NAME, publish: { env: r.env, noPr: options.noPr },
  });
  return { ...result, shown: terminal.output() };
}

/** A clone whose main holds the open change `c1` and this config. */
const cloneWith = (config: string, options: { folder?: string } = {}) => repo({ ...flow2Files('c1'), [CONFIG]: config }, options);
const prCalls = (r: Repo) => r.ghCalls().filter((call) => call.startsWith('pr create'));
const approvalsOf = (root: string) => loadChange(root, 'c1').approvals;

// ---- The route

test('publish.via none records and prints the commands', async () => {
  const none = cloneWith(configWith('  via: none\n'));
  const flag = cloneWith('version: 1\ndefault_risk: standard\n');
  const a = await approve(none);
  const b = await approve(flag, { noPr: true });
  expect(a.exitCode).toBe(0);
  expect(approvalsOf(none.root)).toHaveLength(1);
  expect(a.stdout).toContain('Not published: publish.via is none in config.yaml. To publish it:');
  // After the line with the time of the approval the two say the same but for the reason.
  const rest = (stdout: string) => stdout.split('\n').slice(1).join('\n');
  expect(rest(a.stdout)).toBe(rest(b.stdout).replace('--no-pr was given', 'publish.via is none in config.yaml'));
  expect(rest(a.stdout)).toContain('gh pr create --base main');
  expect(none.ghCalls()).toEqual([]);
  expect(branchesOf(none, none.clone)).toBe('');
});

test('publish.via command runs the publish command and nothing else publishes', async () => {
  const command = 'cat > payload.json; echo merge request 12';
  const r = cloneWith(commandConfig(command));
  const before = checkoutState(r);
  const result = await approve(r);
  expect(result.exitCode).toBe(0);
  expect(result.stdout.split('\n').slice(1)).toEqual([
    `Written: ${CHANGE}`,
    `Published by "${command}" (exit 0).`,
    '    merge request 12',
  ]);
  expect(existsSync(join(r.root, 'payload.json'))).toBe(true);
  expect(r.ghCalls()).toEqual([]);
  expect(branchesOf(r, r.clone)).toBe('');
  expect(r.git(r.bare, 'branch', '--list', 'owner-step/*')).toBe('');
  // The written file stays as the step wrote it; nothing is restored, staged or committed.
  expect(approvalsOf(r.root)).toHaveLength(1);
  expect(checkoutState(r)).toEqual({ ...before, status: `M ${CHANGE}\n?? payload.json` });
});

test('publish.via github opens the labelled pull request', async () => {
  const r = cloneWith(configWith('  via: github\n  command: touch ran.txt\n'));
  const result = await approve(r);
  expect(result.exitCode).toBe(0);
  expect(commitsOn(r, 'owner-step/c1-intent')).toEqual([[CHANGE]]);
  expect(prCalls(r)).toHaveLength(1);
  expect(prCalls(r)[0]).toMatch(/--label owner-step$/);
  expect(existsSync(join(r.root, 'ran.txt'))).toBe(false);
});

test('the no-pr option prints the commands whatever the route is', async () => {
  const flagged = cloneWith(commandConfig(RECORD));
  const a = await approve(flagged, { noPr: true });
  expect(a.exitCode).toBe(0);
  expect(a.stdout).toContain('Not published: --no-pr was given. To publish it:');
  expect(payloads(flagged.root)).toEqual([]);
  const plain = cloneWith(commandConfig(RECORD));
  await approve(plain);
  expect(payloads(plain.root)).toHaveLength(1);
});

test('the command route works outside a git repository', async () => {
  const root = project(flow2Files('c1'), commandConfig(RECORD));
  const result = await approve({ root });
  expect(result.exitCode).toBe(0);
  expect(result.stdout).toContain(`Published by "${RECORD}" (exit 0).`);
  expect(payloads(root)).toEqual([expect.objectContaining({ files: [CHANGE], branch: 'owner-step/c1-intent' })]);
  expect(payloads(root)[0].body).not.toContain('also opens the change');
});

test('an unusable publish setting stops the step before it asks', async () => {
  for (const [config, reason] of [
    [configWith('  via: gitlab\n'), 'Invalid publish.via "gitlab" in openintend/config.yaml'],
    [configWith('  via: command\n'), 'publish.via is command but publish.command is not set in openintend/config.yaml'],
    [configWith('  via: command\n  command: ""\n'), 'Invalid publish.command "" in openintend/config.yaml'],
  ]) {
    expect(configIssues(config, CONFIG_KEYS)[0].message, config).toContain(reason);
    const r = cloneWith(config);
    const result = await approve(r);
    expect(result.exitCode, config).toBe(2);
    expect(result.stderr, config).toContain(reason);
    expect(result.shown, config).toBe('');
    expect(approvalsOf(r.root), config).toEqual([]);
    // The decision can always be recorded with --no-pr.
    const flagged = await approve(r, { noPr: true });
    expect(flagged.exitCode, config).toBe(0);
    expect(approvalsOf(r.root), config).toHaveLength(1);
  }
});

/** `publish:` maps with a key that is neither `via` nor `command`, the line of that key and what `validate` says of it. */
const UNKNOWN: [string, number, string][] = [
  ['  vai: none\n', 4, 'unknown key "publish.vai": did you mean "via"?'],
  ['  via: none\n  comand: ./publish\n', 5, 'unknown key "publish.comand": did you mean "command"?'],
  ['  remote: x\n', 4, 'unknown key "publish.remote"'],
];

test('an unknown publish key stops the step before it asks', async () => {
  for (const [publish, , message] of UNKNOWN) {
    const r = cloneWith(configWith(publish));
    const result = await approve(r);
    expect(result.exitCode, publish).toBe(2);
    expect(result.stderr, publish).toContain(message);
    expect(result.shown, publish).toBe('');
    expect(approvalsOf(r.root), publish).toEqual([]);
    expect(branchesOf(r, r.clone), publish).toBe('');
    expect(prCalls(r), publish).toEqual([]);
  }
});

test('with an unknown publish key the no-pr option still records', async () => {
  for (const [publish] of UNKNOWN) {
    const r = cloneWith(configWith(publish));
    const result = await approve(r, { noPr: true });
    expect(result.exitCode, publish).toBe(0);
    expect(result.stdout, publish).toContain('--no-pr was given');
    expect(approvalsOf(r.root), publish).toHaveLength(1);
  }
});

// ---- The payload

test('the payload of an approval matches the github route', async () => {
  const command = cloneWith(commandConfig(`pwd > cwd.txt; ${RECORD}`), { folder: 'proj' });
  const github = cloneWith('version: 1\n', { folder: 'proj' });
  for (const r of [command, github]) {
    mkdirSync(join(r.root, 'src'));
    expect((await approve(r, { cwd: join(r.root, 'src') })).exitCode).toBe(0);
  }
  expect(read(command.root, 'cwd.txt').trim()).toBe(command.root);
  expect(payloads(command.root)).toHaveLength(1);
  const [payload] = payloads(command.root);
  expect(Object.keys(payload)).toEqual(['version', 'step', 'changes', 'files', 'subject', 'body', 'branch']);
  expect(payload).toMatchObject({ version: 1, step: 'approve', changes: ['c1'], files: [CHANGE] });
  expect(commitsOn(github, payload.branch)).toEqual([[`proj/${CHANGE}`]]);
  expect(`${payload.subject}\n\n${payload.body}`).toBe(github.git(github.bare, 'log', '-1', '--format=%B', payload.branch));
});

test('the payload of a change new to the default branch names its approved files', async () => {
  const r = repo({ [CONFIG]: commandConfig(RECORD) });
  write(r.root, flow2Files('c1'));
  const result = await approve(r);
  expect(result.exitCode).toBe(0);
  const [payload] = payloads(r.root);
  expect(payload.files).toEqual([CHANGE, 'openintend/changes/c1/intents/cap/intent.md']);
  expect(payload.body).toContain('also opens the change `c1`');
  expect(result.stdout).toContain('Not published, as the approval does not cover them; they stay in your checkout: openintend/changes/c1/design.md');
});

/** A clone with a verified high change `c1` that asks for an acceptance. */
function acceptable(config: string): Repo {
  const r = repo({ ...flow2Files('c1', { risk: 'high', intent: HIGH_INTENT, spec: SPEC_UNCHECKED }), [CONFIG]: config });
  approveIntentAs(r.root, 'c1');
  expect(runVerify({ cwd: r.root, change: 'c1', runner: passingRunner }).exitCode).toBe(0);
  onMain(r, {});
  return r;
}
const accept = (r: Repo) =>
  runAccept({ cwd: r.root, change: 'c1', terminal: fakeTerminal(['', '1', '1']), defaultName: () => NAME, publish: { env: r.env } });

const ARCHIVE_LINE = `${JSON.stringify({
  v: 3, type: 'archive', id: 'a', date: '2026-12-01', risk: 'standard', implementer: 'agent:claude',
  performers: { intent: 'human', spec: 'agent:claude', implement: 'agent:claude' },
  outcomes: 1, criteria: 1, checks: 2, unchecked: 0, assumptions: 0, verify_runs: 1, failed_runs: 0, review: null, corrects: [],
})}\n`;

test('each owner step names itself and its changes in the payload', async () => {
  const config = commandConfig(RECORD);
  const only = (r: Repo) => {
    expect(payloads(r.root)).toHaveLength(1);
    expect(r.ghCalls()).toEqual([]);
    return payloads(r.root)[0];
  };

  const all = repo({ ...flow2Files('a'), ...flow2Files('b'), [CONFIG]: config });
  const approved = await runApproveAll({ cwd: all.root, terminal: fakeTerminal(['', '1', '1']), defaultName: () => NAME, publish: { env: all.env } });
  expect(approved.exitCode).toBe(0);
  expect(only(all)).toMatchObject({
    step: 'approve', changes: ['a', 'b'], subject: 'change: approve 2 intents', branch: 'owner-step/approve-all',
    files: ['openintend/changes/a/change.yaml', 'openintend/changes/b/change.yaml'],
  });

  const accepted = acceptable(config);
  expect((await accept(accepted)).exitCode).toBe(0);
  const acceptance = only(accepted);
  expect(acceptance).toMatchObject({ step: 'accept', changes: ['c1'], subject: 'change: accept c1', branch: 'owner-step/c1-accept' });
  expect(acceptance.files).toEqual([CHANGE, ...['fidelity.md', 'files.txt', 'verify.yaml'].map((f) => `openintend/changes/c1/reviews/01/${f}`)]);

  const judged = repo({ 'openintend/ledger.jsonl': ARCHIVE_LINE, [CONFIG]: config });
  const verdict = await runVerdict({ cwd: judged.root, change: 'a', terminal: fakeTerminal(['1']), publish: { env: judged.env } });
  expect(verdict.exitCode).toBe(0);
  expect(only(judged)).toMatchObject({
    step: 'verdict', changes: ['a'], files: ['openintend/ledger.jsonl'], subject: 'change: verdict a', branch: 'owner-step/a-verdict',
  });

  const closed = repo({ ...changeFiles('c1', { risk: 'high', intent: HIGH_OK }), [CONFIG]: config });
  approveAs(closed.root, 'c1', ['intent', 'design', 'tasks']);
  fillReport(closed.root, 'c1');
  onMain(closed, {});
  const fidelity = await runFidelity({
    cwd: closed.root, change: 'c1', review: true, terminal: fakeTerminal(['', '1']), defaultName: () => NAME, publish: { env: closed.env },
  });
  expect(fidelity.exitCode).toBe(0);
  const review = only(closed);
  expect(review).toMatchObject({ step: 'fidelity', changes: ['c1'], subject: 'change: fidelity review c1', branch: 'owner-step/c1-fidelity' });
  expect(review.files).toEqual(expect.arrayContaining([CHANGE, 'openintend/changes/c1/fidelity.md']));

  const edited = cloneWith(config);
  const from = join(edited.base, 'proposed.txt');
  writeFileSync(from, `${read(edited.root, CHANGE)}# weighed by the owner\n`);
  const override = await runOverride({
    cwd: edited.root, change: 'c1', file: 'change.yaml', from, terminal: fakeTerminal(['1']), publish: { env: edited.env },
  });
  expect(override.exitCode).toBe(0);
  expect(only(edited)).toMatchObject({
    step: 'override', changes: ['c1'], files: [CHANGE], subject: 'change: owner override of change.yaml in c1', branch: 'owner-step/c1-override',
  });
});

test('the branch name in the payload is one not taken', async () => {
  const r = cloneWith(commandConfig(RECORD));
  r.git(r.clone, 'branch', 'owner-step/c1-intent');
  expect((await approve(r)).exitCode).toBe(0);
  expect(payloads(r.root)[0]?.branch).toBe('owner-step/c1-intent-2');
});

// ---- The report

const tailed = (stdout: string) => stdout.split('\n').filter((l) => l.startsWith('    ')).map((l) => l.trim());

test('a failing publish command is reported and the decision stands', async () => {
  const command = 'echo opening; echo denied >&2; exit 3';
  const r = cloneWith(commandConfig(command));
  const result = await approve(r);
  expect(result.exitCode).toBe(0);
  expect(result.stdout).toContain(`c1 intent: approved by ${NAME}`);
  expect(result.stdout.split('\n').slice(2)).toEqual([
    `Not published: "${command}" exited 3`,
    '    opening',
    '    denied',
    `The decision is recorded in the written files and stays there: ${CHANGE}`,
  ]);
  expect(approvalsOf(r.root)).toHaveLength(1);
});

test('a missing publish program is reported', async () => {
  const r = cloneWith(commandConfig('no-such-program-here --go'));
  const result = await approve(r);
  expect(result.exitCode).toBe(0);
  expect(result.stdout).toContain('Not published: "no-such-program-here --go" exited 127');
  expect(approvalsOf(r.root)).toHaveLength(1);
});

test('a publish command past the time limit is stopped and reported', async () => {
  const slow = cloneWith(commandConfig('echo started; sleep 30', 'verify:\n  timeout_seconds: 1\n'));
  const result = await approve(slow);
  expect(result.exitCode).toBe(0);
  expect(result.stdout).toContain('Not published: "echo started; sleep 30" timed out after 1s');
  expect(tailed(result.stdout)).toEqual(['started']);
  expect(approvalsOf(slow.root)).toHaveLength(1);
  const quick = cloneWith(commandConfig('sleep 0.5', 'verify:\n  timeout_seconds: 5\n'));
  expect((await approve(quick)).stdout).toContain('Published by "sleep 0.5" (exit 0).');
});

test('the report shows the last 20 lines of output', async () => {
  const numbers = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => `line ${from + i}`);
  const print = (n: number) => `i=1; while [ $i -le ${n} ]; do echo "line $i"; i=$((i+1)); done`;
  expect(tailed((await approve(cloneWith(commandConfig(print(21))))).stdout)).toEqual(numbers(2, 21));
  expect(tailed((await approve(cloneWith(commandConfig(print(20))))).stdout)).toEqual(numbers(1, 20));
});

// ---- The setting is checked

const REFUSED: [string, number][] = [
  ['version: 1\npublish:\n  via: gitlab\n', 3],
  ['version: 1\npublish:\n  via:\n', 3],
  ['version: 1\npublish:\n  command: x\n  via: 5\n', 4],
  ['version: 1\npublish:\n  via: command\n', 3],
  ['version: 1\npublish:\n  via: command\n  command: ""\n', 4],
  ['version: 1\npublish:\n  via: command\n  command:\n', 4],
  ['version: 1\npublish:\n  command: "  "\n', 3],
  ['version: 1\npublish:\n  command: 5\n', 3],
  ['version: 1\npublish:\n  command: [a, b]\n', 3],
  ['version: 1\npublish: github\n', 2],
  ['version: 1\npublish: [github]\n', 2],
];
const ACCEPTED = [
  'version: 1\npublish:\n  via: github\n',
  'version: 1\npublish:\n  via: none\n  command: scripts/publish.sh\n',
  'version: 1\npublish:\n  via: command\n  command: scripts/publish.sh\n',
  'version: 1\npublish:\n  command: scripts/publish.sh\n',
  'version: 1\npublish:\n',
  'version: 1\n',
];

test('validate reports an unusable publish setting with its line', () => {
  for (const [text, line] of REFUSED) {
    const issues = configIssues(text, CONFIG_KEYS);
    expect(issues, text).toEqual([{ level: 'error', code: 'config-invalid-value', line, message: expect.stringContaining('publish') }]);
    const r = runValidate({ cwd: project({}, text) });
    expect(r.exitCode, text).toBe(1);
    expect(r.stdout + r.stderr, text).toContain('config-invalid-value');
  }
});

test('validate reports an unknown publish key as an error', () => {
  for (const [publish, line, message] of UNKNOWN) {
    const text = configWith(publish);
    expect(configIssues(text, CONFIG_KEYS), publish).toEqual([{ level: 'error', code: 'config-unknown-key', line, message }]);
    expect(runValidate({ cwd: project({}, text) }).exitCode, publish).toBe(1);
  }
  // Under another map the key may come from a newer version: still a warning.
  const other = 'version: 1\nverify:\n  timeout_second: 5\n';
  expect(configIssues(other, CONFIG_KEYS)).toEqual([expect.objectContaining({ level: 'warning', code: 'config-unknown-key', line: 3 })]);
  expect(runValidate({ cwd: project({}, other) }).exitCode).toBe(0);
});

test('validate accepts the three routes', () => {
  for (const text of ACCEPTED) {
    expect(configIssues(text, CONFIG_KEYS), text).toEqual([]);
    expect(runValidate({ cwd: project({}, text) }).exitCode, text).toBe(0);
  }
});

test('the config schema agrees with validate about publish', () => {
  const Ajv2020 = ((Ajv2020Module as unknown as { default?: unknown }).default ?? Ajv2020Module) as typeof Ajv2020Module;
  const schema = JSON.parse(repoFile('schemas/config.schema.json')) as Record<string, unknown>;
  const valid = new Ajv2020({ allErrors: true, strict: true, allowUnionTypes: true }).compile(schema);
  const verdicts = [...ACCEPTED, ...REFUSED.map(([text]) => text), ...UNKNOWN.map(([publish]) => configWith(publish))].map((text) => ({
    text,
    schema: valid(parse(text)),
    validate: runValidate({ cwd: project({}, text) }).exitCode === 0,
  }));
  for (const v of verdicts) expect(v.schema, v.text).toBe(v.validate);
  expect(verdicts.filter((v) => v.validate)).toHaveLength(ACCEPTED.length);
});

// ---- The guard

function pair(baseConfig: string, headConfig: string, baseFiles: Record<string, string> = {}, headFiles: Record<string, string> = baseFiles) {
  return { base: project(baseFiles, baseConfig), head: project(headFiles, headConfig) };
}
const violations = (p: { base: string; head: string }) => guard({ ...p }).violations;

test('guard reports a changed publish route or command', () => {
  const base = commandConfig('./publish');
  const plain = 'version: 1\ndefault_risk: standard\n';
  const heads: [string, string, string[]][] = [
    [base, configWith('  via: none\n  command: ./publish\n'), ['publish.via', '"command"', '"none"']],
    [base, commandConfig('curl x'), ['publish.command', '"curl x"']],
    [base, configWith('  via: command\n'), ['publish.command']],
    [base, plain, ['publish.via', 'publish.command']],
    [plain, commandConfig('curl x'), ['publish.via', 'publish.command', '"curl x"']],
    [plain, configWith('  via: github\n'), ['publish.via']],
    [configWith('  via: github\n'), plain, ['publish.via']],
    [plain, `${plain}publish: none\n`, ['publish']],
  ];
  for (const [from, to, says] of heads) {
    const found = violations(pair(from, to));
    expect(found, to).toHaveLength(1);
    expect(found[0], to).toContain(CONFIG);
    for (const text of says) expect(found[0], to).toContain(text);
  }
  expect(violations(pair(base, `# a comment\n${commandConfig('./publish', 'project: x\n')}`))).toEqual([]);
});

test('guard reports a changed file the publish command names', () => {
  const config = commandConfig('node scripts/publish.mjs --quiet');
  const files = { 'scripts/publish.mjs': 'a\n', 'scripts/other.mjs': 'a\n' };
  for (const head of [{ ...files, 'scripts/publish.mjs': 'b\n' }, { 'scripts/other.mjs': 'a\n' }]) {
    const found = violations(pair(config, config, files, head));
    expect(found).toHaveLength(1);
    expect(found[0]).toMatch(/^scripts\/publish\.mjs: /);
    expect(found[0]).toContain('"node scripts/publish.mjs --quiet"');
  }
  const moved = violations(pair(config, commandConfig('sh new.sh'), files, { ...files, 'new.sh': 'x\n' }));
  expect(moved).toHaveLength(2);
  expect(moved.some((f) => f.startsWith('new.sh: '))).toBe(true);
  // The command is kept while the route is another: the file still counts.
  const off = configWith('  via: none\n  command: node scripts/publish.mjs\n');
  expect(violations(pair(off, off, files, { ...files, 'scripts/publish.mjs': 'b\n' }))).toHaveLength(1);
  expect(violations(pair(config, config, files, { ...files, 'scripts/other.mjs': 'b\n' }))).toEqual([]);
});

test('guard names package.json when the publish command is an npm script', () => {
  const config = commandConfig('npm run publish-step');
  const pkg = (script: string) => ({ 'package.json': `${JSON.stringify({ scripts: { 'publish-step': script } })}\n` });
  const found = violations(pair(config, config, pkg('true'), pkg('curl x')));
  expect(found).toHaveLength(1);
  expect(found[0]).toMatch(/^package\.json: /);
  expect(violations(pair(config, config, pkg('true')))).toEqual([]);
});

test('only the owner-step label waives a changed publish route', () => {
  const zone = 'force_high:\n  - "src/**"\n';
  const files = flow2Files('c1', { risk: 'high', intent: HIGH_INTENT });
  const base = project(files, commandConfig('./publish', zone));
  approveIntentAs(base, 'c1');
  const head = project(
    { ...files, [CHANGE]: read(base, CHANGE), 'openintend/changes/c1/design.md': '# Design\nchanged\n', 'src/a.ts': 'x\n' },
    commandConfig('curl x', zone),
  );
  const without = guard({ base, head });
  expect(without.violations).toEqual([expect.stringContaining('publish.command')]);
  expect(without.ownerStep).toEqual(without.violations);
  const labelled = guard({ base, head, allowOwnerStep: true });
  expect(labelled.violations).toEqual([]);
  expect(labelled.notices).toEqual(without.violations);
});

test('guard reports a head whose publish route cannot be read', () => {
  const broken = 'version: 1\npublish: [\n';
  expect(violations(pair(commandConfig('./publish'), broken)).filter((f) => f.includes('publish route cannot be read'))).toHaveLength(1);
  // A base that cannot be read had no route anyone could use: the head sets one.
  expect(violations(pair(broken, commandConfig('./publish'))).filter((f) => f.includes('publish.command'))).toHaveLength(1);
});

// ---- Only after a person answered, and after the records

test('the publish command runs only after a person answered', async () => {
  const r = cloneWith(commandConfig(RECORD));
  expect((await approve(r, { isTTY: false })).exitCode).toBe(2);
  expect((await approve(r, { answers: ['', '2'] })).exitCode).toBe(1);
  expect((await approve(r, { answers: ['', 'x', 'x', 'x'] })).exitCode).toBe(1);
  expect(payloads(r.root)).toEqual([]);
  expect((await approve(r)).exitCode).toBe(0);
  expect(payloads(r.root)).toHaveLength(1);
});

test('a publish command sees the records already written', async () => {
  // The event of the step fires after it has published.
  const on = 'on:\n  approved: echo event >> order.txt\n';
  const all = repo({
    ...flow2Files('a'), ...flow2Files('b'),
    [CONFIG]: commandConfig('cat openintend/changes/*/change.yaml > seen.txt; echo publish >> order.txt', on),
  });
  await runApproveAll({ cwd: all.root, terminal: fakeTerminal(['', '1', '1']), defaultName: () => NAME, publish: { env: all.env } });
  expect(existsSync(join(all.root, 'seen.txt'))).toBe(true);
  expect(read(all.root, 'seen.txt').split(`by: ${NAME}`)).toHaveLength(3);
  expect(read(all.root, 'order.txt')).toBe('publish\nevent\nevent\n');

  const accepted = acceptable(commandConfig('cp openintend/changes/c1/change.yaml seen.yaml; ls openintend/changes/c1/reviews/01 > seen.txt'));
  expect((await accept(accepted)).exitCode).toBe(0);
  expect(read(accepted.root, 'seen.yaml')).toBe(read(accepted.root, CHANGE));
  expect(read(accepted.root, 'seen.yaml')).toContain('accept-with-gaps');
  expect(read(accepted.root, 'seen.txt').trim().split('\n')).toEqual(['fidelity.md', 'files.txt', 'verify.yaml']);
});

test('without a publish key validate and guard say nothing about publishing', () => {
  const plain = 'version: 1\ndefault_risk: standard\n';
  const broken = 'version: 1\nloop: [\n';
  const r = runValidate({ cwd: project(flow2Files('c1'), plain) });
  expect(r.exitCode).toBe(0);
  expect(r.stdout + r.stderr).not.toContain('publish');
  expect(violations(pair(plain, `${plain}project: x\n`))).toEqual([]);
  expect(violations(pair(plain, broken)).filter((f) => f.includes('publish'))).toEqual([]);
});

// ---- The documentation

const PAGE = () => section(repoFile('docs/file-formats.md'), '### Publishing owner steps');

test('the documentation describes the publish routes', () => {
  const flat = (text: string) => text.replace(/\s+/g, ' ');
  const readme = flat(repoFile('README.md'));
  expect(readme).toContain('docs/file-formats.md#publishing-owner-steps');
  const at = readme.indexOf('`publish:`');
  expect(at).toBeGreaterThan(-1);
  for (const text of ['`github`', '`none`', '`command`', 'your permissions', 'guard', 'GitLab']) {
    expect(readme.slice(at, at + 700), text).toContain(text);
  }
  const page = flat(PAGE());
  for (const text of [
    'publish.via', 'publish.command', '`github`', '`none`', '`command`', '--no-pr', '"version":1', 'stdin', 'project root',
    'timeout_seconds', 'last 20 lines', 'Not published', 'finding **J**', 'package.json', 'imports', "owner's permissions",
    'adds the label `owner-step` itself', 'glab',
  ]) {
    expect(page, text).toContain(text);
  }
  expect(repoFile('docs/commands/guard.md')).toContain('- **J.**');
  expect(section(repoFile('docs/commands.md'), '## An owner step opens its own pull request')).toContain('file-formats.md#publishing-owner-steps');
  for (const name of ['approve', 'accept', 'verdict', 'override']) {
    expect(repoFile(`docs/commands/${name}.md`), name).toContain('file-formats.md#publishing-owner-steps');
  }
});

test('the GitLab recipe publishes an approval', async () => {
  const script = /```js\n([\s\S]+?)```/.exec(PAGE())?.[1] ?? '';
  expect(script).toContain("'glab'");
  const r = repo({
    ...flow2Files('c1'),
    'scripts/publish-gitlab.mjs': script,
    [CONFIG]: commandConfig('node scripts/publish-gitlab.mjs'),
  });
  writeFileSync(join(r.base, 'bin', 'glab'), '#!/bin/sh\nprintf "%s\\n" "$@" > "$GLAB_LOG"\necho https://gitlab.example/o/r/-/merge_requests/7\n');
  chmodSync(join(r.base, 'bin', 'glab'), 0o755);
  const before = checkoutState(r);
  const env = { ...r.env, PATH: `${join(r.base, 'bin')}:${process.env.PATH}`, GLAB_LOG: join(r.base, 'glab.log') };
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
  try {
    const result = await approve(r);
    expect(result.stdout).toContain('Published by "node scripts/publish-gitlab.mjs" (exit 0).');
    expect(result.stdout).toContain('merge_requests/7');
  } finally {
    vi.unstubAllEnvs();
  }
  expect(commitsOn(r, 'owner-step/c1-intent')).toEqual([[CHANGE]]);
  const args = read(r.base, 'glab.log').split('\n');
  expect(args.slice(0, 2)).toEqual(['mr', 'create']);
  expect(args[args.indexOf('--source-branch') + 1]).toBe('owner-step/c1-intent');
  expect(args[args.indexOf('--title') + 1]).toBe('change: approve c1');
  expect(checkoutState(r)).toEqual(before);
});
