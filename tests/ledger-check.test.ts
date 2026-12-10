import { createHash } from 'node:crypto';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runArchive } from '../src/commands/archive.js';
import { runLedger } from '../src/commands/ledger.js';
import { readLedger, summarise } from '../src/ledger.js';
import { REPO } from './helpers/build.js';
import { cli } from './helpers/cli.js';
import { flow2Files, project, snapshot } from './helpers/project.js';
import { makeVerified, passingRunner } from './helpers/workflow.js';

const LEDGER = 'openintend/ledger.jsonl';
const NOW = new Date('2026-12-02T09:00:00Z');
const sha = (text: string) => createHash('sha256').update(text).digest('hex');

const archiveLine = (id: string, extra: Record<string, unknown> = {}) =>
  JSON.stringify({
    v: 3, type: 'archive', id, date: '2026-12-01', risk: 'standard', implementer: 'agent:claude', performers: {},
    outcomes: 1, criteria: 1, checks: 2, unchecked: 0, assumptions: 0, verify_runs: 1, failed_runs: 0, review: null,
    corrects: [], ...extra,
  });
/** Lines chained as `appendLine` would chain them, from the first line given on. */
function chain(...lines: Array<Record<string, unknown> | string>): string {
  const out: string[] = [];
  for (const line of lines) {
    if (typeof line === 'string') {
      out.push(line);
      continue;
    }
    out.push(JSON.stringify({ ...line, prev: out.length === 0 ? null : sha(out.at(-1)!) }));
  }
  return `${out.join('\n')}\n`;
}
const parsed = (line: string) => JSON.parse(line) as Record<string, unknown>;
const check = (root: string, json = false) => runLedger({ cwd: root, check: true, json });

test('a ledger written before the chain: lines reported as not chained, exit 0', () => {
  const root = project({ [LEDGER]: `${archiveLine('a')}\n${archiveLine('b')}\n` });
  const r = check(root);
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toContain('2 line(s); no line carries a chain yet');
  expect(r.stdout).toContain('lines 1-2 written before the chain: not chained, no content hashes');
  const j = JSON.parse(check(root, true).stdout);
  expect(j).toEqual({ ok: true, lines: 2, chainStart: null, unchained: [1, 2], capabilities: [], problems: [] });
});

test('an empty or missing ledger: nothing to report', () => {
  expect(check(project({})).exitCode).toBe(0);
  expect(check(project({ [LEDGER]: '' })).exitCode).toBe(0);
});

test('an intact chain after earlier lines and matching canonical files: exit 0', () => {
  const content = { cap: { intent: sha('I\n'), spec: sha('S\n') } };
  const root = project({
    [LEDGER]: chain(archiveLine('a'), parsed(archiveLine('b', { content })), { v: 3, type: 'verdict', id: 'b', date: '2026-12-09', verdict: 'met', note: '' }),
    'openintend/intents/cap/intent.md': 'I\n',
    'openintend/intents/cap/spec.md': 'S\n',
  });
  const before = snapshot(root);
  const r = check(root);
  expect(r.exitCode).toBe(0);
  expect(r.stdout).toContain('3 line(s); chained from line 2');
  expect(r.stdout).toContain('lines 1-1 written before the chain');
  expect(r.stdout).toContain('1 capability(ies) checked');
  // The check only reads.
  expect(snapshot(root)).toEqual(before);
});

test('an edited earlier line breaks the chain at the line after it, with its number', () => {
  const text = chain(archiveLine('a'), parsed(archiveLine('b')), parsed(archiveLine('c')), parsed(archiveLine('d')));
  const lines = text.trimEnd().split('\n');
  lines[1] = lines[1].replace('"checks":2', '"checks":3');
  const root = project({ [LEDGER]: `${lines.join('\n')}\n` });
  const r = check(root);
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toContain('line 3: prev does not match the hash of line 2');
  expect(r.stdout).not.toContain('line 4:');
  const j = JSON.parse(check(root, true).stdout);
  expect(j.ok).toBe(false);
  expect(j.problems).toEqual([{ line: 3, kind: 'chain', message: 'prev does not match the hash of line 2' }]);
});

test('a removed line and a null prev that is not first are found', () => {
  const lines = chain(archiveLine('a'), parsed(archiveLine('b')), parsed(archiveLine('c'))).trimEnd().split('\n');
  const removed = project({ [LEDGER]: `${lines[0]}\n${lines[2]}\n` });
  expect(check(removed).stdout).toContain('line 2: prev does not match the hash of line 1');
  const nulled = project({ [LEDGER]: `${lines[0]}\n${JSON.stringify({ ...parsed(archiveLine('b')), prev: null })}\n` });
  expect(check(nulled).stdout).toContain('line 2: prev is null but line 1 comes before it');
});

test('a line without prev after the chain started is reported', () => {
  const text = `${chain(parsed(archiveLine('a')), parsed(archiveLine('b')))}${archiveLine('c')}\n`;
  const r = check(project({ [LEDGER]: text }));
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toContain('line 3: no prev, after the chain started at line 1');
});

test('a canonical file that differs from what the latest line published is reported', () => {
  const first = { cap: { intent: sha('old\n'), spec: sha('old\n') } };
  const latest = { cap: { intent: sha('I\n'), spec: sha('S\n') } };
  const files = (spec: string) => ({
    [LEDGER]: chain(parsed(archiveLine('a', { content: first })), parsed(archiveLine('b', { content: latest }))),
    'openintend/intents/cap/intent.md': 'I\n',
    'openintend/intents/cap/spec.md': spec,
  });
  expect(check(project(files('S\n'))).exitCode).toBe(0);
  const edited = project(files('S, edited\n'));
  const r = check(edited);
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toContain('line 2: openintend/intents/cap/spec.md differs from what line 2 published for cap');
  expect(JSON.parse(check(edited, true).stdout).problems).toEqual([
    { line: 2, kind: 'content', capability: 'cap', file: 'openintend/intents/cap/spec.md', message: 'openintend/intents/cap/spec.md differs from what line 2 published for cap' },
  ]);
  rmSync(join(edited, 'openintend/intents/cap/intent.md'));
  expect(check(edited).stdout).toContain('openintend/intents/cap/intent.md is missing; line 2 published it for cap');
});

test('a canonical intent recorded as null must not exist', () => {
  const content = { cap: { intent: null, spec: sha('S\n') } };
  const root = project({ [LEDGER]: chain(parsed(archiveLine('a', { content }))), 'openintend/intents/cap/spec.md': 'S\n' });
  expect(check(root).exitCode).toBe(0);
  writeFileSync(join(root, 'openintend/intents/cap/intent.md'), 'I\n');
  expect(check(root).stdout).toContain('openintend/intents/cap/intent.md exists; line 1 published none for cap');
});

test('a capability key outside openintend/intents is reported and not read', () => {
  const content = { '../../x': { intent: null, spec: sha('S\n') } };
  const r = check(project({ [LEDGER]: chain(parsed(archiveLine('a', { content }))) }));
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toContain('line 1: "../../x" is not a capability under openintend/intents');
});

test('after a real archive the check passes; an edit to the published spec fails it', () => {
  const root = project({ ...flow2Files('c1'), [LEDGER]: `${archiveLine('a')}\n` });
  makeVerified(root, 'c1');
  expect(runArchive({ cwd: root, change: 'c1', now: NOW, runner: passingRunner }).exitCode).toBe(0);
  expect(check(root).exitCode).toBe(0);
  const spec = join(root, 'openintend/intents/cap/spec.md');
  writeFileSync(spec, `${readFileSync(spec, 'utf8')}\nedited\n`);
  expect(check(root).exitCode).toBe(1);
});

test('through the binary: ledger --check exits 1 on a broken chain, 0 when intact', () => {
  const ok = project({ [LEDGER]: chain(parsed(archiveLine('a')), parsed(archiveLine('b'))) });
  expect(cli(ok, ['ledger', '--check']).exitCode).toBe(0);
  const lines = chain(parsed(archiveLine('a')), parsed(archiveLine('b'))).trimEnd().split('\n');
  const broken = project({ [LEDGER]: `${lines[0].replace('"a"', '"z"')}\n${lines[1]}\n` });
  const r = cli(broken, ['ledger', '--check', '--json']);
  expect(r.exitCode).toBe(1);
  expect(JSON.parse(r.stdout).problems[0]).toMatchObject({ line: 2, kind: 'chain' });
}, 30_000);

test('summarise: figures per risk class, with a rate only from five changes', () => {
  const ids = ['h1', 'h2', 'h3', 'h4', 'h5'];
  const text = [
    ...ids.map((id) => archiveLine(id, { risk: 'high' })),
    archiveLine('s1'),
    archiveLine('s2'),
    archiveLine('fix', { risk: 'high', corrects: ['h1'] }),
    archiveLine('fix2', { corrects: ['s1'] }),
    JSON.stringify({ v: 3, type: 'verdict', id: 'h2', date: '2026-12-09', verdict: 'missed', note: '' }),
    JSON.stringify({ v: 3, type: 'verdict', id: 's2', date: '2026-12-09', verdict: 'met', note: '' }),
  ].join('\n');
  const { classes } = summarise(readLedger(text));
  expect(classes).toEqual([
    { risk: 'standard', archived: 3, corrected: 1, rate: null, met: 1, partly: 0, missed: 0, none: 2 },
    { risk: 'high', archived: 6, corrected: 1, rate: 17, met: 0, partly: 0, missed: 1, none: 5 },
  ]);
});

test('ledger prints a line per risk class and names nobody', () => {
  const text = `${['h1', 'h2', 'h3', 'h4', 'h5'].map((id) => archiveLine(id, { risk: 'high', implementer: 'agent:zed' })).join('\n')}\n${archiveLine('l1', { risk: 'low', corrects: ['h1'] })}\n`;
  const r = runLedger({ cwd: project({ [LEDGER]: text }) });
  expect(r.exitCode).toBe(0);
  // The block by risk class; the verdict rates of verdict-evidence follow it.
  const out = r.stdout.split('\n');
  const tail = out.slice(out.indexOf('By risk class:'), out.indexOf('By risk class:') + 3);
  expect(tail).toEqual([
    'By risk class:',
    'low: archived 1, corrected 0 (too few for a rate), met 0, partly 0, missed 0, no verdict 1',
    'high: archived 5, corrected 1 (20%), met 0, partly 0, missed 0, no verdict 5',
  ]);
  expect(tail.join('\n')).not.toContain('agent:zed');
  const json = JSON.parse(runLedger({ cwd: project({ [LEDGER]: text }), json: true }).stdout);
  expect(json.classes.map((c: { risk: string }) => c.risk)).toEqual(['low', 'high']);
  expect(JSON.stringify(json.classes)).not.toContain('agent:');
});

const repoFile = (path: string) => readFileSync(join(REPO, path), 'utf8');

test('CI runs ledger --check on every pull request and on main', () => {
  const ci = repoFile('.github/workflows/ci.yml');
  expect(ci).toMatch(/pull_request:/);
  expect(ci).toMatch(/push:\s*\n\s*branches: \[main\]/);
  expect(ci).toContain('run: node bin/openintend.js ledger --check');
});

test('the README documents the new keys, the check, how to add it to CI and its limit', () => {
  const readme = repoFile('docs/commands/ledger.md') + repoFile('docs/file-formats.md');
  expect(readme).toContain('# `openintend ledger [--check] [--json]`');
  expect(readme).toMatch(/`content`/);
  expect(readme).toMatch(/`prev`/);
  expect(readme).toContain('run: npx openintend ledger --check');
  expect(readme).toMatch(/not tamper-proof/);
  expect(readme).toMatch(/something the editor cannot reach/);
  expect(readme).toMatch(/By risk class:/);
});

test('hashing uses node:crypto only; runtime dependencies stay commander and yaml', () => {
  const pkg = JSON.parse(repoFile('package.json')) as { dependencies: Record<string, string> };
  expect(Object.keys(pkg.dependencies).sort()).toEqual(['commander', 'yaml']);
  for (const file of ['src/ledger.ts', 'src/ledger-check.ts']) {
    const imports = [...repoFile(file).matchAll(/from '([^']+)'/g)].map((m) => m[1]);
    expect(imports.filter((i) => !i.startsWith('node:') && !i.startsWith('.'))).toEqual([]);
  }
});
