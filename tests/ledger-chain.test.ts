import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runArchive } from '../src/commands/archive.js';
import { runVerdict } from '../src/commands/verdict.js';
import { appendLine, formatLine, type LedgerLine, lineHash, readLedger, rechain, type VerdictEvent } from '../src/ledger.js';
import { fakeTerminal } from './helpers/cli.js';
import { flow2Files, project } from './helpers/project.js';
import { makeVerified, passingRunner } from './helpers/workflow.js';

const NOW = new Date('2026-12-02T09:00:00Z');
const LEDGER = 'openintend/ledger.jsonl';
const sha = (text: string) => createHash('sha256').update(text).digest('hex');
const read = (root: string, path: string) => readFileSync(join(root, path), 'utf8');
const rawLines = (root: string) => read(root, LEDGER).split('\n').filter((l) => l.trim() !== '');

/** A line written before this change: no `prev`, no `content`. */
const OLD = JSON.stringify({
  v: 3, type: 'archive', id: 'a', date: '2026-12-01', risk: 'standard', implementer: 'agent:claude', performers: {},
  outcomes: 1, criteria: 1, checks: 2, unchecked: 0, assumptions: 0, verify_runs: 1, failed_runs: 0, review: null, corrects: [],
});
const VERDICT: VerdictEvent = { v: 3, type: 'verdict', id: 'a', date: '2026-12-09', verdict: 'met', note: '' };

test('lineHash is the SHA-256 of the line text', () => {
  expect(lineHash('abc')).toBe(sha('abc'));
});

test('appendLine chains a new line to the line before it; null on an empty ledger', () => {
  const root = project({});
  const file = join(root, LEDGER);
  appendLine(file, VERDICT);
  appendLine(file, { ...VERDICT, verdict: 'partly' });
  const [first, second] = rawLines(root);
  expect(JSON.parse(first).prev).toBeNull();
  expect(JSON.parse(second).prev).toBe(sha(first));
  // `prev` is the last key.
  expect(Object.keys(JSON.parse(second)).at(-1)).toBe('prev');
});

test('an earlier line stays as it was and the first new line chains to it', () => {
  const root = project({ [LEDGER]: `${OLD}\n\n` });
  appendLine(join(root, LEDGER), VERDICT);
  const lines = rawLines(root);
  expect(lines[0]).toBe(OLD);
  expect(JSON.parse(lines[1]).prev).toBe(sha(OLD));
  expect(read(root, LEDGER).startsWith(`${OLD}\n`)).toBe(true);
});

test('a line with prev and content round-trips byte for byte', () => {
  const line =
    '{"v":3,"type":"archive","id":"c","date":"2026-12-02","risk":"high","implementer":"agent:x","performers":{},' +
    '"outcomes":1,"criteria":1,"checks":1,"unchecked":0,"assumptions":0,"verify_runs":1,"failed_runs":0,"rounds":0,' +
    '"approvals":1,"blocks":0,"spec_versions":1,"review":null,"corrects":[],"run":1,"run_by":"verify",' +
    `"content":{"cap":{"intent":"${sha('i')}","spec":"${sha('s')}"}},"prev":"${sha('p')}"}`;
  expect(formatLine(JSON.parse(line) as LedgerLine)).toBe(line);
  const verdict = `{"v":3,"type":"verdict","id":"c","date":"2026-12-09","verdict":"met","note":"","prev":null}`;
  expect(formatLine(JSON.parse(verdict) as LedgerLine)).toBe(verdict);
});

test('archive writes content hashes of the canonical files it published, and prev', () => {
  const root = project({ ...flow2Files('c1'), [LEDGER]: `${OLD}\n` });
  makeVerified(root, 'c1');
  const r = runArchive({ cwd: root, change: 'c1', now: NOW, runner: passingRunner });
  expect(r.exitCode).toBe(0);
  const lines = rawLines(root);
  const line = JSON.parse(lines[1]);
  expect(line.content).toEqual({
    cap: { intent: sha(read(root, 'openintend/intents/cap/intent.md')), spec: sha(read(root, 'openintend/intents/cap/spec.md')) },
  });
  expect(line.prev).toBe(sha(OLD));
  expect(Object.keys(line).slice(-2)).toEqual(['content', 'prev']);
});

test('a verdict line carries prev; what verdict accepts and refuses is unchanged', async () => {
  const root = project({ [LEDGER]: `${OLD}\n` });
  const refused = await runVerdict({ cwd: root, change: 'nope', verdict: 'met', terminal: fakeTerminal(['1']), now: NOW });
  expect(refused.exitCode).toBe(1);
  const r = await runVerdict({ cwd: root, change: 'a', verdict: 'met', terminal: fakeTerminal(['1']), now: NOW });
  expect(r.exitCode).toBe(0);
  const lines = rawLines(root);
  expect(JSON.parse(lines[1])).toMatchObject({ type: 'verdict', id: 'a', verdict: 'met', prev: sha(OLD) });
}, 30_000);

test('rechain sets prev of each added line against the base, and leaves lines without prev alone', () => {
  const base = `${OLD}\n`;
  const added = `{"v":3,"type":"verdict","id":"a","date":"2026-12-09","verdict":"met","note":"","prev":"${sha('elsewhere')}"}\n`;
  const out = rechain(base, added);
  const first = out.split('\n')[0];
  expect(JSON.parse(first).prev).toBe(sha(OLD));
  // Only `prev` differs: the rest is byte for byte what was added.
  expect(first.replace(/"prev":"[0-9a-f]+"/, '')).toBe(added.trim().replace(/"prev":"[0-9a-f]+"/, ''));
  expect(rechain(base, `${OLD}\n`)).toBe(`${OLD}\n`);
  // Nothing moved: a no-op.
  const chained = `{"v":3,"type":"verdict","id":"a","date":"2026-12-09","verdict":"met","note":"","prev":"${sha(OLD)}"}\n`;
  expect(rechain(base, chained)).toBe(chained);
  // Onto an empty ledger the first added line has no line before it.
  expect(rechain('', chained)).toContain('"prev":null');
});

test('archive and verdict decide as before when the chain is broken', async () => {
  // A ledger whose chain fails the check: the second line's prev is wrong.
  const broken = `${OLD}\n${JSON.stringify({ ...VERDICT, prev: sha('wrong') })}\n`;
  const root = project({ ...flow2Files('c1'), [LEDGER]: broken });
  makeVerified(root, 'c1');
  expect(runArchive({ cwd: root, change: 'c1', now: NOW, runner: passingRunner }).exitCode).toBe(0);
  const judged = await runVerdict({ cwd: root, change: 'a', verdict: 'partly', terminal: fakeTerminal(['1', '1']), now: NOW });
  expect(judged.exitCode).toBe(0);
  expect(readLedger(read(root, LEDGER)).map((e) => e.kind)).toEqual(['event', 'verdict', 'event', 'verdict']);
  // Earlier bytes untouched.
  expect(read(root, LEDGER).startsWith(broken)).toBe(true);
}, 30_000);
