import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { mergedCapabilities } from '../change/capabilities.js';
import { changeHashes } from '../change/hashes.js';
import type { Change } from '../change/load.js';
import { validateFiles } from '../commands/validate.js';
import { commands, parseSpec } from '../intent/spec-file.js';
import type { Issue } from '../intent/types.js';
import { verifyTimeoutMs } from '../project.js';
import { appendRun, type VerifyRun } from './record.js';
import { buildRows, renderFidelity, type VRow } from './report.js';
import { type CheckResult, type Runner, runChecks } from './run.js';

export interface Verification {
  ok: boolean;
  issues: Array<{ file: string; issue: Issue }>;
  rows: VRow[];
  run: VerifyRun | null;
  failures: CheckResult[];
  refusal?: string;
}

const NAMES = ['intent.md', 'delta.md', 'spec.md'];

/** The files `validate` reads for one change: its change.yaml and every file under intents/ and specs/. */
export function changeFiles(change: Change): string[] {
  const found = [join(change.dir, 'change.yaml')];
  const walk = (dir: string) => {
    if (!existsSync(dir)) return;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) walk(join(dir, entry.name));
      else if (NAMES.includes(entry.name)) found.push(join(dir, entry.name));
    }
  };
  walk(join(change.dir, 'intents'));
  walk(join(change.dir, 'specs'));
  return found;
}

const refused = (refusal: string): Verification => ({ ok: false, issues: [], rows: [], run: null, failures: [], refusal });

/**
 * Validate a `flow: 2` change, then run every distinct check of the merged spec of
 * each capability it touches, write `fidelity.md` and append the run to `verify.yaml`.
 * Nothing runs and nothing is written when validation has an error.
 */
export function verifyChange(change: Change, by: 'verify' | 'archive', now: Date, runner: Runner): Verification {
  if (change.flow !== 2) {
    return refused(`"${change.id}" is not an intent-first change: use "openintend fidelity ${change.id}"`);
  }
  const timeoutMs = verifyTimeoutMs(change.root);
  const merged = mergedCapabilities(change);
  for (const m of merged) {
    if (m.intent.source !== 'none' && m.spec.source === 'none') {
      return refused(
        `${m.capability} has an intent but no spec: write openintend/changes/${change.id}/specs/${m.capability}/spec.md`,
      );
    }
  }

  const { reports, errors } = validateFiles(change.root, changeFiles(change));
  const issues = reports.flatMap((report) => report.issues.map((issue) => ({ file: report.path, issue })));
  if (errors > 0) return { ok: false, issues, rows: [], run: null, failures: [] };
  // Before any command runs: the run records the files its commands came from, even
  // if a check or someone else edits them while it runs.
  const hashes = changeHashes(change);

  const toRun = [...new Set(merged.flatMap((m) => commands(parseSpec(m.spec.text ?? ''))))];
  const results = runChecks(toRun, change.root, timeoutMs, runner);
  const rows = buildRows(merged, results);
  const failures = [...results.values()].filter((r) => r.status !== 'passed');
  const passed = results.size - failures.length;
  const ok = results.size > 0 && failures.length === 0;
  const run = appendRun(change.dir, {
    at: now.toISOString(),
    by,
    intent: hashes.intent,
    spec: hashes.spec,
    checks: results.size,
    passed,
    failed: failures.length,
    unchecked: rows.filter((r) => r.status === 'unchecked').length,
    ok,
  });
  writeFileSync(join(change.dir, 'fidelity.md'), renderFidelity(change.id, rows, run, failures));
  return { ok, issues, rows, run, failures };
}
