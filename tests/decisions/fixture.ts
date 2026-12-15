// Shared files for the tests of the change `decision-records` (#467).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect } from 'vitest';
import { runArchive } from '../../src/commands/archive.js';
import type { CheckResult, Runner } from '../../src/verify/run.js';
import { flow2Files } from '../helpers/project.js';
import { passingRunner } from '../helpers/workflow.js';

export interface DecisionOptions {
  /** `project` or `context <name>`. */
  applies?: string;
  /** The text after each `CHECK:`. */
  checks?: string[];
  supersedes?: string[];
  rule?: string;
}

/** A decision as it is written in a change's `design.md`. */
export function decision(name: string, o: DecisionOptions = {}): string {
  const { applies = 'project', checks = ['`check-d`'], supersedes = [], rule } = o;
  return (
    `### Decision: ${name}\n` +
    `Applies to: ${applies}\n` +
    supersedes.map((s) => `Supersedes: ${s}\n`).join('') +
    (rule === undefined ? '' : `Rule: ${rule}\n`) +
    `Chosen: ${name}, as chosen.\n` +
    `Reason: it keeps ${name} simple.\n` +
    `Rejected: the other way.\n` +
    checks.map((c) => `- CHECK: ${c}\n`).join('')
  );
}

/** A `design.md` holding the decisions. */
export const design = (...decisions: string[]) => `# Design: c1\n\nThe approach.\n\n## Decisions\n\n${decisions.join('\n')}`;

export interface RecordOptions extends DecisionOptions {
  change?: string;
  date?: string;
  supersededBy?: string;
  removedBy?: string;
}

/** The slug a record's file is named by. */
export const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

/** A published decision record, as `archive` writes it. */
export function record(name: string, o: RecordOptions = {}): string {
  const { applies = 'project', checks = ['`check-d`'], supersedes = [], rule, change = 'earlier', date = '2026-12-01', supersededBy, removedBy } = o;
  return (
    `# Decision: ${name}\n\n` +
    `Change: ${change}\n` +
    `Date: ${date}\n` +
    (supersededBy === undefined ? '' : `Superseded by: ${supersededBy}\n`) +
    (removedBy === undefined ? '' : `Removed by: ${removedBy}\n`) +
    `Applies to: ${applies}\n` +
    supersedes.map((s) => `Supersedes: ${s}\n`).join('') +
    (rule === undefined ? '' : `Rule: ${rule}\n`) +
    `\n## Chosen\n${name}, as chosen.\n\n## Reason\nit keeps ${name} simple.\n\n## Rejected\nthe other way.\n\n` +
    `## Checks\n${checks.map((c) => `- CHECK: ${c}`).join('\n')}\n`
  );
}

/** The project path of a record. */
export const recordPath = (name: string, context?: string) =>
  context === undefined ? `ivk/decisions/${slug(name)}.md` : `ivk/contexts/${context}/decisions/${slug(name)}.md`;

/** A published record, as a file of a project. */
export const published = (name: string, o: RecordOptions & { context?: string } = {}) => ({
  [recordPath(name, o.context)]: record(name, { ...o, applies: o.context === undefined ? 'project' : `context ${o.context}` }),
});

/** An open change `id` with the capability `capability`, the decisions in its design and the keys `extra` in change.yaml. */
export function changeWith(id: string, decisions: string[], o: { capability?: string; extra?: string; risk?: string } = {}): Record<string, string> {
  const files = flow2Files(id, { capability: o.capability, extra: o.extra, risk: o.risk });
  files[`ivk/changes/${id}/design.md`] = design(...decisions).replace('# Design: c1', `# Design: ${id}`);
  return files;
}

/** A runner that records each command it is given and passes all but those in `failing`. */
export function recording(failing: string[] = []): Runner & { ran: string[] } {
  const ran: string[] = [];
  const runner = ((command: string): CheckResult =>
    failing.includes(command)
      ? { command, status: 'failed', exitCode: 1, durationMs: 1, tail: 'failed' }
      : { command, status: 'passed', exitCode: 0, durationMs: 1, tail: '' }) as Runner & { ran: string[] };
  const wrapped = ((command: string, cwd: string, timeoutMs: number) => {
    ran.push(command);
    return runner(command, cwd, timeoutMs);
  }) as Runner & { ran: string[] };
  wrapped.ran = ran;
  return wrapped;
}

export const archive = (root: string, id = 'c1') => {
  const r = runArchive({ cwd: root, change: id, runner: passingRunner });
  expect(r.exitCode, r.stderr + r.stdout).toBe(0);
  return r;
};

export const read = (root: string, path: string) => readFileSync(join(root, path), 'utf8');

/** The last line of the ledger, parsed. */
export const lastLine = (root: string): Record<string, unknown> => {
  const lines = read(root, 'ivk/ledger.jsonl').split('\n').filter((l) => l.trim());
  return JSON.parse(lines.at(-1)!) as Record<string, unknown>;
};
