// The change approved-archive (#408, #395): a protected file that is a link is compared by
// the content it leads to.
import { cpSync, mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { expect, test } from 'vitest';
import { guard } from '../../src/guard/guard.js';
import { project, write } from '../helpers/project.js';

const config = (more: string) => `version: 1\ndefault_risk: standard\n${more}`;
const ZONE = 'force_high:\n  - "tools/**"\n';

/** A project with `lib/real.sh`, and links given as path -> target. */
function linked(more: string, links: Record<string, string>): string {
  const root = project({ 'lib/real.sh': 'echo a\n' }, config(more));
  for (const [path, target] of Object.entries(links)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    symlinkSync(target, join(root, path));
  }
  return root;
}

function baseOf(head: string): string {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'openintend-base-')));
  cpSync(head, base, { recursive: true, verbatimSymlinks: true });
  return base;
}

const HOOK = { 'tools/hook.sh': '../lib/real.sh' };

test.each<[string, string, Record<string, string>, string]>([
  ['on.approved', 'on:\n  approved: sh tools/hook.sh\n', HOOK, 'tools/hook.sh: named by "sh tools/hook.sh" under on.approved'],
  ['on.accepted', 'on:\n  accepted: sh tools/hook.sh\n', HOOK, 'tools/hook.sh: named by "sh tools/hook.sh" under on.accepted'],
  ['publish.command', 'publish:\n  via: command\n  command: sh tools/hook.sh\n', HOOK, 'tools/hook.sh: named by publish.command'],
  ['a zone', ZONE, HOOK, 'tools/hook.sh: in the zone "tools/**"'],
  ['a link to a link', ZONE, { 'tools/hook.sh': '../lib/next.sh', 'lib/next.sh': 'real.sh' }, 'tools/hook.sh: in the zone "tools/**"'],
  ['a linked folder in a zone', ZONE, { 'tools/all': '../lib' }, 'tools/all: in the zone "tools/**"'],
  ['a zone whose folder is a link', ZONE, { tools: 'lib' }, 'tools/real.sh: in the zone "tools/**"'],
])('a link with its target edited is reported: %s', (_name, more, links, finding) => {
  const head = linked(more, links);
  const base = baseOf(head);
  write(head, { 'lib/real.sh': 'echo something else\n' });
  const without = guard({ base, head });
  expect(without.violations).toEqual([expect.stringContaining(finding)]);
  expect(without.ownerStep).toEqual(without.violations);
  expect(guard({ base, head, allowOwnerStep: true }).violations).toEqual([]);
});

test('a link that leads to what is not in the project is compared by where it points', () => {
  const outside = realpathSync(mkdtempSync(join(tmpdir(), 'openintend-outside-')));
  write(outside, { 'real.sh': 'echo a\n' });
  const head = linked(ZONE, {
    'tools/outside.sh': join(outside, 'real.sh'),
    'tools/nothing.sh': '../lib/none.sh',
    'tools/itself.sh': 'itself.sh',
    'tools/package.sh': '../node_modules/p/run.sh',
  });
  const base = baseOf(head);
  write(head, { 'node_modules/p/run.sh': 'echo installed here only\n' });
  expect(guard({ base, head }).violations).toEqual([]);
  // Sanity: pointing one of them elsewhere is still a finding.
  const other = linked(ZONE, { 'tools/outside.sh': '/elsewhere' });
  expect(guard({ base: linked(ZONE, { 'tools/outside.sh': '/nowhere' }), head: other }).violations).toHaveLength(1);
});

test('a link back into a folder it is in ends there, and an edit behind it is still seen', () => {
  const head = linked('force_high:\n  - "tools/**"\n  - "a/*/real.sh"\n', { 'tools/up': '..', 'a/again': '../a', 'a/lib': '../lib' });
  const base = baseOf(head);
  expect(guard({ base, head }).violations).toEqual([]);
  write(head, { 'lib/real.sh': 'echo something else\n' });
  const said = guard({ base, head }).violations.join('\n');
  expect(said).toContain('tools/up: in the zone');
  expect(said).toContain('a/lib/real.sh: in the zone');
});

// Rule C: the canonical files and the archive, where a link or a folder stands in for a file.
const INTENTS = 'openintend/intents';
const ARCHIVE = 'openintend/changes/archive';

test.each<[string, string, string]>([
  ['a canonical intent', `${INTENTS}/new/intent.md`, '../../../lib/real.sh'],
  ['a capability folder', `${INTENTS}/new`, '../../lib'],
  ['an archived change', `${ARCHIVE}/2026-01-01-made-up`, '../../../lib'],
])('without an archive, a link added as %s is changed outside an archive, and so is its target edited later', (_name, path, target) => {
  const head = linked('', {});
  const before = baseOf(head);
  mkdirSync(dirname(join(head, path)), { recursive: true });
  symlinkSync(target, join(head, path));
  const finding = [expect.stringContaining(`${path}: changed outside an archive`)];
  expect(guard({ base: before, head, allowOwnerStep: true }).violations).toEqual(finding);
  const after = baseOf(head);
  expect(guard({ base: after, head }).violations).toEqual([]);
  write(head, { 'lib/real.sh': 'echo something else\n' });
  expect(guard({ base: after, head, allowOwnerStep: true }).violations).toEqual(finding);
});

test('a folder where a file is expected is a finding, not a crash', () => {
  const head = project({ 'openintend/ledger.jsonl': '{"v":2,"id":"older"}\n' });
  const base = baseOf(head);
  rmSync(join(head, 'openintend/ledger.jsonl'));
  write(head, { 'openintend/ledger.jsonl/x': 'x\n' });
  expect(guard({ base, head, allowOwnerStep: true }).violations.join('\n')).toContain('openintend/ledger.jsonl: earlier lines were changed');
});
