import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { runVerdict } from '../../src/commands/verdict.js';
import { lineHash, readLedger, summarise } from '../../src/ledger.js';
import type { Terminal } from '../../src/prompt.js';
import { cli, fakeTerminal, words } from '../helpers/cli.js';
import { flow2Files, INTENT_OK, project, STANDARD_OK } from '../helpers/project.js';
import { withoutHint } from '../helpers/hints.js';

// These tests start processes (git, the CLI, a stub): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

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

/** The archived change's folder: its intent has outcome `O`. */
const FOLDER = { 'openintend/changes/archive/2026-12-01-a/intents/cap/intent.md': INTENT_OK };
const archived = (extra: Record<string, string> = {}) => project({ 'openintend/ledger.jsonl': LEDGER, ...FOLDER, ...extra });
const ledgerText = (root: string) => readFileSync(join(root, 'openintend/ledger.jsonl'), 'utf8');
const lastLine = (root: string) => JSON.parse(ledgerText(root).trimEnd().split('\n').at(-1)!);

/** `value` undefined: the verdict is picked from the list. */
async function verdict(
  root: string,
  value: string | undefined,
  answers: string[],
  change = 'a',
  terminal: Terminal & { output: () => string } = fakeTerminal(answers),
) {
  const r = await runVerdict({ cwd: root, change, verdict: value, terminal, now: NOW });
  return { ...r, shown: terminal.output() };
}

test('without a terminal: exit 2, ledger untouched', async () => {
  const root = archived();
  for (const value of ['met', undefined]) {
    const r = await verdict(root, value, [], 'a', fakeTerminal(['1'], false));
    expect(r.exitCode).toBe(2);
    expect(r.stderr).toContain('interactive terminal');
    expect(r.shown).toBe('');
  }
  expect(ledgerText(root)).toBe(LEDGER);
});

test('piped input through the binary: exit 2, ledger untouched, with or without the verdict argument', () => {
  const root = archived();
  expect(cli(root, ['verdict', 'a', 'met'], '1\n').exitCode).toBe(2);
  expect(cli(root, ['verdict', 'a'], '1\n').exitCode).toBe(2);
  expect(ledgerText(root)).toBe(LEDGER);
});

test('a value other than met, partly or missed: exit 2', async () => {
  const root = archived();
  const r = await verdict(root, 'great', ['1']);
  expect(r.exitCode).toBe(2);
  expect(r.stderr).toContain('met, partly or missed');
  expect(ledgerText(root)).toBe(LEDGER);
});

test('an open change: exit 1, nothing written', async () => {
  const root = archived(flow2Files('c1'));
  const r = await verdict(root, undefined, ['1'], 'c1');
  expect(r.exitCode).toBe(1);
  expect(withoutHint(r.stderr)).toBe('"c1" is not an archived change');
  expect(ledgerText(root)).toBe(LEDGER);
});

test('an ID that was never archived, with only a verdict line: exit 1', async () => {
  const stray = '{"v":3,"type":"verdict","id":"ghost","date":"2026-12-01","verdict":"met","note":""}\n';
  const root = project({ 'openintend/ledger.jsonl': stray });
  const r = await verdict(root, 'met', ['1'], 'ghost');
  expect(r.exitCode).toBe(1);
  expect(ledgerText(root)).toBe(stray);
});

test('the summary is in the prompt: the ledger facts, the outcomes of the archived change and the path to its full text', async () => {
  const root = archived();
  const r = await verdict(root, undefined, ['1']);
  expect(words(r.shown)).toContain('Giving a verdict on "a", archived on 2026-12-01 (standard, agent:claude): 2 check(s), 0 unchecked, 1 assumption(s), 2 failed verify run(s).');
  expect(r.shown).toContain('Current verdict: none');
  expect(r.shown).toContain('It set out to make this true:\n  - O: Something is true.\nFull text: openintend/changes/archive/2026-12-01-a/intents/\n');
});

test('the verdict is picked from three numbered choices; met asks for no note and is recorded with an empty one and no name', async () => {
  const root = archived();
  const r = await verdict(root, undefined, ['1']);
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toContain('a: verdict met recorded');
  expect(r.shown).toContain(
    '  1. met: the result does what the intent asked\n  2. partly: some of it fell short\n' +
      '  3. missed: it does not do what was asked\nChoice (1-3): ',
  );
  expect(r.shown).not.toMatch(/Note|Reason|\[y\/N\]|0 to 100|score/i);
  const last = ledgerText(root).trimEnd().split('\n').at(-1)!;
  expect(last).toBe(`{"v":3,"type":"verdict","id":"a","date":"2026-12-09","verdict":"met","note":"","prev":"${lineHash(LEDGER.trimEnd())}"}`);
});

test('partly and missed offer the outcomes as reasons; the picked text is the note', async () => {
  const root = archived();
  const r = await verdict(root, undefined, ['2', '1']);
  expect(r.exitCode).toBe(0);
  expect(r.shown).toContain('Reasons:\n  1. Fell short: "O"\n  2. Write my own\nReason (numbers, separated by commas): ');
  expect(lastLine(root)).toEqual({
    v: 3, type: 'verdict', id: 'a', date: '2026-12-09', verdict: 'partly', note: 'Fell short: "O"', prev: lineHash(LEDGER.trimEnd()),
  });

  expect((await verdict(root, undefined, ['3', '1,2', '  It broke on day two.  '])).exitCode).toBe(0);
  expect(lastLine(root)).toMatchObject({ verdict: 'missed', note: 'Fell short: "O"; It broke on day two.' });
  expect(summarise(readLedger(ledgerText(root))).rows[0]).toMatchObject({
    verdict: 'missed',
    verdictNote: 'Fell short: "O"; It broke on day two.',
  });
});

test('no choice, a word, or a number outside the list: nothing is written', async () => {
  const root = archived();
  for (const answers of [[], ['', '', ''], ['met', 'yes', 'y'], ['0', '4', '9'], ['2'], ['2', '', '', ''], ['3', '2', '', '', '']]) {
    const r = await verdict(root, undefined, answers);
    expect(r.exitCode).toBe(1);
    expect(withoutHint(r.stderr)).toBe('No verdict recorded: the answers were incomplete');
  }
  expect(ledgerText(root)).toBe(LEDGER);
});

test('a verdict named on the command line is confirmed with a numbered choice', async () => {
  const root = archived();
  const refused = await verdict(root, 'met', ['2']);
  expect(refused.exitCode).toBe(1);
  expect(withoutHint(refused.stderr)).toBe('No verdict recorded: not recorded');
  expect(refused.shown).toContain('Recording the verdict "met" on "a"');
  expect(refused.shown).toContain('  1. Record "met": it is appended to the ledger for "a"\n  2. Do not record: nothing is written\nChoice (1-2): ');
  expect(refused.shown).not.toContain('1. met:');
  for (const answers of [['y'], [''], []]) expect((await verdict(root, 'met', answers)).exitCode).toBe(1);
  expect(ledgerText(root)).toBe(LEDGER);

  expect((await verdict(root, 'partly', ['1', '1'])).exitCode).toBe(0);
  expect(lastLine(root)).toMatchObject({ verdict: 'partly', note: 'Fell short: "O"' });
});

test('the prompt shows the current verdict, and a later verdict is appended and wins', async () => {
  const root = archived();
  expect((await verdict(root, undefined, ['1'])).exitCode).toBe(0);
  const second = await verdict(root, undefined, ['3', '2', 'It broke on day two.']);
  expect(second.exitCode).toBe(0);
  expect(second.shown).toContain('Current verdict: met');
  const entries = readLedger(ledgerText(root));
  expect(entries.filter((e) => e.kind === 'verdict')).toHaveLength(2);
  expect(summarise(entries).rows[0]).toMatchObject({ verdict: 'missed', verdictNote: 'It broke on day two.' });
});

test('an archived change whose folder holds a delta: its added and modified outcomes are shown', async () => {
  const root = project({
    'openintend/ledger.jsonl': LEDGER,
    'openintend/changes/archive/2026-12-01-a/intents/cap/delta.md':
      '# Delta: cap\n## ADDED Outcomes\n### Outcome: N\nNew thing holds.\n## REMOVED Outcomes\n### Outcome: Gone\nNo longer needed.\n',
  });
  const r = await verdict(root, undefined, ['2', '1']);
  expect(r.shown).toContain('  - N: New thing holds.\n');
  expect(r.shown).not.toContain('Gone');
  expect(lastLine(root).note).toBe('Fell short: "N"');
});

test('without an archive folder the verdict can still be given; a reason is then written', async () => {
  const root = project({ 'openintend/ledger.jsonl': LEDGER });
  const r = await verdict(root, undefined, ['2', 'Cancelled tasks should have been listed.']);
  expect(r.exitCode).toBe(0);
  expect(r.shown).not.toContain('It set out to make this true');
  expect(lastLine(root).note).toBe('Cancelled tasks should have been listed.');
});

/** A terminal that appends `line` to the ledger when the first question is asked. */
function meddling(root: string, answers: string[], line: string) {
  const terminal = fakeTerminal(answers);
  const ask = terminal.ask.bind(terminal);
  let done = false;
  terminal.ask = (question) => {
    if (!done) {
      done = true;
      appendFileSync(join(root, 'openintend/ledger.jsonl'), line);
    }
    return ask(question);
  };
  return terminal;
}

test('a verdict recorded while the person was asked: refused, nothing more written', async () => {
  const root = archived();
  const terminal = meddling(root, ['2', '1'], '{"v":3,"type":"verdict","id":"a","date":"2026-12-02","verdict":"met","note":""}\n');
  const r = await verdict(root, undefined, [], 'a', terminal);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('changed while you were asked');
  expect(readLedger(ledgerText(root)).filter((e) => e.kind === 'verdict')).toHaveLength(1);
});

test('the archived intent edited while the person was asked: refused', async () => {
  const root = archived();
  const terminal = fakeTerminal(['1']);
  const ask = terminal.ask.bind(terminal);
  terminal.ask = (question) => {
    writeFileSync(join(root, Object.keys(FOLDER)[0]), INTENT_OK.replace('Something is true.', 'Something else.'));
    return ask(question);
  };
  const r = await verdict(root, undefined, [], 'a', terminal);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('changed while you were asked');
  expect(ledgerText(root)).toBe(LEDGER);
});

test('a verdict on another change written meanwhile does not refuse this one', async () => {
  const other = { ...ARCHIVE, id: 'b' };
  const root = project({ 'openintend/ledger.jsonl': `${LEDGER}${JSON.stringify(other)}\n`, ...FOLDER });
  const terminal = meddling(root, ['1'], '{"v":3,"type":"verdict","id":"b","date":"2026-12-02","verdict":"met","note":""}\n');
  const r = await verdict(root, undefined, [], 'a', terminal);
  expect(r.exitCode).toBe(0);
});

test('a v 2 archived change can be given a verdict; its criteria are shown', async () => {
  const v2 = '{"v":2,"id":"old","date":"2026-11-01","risk":"standard","implementer":"human","performers":{},"completeness":100,"correctness":90,"consistency":100,"alignment":100,"overall":90,"decision":"accept","revisions":1}\n';
  const root = project({
    'openintend/ledger.jsonl': v2,
    'openintend/changes/archive/2026-11-01-old/intents/cap/intent.md': STANDARD_OK,
  });
  const r = await verdict(root, undefined, ['1'], 'old');
  expect(r.exitCode).toBe(0);
  expect(r.shown).toContain('  - C: It SHALL work.\n');
  expect(summarise(readLedger(ledgerText(root))).rows[0]).toMatchObject({ id: 'old', verdict: 'met', overall: 90 });
});

// readable-approve: the prompt is wrapped to the terminal, and compared at the width it was shown at.
const LONG = 'Someone coming on shift sees what still has to be done without asking anyone, and can start on it before the outgoing shift has left the building.';
const longFolder = { 'openintend/changes/archive/2026-12-01-a/intents/cap/intent.md': INTENT_OK.replace('Something is true.', LONG) };

test('readable-approve: no line wider than the width', async () => {
  for (const screen of [undefined, { columns: 60 }]) {
    const root = archived(longFolder);
    const terminal = fakeTerminal(['1'], true, screen);
    const r = await verdict(root, undefined, [], 'a', terminal);
    expect(r.exitCode).toBe(0);
    const prompt = r.shown.slice(0, r.shown.indexOf('  1. met'));
    const width = screen?.columns ?? 80;
    expect(prompt.split('\n').filter((l) => l.length > width && l.trim().replace(/^(- |\d+\. )/, '').includes(' '))).toEqual([]);
    expect(words(prompt)).toContain(`- O: ${LONG}`);
  }
});

test('readable-approve: a resize does not refuse', async () => {
  const root = archived(longFolder);
  const terminal = fakeTerminal(['1'], true, { columns: 100, resizeTo: 50 });
  const r = await verdict(root, undefined, [], 'a', terminal);
  expect(r.stderr).toBe('');
  expect(r.exitCode).toBe(0);
  expect(lastLine(root)).toMatchObject({ type: 'verdict', verdict: 'met' });
});

test('readable-approve: an edit is still refused', async () => {
  const root = archived(longFolder);
  const terminal = fakeTerminal(['1'], true, { columns: 100, resizeTo: 50 });
  const ask = terminal.ask.bind(terminal);
  terminal.ask = (question) => {
    writeFileSync(join(root, Object.keys(longFolder)[0]), INTENT_OK);
    return ask(question);
  };
  const r = await verdict(root, undefined, [], 'a', terminal);
  expect(r.exitCode).toBe(1);
  expect(r.stderr).toContain('changed while you were asked');
});
