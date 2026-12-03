import { appendFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runVerdict } from '../../src/commands/verdict.js';
import { readLedger, summarise } from '../../src/ledger.js';
import type { Terminal } from '../../src/prompt.js';
import { cli, fakeTerminal } from '../helpers/cli.js';
import { flow2Files, project } from '../helpers/project.js';

const ARCHIVE = {
  v: 3,
  type: 'archive',
  id: 'a',
  date: '2026-12-01',
  risk: 'standard',
  implementer: 'agent:claude',
  performers: { intent: 'human', spec: 'agent:claude', implement: 'agent:claude' },
  outcomes: 1,
  criteria: 1,
  checks: 2,
  unchecked: 0,
  assumptions: 1,
  verify_runs: 3,
  failed_runs: 2,
  review: null,
  corrects: [],
};
const LEDGER = `${JSON.stringify(ARCHIVE)}\n`;
const NOW = new Date('2026-12-09T10:00:00Z');

const archived = (extra: Record<string, string> = {}) => project({ 'openintend/ledger.jsonl': LEDGER, ...extra });
const ledgerText = (root: string) => readFileSync(join(root, 'openintend/ledger.jsonl'), 'utf8');

async function verdict(
  root: string,
  value: string,
  answers: string[],
  change = 'a',
  terminal: Terminal & { output: () => string } = fakeTerminal(answers),
) {
  const r = await runVerdict({ cwd: root, change, verdict: value, terminal, now: NOW });
  return { ...r, shown: terminal.output() };
}

test('without a terminal: exit 2, ledger untouched', async () => {
  const root = archived();
  const r = await verdict(root, 'met', [], 'a', fakeTerminal(['', 'y'], false));
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toContain('interactive terminal');
  expect(ledgerText(root)).toBe(LEDGER);
});

test('piped input through the binary: exit 2, ledger untouched', () => {
  const root = archived();
  const r = cli(root, ['verdict', 'a', 'met'], '\ny\n');
  expect(r.exitCode).toBe(2);
  expect(ledgerText(root)).toBe(LEDGER);
});

test('a value other than met, partly or missed: exit 2', async () => {
  const root = archived();
  const r = await verdict(root, 'great', ['', 'y']);
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toContain('met, partly or missed');
  expect(ledgerText(root)).toBe(LEDGER);
});

test('an open change: exit 1, nothing written', async () => {
  const root = archived(flow2Files('c1'));
  const r = await verdict(root, 'met', ['', 'y'], 'c1');
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toBe('"c1" is not an archived change');
  expect(ledgerText(root)).toBe(LEDGER);
});

test('an ID that was never archived, with only a verdict line: exit 1', async () => {
  const stray = '{"v":3,"type":"verdict","id":"ghost","date":"2026-12-01","verdict":"met","note":""}\n';
  const root = project({ 'openintend/ledger.jsonl': stray });
  const r = await verdict(root, 'met', ['', 'y'], 'ghost');
  expect(r.exitCode).toBe(1);
  expect(ledgerText(root)).toBe(stray);
});

test('met with an empty note is recorded as the design shape, with no name', async () => {
  const root = archived();
  const r = await verdict(root, 'met', ['', 'y']);
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toContain('a: verdict met recorded');
  expect(r.shown).toContain('"a"');
  expect(r.shown).toContain('2026-12-01');
  const last = ledgerText(root).trimEnd().split('\n').at(-1)!;
  expect(last).toBe('{"v":3,"type":"verdict","id":"a","date":"2026-12-09","verdict":"met","note":""}');
});

test('partly with a note: the note is recorded', async () => {
  const root = archived();
  const r = await verdict(root, 'partly', ['  Cancelled tasks should have been listed.  ', 'y']);
  expect(r.exitCode).toBe(0);
  const last = JSON.parse(ledgerText(root).trimEnd().split('\n').at(-1)!);
  expect(last).toEqual({
    v: 3,
    type: 'verdict',
    id: 'a',
    date: '2026-12-09',
    verdict: 'partly',
    note: 'Cancelled tasks should have been listed.',
  });
});

test('missed with an empty note is refused and nothing is written', async () => {
  const root = archived();
  const r = await verdict(root, 'missed', ['', '', '']);
  expect(r.exitCode).toBe(1);
  expect(r.shown).toContain('A note is needed');
  expect(ledgerText(root)).toBe(LEDGER);
});

test('not confirmed: exit 1, nothing written', async () => {
  const root = archived();
  const r = await verdict(root, 'met', ['fine', 'n']);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('not confirmed');
  expect(ledgerText(root)).toBe(LEDGER);
});

test('the prompt shows the current verdict, and a later verdict is appended and wins', async () => {
  const root = archived();
  expect((await verdict(root, 'met', ['', 'y'])).exitCode).toBe(0);
  const second = await verdict(root, 'missed', ['It broke on day two.', 'y']);
  expect(second.exitCode).toBe(0);
  expect(second.shown).toContain('Current verdict: met');
  const entries = readLedger(ledgerText(root));
  expect(entries.filter((e) => e.kind === 'verdict')).toHaveLength(2);
  expect(summarise(entries).rows[0]).toMatchObject({ verdict: 'missed', verdictNote: 'It broke on day two.' });
});

test('a verdict recorded while the person was asked: refused, nothing more written', async () => {
  const root = archived();
  const terminal = fakeTerminal(['note', 'y']);
  const ask = terminal.ask.bind(terminal);
  let done = false;
  terminal.ask = (question) => {
    if (!done) {
      done = true;
      appendFileSync(
        join(root, 'openintend/ledger.jsonl'),
        '{"v":3,"type":"verdict","id":"a","date":"2026-12-02","verdict":"met","note":""}\n',
      );
    }
    return ask(question);
  };
  const before = () => ledgerText(root);
  const r = await verdict(root, 'partly', [], 'a', terminal);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('changed while you were asked');
  expect(readLedger(before()).filter((e) => e.kind === 'verdict')).toHaveLength(1);
});

test('a verdict on another change written meanwhile does not refuse this one', async () => {
  const other = { ...ARCHIVE, id: 'b' };
  const root = project({ 'openintend/ledger.jsonl': `${LEDGER}${JSON.stringify(other)}\n` });
  const terminal = fakeTerminal(['', 'y']);
  const ask = terminal.ask.bind(terminal);
  let done = false;
  terminal.ask = (question) => {
    if (!done) {
      done = true;
      appendFileSync(
        join(root, 'openintend/ledger.jsonl'),
        '{"v":3,"type":"verdict","id":"b","date":"2026-12-02","verdict":"met","note":""}\n',
      );
    }
    return ask(question);
  };
  const r = await verdict(root, 'met', [], 'a', terminal);
  expect(r.exitCode).toBe(0);
});

test('a v 2 archived change can be given a verdict', async () => {
  const v2 = '{"v":2,"id":"old","date":"2026-11-01","risk":"standard","implementer":"human","performers":{},"completeness":100,"correctness":90,"consistency":100,"alignment":100,"overall":90,"decision":"accept","revisions":1}\n';
  const root = project({ 'openintend/ledger.jsonl': v2 });
  const r = await verdict(root, 'met', ['', 'y'], 'old');
  expect(r.exitCode).toBe(0);
  expect(summarise(readLedger(ledgerText(root))).rows[0]).toMatchObject({ id: 'old', verdict: 'met', overall: 90 });
});
