import { accessSync, constants, lstatSync, realpathSync, statSync } from 'node:fs';
import { isAbsolute, join, relative, sep } from 'node:path';
import { gateStatus, isAcceptance, latestReview } from '../change/approvals.js';
import { baseDigest, computeDigests, readDigestInputs } from '../change/digest.js';
import { type Change, canonicalDir, changesDir, reservedNameMessage, STEPS } from '../change/load.js';
import { touchedCapabilities } from '../change/capabilities.js';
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

/**
 * `human` or `agent:<name>`, where the name runs to the end of the value: no space and
 * no line break can follow it, so a person's name cannot ride along. The one rule for
 * implementers and performers, used by `new` and both archive flows.
 */
export const isPerformer = (value: string) => value === 'human' || /^agent:\S+$/.test(value);
const PERFORMED_STEPS = ['intent', 'design', 'tasks', 'implement'];
const PUBLISHED_FILES = ['intent.md', 'capability.yaml'] as const;

/**
 * What stands at a publish target: nothing, a regular file (through a link too;
 * `blockedTargets` refuses one that leaves the project),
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
 * What stands at a folder publish writes into: nothing, a folder (through a link
 * too), or a description of what blocks writing there.
 */
function inspectFolder(path: string): 'none' | 'folder' | { blocked: string } {
  try {
    const entry = lstatSync(path, { throwIfNoEntry: false });
    if (entry === undefined) return 'none';
    const stat = entry.isSymbolicLink() ? statSync(path, { throwIfNoEntry: false }) : entry;
    if (stat === undefined) return { blocked: 'is a link to nothing' };
    if (stat.isDirectory()) return 'folder';
    return { blocked: stat.isFile() ? 'is a file' : 'is something other than a folder' };
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code ?? 'error';
    return { blocked: `cannot be inspected (${code})` };
  }
}

/** Why `path` cannot be written, or undefined when it can. */
function notWritable(path: string): string | undefined {
  try {
    accessSync(path, constants.W_OK);
    return undefined;
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code ?? 'error';
    return code === 'EACCES' ? 'is not writable' : `is not writable (${code})`;
  }
}

/**
 * Whether `path`, which exists, resolves to a place outside the project at `root`.
 * Both sides are resolved, so a project reached through a linked path is inside
 * itself. A path that cannot be resolved is left to the inspection, which refuses it.
 */
function leavesProject(root: string, path: string): boolean {
  try {
    const rel = relative(realpathSync(root), realpathSync(path));
    return rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel);
  } catch {
    return false;
  }
}

const outsideRefusal = (capability: string, rel: string) =>
  `${capability}: ${rel} is a link to a path outside the project; archive writes only inside it`;

const WHAT: Record<string, string> = { 'intent.md': 'intent', 'spec.md': 'spec', 'capability.yaml': 'risk' };

export interface BlockedTarget {
  /** The publish target this is about, or undefined for the capability folder or an ancestor of it. */
  name?: string;
  refusal: string;
  /** True when the path cannot be read either, so nothing may read through it. */
  unreadable: boolean;
}

/**
 * Refusals for writing the files `names` into a capability's canonical folder.
 * The folder and each ancestor of it from `openintend` down that exists must be
 * a folder (a link to a folder counts) inside the project; a link to nothing, a
 * file, or a link to a path outside the project there is refused once and the
 * targets are not looked at. A target must be missing or a regular file inside
 * the project (a link to one counts): a folder there is a nested capability named
 * like the target. An existing target must be writable; for a missing one, the
 * nearest existing folder must be. Reads only.
 */
export function blockedTargets(root: string, capability: string, names: readonly string[]): BlockedTarget[] {
  const segments = ['intents', ...capability.split('/')];
  let nearest = 'openintend';
  let folderExists = true;
  for (let i = 0; i <= segments.length; i++) {
    const rel = ['openintend', ...segments.slice(0, i)].join('/');
    const folder = inspectFolder(join(root, rel));
    if (folder === 'none') {
      folderExists = false;
      break;
    }
    if (folder !== 'folder') {
      const refusal = `${capability}: ${rel} ${folder.blocked}, not a folder; archive cannot write the capability there`;
      return [{ refusal, unreadable: true }];
    }
    // Nothing is read through a folder outside the project either.
    if (leavesProject(root, join(root, rel))) return [{ refusal: outsideRefusal(capability, rel), unreadable: true }];
    nearest = rel;
  }

  const dir = `openintend/intents/${capability}`;
  const nearestBlocked = notWritable(join(root, nearest));
  return names.flatMap((name): BlockedTarget[] => {
    const what = `archive cannot write the capability's ${WHAT[name] ?? name} there`;
    const path = `${dir}/${name}`;
    const target = folderExists ? inspectTarget(join(root, path)) : 'none';
    if (typeof target === 'object') {
      return [{ name, refusal: `${capability}: ${path} ${target.blocked}, not a file; ${what}`, unreadable: true }];
    }
    if (target === 'file' && leavesProject(root, join(root, path))) {
      return [{ name, refusal: outsideRefusal(capability, path), unreadable: true }];
    }
    const [at, blocked] = target === 'file' ? [path, notWritable(join(root, path))] : [nearest, nearestBlocked];
    return blocked ? [{ name, refusal: `${capability}: ${at} ${blocked}; ${what}`, unreadable: false }] : [];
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
  return notWritableFolder(dir);
}

/** Why entries cannot be created in or removed from `dir`, or `null` when they can. */
function notWritableFolder(dir: string): string | null {
  try {
    accessSync(dir, constants.W_OK | constants.X_OK);
    return null;
  } catch (error) {
    return `cannot be written (${(error as NodeJS.ErrnoException).code ?? 'error'})`;
  }
}

/**
 * Whether anything stands at `path`, a link to nothing included: the rename
 * fails against any entry. An entry that cannot be inspected counts as occupied.
 */
function isOccupied(path: string): boolean {
  try {
    return lstatSync(path, { throwIfNoEntry: false }) !== undefined;
  } catch {
    return true;
  }
}

/** Where a change archived at `now` moves to: `openintend/changes/archive/YYYY-MM-DD-<id>`. */
export function archiveTarget(root: string, id: string, now: Date): string {
  return join(changesDir(root), 'archive', `${now.toISOString().slice(0, 10)}-${id}`);
}

/**
 * Why the change folder cannot be moved to its dated archive folder. Shared by
 * both flows; reads only.
 */
export function destinationRefusals(root: string, id: string, now: Date): string[] {
  const refusals: string[] = [];
  const date = now.toISOString().slice(0, 10);
  const changes = changesDir(root);
  const archiveDir = join(changes, 'archive');
  const target = archiveTarget(root, id, now);
  // Moving the change folder out of openintend/changes, and creating archive in
  // it when it is missing, both need write and search permission there.
  const changesBlocked = notWritableFolder(changes);
  if (changesBlocked) {
    refusals.push(`openintend/changes ${changesBlocked}; archive cannot move the change out of it`);
  }
  const archiveBlocked = blockedArchiveFolder(archiveDir);
  if (archiveBlocked) {
    refusals.push(`the archive folder openintend/changes/archive ${archiveBlocked}; archive cannot move the change there`);
  } else if (isOccupied(target)) {
    refusals.push(`the archive folder for ${date}-${id} already exists`);
  }
  return refusals;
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

  // A capability named like a file of a capability folder could clash with the
  // files publish writes for another capability; checked for the plan as a whole.
  for (const capability of touchedCapabilities(change)) {
    const reserved = reservedNameMessage(capability);
    if (reserved) refusals.push(`${capability}: ${reserved}`);
  }

  // Each capability is published as its merged intent: the complete file, or the
  // canonical intent with the delta applied. A delta that does not fit is refused
  // and the merged text is not validated further. A publish target that is not a
  // file or cannot be written is refused; the other checks still run unless they
  // need to read it.
  const capabilities = merged.map(({ capability, text, issues, exists }) => {
    const blocked = blockedTargets(change.root, capability, PUBLISHED_FILES);
    for (const { refusal } of blocked) refusals.push(refusal);
    const errors = issues.filter((issue) => issue.level === 'error');
    for (const issue of errors) refusals.push(`${capability}: ${issue.code}: ${issue.message}`);
    // storedRisk reads capability.yaml only for an existing capability.
    const riskUnreadable = exists && blocked.some(({ name, unreadable }) => unreadable && name !== 'intent.md');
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
  const target = archiveTarget(change.root, change.id, now);
  refusals.push(...destinationRefusals(change.root, change.id, now));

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
