// guard-gaps, rule D extended: when a pull request archives a change, the loop record in the
// archive starts with every event the base holds for that change, unaltered.
import { cpSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { parse, stringify } from 'yaml';
import { runArchive } from '../../src/commands/archive.js';
import { runBlock } from '../../src/commands/block.js';
import { runLoop } from '../../src/commands/loop.js';
import { runVerify } from '../../src/commands/verify.js';
import { guard } from '../../src/guard/guard.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, project } from '../helpers/project.js';
import { makeVerified, passingRunner } from '../helpers/workflow.js';

vi.setConfig({ testTimeout: 60_000 });

function copy(root: string): string {
  const to = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-base-')));
  cpSync(root, to, { recursive: true });
  return to;
}

/** A change whose loop record holds rounds and a block, on the base; the head archives it. */
function looped(): { base: string; head: string; record: string } {
  const head = project(flow2Files('demo'));
  approveIntentAs(head, 'demo');
  runLoop({ cwd: head, change: 'demo' });
  runLoop({ cwd: head, change: 'demo' });
  expect(runBlock({ cwd: head, change: 'demo', reason: 'stuck' }).exitCode).toBe(0);
  expect(runBlock({ cwd: head, change: 'demo', lift: true }).exitCode).toBe(0);
  const base = copy(head);
  expect(runVerify({ cwd: head, change: 'demo', runner: passingRunner }).exitCode).toBe(0);
  expect(runArchive({ cwd: head, change: 'demo', runner: passingRunner }).exitCode).toBe(0);
  const folder = readdirSync(join(head, 'ivk/changes/archive')).find((f) => f.endsWith('-demo'))!;
  return { base, head, record: `ivk/changes/archive/${folder}/loop.yaml` };
}

function editRecord(root: string, record: string, edit: (events: Array<Record<string, unknown>>) => void): void {
  const data = parse(readFileSync(join(root, record), 'utf8')) as { events: Array<Record<string, unknown>> };
  edit(data.events);
  writeFileSync(join(root, record), stringify(data));
}

const aboutRecord = (r: ReturnType<typeof guard>, record: string) => r.violations.filter((f) => f.startsWith(`${record}:`));

test('an event that is gone or altered in the archive fails', () => {
  const edits: Array<[string, (root: string, record: string) => void]> = [
    ['an event taken out', (root, record) => editRecord(root, record, (events) => events.splice(1, 1))],
    ['an event altered', (root, record) => editRecord(root, record, (events) => (events[0].at = '1999-01-01T00:00:00.000Z'))],
    ['the record gone', (root, record) => rmSync(join(root, record))],
  ];
  for (const [what, edit] of edits) {
    const { base, head, record } = looped();
    expect(parse(readFileSync(join(base, 'ivk/changes/demo/loop.yaml'), 'utf8')).events.length, what).toBeGreaterThan(2);
    edit(head, record);
    for (const allowOwnerStep of [false, true]) {
      const r = guard({ base, head, allowOwnerStep });
      expect(aboutRecord(r, record), `${what}: ${r.violations.join('\n')}`).toHaveLength(1);
    }
  }
});

test('a record that grew, or never was, passes', () => {
  // Rounds added before the archive.
  const { base, head } = looped();
  expect(guard({ base, head }).violations).toEqual([]);

  const grown = project(flow2Files('demo'));
  approveIntentAs(grown, 'demo');
  runLoop({ cwd: grown, change: 'demo' });
  const start = copy(grown);
  runLoop({ cwd: grown, change: 'demo' });
  expect(runVerify({ cwd: grown, change: 'demo', runner: passingRunner }).exitCode).toBe(0);
  expect(runArchive({ cwd: grown, change: 'demo', runner: passingRunner }).exitCode).toBe(0);
  expect(guard({ base: start, head: grown }).violations).toEqual([]);

  // A change that never had a record.
  const never = project(flow2Files('demo'));
  makeVerified(never, 'demo');
  const before = copy(never);
  expect(runArchive({ cwd: never, change: 'demo', runner: passingRunner }).exitCode).toBe(0);
  expect(guard({ base: before, head: never }).violations).toEqual([]);
});
