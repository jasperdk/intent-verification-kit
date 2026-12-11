import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runLedger } from '../src/commands/ledger.js';
import { readLedger, summarise } from '../src/ledger.js';
import { verdictRates } from '../src/verdict-evidence.js';
import { cli } from './helpers/cli.js';
import { project } from './helpers/project.js';

const HEADING = "Verdicts per risk class, against IDD's thresholds (85% over 20, 95% over 50), which Intent Verification Kit does not adopt:";

const archive = (id: string, risk: string, extra: Record<string, unknown> = {}) =>
  JSON.stringify({
    v: 3,
    type: 'archive',
    id,
    date: '2026-12-01',
    risk,
    implementer: 'agent:claude',
    performers: {},
    outcomes: 1,
    criteria: 1,
    checks: 1,
    unchecked: 0,
    assumptions: 0,
    verify_runs: 1,
    failed_runs: 0,
    review: null,
    corrects: [],
    ...extra,
  });
const verdict = (id: string, v: string) => JSON.stringify({ v: 3, type: 'verdict', id, date: '2026-12-09', verdict: v, note: '' });
const lines = (ls: string[]) => `${ls.join('\n')}\n`;

/** A class of `n` archived changes with verdicts: `met` met, the rest `partly`, plus `unknown` without a verdict. */
function klass(risk: string, n: number, met: number, unknown = 0): string[] {
  const out: string[] = [];
  for (let i = 0; i < n; i++) out.push(archive(`${risk}-${i}`, risk), verdict(`${risk}-${i}`, i < met ? 'met' : 'partly'));
  for (let i = 0; i < unknown; i++) out.push(archive(`${risk}-u${i}`, risk));
  return out;
}

const ledger = (ls: string[], json = false) => runLedger({ cwd: project({ 'openintend/ledger.jsonl': lines(ls) }), json });
const classLines = (ls: string[]) => {
  const out = ledger(ls).stdout.split('\n');
  return out.slice(out.indexOf(HEADING) + 1);
};
const lineOf = (ls: string[], risk: string) => classLines(ls).find((l) => l.startsWith(`${risk}: `)) ?? '';

test('figures per risk class', () => {
  const ls = [
    archive('h1', 'high'),
    archive('s1', 'standard'),
    archive('l1', 'low'),
    archive('s2', 'standard', { corrects: ['s1'] }),
    verdict('s1', 'missed'),
    verdict('s1', 'met'),
    verdict('s2', 'partly'),
    verdict('h1', 'met'),
  ];
  expect(classLines(ls)).toEqual([
    "low: archived 1, verdicts 0, met 0 of 0, corrected 0 of 1, unknown 1; IDD's thresholds: fewer than 20 verdicts, met and not corrected 0 of 0",
    "standard: archived 2, verdicts 2, met 1 of 2, corrected 1 of 2, unknown 0; IDD's thresholds: fewer than 20 verdicts, met and not corrected 0 of 2",
    "high: archived 1, verdicts 1, met 1 of 1, corrected 0 of 1, unknown 0; IDD's thresholds: fewer than 20 verdicts, met and not corrected 1 of 1",
  ]);
});

test('empty ledger has no classes', () => {
  expect(ledger([]).stdout).toBe('No archived changes.');
  expect(JSON.parse(ledger([], true).stdout).verdictRates).toEqual([]);
});

test('unknown is left out of the share met', () => {
  const ls = [
    ...klass('standard', 5, 5),
    archive('p', 'standard'),
    verdict('p', 'partly'),
    archive('m', 'standard'),
    verdict('m', 'missed'),
    archive('u1', 'standard'),
    archive('u2', 'standard'),
    archive('u3', 'standard'),
    archive('fix', 'low', { corrects: ['u1'] }),
  ];
  const line = lineOf(ls, 'standard');
  expect(line).toContain('met 5 of 7 (71%)');
  expect(line).toContain('corrected 1 of 10 (10%)');
  expect(line).toContain('unknown 3;');
  const [figures] = verdictRates(summarise(readLedger(lines(ls))).rows).filter((c) => c.risk === 'standard');
  expect(figures.met).toEqual({ count: 5, of: 7, percent: 71 });
});

test('corrected change keeps its verdict', () => {
  const ls = [archive('a', 'standard'), verdict('a', 'met'), archive('b', 'low', { corrects: ['a'] })];
  const [figures] = verdictRates(summarise(readLedger(lines(ls))).rows).filter((c) => c.risk === 'standard');
  expect(figures.met.count).toBe(1);
  expect(figures.corrected.count).toBe(1);
  expect(figures.standing.met).toBe(0);
});

test('minimum of five verdicts', () => {
  const ls = [...klass('standard', 5, 4), ...klass('high', 4, 4, 2)];
  expect(lineOf(ls, 'standard')).toContain('met 4 of 5 (80%)');
  expect(lineOf(ls, 'standard')).toContain('corrected 0 of 5 (0%)');
  const high = lineOf(ls, 'high');
  expect(high).toContain('met 4 of 4,');
  expect(high).not.toMatch(/\(\d+%\)/);
  const json = JSON.parse(ledger(ls, true).stdout).verdictRates;
  expect(json.find((c: { risk: string }) => c.risk === 'high').met.percent).toBeNull();
  expect(json.find((c: { risk: string }) => c.risk === 'high').corrected.percent).toBeNull();
});

test('rounded down', () => {
  expect(lineOf(klass('standard', 13, 11), 'standard')).toContain('met 11 of 13 (84%)');
});

const standing = (ls: string[], risk: string) => lineOf(ls, risk).split("IDD's thresholds: ")[1];

test('standing at 20 verdicts', () => {
  expect(standing(klass('low', 19, 19), 'low')).toBe('fewer than 20 verdicts, met and not corrected 19 of 19');
  expect(standing(klass('high', 20, 17), 'high')).toBe('at or above 85% over 20 or more, met and not corrected 17 of 20');
});

test('standing below 85%', () => {
  expect(standing(klass('standard', 20, 16), 'standard')).toBe('below 85%, met and not corrected 16 of 20');
});

test('standing at 50 verdicts', () => {
  expect(standing(klass('low', 49, 49), 'low')).toMatch(/^at or above 85% over 20 or more,/);
  expect(standing(klass('standard', 50, 48), 'standard')).toMatch(/^at or above 95% over 50 or more,/);
  expect(standing(klass('high', 60, 57), 'high')).toMatch(/^at or above 95% over 50 or more,/);
  expect(standing(klass('x', 50, 47), 'x')).toMatch(/^at or above 85% over 20 or more,/);
});

test('corrected met does not count toward the standing', () => {
  const ls = [...klass('standard', 20, 20)];
  for (let i = 0; i < 4; i++) ls.push(archive(`fix-${i}`, 'low', { corrects: [`standard-${i}`] }));
  const line = lineOf(ls, 'standard');
  expect(line).toContain('met 20 of 20 (100%)');
  expect(standing(ls, 'standard')).toBe('below 85%, met and not corrected 16 of 20');
});

test("named as IDD's thresholds", () => {
  const out = ledger([archive('a', 'standard')]).stdout.split('\n');
  expect(out).toContain(HEADING);
  expect(out.indexOf(HEADING)).toBeGreaterThan(out.indexOf('met 0, partly 0, missed 0, no verdict 1, corrected 0'));
});

test('json carries the figures', () => {
  const root = project({ 'openintend/ledger.jsonl': lines([...klass('standard', 6, 5, 1)]) });
  const r = cli(root, ['ledger', '--json']);
  expect(r.exitCode).toBe(0);
  expect(JSON.parse(r.stdout).verdictRates).toEqual([
    {
      risk: 'standard',
      archived: 7,
      verdicts: 6,
      unknown: 1,
      met: { count: 5, of: 6, percent: 83 },
      corrected: { count: 0, of: 7, percent: 0 },
      standing: { met: 5, of: 6, level: 'fewer-than-20' },
    },
  ]);
}, 30_000);

test('earlier lines are counted', () => {
  const v2 = JSON.stringify({ v: 2, id: 'old', date: '2026-11-01', risk: 'high', implementer: 'human', performers: {}, overall: 90 });
  const hand = JSON.stringify({ change: 'hand', date: '2026-10-01' });
  const r = ledger([v2, hand, archive('new', 'high'), verdict('old', 'met')]);
  expect(r.exitCode).toBe(0);
  expect(r.stderr).toBe('');
  const out = r.stdout.split('\n');
  const after = out.slice(out.indexOf(HEADING) + 1);
  expect(after.find((l) => l.startsWith('high: '))).toContain('archived 2, verdicts 1, met 1 of 1');
  expect(after.find((l) => l.startsWith('unknown: '))).toContain('archived 1, verdicts 0');
});

test('nobody is named', () => {
  const ls = [
    archive('a', 'standard', { implementer: 'agent:alpha', performers: { implement: 'agent:alpha' } }),
    archive('b', 'standard', { implementer: 'agent:beta' }),
    verdict('a', 'met'),
  ];
  for (const line of classLines(ls)) expect(line).not.toMatch(/alpha|beta/);
  const rates = JSON.parse(ledger(ls, true).stdout).verdictRates;
  expect(JSON.stringify(rates)).not.toMatch(/alpha|beta|implementer|performer/);
});

function snapshot(dir: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const name of readdirSync(dir, { recursive: true }) as string[]) {
    const path = join(dir, name);
    if (statSync(path).isFile()) out[name] = readFileSync(path, 'utf8');
  }
  return out;
}

test('report only', () => {
  const root = project({ 'openintend/ledger.jsonl': lines(klass('high', 50, 50)) });
  const before = snapshot(root);
  const r = cli(root, ['ledger']);
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toContain("high: archived 50, verdicts 50, met 50 of 50 (100%)");
  expect(r.stdout).toContain('at or above 95% over 50 or more');
  expect(snapshot(root)).toEqual(before);
}, 30_000);
