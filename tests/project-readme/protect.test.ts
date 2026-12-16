// project-readme (#497): nobody edits the project README by hand; the hook refuses it and the guard fails it.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { guard } from '../../src/guard/guard.js';
import { checkWrite } from '../../src/hooks/rules.js';
import { flow2Files, project, write } from '../helpers/project.js';
import { makeVerified } from '../helpers/workflow.js';
import { README, archive, copy, fullFiles, inFormat, read, writeCurrent } from './fixture.js';

vi.setConfig({ testTimeout: 60_000 });

const readmeFindings = (base: string, head: string, allowOwnerStep = false) =>
  guard({ base, head, allowOwnerStep }).violations.filter((v) => v.startsWith(`${README}:`));

test('the hook refuses an edit of the project README', async () => {
  const root = project(fullFiles());
  await writeCurrent(root);
  for (const path of [README, 'ivk/readme.md', join(root, README)]) {
    expect(checkWrite(root, path, 'x'), path).toMatch(/Rule 4/);
  }
  expect(checkWrite(root, README, 'x')).toContain('ivk init');
});

test('the guard fails a pull request that edits the README by hand', async () => {
  const base = project(fullFiles());
  await writeCurrent(base);
  const edits: Array<[string, (head: string) => void]> = [
    ['a line added', (head) => writeFileSync(join(head, README), `${read(head, README)}- **Anything goes**\n`)],
    ['removed', (head) => writeFileSync(join(head, README), '')],
    ['a README written for another project', (head) => writeFileSync(join(head, README), inFormat(1))],
  ];
  for (const [what, edit] of edits) {
    const head = copy(base);
    edit(head);
    const found = readmeFindings(base, head);
    expect(found.length, what).toBe(1);
    expect(found[0], what).toContain("not what the base branch's ivk writes from this pull request's canonical files");
    // The owner's label does not waive it: no owner step writes the README.
    expect(readmeFindings(base, head, true).length, `${what}, with the label`).toBe(1);
  }
});

test('a finding the label waives does not turn off the README finding', async () => {
  // readme-hardening (#524): a zone finding on a canonical path is waived by the label; the README finding is not.
  const base = project(
    { ...fullFiles(), ...flow2Files('c1', { capability: 'wishlist' }) },
    'version: 1\ndefault_risk: standard\nforce_high:\n  - "ivk/intents/**"\n',
  );
  makeVerified(base, 'c1');
  await writeCurrent(base);
  const head = copy(base);
  archive(head);
  writeFileSync(join(head, README), `${read(head, README)}- **Anything goes**\n`);
  const result = guard({ base, head, allowOwnerStep: true });
  expect(result.notices.some((n) => n.startsWith('ivk/intents/') && n.includes('force_high'))).toBe(true);
  const found = result.violations.filter((v) => v.startsWith(`${README}:`));
  expect(found.length).toBe(1);
  expect(found[0]).toContain("not what the base branch's ivk writes from this pull request's canonical files");
});

test('the guard accepts a README the archive wrote, and one left unchanged', async () => {
  const base = project({ ...fullFiles(), ...flow2Files('c1', { capability: 'wishlist' }) });
  makeVerified(base, 'c1');
  await writeCurrent(base);
  const archived = copy(base);
  archive(archived);
  expect(guard({ base, head: archived }).violations).toEqual([]);
  // A README that is stale on the base and left as it is passes: only a change to it is judged.
  write(base, { [README]: inFormat(1, 'stale\n') });
  const head = copy(base);
  expect(readmeFindings(base, head)).toEqual([]);
});

test("the guard fails a README the base branch's tool does not write and says to rewrite it after the change is merged", async () => {
  const base = project(fullFiles());
  await writeCurrent(base);
  const head = copy(base);
  // What a newer tool, of this pull request, would write: the base cannot reproduce it.
  writeFileSync(join(head, README), inFormat(2, `${read(base, README).split('\n').slice(1).join('\n')}- new part\n`));
  const found = readmeFindings(base, head);
  expect(found.length).toBe(1);
  expect(found[0]).toContain(
    'After a change to the README format or an upgrade of ivk, rewrite it with ivk init in a pull request after that change is merged.',
  );
});
