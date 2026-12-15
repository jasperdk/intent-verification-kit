import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { approveIntentAs } from '../helpers/cli.js';
import { project } from '../helpers/project.js';
import {
  afterMainArchive,
  archived,
  canonical,
  changeYaml,
  gate,
  gateJson,
  H,
  H_LINE1,
  INTENT,
  INTENT_FILE,
  intentWith,
  LINE1,
  LINE2,
  M,
  M2_LINE2,
  M_LINE2,
  outcomeO,
  withOrigin,
  write,
  writeH,
  onMain,
  git,
  commitAll,
} from './setup.js';

// Each test makes projects with git and a remote.
vi.setConfig({ testTimeout: 60_000 });

const read = (root: string, path: string) => readFileSync(join(root, path), 'utf8');
const readYaml = (root: string) => read(root, 'ivk/changes/h/change.yaml');

const closed = (root: string, reason = 'stale') => {
  const r = gate(root);
  expect(r.exitCode).toBe(1);
  expect(r.stdout).toContain(`h intent: closed (${reason}`);
};

test("a delta that takes over an archive's rewording keeps its approval", () => {
  const root = afterMainArchive();
  // As approved, the archive moved the outcome h names: closed, as before this change.
  closed(root, 'canonical changed');
  writeH(root, H_LINE1, M_LINE2);
  const r = gate(root);
  expect(r.stdout).toContain('h intent: open (approved by test:reviewer');
  expect(r.exitCode).toBe(0);
});

test("a complete intent that takes over an archive's rewording keeps its approval", () => {
  const own = (line2: string) => intentWith(outcomeO(H_LINE1, line2));
  const k = { 'ivk/changes/k/change.yaml': changeYaml('k'), 'ivk/changes/k/intents/cap/intent.md': own(LINE2) };
  const root = afterMainArchive({ files: k, approve: ['k'] });
  expect(gate(root, 'k').exitCode).toBe(1);
  write(root, { 'ivk/changes/k/intents/cap/intent.md': own(M_LINE2) });
  const r = gate(root, 'k');
  expect(r.stdout).toContain('k intent: open (approved by test:reviewer');
  expect(r.exitCode).toBe(0);
});

test('the edits of two archives in a row are carried', () => {
  const root = afterMainArchive({ twice: true });
  writeH(root, H_LINE1, M_LINE2);
  // Only the first archive's edit: the second one is missing.
  closed(root);
  writeH(root, H_LINE1, M2_LINE2);
  const r = gate(root);
  expect(r.exitCode).toBe(0);
  const carried = gateJson(root).carried as Array<{ from: string }>;
  expect(new Set(carried.map((c) => c.from))).toEqual(new Set(['m', 'm2']));
});

test("a word of the change's own beside a carried edit closes the gate", () => {
  const root = afterMainArchive();
  writeH(root, 'Something is true and fair and good.', M_LINE2);
  closed(root);
  writeH(root, H_LINE1, 'It holds on each day of the year, always.');
  closed(root);
});

test('a changed fact of change.yaml closes the gate beside a carried edit', () => {
  const root = afterMainArchive();
  writeH(root, H_LINE1, M_LINE2);
  expect(gate(root).exitCode).toBe(0);
  const yaml = readYaml(root);
  expect(yaml).toMatch(/^risk: "?high"?$/m);
  write(root, { 'ivk/changes/h/change.yaml': yaml.replace(/^risk: "?high"?$/m, 'risk: standard') });
  closed(root);
});

test('an edit carried in other whitespace or only in part closes the gate', () => {
  const root = afterMainArchive();
  writeH(root, H_LINE1, 'It holds on each  day of the year.');
  closed(root);
  writeH(root, H_LINE1, 'It holds on each day\nof the year.');
  closed(root);
  writeH(root, H_LINE1, 'It holds on each day of the week.');
  closed(root);
  writeH(root, H_LINE1, 'It holds on every day of the year.');
  closed(root);
});

test('an edit that no archive made is not carried, whatever the change says', () => {
  // No archive: h takes over m's words on its own, and its change.yaml says they are carried.
  const root = project({ ...canonical, ...H, ...M });
  approveIntentAs(root, 'h');
  withOrigin(root);
  writeH(root, H_LINE1, M_LINE2);
  const yaml = 'ivk/changes/h/change.yaml';
  write(root, { [yaml]: `${readYaml(root)}carried:\n  - from: m\n    capability: cap\n` });
  closed(root);
  expect(gateJson(root).carried).toBeUndefined();
  // What opens it is the archive on the default branch, not what the change says.
  onMain(root, () => archived(root, 'm'));
  git(root, 'merge', '-q', '--no-edit', 'origin/main');
  expect(gate(root).exitCode).toBe(0);
});

test('an archive that is not on the default branch is not counted', () => {
  // m is archived in the branch itself: the same edit, but not through the default branch.
  const root = project({ ...canonical, ...H, ...M });
  approveIntentAs(root, 'h');
  withOrigin(root);
  archived(root, 'm');
  expect(read(root, INTENT_FILE)).not.toBe(INTENT);
  writeH(root, H_LINE1, M_LINE2);
  closed(root);
  // Untouched by h, the first line is what both say.
  expect(read(root, INTENT_FILE)).toContain(LINE1);
  // Once the same archive is on the default branch, the edit counts.
  commitAll(root, 'archive m');
  git(root, 'push', '-q', 'origin', 'work:main');
  git(root, 'fetch', '-q', 'origin');
  expect(gate(root).exitCode).toBe(0);
});

