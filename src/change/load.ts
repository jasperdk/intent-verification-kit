import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { type Document, isMap, parseDocument } from 'yaml';
import type { Risk } from '../intent/types.js';
import { writeAtomic } from '../atomic.js';
import { asRisk, asText, defaultRisk, findProjectRoot, UsageError } from '../project.js';
import { agentNext, fileHint, ownerNext } from '../hints.js';
import { readRiskStatements, type RiskStatement } from './risk-statements.js';
import { sourceDefaultRisk } from './policy.js';
import { capabilityDir, isContextName } from '../context/layout.js';
import { isLinkedChangeFolder } from './folders.js';

export { isLinkedChangeFolder, linkedChangeFolders, openChangeIds } from './folders.js';

/** The answers of an acceptance, as written since decision-words. */
export const ANSWERS = ['accept', 'accept-with-gaps', 'fix', 'revise-intent'] as const;
export type Answer = (typeof ANSWERS)[number];

/** The words an acceptance was recorded with before decision-words, and the answer each means. */
export const EARLIER_ANSWERS = {
  'accept-deviation': 'accept-with-gaps',
  correct: 'fix',
  reopen: 'revise-intent',
} as const satisfies Record<string, Answer>;

/** An answer as it stands in a record: a current answer or one of the earlier words. */
export type RecordedAnswer = Answer | keyof typeof EARLIER_ANSWERS;

/** What a recorded answer means, in the current words. Records are never rewritten. */
export function answerOf(recorded: RecordedAnswer): Answer {
  return (EARLIER_ANSWERS as Record<string, Answer>)[recorded] ?? (recorded as Answer);
}

function isRecordedAnswer(value: unknown): value is RecordedAnswer {
  return typeof value === 'string' && ((ANSWERS as readonly string[]).includes(value) || Object.hasOwn(EARLIER_ANSWERS, value));
}

export interface Approval {
  seq: number;
  /** A person approves the intent alone. Entries of other steps are records of the earlier workflow: kept, never counted. */
  step: 'intent';
  by: string;
  at: string;
  digest: string;
  /** The canonical base the approval was made against. */
  base?: string;
  /**
   * Approvals of a change with a delta: the named items the approval is
   * bound to and their hashes in the canonical intent (`src/change/binding.ts`).
   */
  bound?: Record<string, string | null>;
  /**
   * The id each bound outcome or constraint had when the approval was given, by its key in
   * `bound` (`item-states-hardening`): a supersede of that id since closes the gate, also under
   * the same name and text. Recorded with every `bound`, `{}` when no bound item has an id; a key
   * with no id (an item the change adds) is left out. Absent only on approvals recorded before it was kept.
   */
  bound_ids?: Record<string, string>;
  /**
   * An approval recorded by the review-approval job from an owner's approving pull request
   * review (approve-by-review): `review`, with the review's id, its link and the commit it was
   * given at. `by` is then the owner's GitHub login. Absent on an approval given at a terminal.
   */
  via?: 'review';
  review_id?: number;
  review_url?: string;
  reviewed_commit?: string;
}

/** An acceptance: an entry of `reviews:`. */
export interface Decision2 {
  seq: number;
  n: number;
  by: string;
  at: string;
  /** The answer as recorded; read it with `answerOf`. */
  decision: RecordedAnswer;
  reason?: string;
  /** The merged intent and spec hashes of the verify run the decision was made on. */
  intent: string;
  spec: string;
  /** The verify run the decision was made on; written by `accept`. */
  run?: number;
  /**
   * The accepted state: the checked state of the files when the acceptance was
   * recorded. Absent on acceptances recorded before it was kept.
   */
  state?: string;
  /** Whether the accepted files are those `run` was made on: `verified`, `changed` or `unknown`. */
  files?: 'verified' | 'changed' | 'unknown';
  /**
   * What the acceptance was made on (`src/change/binding.ts`): `own`, a hash of the
   * change's own files, the canonical text of each item they name, and each unchecked
   * row. Absent on acceptances recorded before it was kept.
   */
  bound?: Record<string, string | null>;
}

export interface Change {
  id: string;
  root: string;
  dir: string;
  /** The declared `risk:`, or, without one, `default_risk` of the policy source the gates read (policy-gate-gaps). */
  risk: Risk;
  /** Whether `change.yaml` declares `risk:`; false where `risk` came from `default_risk`. */
  riskDeclared?: boolean;
  implementer: string;
  performers: Record<string, string>;
  approvals: Approval[];
  /** Approval entries this version does not count, such as those of the first changes, written by hand: kept as they are. */
  bootstrapApprovals: unknown[];
  /** 1 only for an archived change of the earlier workflow; an open change always has `flow: 2`. */
  flow: 1 | 2;
  /** Archived changes this change corrects, from `corrects:`. */
  corrects: string[];
  /** Capabilities the change touches beyond its `intents/` and `specs/`, from `capabilities:`. */
  capabilities: string[];
  /**
   * Where the change places capabilities, from `place:`: capability name to context name,
   * `null` for the flat layout. Empty when the key is absent.
   */
  place?: Record<string, string | null>;
  /** `place:` as written, for the approval hash; `undefined` when absent. */
  placeValue?: unknown;
  /**
   * The decisions the change supersedes and removes, from `decisions:` (`decision-records`):
   * names as written. Absent or empty when the key is absent.
   */
  reversals?: Reversals;
  /**
   * The outcomes and constraints the change supersedes and removes, from `items:` (`item-states`):
   * ids written in full, `<capability>#<id>`. Absent or empty when the key is absent.
   */
  itemReversals?: Reversals;
  /** The well-formed risk statements, from `risk_statements:` (stored-risk); absent reads as none. */
  riskStatements?: RiskStatement[];
  /** `risk_statements:` as written, for the approval hash and `validate`; `undefined` when absent. */
  riskStatementsValue: unknown;
  /** The entries of `reviews:`; empty for a change of the earlier workflow, whose reviews are not read. */
  decisions: Decision2[];
  /** The round budget of the change's loop, from `loop.max_rounds`; null when the key is absent. */
  maxRounds: number | null;
  /**
   * The `red:` key as written; `required` binds the change to red before green.
   * `null` when the key is absent (an unbound change). Any other value is kept for
   * `validate` to report (`red-unknown`).
   */
  red: string | null;
  /** The project whose git history holds earlier texts, when it is not `root` (the guard judges an archived change in a temporary project). */
  history?: string;
  /**
   * The project whose archives an edit may be carried from (carried-edits), when it is not
   * the default branch of `root`: the guard names the base branch's checkout.
   */
  archives?: string;
  /**
   * The projects whose `ivk/config.yaml` gives the risk policy the gates follow, instead of the
   * default branch (configurable-gates): the guard names the base branch's checkout and its tip,
   * and the stricter wins. Not read from `change.yaml`.
   */
  policyFrom?: string[];
  /**
   * The project whose `ivk/config.yaml` counts as the checkout's when it is compared with the
   * policy source (configurable-gates), instead of `root`: the guard names the base branch's
   * checkout to tell a gate the head's config alone closed. Not read from `change.yaml`.
   */
  checkoutConfigFrom?: string;
  doc: Document;
}

/** The value of `red:` that binds a change to red before green. */
export const RED_REQUIRED = 'required';

/** A change bound to red before green: its `change.yaml` says `red: required`. */
export function isBound(change: Change): boolean {
  return change.red === RED_REQUIRED;
}

/** A change ID: starts with a letter or digit; letters, digits, `.`, `_`, `-`; not `archive`. */
export function isChangeId(id: string): boolean {
  return /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(id) && id !== 'archive';
}

/** Where a change places capabilities (`place:`), empty for a change that places none or was built without the key. */
export function placeOf(change: Pick<Change, 'place'>): Record<string, string | null> {
  return change.place ?? {};
}

export function changesDir(root: string): string {
  return join(root, 'ivk', 'changes');
}

/**
 * An open change of the earlier workflow, which is removed: its `change.yaml` has no
 * `flow: 2`. Every command given one refuses it with this message (exit 2); a command
 * over every open change catches it, names the change and goes on.
 */
export class EarlierChangeError extends UsageError {
  /** How to go on, without whose step it is: `hint` says the same as the owner's step. */
  readonly wayOn: string;
  constructor(id: string) {
    const wayOn = `keep what you need of its text, remove ivk/changes/${id}, and start an intent-driven change: ivk new ${id}, or another ID`;
    super(
      `"${id}" is a change of the earlier workflow, which is removed: ivk/changes/${id}/change.yaml has no "flow: 2"`,
      ownerNext(wayOn),
    );
    this.wayOn = wayOn;
  }
}

/** What a command says of a change folder that is a link (exit 2). */
export class LinkedChangeError extends UsageError {
  constructor(id: string) {
    super(
      `"${id}" is no open change: the change folder ivk/changes/${id} is a link, and a change folder is a plain folder`,
      agentNext(`put the folder itself there: remove the link ivk/changes/${id} and move the change's folder to that place`),
    );
  }
}

/** Refuse a change folder that is a link, for a command that names it. */
export function refuseLinkedChange(root: string, id: string): void {
  if (isLinkedChangeFolder(root, id)) throw new LinkedChangeError(id);
}

/**
 * Load an open change by ID. Archived changes are not open changes, a change of the earlier
 * workflow is refused, and so is a change folder that is a link (linked-change-folders).
 * `throughLink` is the guard's alone: it reads the files under a linked folder by their paths,
 * so that what it found there before it still finds.
 */
export function loadChange(root: string, id: string, { throughLink = false }: { throughLink?: boolean } = {}): Change {
  if (!throughLink) refuseLinkedChange(root, id);
  const change = loadFrom(root, id, id);
  if (change.flow !== 2) throw new EarlierChangeError(id);
  return change;
}

/** Load an archived change, of the earlier workflow too, to read it only: `folder` is its folder under `changes/archive/`. */
export function loadArchived(root: string, id: string, folder: string): Change {
  return loadFrom(root, id, `archive/${folder}`);
}

function loadFrom(root: string, id: string, folder: string): Change {
  const label = `ivk/changes/${folder}/change.yaml`;
  const dir = join(changesDir(root), folder);
  const file = join(dir, 'change.yaml');
  if (!isChangeId(id) || !existsSync(file)) {
    throw new UsageError(
      `No open change "${id}" (looked for ${label})`,
      agentNext('name an open change: ivk status lists them'),
    );
  }

  return changeFrom(root, id, dir, label, readFileSync(file, 'utf8'));
}

/**
 * A change from the text of its `change.yaml`, whose folder is `dir`. `loadChange` reads
 * the text from that folder; `history.ts` reads an earlier one from git.
 */
export function changeFrom(root: string, id: string, dir: string, label: string, text: string): Change {
  const doc = parseDocument(text);
  if (doc.errors.length > 0) {
    throw new UsageError(`Cannot read ${label}: ${doc.errors[0].message.split('\n')[0]}`, fileHint(label, 'make it valid YAML'));
  }
  const data = (isMap(doc.contents) ? doc.toJS() : {}) as Record<string, unknown>;

  if (data.id !== undefined && data.id !== id) {
    throw new UsageError(`${label} has id "${asText(data.id)}" but its folder is "${id}"`, fileHint(label, `give it the id "${id}"`));
  }

  const approvals: Approval[] = [];
  const bootstrapApprovals: unknown[] = [];
  for (const entry of Array.isArray(data.approvals) ? data.approvals : []) {
    const a = entry as Partial<Approval> | null;
    if (a && typeof a.digest === 'string' && typeof a.seq === 'number' && a.step === 'intent') {
      approvals.push(a as Approval);
    } else {
      bootstrapApprovals.push(entry);
    }
  }

  const flow = readFlow(data.flow, label);

  const performers: Record<string, string> = {};
  if (data.performers && typeof data.performers === 'object') {
    for (const [step, who] of Object.entries(data.performers)) performers[step] = asText(who);
  }

  return {
    id,
    root,
    dir,
    // An undeclared risk is the default branch's default_risk, as the gates read it: a branch's own config moves no gate.
    risk: data.risk === undefined ? (sourceDefaultRisk({ root }) ?? defaultRisk(root)) : asRisk(data.risk, label),
    riskDeclared: data.risk !== undefined,
    implementer: typeof data.implementer === 'string' ? data.implementer : '',
    performers,
    approvals,
    bootstrapApprovals,
    flow,
    // An archived change of the earlier workflow never used these keys: whatever they hold is left alone.
    corrects: flow === 2 ? readList(data.corrects, 'corrects', label, isChangeId) : [],
    capabilities: flow === 2 ? readList(data.capabilities, 'capabilities', label, isCapabilityPath) : [],
    place: flow === 2 ? readPlace(data.place, label) : {},
    placeValue: flow === 2 ? data.place : undefined,
    reversals: flow === 2 ? readReversals(data.decisions, label) : { supersede: [], remove: [] },
    itemReversals: flow === 2 ? readReversals(data.items, label, 'items', 'ids, <capability>#<id>') : { supersede: [], remove: [] },
    riskStatements: flow === 2 ? readRiskStatements(data.risk_statements) : [],
    riskStatementsValue: flow === 2 ? data.risk_statements : undefined,
    decisions: flow === 2 ? readDecisions(data.reviews, label) : [],
    maxRounds: flow === 2 ? readMaxRounds(data.loop, label) : null,
    red: flow === 2 && data.red !== undefined && data.red !== null ? asText(data.red) : null,
    doc,
  };
}

/** The decisions a change supersedes and removes (`decisions:` in change.yaml). */
export interface Reversals {
  supersede: string[];
  remove: string[];
}

/** What a change supersedes and removes; both empty for a change built without `decisions:`. */
export function reversalsOf(change: Pick<Change, 'reversals'>): Reversals {
  return change.reversals ?? { supersede: [], remove: [] };
}

/** What a change supersedes and removes of its items (`items:` in change.yaml, `item-states`); both empty without the key. */
export function itemReversalsOf(change: Pick<Change, 'itemReversals'>): Reversals {
  return change.itemReversals ?? { supersede: [], remove: [] };
}

/**
 * `decisions:` of a change: a map with `supersede` and `remove`, each a list of decision names;
 * or, as `items:`, of ids.
 */
function readReversals(value: unknown, label: string, field = 'decisions', what = 'decision names'): Reversals {
  const none: Reversals = { supersede: [], remove: [] };
  if (value === undefined || value === null) return none;
  const hint = fileHint(label, `make ${field}: a map with supersede: and remove:, each a list of ${what}`);
  if (typeof value !== 'object' || Array.isArray(value)) throw new UsageError(`${field}: in ${label} must be a map`, hint);
  const out: Reversals = { supersede: [], remove: [] };
  for (const [key, names] of Object.entries(value as Record<string, unknown>)) {
    if (key !== 'supersede' && key !== 'remove') throw new UsageError(`Unknown key "${key}" under ${field}: in ${label}`, hint);
    if (names === null || names === undefined) continue;
    if (!Array.isArray(names) || names.some((n) => typeof n !== 'string' || n.trim() === '')) {
      throw new UsageError(`${field}.${key} in ${label} must be a list of ${what}`, hint);
    }
    out[key] = (names as string[]).map((n) => n.trim());
  }
  return out;
}

/** `place:` of a change: a map from capability name to a context name, or null for the flat layout. */
function readPlace(value: unknown, label: string): Record<string, string | null> {
  if (value === undefined || value === null) return {};
  const hint = fileHint(label, 'make place: a map from capability name to context name, or null for the flat layout');
  if (typeof value !== 'object' || Array.isArray(value)) throw new UsageError(`place: in ${label} must be a map`, hint);
  const out: Record<string, string | null> = {};
  for (const [capability, context] of Object.entries(value as Record<string, unknown>)) {
    if (!isCapabilityPath(capability) || (context !== null && (typeof context !== 'string' || !isContextName(context)))) {
      throw new UsageError(`Invalid entry "${capability}: ${asText(context)}" under place: in ${label}`, hint);
    }
    out[capability] = context as string | null;
  }
  return out;
}

function readFlow(value: unknown, label: string): 1 | 2 {
  if (value === undefined || value === 1 || value === 2) return value ?? 1;
  throw new UsageError(`Invalid flow "${asText(value)}" in ${label}: use 2`, fileHint(label, 'use flow: 2'));
}

/** A capability path: `/`-separated segments that each start with a letter or digit. */
export function isCapabilityPath(value: string): boolean {
  return value.split('/').every((segment) => /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(segment));
}

function readList(value: unknown, key: string, label: string, valid: (item: string) => boolean): string[] {
  if (value === undefined || value === null) return [];
  const bad = !Array.isArray(value) ? value : value.find((item) => typeof item !== 'string' || !valid(item));
  if (Array.isArray(value) && bad === undefined) return [...(value as string[])];
  throw new UsageError(
    Array.isArray(value)
      ? `Invalid entry "${asText(bad)}" under ${key}: in ${label}`
      : `${key}: in ${label} must be a list`,
    fileHint(label, `make ${key}: a list of valid entries`),
  );
}

/**
 * The round budget under `loop:`. No `loop:` key, or a `loop:` map without
 * `max_rounds`, is no budget; any other value is a broken project file.
 */
function readMaxRounds(value: unknown, label: string): number | null {
  if (value === undefined || value === null) return null;
  const isMapping = typeof value === 'object' && !Array.isArray(value);
  if (isMapping && !('max_rounds' in value)) return null;
  const rounds = isMapping ? (value as Record<string, unknown>).max_rounds : undefined;
  if (typeof rounds === 'number' && Number.isInteger(rounds) && rounds > 0) return rounds;
  throw new UsageError(
    isMapping
      ? `Invalid loop.max_rounds "${asText(rounds)}" in ${label}: use a whole number above zero`
      : `loop: in ${label} must be a map with loop.max_rounds, a whole number above zero`,
    fileHint(label, 'set loop.max_rounds to a whole number above zero'),
  );
}

const isText = (value: unknown) => typeof value === 'string';
const isCount = (value: unknown) => typeof value === 'number' && Number.isInteger(value) && value > 0;

/** What an acceptance recorded as its `bound`: hashes by name, `own` always among them. */
function isBoundTo(value: unknown): boolean {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const bound = value as Record<string, unknown>;
  return isText(bound.own) && Object.values(bound).every((hash) => hash === null || isText(hash));
}

function isDecision2(entry: unknown): entry is Decision2 {
  if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) return false;
  const d = entry as Record<string, unknown>;
  return (
    isCount(d.seq) &&
    isCount(d.n) &&
    isText(d.by) &&
    isText(d.at) &&
    isRecordedAnswer(d.decision) &&
    (d.reason === undefined || isText(d.reason)) &&
    isText(d.intent) &&
    isText(d.spec) &&
    (d.run === undefined || isCount(d.run)) &&
    (d.state === undefined || (isText(d.state) && d.state !== '')) &&
    (d.files === undefined || d.files === 'verified' || d.files === 'changed' || d.files === 'unknown') &&
    (d.bound === undefined || isBoundTo(d.bound))
  );
}

/** The `reviews:` entries of a change; a malformed one is a broken project file. */
function readDecisions(value: unknown, label: string): Decision2[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) throw new UsageError(`reviews: in ${label} must be a list`, fileHint(label, 'restore the reviews: entries the owner recorded'));
  const bad = value.findIndex((entry) => !isDecision2(entry));
  if (bad >= 0) {
    throw new UsageError(
      `Invalid reviews: entry ${bad + 1} in ${label}: an acceptance needs seq, n, by, at, decision, intent and spec`,
      fileHint(label, 'restore the reviews: entries the owner recorded'),
    );
  }
  return value as Decision2[];
}

/** Write risk, approvals and acceptances back, leaving every other key and comment alone. */
export function saveChange(change: Change): void {
  change.doc.set('id', change.id);
  change.doc.set('risk', change.risk);
  change.doc.set('approvals', [...change.bootstrapApprovals, ...change.approvals]);
  if (change.decisions.length > 0 || change.doc.has('reviews')) {
    change.doc.set('reviews', change.decisions);
  }
  writeAtomic(join(change.dir, 'change.yaml'), change.doc.toString({ lineWidth: 0 }));
}

export function nextSeq(change: Change): number {
  const seqs = [...change.approvals, ...change.decisions].map((entry) => entry.seq);
  return Math.max(0, ...seqs) + 1;
}

/** The files a capability folder in a change may hold: a complete intent or a delta. */
export const CAPABILITY_FILES = ['intent.md', 'delta.md'] as const;

/**
 * File names Intent Verification Kit reads or writes in a capability folder, in a change or under
 * `ivk/intents`. No segment of a capability path may be one of them: a
 * capability `a/intent.md` would need a folder where `a` has its file.
 */
export const RESERVED_CAPABILITY_NAMES = ['intent.md', 'delta.md', 'spec.md', 'capability.yaml'] as const;

/**
 * The first segment of `capability` that is a reserved file name in any case, as
 * written, or undefined. Case-insensitive: on a case-insensitive file system
 * `Intent.md` is the same entry as `intent.md`.
 */
export function reservedSegment(capability: string): string | undefined {
  return capability
    .split('/')
    .find((segment) => (RESERVED_CAPABILITY_NAMES as readonly string[]).includes(segment.toLowerCase()));
}

/** Why `capability` is refused, as `new` says it, or undefined when its name is free. */
export function reservedNameMessage(capability: string): string | undefined {
  const name = reservedSegment(capability);
  return name === undefined
    ? undefined
    : `"${name}" is a file name Intent Verification Kit uses in a capability folder and cannot be a capability name`;
}

/**
 * Capability paths (relative to `intents/`, with `/`) that have an `intent.md` or a
 * `delta.md` under `dir`, each once. `names` replaces those two file names, for `specs/`.
 */
export function capabilitiesUnder(dir: string, names: readonly string[] = CAPABILITY_FILES): string[] {
  const found = new Set<string>();
  const walk = (current: string, prefix: string) => {
    if (!existsSync(current)) return;
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) walk(join(current, entry.name), rel);
      else if (names.includes(entry.name) && prefix) found.add(prefix);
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
    throw new UsageError(`Cannot read ${label}: ${reason}`, fileHint(label, 'make the file readable'));
  }
}

/**
 * Which of `intent.md` and `delta.md` a capability folder holds as files. A folder
 * named `delta.md` is a nested capability, not a delta.
 */
export function capabilityFilesIn(folder: string): Array<(typeof CAPABILITY_FILES)[number]> {
  return CAPABILITY_FILES.filter((name) => isFile(join(folder, name)));
}

/** The canonical folder of a capability where it lives: the flat layout or its context (`src/context/layout.ts`). */
export function canonicalDir(root: string, capability: string): string {
  return capabilityDir(root, capability);
}
