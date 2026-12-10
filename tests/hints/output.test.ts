import { cpSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { runArchive } from '../../src/commands/archive.js';
import { runGate } from '../../src/commands/gate.js';
import { runValidate } from '../../src/commands/validate.js';
import { guard } from '../../src/guard/guard.js';
import { checkCommand, checkWrite } from '../../src/hooks/rules.js';
import { installHooks } from '../../src/hooks/installed.js';
import type { Runner } from '../../src/verify/run.js';
import { approveAs, approveIntentAs, cli, fakeTerminal } from '../helpers/cli.js';
import { runAccept } from '../../src/commands/accept.js';
import { changeFiles, flow2Files, project, SPEC_OK, write } from '../helpers/project.js';
import { makeReady } from '../helpers/workflow.js';

// These tests start processes (git, the CLI, a stub): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

const NO_CHECK = SPEC_OK.replace('- CHECK: `check-s`\n', '');
const failing: Runner = (command) => ({ command, status: 'failed', exitCode: 1, durationMs: 1, tail: 'boom' });

/** The line that follows the first line containing `marker`. */
function after(text: string, marker: string): string {
  const lines = text.split('\n');
  const i = lines.findIndex((l) => l.includes(marker));
  expect(i, text).toBeGreaterThanOrEqual(0);
  return lines[i + 1] ?? '';
}

test("validate shows the agent's hint under an issue in a spec", () => {
  const root = project(flow2Files('c1', { spec: NO_CHECK }));
  approveIntentAs(root, 'c1');
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(1);
  const hint = after(r.stdout, 'scenario-without-check');
  expect(hint).toMatch(/^ {2}Next \(agent\): /);
  expect(hint).toContain('CHECK:');
});

test("an issue in an approved intent is the owner's", () => {
  const root = project(changeFiles('c1', { intent: '# T\n## Intent\nwhy\n## Domain Context\nd\n## Success Criteria\n### Criterion: C\nx\n#### Scenario: S\n- WHEN a\n- THEN b\n## Validation\nv\n' }));
  approveAs(root, 'c1', ['intent']);
  write(root, { 'openintend/changes/c1/intents/cap/intent.md': '# T\n## Intent\nwhy\n' });
  const r = runValidate({ cwd: root });
  const hint = after(r.stdout, 'missing-element');
  expect(hint).toMatch(/^ {2}Next \(owner\): /);
  expect(hint).toContain('openintend/changes/c1/intents/cap/intent.md');
  expect(hint).toContain('openintend approve c1');
  expect(hint).toMatch(/An agent stops here and says so\.$/);
});

test('a usage error ends with the next step', () => {
  const root = project(flow2Files('c1'));
  const r = runGate({ cwd: root, change: 'c1', step: 'implement' });
  expect(r.exitCode).toBe(2);
  const lines = r.stderr.split('\n');
  expect(lines[0]).toBe('Unknown step "implement": use intent, accept or archive');
  expect(lines.at(-1)).toMatch(/^Next \(agent\): .*intent, accept or archive/);
});

test("a closed intent gate names the owner's command", () => {
  const root = project(flow2Files('c1'));
  const r = runGate({ cwd: root, change: 'c1', step: 'intent' });
  expect(r.exitCode).toBe(1);
  expect(r.stdout.split('\n')).toEqual([
    'c1 intent: closed (no approval)',
    'Next (owner): openintend approve c1. An agent stops here and says so.',
  ]);
});

test('a refused archive ends with the next step', () => {
  const root = project(flow2Files('c1'));
  approveIntentAs(root, 'c1');
  const r = runArchive({ cwd: root, change: 'c1', runner: failing });
  expect(r.exitCode).toBe(1);
  const last = r.stderr.split('\n').at(-1)!;
  expect(last).toMatch(/^Next \(agent\): /);
  expect(last).toContain('openintend verify c1');
});

test('JSON carries the hint', () => {
  const root = project(flow2Files('c1', { spec: NO_CHECK }));
  const validate = JSON.parse(runValidate({ cwd: root, json: true }).stdout);
  const issue = validate.files.flatMap((f: { issues: unknown[] }) => f.issues).find((i: { code: string }) => i.code === 'scenario-without-check');
  expect(issue.hint).toMatch(/^Next \(agent\): /);
  expect(issue.message).not.toContain('Next (');

  const gate = JSON.parse(runGate({ cwd: root, change: 'c1', step: 'intent', json: true }).stdout);
  expect(gate.hint).toBe('Next (owner): openintend approve c1. An agent stops here and says so.');

  const ok = project(flow2Files('c2'));
  approveIntentAs(ok, 'c2');
  const archive = JSON.parse(runArchive({ cwd: ok, change: 'c2', runner: failing, json: true }).stdout);
  expect(archive.archived).toBe(false);
  expect(archive.hint).toMatch(/^Next \(agent\): .*openintend verify c2/);
});

test('a usage error with --json prints the error as JSON', () => {
  const root = project(flow2Files('c1'));
  const r = cli(root, ['gate', 'c1', 'bogus', '--json']);
  expect(r.exitCode).toBe(2);
  const { error } = JSON.parse(r.stdout);
  expect(error.exitCode).toBe(2);
  expect(error.message).toBe('Unknown step "bogus": use intent, accept or archive');
  expect(error.hint).toMatch(/^Next \(agent\): /);
  expect(r.stderr).toContain('Unknown step "bogus"');
});

test('existing JSON fields stay', () => {
  const root = project(flow2Files('c1', { spec: NO_CHECK }));
  const gate = JSON.parse(runGate({ cwd: root, change: 'c1', step: 'intent', json: true }).stdout);
  expect(gate).toMatchObject({ change: 'c1', step: 'intent', open: false, reason: 'no approval' });
  const validate = JSON.parse(runValidate({ cwd: root, json: true }).stdout);
  expect(Object.keys(validate).sort()).toEqual(['errors', 'files', 'warnings']);
  const issue = validate.files.flatMap((f: { issues: unknown[] }) => f.issues)[0];
  expect(Object.keys(issue)).toEqual(expect.arrayContaining(['level', 'code', 'message', 'hint']));
});

test('each hook refusal carries a hint', () => {
  const root = project(flow2Files('demo'));
  approveIntentAs(root, 'demo');
  installHooks(root, {});
  const refusals = [
    checkCommand('openintend approve demo'),
    checkCommand('openintend override demo intents/cap/intent.md --from /tmp/x'),
    checkCommand('gh pr edit 1 --add-label owner-step'),
    checkWrite(root, 'openintend/ledger.jsonl', ''),
    checkWrite(root, 'openintend/changes/demo/loop.yaml', ''),
    checkWrite(root, 'openintend/changes/demo/intents/cap/intent.md', 'x'),
    checkWrite(root, '.claude/settings.json', null),
  ];
  for (const [i, refusal] of refusals.entries()) {
    // The hooks' own protection is not one of the numbered rules; it says so in words.
    expect(refusal).toMatch(i < 6 ? /Rule \d/ : /Refused: .*Agents never remove or weaken the hooks/);
    expect(refusal).toMatch(/Next \((agent|owner)\): /);
  }
  expect(refusals[0]).toContain('Next (owner): openintend approve demo');
  expect(refusals[5]).toContain('openintend override demo intents/cap/intent.md --from');
});

test('each guard finding carries a hint', () => {
  const head = project(changeFiles('demo'));
  makeReady(head, 'demo');
  expect(cli(head, ['archive', 'demo']).exitCode).toBe(0);
  write(head, changeFiles('open'));
  approveAs(head, 'open', ['intent', 'design', 'tasks']);
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'openintend-base-')));
  cpSync(head, base, { recursive: true });

  write(head, { 'openintend/changes/open/design.md': '# Design\nchanged\n' });
  approveAs(head, 'open', ['intent']);
  const ledger = join(head, 'openintend/ledger.jsonl');
  writeFileSync(ledger, `${readFileSync(ledger, 'utf8')}{"v":2,"id":"made-up"}\n`);
  writeFileSync(join(head, 'openintend/intents/cap/intent.md'), 'edited\n');

  const { violations } = guard({ base, head });
  expect(violations.length).toBeGreaterThanOrEqual(4);
  for (const finding of violations) expect(finding).toMatch(/Next \((agent|owner)\): /);
});

test("an owner command without a terminal gives the step to the owner", async () => {
  const root = project(flow2Files('c1'));
  const r = await runAccept({ cwd: root, change: 'c1', terminal: fakeTerminal([], false) });
  expect(r.exitCode).toBe(2);
  expect(r.stderr.split('\n').at(-1)).toBe(
    'Next (owner): openintend accept c1, at an interactive terminal. An agent stops here and says so.',
  );
});
