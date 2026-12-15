import { appendFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import * as verdictModule from '../../src/commands/verdict.js';
import { runVerdict } from '../../src/commands/verdict.js';
import { readLedger } from '../../src/ledger.js';
import type { Terminal } from '../../src/prompt.js';
import { cli, fakeTerminal, words } from '../helpers/cli.js';
import { project } from '../helpers/project.js';
import { archivedFiles, daysAgo, ledgerText, NOW, verdictLine } from './fixture.js';

// These tests start processes (git, the CLI, a stub): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

type Sitting = (opts: { cwd: string; terminal: Terminal; now?: Date }) => Promise<{ exitCode: number; stdout: string; stderr: string }>;
const runVerdictAll = (verdictModule as unknown as { runVerdictAll: Sitting }).runVerdictAll;

async function sitting(root: string, answers: string[], terminal: Terminal & { output: () => string } = fakeTerminal(answers)) {
  const r = await runVerdictAll({ cwd: root, terminal, now: NOW });
  return { ...r, shown: terminal.output() };
}

const verdictLines = (root: string) => readLedger(ledgerText(root)).filter((e) => e.kind === 'verdict').map((e) => e.data);

test('each waiting change is asked about in turn, and a skipped one gets no line', async () => {
  const root = project(archivedFiles([['x', 30], ['y', 20], ['z', 10]]));
  const r = await sitting(root, ['1', '4', '2', '1']);
  expect(r.exitCode).toBe(0);
  const shown = words(r.shown);
  expect(shown).toContain('3 change(s) wait for your verdict');
  for (const [n, id, days] of [[1, 'x', 30], [2, 'y', 20], [3, 'z', 10]] as const) {
    expect(shown).toContain(`[${n}/3] Giving a verdict on "${id}", archived on ${daysAgo(days)}`);
  }
  expect(shown).toContain('It set out to make this true: - O: Something is true.');
  expect(r.shown).toContain(
    '  1. met: the result does what the intent asked\n  2. partly: some of it fell short\n' +
      '  3. missed: it does not do what was asked\n  4. skip: nothing is recorded for this change\nChoice (1-4): ',
  );
  expect(r.shown.split('Choice (1-4): ')).toHaveLength(4);
  expect(verdictLines(root)).toEqual([
    expect.objectContaining({ id: 'x', verdict: 'met', note: '' }),
    expect.objectContaining({ id: 'z', verdict: 'partly', note: 'Fell short: "O"' }),
  ]);
  expect(r.stdout).toContain('x: verdict met recorded');
  expect(r.stdout).toContain('y: skipped, nothing recorded');
  expect(r.stdout).toContain('z: verdict partly recorded');
});

test('the sitting asks about the changes the list counts, and no other', async () => {
  const changes: Array<[string, number]> = [['a', 40], ['b', 39], ['c', 38], ['d', 37], ['e', 36], ['f', 35], ['g', 7], ['judged', 50], ['fresh', 3]];
  const root = project(archivedFiles(changes, ['judged']));
  const r = await sitting(root, Array(7).fill('4'));
  expect(r.exitCode).toBe(0);
  const asked = [...r.shown.matchAll(/\[(\d)\/(\d)\] Giving a verdict on "([^"]+)"/g)].map((m) => `${m[1]}/${m[2]} ${m[3]}`);
  expect(asked).toEqual(['1/7 a', '2/7 b', '3/7 c', '4/7 d', '5/7 e', '6/7 f', '7/7 g']);
  expect(verdictLines(root)).toHaveLength(1);
});

test('with nothing waiting the sitting writes nothing', async () => {
  const root = project(archivedFiles([['judged', 30], ['fresh', 2]], ['judged']));
  const before = ledgerText(root);
  const r = await sitting(root, ['1']);
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toBe('No change waits for a verdict.');
  expect(r.shown).not.toContain('Choice');
  expect(ledgerText(root)).toBe(before);
});

test('verdict --all with a change is wrong usage', () => {
  const root = project(archivedFiles([['a', 30]]));
  const before = ledgerText(root);
  const r = cli(root, ['verdict', 'a', '--all']);
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toContain('verdict --all takes no change');
  expect(ledgerText(root)).toBe(before);
});

test('without a terminal the sitting exits 2 and writes nothing', async () => {
  const root = project(archivedFiles([['a', 30], ['b', 20]]));
  const before = ledgerText(root);
  const r = await sitting(root, [], fakeTerminal(['1', '1'], false));
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toContain('interactive terminal');
  expect(r.shown).toBe('');
  expect(cli(root, ['verdict', '--all'], '1\n1\n').exitCode).toBe(2);
  expect(ledgerText(root)).toBe(before);
});

test('a verdict of a sitting is the line one verdict writes', async () => {
  const files = archivedFiles([['a', 30]]);
  const one = project(files);
  const many = project(files);
  expect((await runVerdict({ cwd: one, change: 'a', terminal: fakeTerminal(['1']), now: NOW })).exitCode).toBe(0);
  const r = await sitting(many, ['1']);
  expect(r.exitCode).toBe(0);
  expect(ledgerText(many)).toBe(ledgerText(one));
  expect(Object.keys(verdictLines(many)[0]).sort()).toEqual(['date', 'id', 'note', 'prev', 'type', 'v', 'verdict']);
  expect(r.shown).not.toMatch(/Your name|Reviewer/);
});

test('incomplete answers record nothing for any change', async () => {
  const root = project(archivedFiles([['a', 30], ['b', 20]]));
  const before = ledgerText(root);
  for (const answers of [['1'], ['1', 'x'], ['2']]) {
    const r = await sitting(root, answers);
    expect(r.exitCode, answers.join(',')).toBe(1);
    expect(r.stderr).toContain('No verdict recorded for any change');
    expect(ledgerText(root)).toBe(before);
  }
});

test('a ledger changed while the owner was asked records nothing', async () => {
  const root = project(archivedFiles([['a', 30], ['b', 20]]));
  const terminal = fakeTerminal(['1', '1']);
  const ask = terminal.ask.bind(terminal);
  let asked = 0;
  terminal.ask = (question) => {
    asked += 1;
    if (asked === 2) appendFileSync(join(root, 'ivk/ledger.jsonl'), verdictLine('a', 'missed'));
    return ask(question);
  };
  const r = await sitting(root, [], terminal);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('changed while you were asked');
  expect(verdictLines(root)).toEqual([expect.objectContaining({ id: 'a', verdict: 'missed' })]);
});
