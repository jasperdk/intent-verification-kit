// guard-line-facts: projects for rules K and N where `archive` would refuse a change on the
// base branch. The archive is made on a copy where the refusal does not hold, and its result
// is put on a copy of the base, so the guard sees what such a pull request holds.
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect } from 'vitest';
import { runArchive } from '../../src/commands/archive.js';
import { runVerify } from '../../src/commands/verify.js';
import { lineHash } from '../../src/ledger.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, INTENT_OK, project } from '../helpers/project.js';
import { commitAll, git, reportingRunner, sel } from '../archive-after-merge/fixture.js';
import { design, decision } from '../decisions/fixture.js';

export const LEDGER = 'ivk/ledger.jsonl';

/** A copy of a project folder. */
export function copy(root: string): string {
  const to = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-base-')));
  cpSync(root, to, { recursive: true });
  return to;
}

/** A spec of `capability` whose checks are test selections, so `archive --queue` takes it. */
export const selectedSpec = (capability: string) =>
  `# Spec: ${capability}\n## Criteria\n### Criterion: C\nServes: O\nIt SHALL work.\n` +
  `#### Scenario: S\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: \`${sel(`${capability} works`)}\`\n` +
  `## Constraint Checks\n### Constraint: A\n- CHECK: \`${sel(`${capability} holds`)}\`\n`;

/** An open change of `capability` with test selections as checks, optionally decisions and keys after `performers`. */
export function selectedChange(id: string, o: { capability: string; extra?: string; decisions?: string[]; risk?: string; intent?: string }): Record<string, string> {
  const files = flow2Files(id, { capability: o.capability, extra: o.extra, risk: o.risk, intent: o.intent ?? INTENT_OK, spec: selectedSpec(o.capability) });
  if (o.decisions !== undefined) files[`ivk/changes/${id}/design.md`] = design(...o.decisions).replace('# Design: c1', `# Design: ${id}`);
  return files;
}

/** A decision whose check is a test selection, so `archive --queue` takes it. */
export const selectedDecision = (name: string) => decision(name, { checks: [`\`${sel(`${name} holds`)}\``] });

/** Approve and verify a change whose checks are test selections. */
export function verified(root: string, id: string): void {
  approveIntentAs(root, id);
  const v = runVerify({ cwd: root, change: id, runner: reportingRunner() });
  expect(v.exitCode, v.stdout + v.stderr).toBe(0);
}

/** Archive a change, or queue it, failing the test when `archive` refuses. */
export function archiveOrQueue(root: string, id: string, queued: boolean): void {
  // The queue record names the commit it was made at: a queue needs git.
  if (queued && !existsSync(join(root, '.git'))) {
    git(root, 'init', '-q', '-b', 'main');
    commitAll(root, 'start');
  }
  const r = runArchive({ cwd: root, change: id, runner: reportingRunner(), ...(queued ? { queue: true } : {}) });
  expect(r.exitCode, r.stdout + r.stderr).toBe(0);
}

const ledgerLines = (root: string) =>
  existsSync(join(root, LEDGER)) ? readFileSync(join(root, LEDGER), 'utf8').split('\n').filter((l) => l.trim() !== '') : [];

/** The ledger of `root`: the lines of `base`, then `line` linked to the last of them. */
function appendTo(root: string, base: string, line: Record<string, unknown>): void {
  const before = ledgerLines(base);
  if ('prev' in line) line.prev = before.length === 0 ? null : lineHash(before.at(-1)!);
  writeFileSync(join(root, LEDGER), [...before, JSON.stringify(line)].map((l) => `${l}\n`).join(''));
}

/** Put the change folder of `id` from `from` into `to`, in place of the one there. */
function moveChange(from: string, to: string, id: string): void {
  rmSync(join(to, `ivk/changes/${id}`), { recursive: true, force: true });
  cpSync(join(from, `ivk/changes/${id}`), join(to, `ivk/changes/${id}`), { recursive: true });
}

/**
 * A change `fix` that corrects `ghost`, a change never archived on the base. It is archived
 * (or queued) on a copy where `ghost` was archived first; the head is the base with what
 * that archive wrote for `fix` and its line, linked to the base's last line.
 */
export function correctsNothing(queued: boolean, o: { decisions?: boolean } = {}): { base: string; head: string } {
  const base = project(
    selectedChange('fix', { capability: 'c-fix', extra: 'corrects: [ghost]\n', ...(o.decisions === false ? {} : { decisions: [selectedDecision('Keep it plain')] }) }),
  );
  const lenient = copy(base);
  cpSync(join(project(selectedChange('ghost', { capability: 'c-ghost' })), 'ivk/changes/ghost'), join(lenient, 'ivk/changes/ghost'), { recursive: true });
  verified(lenient, 'ghost');
  archiveOrQueue(lenient, 'ghost', false);
  verified(lenient, 'fix');
  archiveOrQueue(lenient, 'fix', queued);
  const head = copy(base);
  if (queued) {
    moveChange(lenient, head, 'fix');
    return { base, head };
  }
  rmSync(join(head, 'ivk/changes/fix'), { recursive: true, force: true });
  for (const path of ['ivk/changes/archive', 'ivk/intents/c-fix', 'ivk/decisions']) {
    if (existsSync(join(lenient, path))) cpSync(join(lenient, path), join(head, path), { recursive: true });
  }
  rmSync(join(head, 'ivk/changes/archive', readdirOf(head, 'ivk/changes/archive').find((f) => f.endsWith('-ghost'))!), { recursive: true });
  appendTo(head, base, JSON.parse(ledgerLines(lenient).at(-1)!) as Record<string, unknown>);
  return { base, head };
}

/**
 * A change `dup` whose decision has the name of a record already published on the base.
 * It is archived (or queued) on a copy without that record; the head is that copy with the
 * base's record put back when queued, as the queue writes nothing outside the change.
 */
export function decisionTaken(queued: boolean): { base: string; head: string } {
  const base = project({
    ...selectedChange('first', { capability: 'c-first', decisions: [selectedDecision('Keep it plain')] }),
    ...selectedChange('dup', { capability: 'c-dup', decisions: [selectedDecision('Keep it plain')] }),
  });
  verified(base, 'first');
  archiveOrQueue(base, 'first', false);
  const lenient = copy(base);
  rmSync(join(lenient, 'ivk/decisions'), { recursive: true, force: true });
  verified(lenient, 'dup');
  archiveOrQueue(lenient, 'dup', queued);
  const head = copy(base);
  if (queued) {
    moveChange(lenient, head, 'dup');
    return { base, head };
  }
  rmSync(join(head, 'ivk/changes/dup'), { recursive: true, force: true });
  for (const path of ['ivk/changes/archive', 'ivk/intents/c-dup', 'ivk/decisions']) cpSync(join(lenient, path), join(head, path), { recursive: true });
  appendTo(head, base, JSON.parse(ledgerLines(lenient).at(-1)!) as Record<string, unknown>);
  return { base, head };
}

function readdirOf(root: string, path: string): string[] {
  return existsSync(join(root, path)) ? readdirSync(join(root, path)) : [];
}
