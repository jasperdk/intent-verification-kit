// guard-gaps, rule M: a path a pull request adds that differs from a protected path only in
// upper and lower case or in Unicode form is a finding, with or without the label. The rule
// works on lists of paths, so these tests run on a disk that ignores case too. Its module is
// loaded inside each test: before the rule exists, the tests fail instead of not loading.
import { cpSync, mkdtempSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { guard } from '../../src/guard/guard.js';
import { project, write } from '../helpers/project.js';

type Doubles = (base: readonly string[], head: readonly string[], isProtected: (path: string) => boolean) => Array<{ path: string; of: string }>;
const rule = async (): Promise<Doubles> => ((await import('../../src/guard/doubles.js')) as { doubles: Doubles }).doubles;

/** The project folder, a zone `src/guard/**` and a harness's settings file. */
const isProtected = (path: string) => path === 'ivk' || path.startsWith('ivk/') || path.startsWith('src/guard/') || path === '.claude/settings.json';

const BASE = ['ivk/config.yaml', 'ivk/ledger.jsonl', 'ivk/intents/cap/intent.md', 'ivk/intents/cap/spec.md', 'src/guard/rules.ts', '.claude/settings.json', 'README.md'];

test('a name in other case beside each protected place', async () => {
  const doubles = await rule();
  const added = ['ivk/Ledger.jsonl', 'ivk/Intents/cap/intent.md', 'src/Guard/rules.ts', '.claude/Settings.json'];
  const found = doubles(BASE, [...BASE, ...added], isProtected);
  expect(found.map((d) => d.path).sort()).toEqual([...added].sort());
  expect(found.find((d) => d.path === 'ivk/Ledger.jsonl')?.of).toBe('ivk/ledger.jsonl');
  expect(found.find((d) => d.path === 'ivk/Intents/cap/intent.md')?.of).toBe('ivk/intents');
  expect(found.find((d) => d.path === 'src/Guard/rules.ts')?.of).toBe('src/guard');
  expect(found.find((d) => d.path === '.claude/Settings.json')?.of).toBe('.claude/settings.json');
});

test('the same accent in another Unicode form', async () => {
  const doubles = await rule();
  const composed = 'ivk/intents/café/intent.md'.normalize('NFC');
  const decomposed = 'ivk/intents/café/intent.md'.normalize('NFD');
  expect(composed).not.toBe(decomposed);
  const found = doubles([...BASE, composed], [...BASE, composed, decomposed], isProtected);
  expect(found).toEqual([{ path: decomposed, of: 'ivk/intents/café'.normalize('NFC') }]);
});

test('a zone without files is protected by its pattern', () => {
  // The zone src/guard/** holds no file on the base; the pull request adds src/Guard/a.ts.
  const base = project({ 'README.md': 'x\n' }, 'version: 1\ndefault_risk: standard\nforce_high:\n  - src/guard/**\n');
  const head = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-head-')));
  cpSync(base, head, { recursive: true });
  write(head, { 'src/Guard/a.ts': 'export {};\n' });
  for (const allowOwnerStep of [false, true]) {
    const r = guard({ base, head, allowOwnerStep });
    expect(r.violations.filter((f) => /^src\/Guard\/a\.ts: .*double/.test(f)), r.violations.join('\n')).toHaveLength(1);
    expect(r.violations.find((f) => f.startsWith('src/Guard/a.ts'))).toMatch(/src\/guard/);
  }
});

test('what is no double of a protected path', async () => {
  const doubles = await rule();
  // Two names in other case outside every protected place.
  expect(doubles(BASE, [...BASE, 'docs/Notes.md', 'docs/notes.md'], isProtected)).toEqual([]);
  // A new name beside a protected file.
  expect(doubles(BASE, [...BASE, 'ivk/intents/cap/notes.md'], isProtected)).toEqual([]);
  // A double that was there before, left as it is, and a file added to the rightly named folder beside it.
  const old = [...BASE, 'src/Guard/old.ts'];
  expect(doubles(old, old, isProtected)).toEqual([]);
  expect(doubles(old, [...old, 'src/guard/new.ts'], isProtected)).toEqual([]);
});
