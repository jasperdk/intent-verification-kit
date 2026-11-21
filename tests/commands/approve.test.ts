import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { loadChange } from '../../src/change/load.js';
import { runApprove } from '../../src/commands/approve.js';
import { REPO } from '../helpers/build.js';
import { approveAs, cli, fakeTerminal } from '../helpers/cli.js';
import { changeFiles, project, write } from '../helpers/project.js';

const yaml = (root: string) => readFileSync(join(root, 'openintend/changes/c1/change.yaml'), 'utf8');
const approve = (root: string, step: string, answers: string[], isTTY = true) =>
  runApprove({ cwd: root, change: 'c1', step, terminal: fakeTerminal(answers, isTTY) });

test('without a terminal it exits 2 and changes nothing', async () => {
  const root = project(changeFiles('c1'));
  const before = yaml(root);
  const r = await approve(root, 'intent', ['Ada', 'c1'], false);
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toContain('interactive terminal');
  expect(yaml(root)).toBe(before);
});

test('the built binary refuses piped input', () => {
  const root = project(changeFiles('c1'));
  const before = yaml(root);
  const r = cli(root, ['approve', 'c1', 'intent'], 'Ada\nc1\n');
  expect(r.exitCode).toBe(2);
  expect(yaml(root)).toBe(before);
});

test('a valid session records one approval', async () => {
  const root = project(changeFiles('c1'));
  const terminal = fakeTerminal(['Ada Lovelace', 'c1']);
  const r = await runApprove({ cwd: root, change: 'c1', step: 'intent', terminal });
  expect(r.exitCode).toBe(0);
  expect(terminal.output()).toContain('intents/cap/intent.md');
  const approvals = loadChange(root, 'c1').approvals;
  expect(approvals).toHaveLength(1);
  expect(approvals[0]).toMatchObject({ step: 'intent', by: 'Ada Lovelace' });
  expect(approvals[0].digest).toMatch(/^[0-9a-f]{64}$/);
  expect(Date.parse(approvals[0].at)).not.toBeNaN();
});

test('blank or whitespace-only name records nothing', async () => {
  const root = project(changeFiles('c1'));
  for (const name of ['', '   ']) {
    const r = await approve(root, 'intent', [name, 'c1']);
    expect(r.exitCode).toBe(1);
  }
  expect(loadChange(root, 'c1').approvals).toEqual([]);
});

test('a mistyped change ID records nothing', async () => {
  const root = project(changeFiles('c1'));
  const r = await approve(root, 'intent', ['Ada', 'c2']);
  expect(r.exitCode).toBe(1);
  expect(loadChange(root, 'c1').approvals).toEqual([]);
});

test('input that ends early records nothing', async () => {
  const root = project(changeFiles('c1'));
  const r = await approve(root, 'intent', ['Ada']);
  expect(r.exitCode).toBe(1);
  expect(loadChange(root, 'c1').approvals).toEqual([]);
});

test('approving out of order is refused and names the missing step', async () => {
  const root = project(changeFiles('c1'));
  const r = await approve(root, 'design', ['Ada', 'c1']);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('intent');
  expect(loadChange(root, 'c1').approvals).toEqual([]);
});

test('fidelity cannot be approved before an accepting review', async () => {
  const root = project(changeFiles('c1'));
  approveAs(root, 'c1', ['intent', 'design', 'tasks']);
  write(root, { 'openintend/changes/c1/fidelity.md': '# Fidelity\n' });
  const r = await approve(root, 'fidelity', ['Ada', 'c1']);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('review');
});

test('unknown step or change exits 2', async () => {
  const root = project(changeFiles('c1'));
  expect((await approve(root, 'implement', [])).exitCode).toBe(2);
  expect(
    (await runApprove({ cwd: root, change: 'nope', step: 'intent', terminal: fakeTerminal([]) })).exitCode,
  ).toBe(2);
});

test('the published package contains no test helpers', () => {
  const out = execFileSync('npm', ['pack', '--dry-run', '--json'], { cwd: REPO, encoding: 'utf8' });
  const files: string[] = JSON.parse(out)[0].files.map((f: { path: string }) => f.path);
  expect(files.some((f) => f.startsWith('dist/'))).toBe(true);
  expect(files.filter((f) => f.startsWith('tests/') || f.includes('helpers'))).toEqual([]);
});
