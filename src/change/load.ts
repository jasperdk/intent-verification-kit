import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { type Document, isMap, parseDocument } from 'yaml';
import type { Risk } from '../intent/types.js';
import { asRisk, defaultRisk, findProjectRoot, UsageError } from '../project.js';

export const STEPS = ['intent', 'design', 'tasks', 'fidelity', 'archive'] as const;
export type Step = (typeof STEPS)[number];

export const DECISIONS = ['accept', 'accept-deviation', 'correct', 'reopen'] as const;
export type Decision = (typeof DECISIONS)[number];

export interface Approval {
  seq: number;
  step: Step;
  by: string;
  at: string;
  digest: string;
  /** Archive approvals also record the canonical base they were made against. */
  base?: string;
}

export interface ReviewRecord {
  seq: number;
  n: number;
  by: string;
  at: string;
  implementation: string;
  decision: Decision;
  reason?: string;
  completeness: number;
  correctness: number | null;
  consistency: number;
  alignment: number;
  overall: number | null;
}

export interface Change {
  id: string;
  root: string;
  dir: string;
  risk: Risk;
  implementer: string;
  performers: Record<string, string>;
  approvals: Approval[];
  reviews: ReviewRecord[];
  /** Approval entries in the hand-written bootstrap format: kept, never counted. */
  bootstrapApprovals: unknown[];
  doc: Document;
}

export function isStep(value: string): value is Step {
  return (STEPS as readonly string[]).includes(value);
}

/** A change ID: starts with a letter or digit; letters, digits, `.`, `_`, `-`; not `archive`. */
export function isChangeId(id: string): boolean {
  return /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(id) && id !== 'archive';
}

export function changesDir(root: string): string {
  return join(root, 'openintend', 'changes');
}

/** Load an open change by ID. Archived changes are not open changes. */
export function loadChange(root: string, id: string): Change {
  const label = `openintend/changes/${id}/change.yaml`;
  const dir = join(changesDir(root), id);
  const file = join(dir, 'change.yaml');
  if (!isChangeId(id) || !existsSync(file)) {
    throw new UsageError(`No open change "${id}" (looked for ${label})`);
  }

  const doc = parseDocument(readFileSync(file, 'utf8'));
  if (doc.errors.length > 0) {
    throw new UsageError(`Cannot read ${label}: ${doc.errors[0].message.split('\n')[0]}`);
  }
  const data = (isMap(doc.contents) ? doc.toJS() : {}) as Record<string, unknown>;

  if (data.id !== undefined && data.id !== id) {
    throw new UsageError(`${label} has id "${String(data.id)}" but its folder is "${id}"`);
  }

  const approvals: Approval[] = [];
  const bootstrapApprovals: unknown[] = [];
  for (const entry of Array.isArray(data.approvals) ? data.approvals : []) {
    const a = entry as Partial<Approval> | null;
    if (a && typeof a.digest === 'string' && typeof a.seq === 'number' && isStep(String(a.step))) {
      approvals.push(a as Approval);
    } else {
      bootstrapApprovals.push(entry);
    }
  }

  const performers: Record<string, string> = {};
  if (data.performers && typeof data.performers === 'object') {
    for (const [step, who] of Object.entries(data.performers)) performers[step] = String(who);
  }

  return {
    id,
    root,
    dir,
    risk: data.risk === undefined ? defaultRisk(root) : asRisk(data.risk, label),
    implementer: typeof data.implementer === 'string' ? data.implementer : '',
    performers,
    approvals,
    reviews: (Array.isArray(data.reviews) ? data.reviews : []) as ReviewRecord[],
    bootstrapApprovals,
    doc,
  };
}

/** Write risk, approvals and reviews back, leaving every other key and comment alone. */
export function saveChange(change: Change): void {
  change.doc.set('id', change.id);
  change.doc.set('risk', change.risk);
  change.doc.set('approvals', [...change.bootstrapApprovals, ...change.approvals]);
  if (change.reviews.length > 0 || change.doc.has('reviews')) {
    change.doc.set('reviews', change.reviews);
  }
  writeFileSync(join(change.dir, 'change.yaml'), change.doc.toString({ lineWidth: 0 }));
}

export function nextSeq(change: Change): number {
  const seqs = [...change.approvals, ...change.reviews].map((entry) => entry.seq);
  return Math.max(0, ...seqs) + 1;
}

/** The files a capability folder in a change may hold: a complete intent or a delta. */
export const CAPABILITY_FILES = ['intent.md', 'delta.md'] as const;

/**
 * Capability paths (relative to `intents/`, with `/`) that have an `intent.md` or a
 * `delta.md` under `dir`, each once.
 */
export function capabilitiesUnder(dir: string): string[] {
  const found = new Set<string>();
  const walk = (current: string, prefix: string) => {
    if (!existsSync(current)) return;
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) walk(join(current, entry.name), rel);
      else if ((CAPABILITY_FILES as readonly string[]).includes(entry.name) && prefix) found.add(prefix);
    }
  };
  walk(dir, '');
  return [...found].sort();
}

function isFile(path: string): boolean {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
}

/** The file's text, or `null` when there is no regular file there (a folder counts as none). */
export function readIfExists(file: string): string | null {
  return readBytesIfExists(file)?.toString('utf8') ?? null;
}

/**
 * The file's bytes, or `null` when there is no regular file there (a folder counts as none).
 * A file that is there but cannot be read is a broken project file: a UsageError.
 */
export function readBytesIfExists(file: string): Buffer | null {
  if (!isFile(file)) return null;
  try {
    return readFileSync(file);
  } catch (cause) {
    const root = findProjectRoot(dirname(file));
    const label = root ? relative(root, file).split(sep).join('/') : file;
    const reason = cause instanceof Error ? cause.message.split('\n')[0] : String(cause);
    throw new UsageError(`Cannot read ${label}: ${reason}`);
  }
}

/**
 * Which of `intent.md` and `delta.md` a capability folder holds as files. A folder
 * named `delta.md` is a nested capability, not a delta.
 */
export function capabilityFilesIn(folder: string): Array<(typeof CAPABILITY_FILES)[number]> {
  return CAPABILITY_FILES.filter((name) => isFile(join(folder, name)));
}

export function canonicalDir(root: string, capability: string): string {
  return join(root, 'openintend', 'intents', ...capability.split('/'));
}
