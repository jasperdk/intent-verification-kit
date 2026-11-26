import { accessSync, constants, existsSync, lstatSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gateStatus, isAcceptance, latestReview } from '../change/approvals.js';
import { baseDigest, computeDigests, readDigestInputs } from '../change/digest.js';
import { type Change, canonicalDir, changesDir, STEPS } from '../change/load.js';
import { mergedIntents, storedRisk } from '../change/merged.js';
import { parseIntent } from '../intent/parse.js';
import type { Risk } from '../intent/types.js';
import { validateIntent } from '../intent/validate.js';
import type { LedgerEvent } from '../ledger.js';

export interface ArchivePlan {
  capabilities: Array<{ capability: string; intent: string; risk: Risk }>;
  /** Where the change folder moves to. */
  target: string;
  event: LedgerEvent;
}

export type Preflight = { refusals: string[]; plan?: undefined } | { refusals: []; plan: ArchivePlan };

/** `human` or `agent:<name>`: never a person's name. */
export const isPerformer = (value: string) => value === 'human' || /^agent:\S+/.test(value);
const PERFORMED_STEPS = ['intent', 'design', 'tasks', 'implement'];
const PUBLISHED_FILES = ['intent.md', 'capability.yaml'] as const;

/**
 * What stands at a publish target: nothing, a regular file (through a link too),
 * or a description of what blocks writing there.
 */
function inspectTarget(path: string): 'none' | 'file' | { blocked: string } {
  try {
    const entry = lstatSync(path, { throwIfNoEntry: false });
    if (entry === undefined) return 'none';
    // A link counts as what it points to; a link to nothing cannot be written through.
    const stat = entry.isSymbolicLink() ? statSync(path, { throwIfNoEntry: false }) : entry;
    if (stat === undefined) return { blocked: 'is a link to nothing' };
    if (stat.isFile()) return 'file';
    return { blocked: stat.isDirectory() ? 'is a folder' : 'is something other than a regular file' };
  } catch (error) {
    // A looped link, a folder that cannot be read: statSync throws even with throwIfNoEntry off.
    const code = (error as NodeJS.ErrnoException).code ?? 'error';
    return { blocked: `cannot be inspected (${code})` };
  }
}

/**
 * Refusals for the files publish writes for a capability that exist but are not
 * regular files, are links to nothing or cannot be inspected: a folder there is a
 * nested capability named `intent.md` or `capability.yaml`, and writing over it
 * would fail partway through publish.
 */
function blockedTargets(root: string, capability: string): Array<{ name: string; refusal: string }> {
  return PUBLISHED_FILES.flatMap((name) => {
    const target = inspectTarget(join(canonicalDir(root, capability), name));
    if (typeof target === 'string') return [];
    const refusal =
      `${capability}: openintend/intents/${capability}/${name} ${target.blocked}, not a file; ` +
      `archive cannot write the capability's ${name === 'intent.md' ? 'intent' : 'risk'} there`;
    return [{ name, refusal }];
  });
}

/**
 * Why the folder the change moves into cannot take it, or `null` when it can:
 * it is missing (publish creates it) or is a writable folder, through a link too.
 * `existsSync` on the final path is not enough: under a file it is simply false.
 */
function blockedArchiveFolder(dir: string): string | null {
  try {
    const entry = lstatSync(dir, { throwIfNoEntry: false });
    if (entry === undefined) return null;
    const stat = entry.isSymbolicLink() ? statSync(dir, { throwIfNoEntry: false }) : entry;
    if (stat === undefined) return 'is a link to nothing, not a folder';
    if (!stat.isDirectory()) return stat.isFile() ? 'is a file, not a folder' : 'is not a folder';
  } catch (error) {
    return `cannot be inspected (${(error as NodeJS.ErrnoException).code ?? 'error'})`;
  }
  return notWritable(dir);
}

/** Why entries cannot be added to or removed from a folder, or `null` when they can. */
function notWritable(dir: string): string | null {
  try {
    accessSync(dir, constants.W_OK | constants.X_OK);
    return null;
  } catch (error) {
    return `cannot be written (${(error as NodeJS.ErrnoException).code ?? 'error'})`;
  }
}

/**
 * Everything that must hold before archive writes anything. Reads only.
 * Returns every refusal, not just the first.
 */
export function preflight(change: Change, now: Date): Preflight {
  const refusals: string[] = [];
  const inputs = readDigestInputs(change);
  const digests = computeDigests(inputs);
  const merged = mergedIntents(change);

  if (merged.length === 0) refusals.push('the change has no intent files');

  for (const step of STEPS) {
    const status = gateStatus(change, digests, step);
    if (status.ok) continue;
    const approval = change.approvals.filter((a) => a.step === step).at(-1);
    const baseMoved =
      step === 'archive' && status.reason === 'stale' && approval?.base !== undefined && approval.base !== baseDigest(inputs);
    refusals.push(
      baseMoved
        ? 'archive: the canonical base changed since archive was approved; review the merge and approve again'
        : `${step}: ${status.reason}`,
    );
  }

  const review = latestReview(change);
  if (!review) {
    refusals.push('there is no review: run "fidelity --review"');
  } else if (!isAcceptance(review.decision)) {
    refusals.push(`the latest review decided "${review.decision}", not an acceptance`);
  }

  if (!isPerformer(change.implementer)) {
    refusals.push('implementer in change.yaml must be "human" or "agent:<name>"');
  }
  const performers: Record<string, string> = {};
  for (const step of PERFORMED_STEPS) {
    const who = change.performers[step];
    if (who === undefined) continue;
    if (isPerformer(who)) performers[step] = who;
    else refusals.push(`the ${step} performer must be "human" or "agent:<name>", not a person's name`);
  }

  // Each capability is published as its merged intent: the complete file, or the
  // canonical intent with the delta applied. A delta that does not fit is refused
  // and the merged text is not validated further. A publish target that is not a
  // file is refused; the other checks still run unless they need to read it.
  const capabilities = merged.map(({ capability, text, issues, exists }) => {
    const blocked = blockedTargets(change.root, capability);
    for (const { refusal } of blocked) refusals.push(refusal);
    const errors = issues.filter((issue) => issue.level === 'error');
    for (const issue of errors) refusals.push(`${capability}: ${issue.code}: ${issue.message}`);
    // storedRisk reads capability.yaml only for an existing capability.
    const riskUnreadable = exists && blocked.some(({ name }) => name === 'capability.yaml');
    if (riskUnreadable) return { capability, intent: text, risk: change.risk };
    const risk = storedRisk(change, capability, exists);
    if (errors.length === 0) {
      for (const issue of validateIntent(parseIntent(text), risk)) {
        if (issue.level === 'error') {
          refusals.push(`${capability}: ${issue.code} at risk "${risk}": ${issue.message}`);
        }
      }
    }
    return { capability, intent: text, risk };
  });

  const date = now.toISOString().slice(0, 10);
  const archiveDir = join(changesDir(change.root), 'archive');
  const target = join(archiveDir, `${date}-${change.id}`);
  const changesBlocked = notWritable(changesDir(change.root));
  const archiveBlocked = blockedArchiveFolder(archiveDir);
  if (changesBlocked) {
    // Moving the change out of openintend/changes, and creating archive in it, writes there.
    refusals.push(`openintend/changes ${changesBlocked}; archive cannot move the change out of it`);
  }
  if (archiveBlocked) {
    refusals.push(`the archive folder openintend/changes/archive ${archiveBlocked}; archive cannot move the change there`);
  } else if (existsSync(target)) {
    refusals.push(`the archive folder for ${date}-${change.id} already exists`);
  }

  if (refusals.length > 0 || !review || !isAcceptance(review.decision)) return { refusals };

  return {
    refusals: [],
    plan: {
      capabilities,
      target,
      event: {
        v: 2,
        id: change.id,
        date,
        risk: change.risk,
        implementer: change.implementer,
        performers,
        completeness: review.completeness,
        correctness: review.correctness,
        consistency: review.consistency,
        alignment: review.alignment,
        overall: review.overall,
        decision: review.decision as LedgerEvent['decision'],
        revisions: change.reviews.length,
      },
    },
  };
}
