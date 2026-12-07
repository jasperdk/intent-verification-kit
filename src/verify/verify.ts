import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { canonicalCapabilities, mergedCapabilities, touchedCapabilities } from '../change/capabilities.js';
import { coverageRefusals } from '../change/coverage.js';
import { flowGates } from '../change/gates.js';
import { changeHashes } from '../change/hashes.js';
import { canonicalDir, type Change, changesDir, loadChange, readIfExists } from '../change/load.js';
import { validateFiles } from '../commands/validate.js';
import { isOldFormat } from '../intent/intent-file.js';
import { commands, parseSpec } from '../intent/spec-file.js';
import type { Issue } from '../intent/types.js';
import { verifyTimeoutMs } from '../project.js';
import { appendRun, readRuns, type VerifyRun } from './record.js';
import { buildRows, renderFidelity, type VRow } from './report.js';
import { type CheckResult, type Runner, runChecks } from './run.js';
import { checkedState } from './state.js';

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
  const missing = merged
    .filter((m) => m.intent.source !== 'none' && m.spec.source === 'none')
    .map((m) => `${m.capability} has an intent but no spec: write openintend/changes/${change.id}/specs/${m.capability}/spec.md`);
  // A changed outcome or constraint is checked by the change's own spec, never by the canonical one alone.
  const refusals = [...missing, ...coverageRefusals(change, merged)];
  if (refusals.length > 0) return refused(refusals.join('\n'));

  const { reports, errors } = validateFiles(change.root, changeFiles(change));
  const issues = reports.flatMap((report) => report.issues.map((issue) => ({ file: report.path, issue })));
  if (errors > 0) return { ok: false, issues, rows: [], run: null, failures: [] };
  // Before any command runs: the run records the files its commands came from, even
  // if a check or someone else edits them while it runs.
  const hashes = changeHashes(change);
  const stateBefore = checkedState(change.root, change.id);

  const toRun = [...new Set(merged.flatMap((m) => commands(parseSpec(m.spec.text ?? ''))))];
  const results = runChecks(toRun, change.root, timeoutMs, runner);
  const rows = buildRows(merged, results);
  const failures = [...results.values()].filter((r) => r.status !== 'passed');
  const passed = results.size - failures.length;
  const ok = results.size > 0 && failures.length === 0;
  // Recorded only when the checks left the files as they found them: a run of files
  // that changed under it is a run of no state that can be named, and is never reused.
  const state = stateBefore !== null && checkedState(change.root, change.id) === stateBefore ? stateBefore : undefined;
  const run = appendRun(change.dir, {
    at: now.toISOString(),
    by,
    intent: hashes.intent,
    spec: hashes.spec,
    ...(state === undefined ? {} : { state }),
    checks: results.size,
    passed,
    failed: failures.length,
    unchecked: rows.filter((r) => r.status === 'unchecked').length,
    ok,
  });
  writeFileSync(join(change.dir, 'fidelity.md'), renderFidelity(change.id, rows, run, failures));
  return { ok, issues, rows, run, failures };
}

export type CapabilityState = 'passed' | 'failed' | 'pending' | 'skipped';

export interface ProjectVerification {
  /** False only when a capability is `failed`. */
  ok: boolean;
  capabilities: Array<{ capability: string; state: CapabilityState; note?: string }>;
  /** Every command that did not pass, in the order it ran. */
  failures: CheckResult[];
  /** How many distinct commands ran. */
  checks: number;
}

/** IDs of the open changes: folders under `changes/` with a `change.yaml`, except `archive`. */
function openChangeIds(root: string): string[] {
  const dir = changesDir(root);
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && e.name !== 'archive' && existsSync(join(dir, e.name, 'change.yaml')))
    .map((e) => e.name)
    .sort();
}

/**
 * Capability → the open `flow: 2` changes whose `intent` gate is open and that touch it.
 * Their code may land before their archive replaces the canonical spec.
 */
function approvedTouches(root: string): Map<string, string[]> {
  const touched = new Map<string, string[]>();
  for (const id of openChangeIds(root)) {
    const change = loadChange(root, id);
    if (change.flow !== 2) continue;
    if (!flowGates(change, changeHashes(change), readRuns(change.dir)).intent.open) continue;
    for (const capability of touchedCapabilities(change)) {
      touched.set(capability, [...(touched.get(capability) ?? []), id]);
    }
  }
  return touched;
}

/**
 * Run the checks of every canonical `spec.md`, each distinct command once, and write
 * nothing. Old-format capabilities and those without a spec are skipped. A failure in
 * a capability that an approved open `flow: 2` change touches is `pending`.
 */
export function verifyProject(root: string, runner: Runner): ProjectVerification {
  const timeoutMs = verifyTimeoutMs(root);
  // Read every spec before any command runs, so a check cannot change what is run.
  const plan = canonicalCapabilities(root).map((capability) => {
    const dir = canonicalDir(root, capability);
    if (isOldFormat(readIfExists(join(dir, 'intent.md')) ?? '')) {
      return { capability, skip: 'old format', commands: [] as string[] };
    }
    const spec = readIfExists(join(dir, 'spec.md'));
    if (spec === null) return { capability, skip: 'no spec', commands: [] as string[] };
    const found = commands(parseSpec(spec));
    return found.length === 0 ? { capability, skip: 'no check', commands: found } : { capability, commands: found };
  });

  const results = runChecks([...new Set(plan.flatMap((p) => p.commands))], root, timeoutMs, runner);
  const failures = [...results.values()].filter((r) => r.status !== 'passed');
  const touched = failures.length > 0 ? approvedTouches(root) : new Map<string, string[]>();
  const capabilities = plan.map(({ capability, skip, commands: own }) => {
    if (skip !== undefined) return { capability, state: 'skipped' as const, note: skip };
    if (own.every((c) => results.get(c)?.status === 'passed')) return { capability, state: 'passed' as const };
    const by = touched.get(capability);
    return by ? { capability, state: 'pending' as const, note: by.join(', ') } : { capability, state: 'failed' as const };
  });
  return { ok: capabilities.every((c) => c.state !== 'failed'), capabilities, failures, checks: results.size };
}
