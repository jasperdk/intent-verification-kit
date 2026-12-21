import { cpSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runArchive } from '../../src/commands/archive.js';
import { guard } from '../../src/guard/guard.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, INTENT_OK, project, write } from '../helpers/project.js';
import { makeVerified, passingRunner } from '../helpers/workflow.js';

const ID = 'demo';
const DIR = `ivk/changes/${ID}`;
const CONFIG = 'ivk/config.yaml';
const HIGH_INTENT = `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;

const config = (forceHigh: string) => `version: 1\ndefault_risk: standard\n${forceHigh}`;
const list = (...patterns: string[]) => `force_high:\n${patterns.map((p) => `  - "${p}"\n`).join('')}`;
const ZONES = list('src/guard/**', 'docs/x.md');

/** A project with zones and some source files. */
function zoned(files: Record<string, string> = {}, forceHigh = ZONES): string {
  return project(
    { 'src/guard/a.ts': 'a\n', 'src/guard/b.ts': 'b\n', 'src/other.ts': 'o\n', 'docs/x.md': 'x\n', ...files },
    config(forceHigh),
  );
}

/** The base of a pull request: a copy of the project as it is now. */
function baseOf(head: string): string {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-base-')));
  cpSync(head, base, { recursive: true });
  return base;
}

const run = (base: string, head: string) => guard({ base, head }).violations;

function append(root: string, path: string, text: string): void {
  const file = join(root, path);
  writeFileSync(file, `${readFileSync(file, 'utf8')}${text}`);
}

/** A pull request that edits one zone file. */
const touchZone = (head: string) => append(head, 'src/guard/a.ts', 'edited\n');

test('zone path without a covering change: one finding per file, naming the path, the zone and the fix', () => {
  const head = zoned();
  const base = baseOf(head);
  touchZone(head);
  rmSync(join(head, 'src/guard/b.ts'));
  write(head, { 'src/guard/c.ts': 'c\n', 'docs/x.md': 'changed\n' });
  const violations = run(base, head);
  expect(violations).toHaveLength(4);
  for (const [path, zone] of [
    ['src/guard/a.ts', 'src/guard/**'],
    ['src/guard/b.ts', 'src/guard/**'],
    ['src/guard/c.ts', 'src/guard/**'],
    ['docs/x.md', 'docs/x.md'],
  ]) {
    const line = violations.find((v) => v.startsWith(`${path}: `));
    expect(line, path).toBeDefined();
    expect(line).toContain(`in the zone "${zone}" (force_high in ${CONFIG})`);
    expect(line).toContain('no change at high risk with an approved intent covers this pull request');
    expect(line).toContain('"risk: high"');
    expect(line).toContain('the owner approves');
  }
});

test('covering change passes: an open flow 2 change at high risk with an approved intent that the pull request works on', () => {
  const head = zoned(flow2Files(ID, { risk: 'high', intent: HIGH_INTENT }));
  approveIntentAs(head, ID);
  const base = baseOf(head);
  touchZone(head);
  append(head, `${DIR}/specs/cap/spec.md`, '\n');
  expect(run(base, head)).toEqual([]);
});

test('covering change passes: a flow 2 change at high risk that the pull request archives', () => {
  const head = zoned(flow2Files(ID, { risk: 'high', intent: HIGH_INTENT }));
  makeVerified(head, ID);
  const base = baseOf(head);
  touchZone(head);
  const archived = runArchive({ cwd: head, change: ID, runner: passingRunner });
  expect(archived.exitCode, archived.stderr).toBe(0);
  expect(run(base, head)).toEqual([]);
});

test.each([
  ['a flow 2 change at standard risk', () => {
    const head = zoned(flow2Files(ID, { risk: 'standard' }));
    approveIntentAs(head, ID);
    return head;
  }, true],
  ['a flow 2 change at high risk whose intent is not approved', () => zoned(flow2Files(ID, { risk: 'high', intent: HIGH_INTENT })), true],
  ['a change at high risk without flow: 2', () => {
    const head = zoned(flow2Files(ID, { risk: 'high', intent: HIGH_INTENT }));
    approveIntentAs(head, ID);
    const yaml = join(head, `ivk/changes/${ID}/change.yaml`);
    writeFileSync(yaml, readFileSync(yaml, 'utf8').replace('flow: 2\n', ''));
    return head;
  }, true],
  ['an approved flow 2 change at high risk that the pull request does not touch', () => {
    const head = zoned(flow2Files(ID, { risk: 'high', intent: HIGH_INTENT }));
    approveIntentAs(head, ID);
    return head;
  }, false],
])('%s does not cover a zone path', (_name, setup, touchChange) => {
  const head = setup();
  const base = baseOf(head);
  touchZone(head);
  if (touchChange) write(head, { [`${DIR}/progress.md`]: '- 1. done\n' });
  const violations = run(base, head);
  expect(violations).toHaveLength(1);
  expect(violations[0]).toContain('src/guard/a.ts: in the zone "src/guard/**"');
});

test('removed zone still counts for the pull request that removes it', () => {
  const head = zoned();
  const base = baseOf(head);
  write(head, { [CONFIG]: config(list('docs/x.md')) });
  touchZone(head);
  const text = run(base, head).join('\n');
  expect(text).toContain('src/guard/a.ts: in the zone "src/guard/**"');
  expect(text).toContain(`${CONFIG}: the zone "src/guard/**" was removed or narrowed`);
});

test('a zone added by the pull request applies to it at once', () => {
  const head = zoned();
  const base = baseOf(head);
  write(head, { [CONFIG]: config(`${ZONES}  - "src/other.ts"\n`) });
  append(head, 'src/other.ts', 'edited\n');
  expect(run(base, head)).toEqual([
    expect.stringContaining('src/other.ts: in the zone "src/other.ts"'),
  ]);
});

test.each([
  ['removing a zone', list('src/**'), 'docs/x.md'],
  ['narrowing src/** to src/a/**', list('src/a/**', 'docs/x.md'), 'src/**'],
  ['narrowing src/** to src/*', list('src/*', 'docs/x.md'), 'src/**'],
  ['removing force_high', '', 'src/**'],
  ['emptying force_high', 'force_high: []\n', 'docs/x.md'],
  ['making force_high a string', 'force_high: "src/**"\n', 'src/**'],
])('shrinking: %s is a finding naming the zone and the owner label', (_name, headZones, zone) => {
  const head = project({}, config(list('src/**', 'docs/x.md')));
  const base = baseOf(head);
  write(head, { [CONFIG]: config(headZones) });
  const violations = run(base, head);
  const line = violations.find((v) => v.includes(`the zone "${zone}"`));
  // The finding, then its fix hint.
  expect(line, violations.join('\n')).toContain(
    `${CONFIG}: the zone "${zone}" was removed or narrowed. Zones under force_high are shrunk only by the owner, with the label "owner-step". Next (`,
  );
});

test.each([
  ['adding a zone', list('src/a/**', 'docs/x.md', 'adapters/**')],
  ['widening src/a/** to src/**', list('src/**', 'docs/x.md')],
  ['widening a file to its folder', list('src/a/**', 'docs')],
  ['reordering the list', list('docs/x.md', 'src/a/**')],
])('growing: %s is not a finding', (_name, headZones) => {
  const head = project({}, config(list('src/a/**', 'docs/x.md')));
  const base = baseOf(head);
  write(head, { [CONFIG]: config(headZones) });
  expect(run(base, head)).toEqual([]);
});

test('only the owner label turns zone findings into notices', () => {
  const head = zoned(flow2Files(ID, { risk: 'high', intent: HIGH_INTENT }));
  const base = baseOf(head);
  touchZone(head);
  // Things an agent can write or set: none of them waives a finding.
  write(head, {
    [CONFIG]: config(`${list('src/guard/*.ts', 'docs/x.md')}risk: high\nforce_high_waive: true\nzones: off\n`),
    [`${DIR}/progress.md`]: '- 1. done\n',
  });
  process.env.OPENINTEND_ALLOW_ZONES = '1';
  process.env.GUARD_ALLOW_ZONES = '1';
  try {
    const plain = guard({ base, head });
    expect(plain.violations.join('\n')).toContain('src/guard/a.ts: in the zone');
    expect(plain.violations.join('\n')).toContain('the zone "src/guard/**" was removed or narrowed');
    expect(plain.notices).toEqual([]);
    const owner = guard({ base, head, allowOwnerStep: true });
    expect(owner.violations).toEqual([]);
    expect(owner.notices).toEqual(plain.violations);
  } finally {
    delete process.env.OPENINTEND_ALLOW_ZONES;
    delete process.env.GUARD_ALLOW_ZONES;
  }
});

test.each([
  ['no key', ''],
  ['an empty value', 'force_high:\n'],
  ['an empty list', 'force_high: []\n'],
])('no zones (%s): the guard reports nothing for source changes', (_name, forceHigh) => {
  const head = zoned({}, forceHigh);
  const base = baseOf(head);
  touchZone(head);
  append(head, 'src/other.ts', 'edited\n');
  rmSync(join(head, 'docs/x.md'));
  expect(run(base, head)).toEqual([]);
});

test('outside the zones nothing is reported', () => {
  const head = zoned();
  const base = baseOf(head);
  append(head, 'src/other.ts', 'edited\n');
  write(head, { 'README.md': '# readme\n', 'src/guardian.ts': 'g\n' });
  expect(run(base, head)).toEqual([]);
});

test('archived before the zones: a change archived with files now in a zone is never reported', () => {
  const head = project(
    {
      'src/guard/a.ts': 'a\n',
      'ivk/changes/archive/2026-01-01-old/change.yaml': 'id: old\nflow: 2\nrisk: standard\n',
      'ivk/changes/archive/2026-01-01-old/intents/cap/intent.md': INTENT_OK,
    },
    config(''),
  );
  const base = baseOf(head);
  write(head, { [CONFIG]: config(list('src/guard/**', 'ivk/changes/archive/**')) });
  expect(run(base, head)).toEqual([]);
});

test('the same diff always gives the same findings', () => {
  const head = zoned();
  const base = baseOf(head);
  touchZone(head);
  write(head, { 'src/guard/c.ts': 'c\n' });
  expect(run(base, head)).toEqual(run(base, head));
});

/** A base with a single-file zone, a folder zone and a zone that matches nothing, and a covering change at high risk. */
function emptiable(): { base: string; head: string } {
  const head = zoned(flow2Files(ID, { risk: 'high', intent: HIGH_INTENT }), list('src/guard/**', 'docs/x.md', 'src/gates/**'));
  approveIntentAs(head, ID);
  const base = baseOf(head);
  // The pull request works on the covering change.
  append(head, `${DIR}/specs/cap/spec.md`, '\n');
  return { base, head };
}

const emptied = (zone: string) => `${CONFIG}: the zone "${zone}" matched files on the base and matches none on the head`;

test('emptying a zone: removing its single file or moving every file of its folder is a finding', () => {
  // One pull request removes the single zoned file.
  const removed = emptiable();
  rmSync(join(removed.head, 'docs/x.md'));
  const first = guard({ base: removed.base, head: removed.head });
  expect(first.violations).toHaveLength(1);
  expect(first.violations[0]).toContain(emptied('docs/x.md'));
  expect(first.violations[0]).toContain('owner-step');
  // Another moves every file of the folder zone elsewhere.
  const moved = emptiable();
  for (const name of ['a.ts', 'b.ts']) {
    write(moved.head, { [`src/moved/${name}`]: readFileSync(join(moved.head, `src/guard/${name}`), 'utf8') });
    rmSync(join(moved.head, `src/guard/${name}`));
  }
  const second = guard({ base: moved.base, head: moved.head });
  expect(second.violations).toHaveLength(1);
  expect(second.violations[0]).toContain(emptied('src/guard/**'));
  expect(second.violations[0]).toContain('owner-step');
  // The zone that matched no file on the base is no finding in either.
  for (const result of [first, second]) {
    expect([...result.violations, ...result.notices].join('\n')).not.toContain('src/gates/**');
  }
  // A zone only partly emptied is no finding.
  const partly = emptiable();
  rmSync(join(partly.head, 'src/guard/a.ts'));
  expect(guard({ base: partly.base, head: partly.head }).violations).toEqual([]);
});

test('an emptied zone with the owner label is a notice, and the guard passes', () => {
  const { base, head } = emptiable();
  rmSync(join(head, 'docs/x.md'));
  const owner = guard({ base, head, allowOwnerStep: true });
  expect(owner.violations).toEqual([]);
  expect(owner.notices).toEqual([expect.stringContaining(emptied('docs/x.md'))]);
});
