import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { loadChange } from '../../src/change/load.js';
import { runAccept } from '../../src/commands/accept.js';
import { runApprove, runApproveAll } from '../../src/commands/approve.js';
import { runOverride } from '../../src/commands/override.js';
import { runVerdict } from '../../src/commands/verdict.js';
import { runVerify } from '../../src/commands/verify.js';
import { BIN } from '../helpers/build.js';
import { approveIntentAs, fakeTerminal } from '../helpers/cli.js';
import { flow2Files, INTENT_OK, SPEC_OK } from '../helpers/project.js';
import { passingRunner } from '../helpers/workflow.js';
import { checkoutState, onMain, type Repo, repo } from '../helpers/remote.js';

// These tests start processes (git, the CLI, a stub): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

// owner-step-preflight: on the github route with an origin, an owner step checks that git
// has an identity and gh is there and logged in before it asks anything; a publish that
// fails before the push takes the record back; after the push the record is said to be
// only in this checkout. Every decision here is a labelled test reviewer's, in a temporary
// clone, through the command functions and a fake terminal.

const NAME = 'Test Reviewer';
const CHANGE_YAML = 'ivk/changes/c1/change.yaml';

/** The environment with no git identity: no variables, and git told not to guess one. */
function noIdentity(env: NodeJS.ProcessEnv, keep: { name?: string } = {}): NodeJS.ProcessEnv {
  const out: NodeJS.ProcessEnv = { ...env, GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: 'user.useConfigOnly', GIT_CONFIG_VALUE_0: 'true' };
  for (const key of ['GIT_AUTHOR_NAME', 'GIT_AUTHOR_EMAIL', 'GIT_COMMITTER_NAME', 'GIT_COMMITTER_EMAIL', 'EMAIL']) delete out[key];
  if (keep.name !== undefined) {
    out.GIT_AUTHOR_NAME = keep.name;
    out.GIT_COMMITTER_NAME = keep.name;
  }
  return out;
}

const read = (r: Repo, path: string) => (existsSync(join(r.root, path)) ? readFileSync(join(r.root, path), 'utf8') : null);
const localBranches = (r: Repo) => r.git(r.clone, 'branch', '--list', 'owner-step/*');
const remoteBranches = (r: Repo) => r.git(r.bare, 'branch', '--list', 'owner-step/*');

async function approve(r: Repo, env: NodeJS.ProcessEnv, extra: { noPr?: boolean } = {}) {
  const terminal = fakeTerminal(['', '1']);
  const result = await runApprove({ cwd: r.root, change: 'c1', terminal, defaultName: () => NAME, publish: { env, ...extra } });
  return { ...result, shown: terminal.output() };
}

/** An approval that was refused before anything was asked, and left the clone as it was. */
function refusedBeforeAsking(r: Repo, result: { exitCode: number; shown: string; stdout: string }, before: ReturnType<typeof checkoutState>, name: string) {
  expect(result.exitCode, name).toBe(1);
  expect(result.shown, name).toBe('');
  expect(result.stdout, name).toBe('');
  expect(loadChange(r.root, 'c1').approvals, name).toHaveLength(0);
  expect(checkoutState(r), name).toEqual(before);
  expect(localBranches(r), name).toBe('');
  expect(remoteBranches(r), name).toBe('');
}

const HIGH_INTENT = `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;
const UNCHECKED_SPEC = SPEC_OK.replace('- CHECK: `check-a`', '- CHECK: none (read by hand)');
const ARCHIVE_LINE = (id: string) =>
  `${JSON.stringify({
    v: 3, type: 'archive', id, date: '2026-12-01', risk: 'standard', implementer: 'agent:claude',
    performers: { intent: 'human', spec: 'agent:claude', implement: 'agent:claude' },
    outcomes: 1, criteria: 1, checks: 2, unchecked: 0, assumptions: 0, verify_runs: 1, failed_runs: 0, review: null, corrects: [],
  })}\n`;

/** A clone whose main holds a verified high change `c1` with an unchecked row: an acceptance is asked. */
function reviewable(): Repo {
  const r = repo(flow2Files('c1', { risk: 'high', intent: HIGH_INTENT, spec: UNCHECKED_SPEC }));
  approveIntentAs(r.root, 'c1');
  expect(runVerify({ cwd: r.root, change: 'c1', runner: passingRunner }).exitCode).toBe(0);
  onMain(r, {});
  return r;
}

/** A remote that refuses every push. */
function refusePushes(r: Repo): void {
  writeFileSync(join(r.bare, 'hooks', 'pre-receive'), '#!/bin/sh\necho "refused by the remote" >&2\nexit 1\n');
  chmodSync(join(r.bare, 'hooks', 'pre-receive'), 0o755);
}

const configWith = (publish: string) => `version: 1\ndefault_risk: standard\npublish:\n${publish}`;

test('preflight: without a git identity no owner step asks or records', async () => {
  // approve
  const r = repo(flow2Files('c1'));
  const before = checkoutState(r);
  const approved = await approve(r, noIdentity(r.env));
  refusedBeforeAsking(r, approved, before, 'approve');
  expect(approved.stderr).toContain('git config --global user.name');
  expect(approved.stderr).toContain('git config --global user.email');

  // accept
  const reviewed = reviewable();
  const yamlBefore = read(reviewed, CHANGE_YAML);
  const acceptTerminal = fakeTerminal(['', '1', '1']);
  const accepted = await runAccept({
    cwd: reviewed.root, change: 'c1', terminal: acceptTerminal, defaultName: () => NAME, publish: { env: noIdentity(reviewed.env) },
  });
  expect(accepted.exitCode).toBe(1);
  expect(acceptTerminal.output()).toBe('');
  expect(accepted.stderr).toContain('git config --global user.email');
  expect(read(reviewed, CHANGE_YAML)).toBe(yamlBefore);
  expect(existsSync(join(reviewed.root, 'ivk/changes/c1/reviews'))).toBe(false);
  expect(remoteBranches(reviewed)).toBe('');

  // verdict
  const judged = repo({ 'ivk/ledger.jsonl': ARCHIVE_LINE('a') });
  const ledgerBefore = read(judged, 'ivk/ledger.jsonl');
  const verdictTerminal = fakeTerminal(['1']);
  const verdict = await runVerdict({ cwd: judged.root, change: 'a', terminal: verdictTerminal, publish: { env: noIdentity(judged.env) } });
  expect(verdict.exitCode).toBe(1);
  expect(verdictTerminal.output()).toBe('');
  expect(verdict.stderr).toContain('git config --global user.name');
  expect(read(judged, 'ivk/ledger.jsonl')).toBe(ledgerBefore);
  expect(remoteBranches(judged)).toBe('');

  // override
  const owned = repo(flow2Files('c1'));
  approveIntentAs(owned.root, 'c1');
  onMain(owned, {});
  const intentPath = 'ivk/changes/c1/intents/cap/intent.md';
  const intentBefore = read(owned, intentPath);
  const from = join(owned.base, 'proposed.txt');
  writeFileSync(from, `${intentBefore}\nOne more line.\n`);
  const overrideTerminal = fakeTerminal(['1']);
  const overridden = await runOverride({
    cwd: owned.root, change: 'c1', file: 'intents/cap/intent.md', from, terminal: overrideTerminal, publish: { env: noIdentity(owned.env) },
  });
  expect(overridden.exitCode).toBe(1);
  expect(overrideTerminal.output()).toBe('');
  expect(overridden.stderr).toContain('git config --global user.name');
  expect(read(owned, intentPath)).toBe(intentBefore);
  expect(remoteBranches(owned)).toBe('');
});

test('preflight: without a terminal the check does not run', () => {
  const r = repo(flow2Files('c1'));
  const env = { ...noIdentity(r.env), GH_AUTH_EXIT: '1' };
  const before = checkoutState(r);
  for (const args of [['approve', 'c1'], ['approve', '--all'], ['accept', 'c1'], ['verdict', 'c1', 'met']]) {
    const piped = spawnSync(process.execPath, [BIN, ...args], { cwd: r.root, env, input: '\n1\n', encoding: 'utf8' });
    expect(piped.status, args.join(' ')).toBe(2);
    expect(piped.stderr, args.join(' ')).toContain('interactive terminal');
  }
  expect(r.ghCalls()).toEqual([]);
  expect(checkoutState(r)).toEqual(before);
  expect(loadChange(r.root, 'c1').approvals).toHaveLength(0);
});

test('preflight: a name without an email is not an identity', async () => {
  const r = repo(flow2Files('c1'));
  const before = checkoutState(r);
  const result = await approve(r, noIdentity(r.env, { name: 'Test' }));
  refusedBeforeAsking(r, result, before, 'name only');
  expect(result.stderr).toContain('git config --global user.email');
  expect(result.stderr).not.toContain('git config --global user.name');
});

test('preflight: without gh or its login the step stops before it asks', async () => {
  const missing = repo(flow2Files('c1'), { withGh: false });
  const missingBefore = checkoutState(missing);
  const noGh = await approve(missing, missing.env);
  refusedBeforeAsking(missing, noGh, missingBefore, 'no gh');
  expect(noGh.stderr).toContain('gh is not installed');

  const out = repo(flow2Files('c1'));
  const outBefore = checkoutState(out);
  const loggedOut = await approve(out, { ...out.env, GH_AUTH_EXIT: '1' });
  refusedBeforeAsking(out, loggedOut, outBefore, 'not logged in');
  expect(loggedOut.stderr).toContain('gh auth login');
  expect(out.ghCalls().filter((call) => !call.startsWith('auth status'))).toEqual([]);
});

test('preflight: every missing thing is named at once', async () => {
  const r = repo(flow2Files('c1'), { withGh: false });
  const before = checkoutState(r);
  const result = await approve(r, noIdentity(r.env));
  refusedBeforeAsking(r, result, before, 'all missing');
  for (const named of ['git config --global user.name', 'git config --global user.email', 'gh is not installed', '--no-pr', 'publish.via']) {
    expect(result.stderr).toContain(named);
  }
});

test('preflight: approve --all asks nothing when it cannot publish', async () => {
  const r = repo({ ...flow2Files('c1'), ...flow2Files('c2') });
  const before = checkoutState(r);
  const terminal = fakeTerminal(['', '1', '1']);
  const result = await runApproveAll({ cwd: r.root, terminal, defaultName: () => NAME, publish: { env: noIdentity(r.env) } });
  expect(result.exitCode).toBe(1);
  expect(terminal.output()).toBe('');
  expect(result.stderr).toContain('git config --global user.email');
  expect(loadChange(r.root, 'c1').approvals).toHaveLength(0);
  expect(loadChange(r.root, 'c2').approvals).toHaveLength(0);
  expect(checkoutState(r)).toEqual(before);
});

test('preflight: a refused push takes the record back', async () => {
  const r = repo(flow2Files('c1'));
  refusePushes(r);
  const yamlBefore = read(r, CHANGE_YAML);
  const before = checkoutState(r);
  const result = await approve(r, r.env);
  expect(result.exitCode).toBe(1);
  expect(result.stderr).toContain('The push failed');
  expect(result.stderr).toContain('Nothing was recorded');
  expect(result.stdout).not.toContain('approved by');
  expect(read(r, CHANGE_YAML)).toBe(yamlBefore);
  expect(checkoutState(r)).toEqual(before);
  expect(localBranches(r)).toBe('');

  const judged = repo({ 'ivk/ledger.jsonl': ARCHIVE_LINE('a') });
  refusePushes(judged);
  const ledgerBefore = read(judged, 'ivk/ledger.jsonl');
  const verdict = await runVerdict({ cwd: judged.root, change: 'a', terminal: fakeTerminal(['1']), publish: { env: judged.env } });
  expect(verdict.exitCode).toBe(1);
  expect(verdict.stderr).toContain('Nothing was recorded');
  expect(read(judged, 'ivk/ledger.jsonl')).toBe(ledgerBefore);
  expect(localBranches(judged)).toBe('');
});

test('preflight: a record changed before the take-back is named, not denied', async () => {
  const r = repo(flow2Files('c1'));
  // The remote refuses the push and, while it does, the clone's change.yaml is edited after the step wrote it.
  const target = join(r.root, CHANGE_YAML);
  writeFileSync(join(r.bare, 'hooks', 'pre-receive'), `#!/bin/sh\necho "# edited meanwhile" >> '${target}'\necho "refused by the remote" >&2\nexit 1\n`);
  chmodSync(join(r.bare, 'hooks', 'pre-receive'), 0o755);
  const result = await approve(r, r.env);
  expect(result.exitCode).toBe(1);
  const now = read(r, CHANGE_YAML)!;
  expect(now).toContain('# edited meanwhile');
  expect(loadChange(r.root, 'c1').approvals).toHaveLength(1);
  expect(result.stderr).toContain('The push failed');
  expect(result.stderr).not.toContain('Nothing was recorded');
  expect(result.stderr).toContain(`The decision is still in ${CHANGE_YAML}`);
  expect(result.stderr).toContain('it is not published');
  expect(result.stderr).toMatch(new RegExp(` {2}cp \\S+ ${CHANGE_YAML.replace(/\./g, '\\.')}`));
  expect(localBranches(r)).toBe('');
});

test('preflight: a refused push takes an override back', async () => {
  const r = repo(flow2Files('c1'));
  approveIntentAs(r.root, 'c1');
  onMain(r, {});
  refusePushes(r);
  const intentPath = 'ivk/changes/c1/intents/cap/intent.md';
  const before = read(r, intentPath);
  const from = join(r.base, 'proposed.txt');
  writeFileSync(from, `${before}\nOne more line.\n`);
  const result = await runOverride({
    cwd: r.root, change: 'c1', file: 'intents/cap/intent.md', from, terminal: fakeTerminal(['1']), publish: { env: r.env },
  });
  expect(result.exitCode).toBe(1);
  expect(result.stderr).toContain('The push failed');
  expect(result.stderr).toContain('Nothing was recorded');
  expect(result.stdout).not.toContain('owner override');
  expect(read(r, intentPath)).toBe(before);
  expect(localBranches(r)).toBe('');
  expect(remoteBranches(r)).toBe('');
});

test('preflight: a failed fetch takes the record back', async () => {
  const r = repo(flow2Files('c1'));
  r.git(r.clone, 'remote', 'set-url', 'origin', join(r.base, 'gone.git'));
  const yamlBefore = read(r, CHANGE_YAML);
  const result = await approve(r, r.env);
  expect(result.exitCode).toBe(1);
  expect(result.stderr).toContain('"git fetch origin" failed');
  expect(result.stderr).toContain('Nothing was recorded');
  expect(read(r, CHANGE_YAML)).toBe(yamlBefore);
  expect(loadChange(r.root, 'c1').approvals).toHaveLength(0);
});

test('preflight: after the push the record is said to be only here', async () => {
  const r = repo(flow2Files('c1'));
  const result = await approve(r, { ...r.env, GH_CREATE_EXIT: '1' });
  expect(result.exitCode).toBe(0);
  expect(loadChange(r.root, 'c1').approvals).toHaveLength(1);
  expect(remoteBranches(r)).toContain('owner-step/c1-intent');
  expect(result.stdout).toContain('The decision is recorded only in this checkout until the pull request is merged.');
  expect(result.stdout).toMatch(/ {2}gh pr create --base main --head owner-step\/c1-intent /);
});

test('preflight: the documentation covers a sole code owner', () => {
  const page = readFileSync(join(process.cwd(), 'docs/commands.md'), 'utf8');
  const at = page.indexOf('**The only code owner.**');
  expect(at).toBeGreaterThan(-1);
  const section = page.slice(at, page.indexOf('\n\n', at));
  expect(section).toContain('expected');
  expect(section).toContain('gh pr merge --admin');
});

test('preflight: publish.via github checks before asking', async () => {
  const r = repo({ ...flow2Files('c1'), 'ivk/config.yaml': configWith('  via: github\n') });
  const before = checkoutState(r);
  const result = await approve(r, noIdentity(r.env));
  refusedBeforeAsking(r, result, before, 'via github');
  expect(result.stderr).toContain('git config --global user.email');
});

test('preflight: publish.via none and command check nothing', async () => {
  const none = repo({ ...flow2Files('c1'), 'ivk/config.yaml': configWith('  via: none\n') }, { withGh: false });
  const printed = await approve(none, noIdentity(none.env));
  expect(printed.exitCode).toBe(0);
  expect(loadChange(none.root, 'c1').approvals).toHaveLength(1);
  expect(printed.stdout).toContain('Not published: publish.via is none in config.yaml.');

  const command = repo(
    { ...flow2Files('c1'), 'ivk/config.yaml': configWith(`  via: command\n  command: ${JSON.stringify('cat > payload.json')}\n`) },
    { withGh: false },
  );
  const ran = await approve(command, noIdentity(command.env));
  expect(ran.exitCode).toBe(0);
  expect(loadChange(command.root, 'c1').approvals).toHaveLength(1);
  expect(ran.stdout).toContain('Published by "cat > payload.json" (exit 0).');
  expect(existsSync(join(command.root, 'payload.json'))).toBe(true);
});

test('preflight: without a remote or with --no-pr nothing is checked', async () => {
  const local = repo(flow2Files('c1'), { remote: false, withGh: false });
  const here = await approve(local, noIdentity(local.env));
  expect(here.exitCode).toBe(0);
  expect(loadChange(local.root, 'c1').approvals).toHaveLength(1);
  expect(here.stdout).toContain('Not published: git has no remote "origin".');

  const r = repo(flow2Files('c1'), { withGh: false });
  const noPr = await approve(r, noIdentity(r.env), { noPr: true });
  expect(noPr.exitCode).toBe(0);
  expect(loadChange(r.root, 'c1').approvals).toHaveLength(1);
  expect(noPr.stdout).toContain('Not published: --no-pr was given.');
});
