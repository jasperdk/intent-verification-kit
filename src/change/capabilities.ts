import { placeOf } from './load.js';
import { readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { INTENT_SCHEMA, intentSchema, isOldFormat } from '../intent/intent-file.js';
import { applySectionDelta, capabilityFileIssues, checkSectionDelta, parseSectionDelta } from '../intent/section-delta.js';
import type { Schema } from '../intent/sections.js';
import { SPEC_SCHEMA } from '../intent/spec-file.js';
import type { Issue, Risk } from '../intent/types.js';
import { higherRisk, UsageError } from '../project.js';
import { riskPolicy } from '../risk-policy.js';
import { canonicalDir, capabilitiesUnder, type Change, readIfExists } from './load.js';
import { storedRisk } from './merged.js';
import { fileHint } from '../hints.js';
import { isCanonical } from './risk-statements.js';
import { contextNames, placeDir } from '../context/layout.js';

/**
 * What one file of a capability (its intent or its spec) will be once a `flow: 2`
 * change is archived.
 */
export interface MergedFile {
  /** `file`: a complete file in the change; `delta`: the canonical file with the change's delta applied. */
  source: 'file' | 'delta' | 'canonical' | 'none';
  /** Project-relative, `/`-separated path of the file it comes from: the delta when there is one. */
  file: string | null;
  /** The merged text; `null` when there is none or the delta cannot be applied. */
  text: string | null;
  /** The canonical file's text as it is now. */
  canonical: string | null;
  issues: Issue[];
}

export interface MergedCapability {
  capability: string;
  /** The capability has a canonical intent now. */
  exists: boolean;
  /** The canonical intent is in the old format (`Success Criteria`). */
  oldFormat: boolean;
  intent: MergedFile;
  spec: MergedFile;
}

const sortedUnique = (items: string[]) => [...new Set(items)].sort();

/**
 * Every capability a change touches: `intents/` ∪ `specs/` ∪ `capabilities:` ∪ the
 * capabilities its risk statements name that have a canonical intent, sorted. A statement
 * for a capability without one is reported by `validate` and refused by `archive`.
 */
export function touchedCapabilities(change: Change): string[] {
  return sortedUnique([
    ...capabilitiesUnder(join(change.dir, 'intents')),
    ...capabilitiesUnder(join(change.dir, 'specs'), ['spec.md', 'delta.md']),
    ...change.capabilities,
    ...Object.keys(placeOf(change)),
    ...(change.riskStatements ?? []).map((s) => s.capability).filter((capability) => isCanonical(change.root, capability)),
  ]);
}

/** What an empty change lacks, for messages (first-run). */
export const EMPTY_WHAT = 'it has no intent, no spec, no named capability and no risk statement';

/**
 * Whether a change changes nothing: no capability under `intents/` or `specs/`, none
 * under `capabilities:`, and no risk statement (first-run). Any one of them is enough.
 */
export function isEmptyChange(change: Change): boolean {
  const statements = change.riskStatementsValue;
  return touchedCapabilities(change).length === 0 && !(Array.isArray(statements) && statements.length > 0);
}

/** Why an empty change is reported, as one sentence. */
export const emptyReason = (id: string) => `${id} changes nothing: ${EMPTY_WHAT}.`;

/**
 * Every capability folder that holds an `intent.md` file, in the flat layout and in each context, sorted. No
 * `ivk/intents` folder means none; a folder that cannot be listed is a broken
 * project: a UsageError naming it.
 */
export function canonicalCapabilities(root: string): string[] {
  return [...new Set([null, ...contextNames(root)].flatMap((context) => capabilitiesAt(root, placeDir(root, context))))].sort();
}

function capabilitiesAt(root: string, top: string): string[] {
  try {
    if (!statSync(top).isDirectory()) return [];
  } catch (cause) {
    if ((cause as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw unreadable(root, top, cause);
  }
  const found: string[] = [];
  const walk = (dir: string, prefix: string) => {
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch (cause) {
      throw unreadable(root, dir, cause);
    }
    for (const entry of entries) {
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) walk(join(dir, entry.name), rel);
      else if (entry.isFile() && entry.name === 'intent.md' && prefix) found.push(prefix);
    }
  };
  walk(top, '');
  return found.sort();
}

function unreadable(root: string, path: string, cause: unknown): UsageError {
  const reason = cause instanceof Error ? cause.message.split('\n')[0] : String(cause);
  const label = relative(root, path).split(sep).join('/');
  return new UsageError(`Cannot read ${label}: ${reason}`, fileHint(label, 'make the file readable'));
}

const error = (code: string, message: string): Issue => ({ level: 'error', code, message });

interface Kind {
  noun: 'intent' | 'spec';
  folder: 'intents' | 'specs';
  complete: 'intent.md' | 'spec.md';
  schema: Schema;
}

const INTENT: Kind = { noun: 'intent', folder: 'intents', complete: 'intent.md', schema: INTENT_SCHEMA };
const SPEC: Kind = { noun: 'spec', folder: 'specs', complete: 'spec.md', schema: SPEC_SCHEMA };

/** The text of a canonical file of a capability, or `null` when it has none. */
export type CanonicalText = (capability: string, name: 'intent.md' | 'spec.md') => string | null;

function mergeFile(change: Change, capability: string, kind: Kind, oldFormat: boolean, canonicalText: CanonicalText): MergedFile {
  const { root } = change;
  const folder = join(change.dir, kind.folder, ...capability.split('/'));
  const canonicalFile = join(canonicalDir(root, capability), kind.complete);
  const projectPath = (file: string) => relative(root, file).split(sep).join('/');
  // An old-format capability has no canonical spec to build on.
  const canonical = canonicalText(capability, kind.complete);
  const base = oldFormat ? null : canonical;
  const complete = readIfExists(join(folder, kind.complete));
  const delta = readIfExists(join(folder, 'delta.md'));

  const both =
    complete !== null && delta !== null
      ? kind === INTENT
        ? capabilityFileIssues(['intent.md', 'delta.md'])
        : [
            error(
              'intent-and-delta',
              'The capability folder holds both spec.md and delta.md: keep a complete spec.md or a delta.md, not both.',
            ),
          ]
      : [];

  if (complete !== null) {
    const file = projectPath(join(folder, delta !== null ? 'delta.md' : kind.complete));
    return { source: 'file', file, text: complete, canonical, issues: both };
  }

  if (delta !== null) {
    const file = projectPath(join(folder, 'delta.md'));
    if (oldFormat) {
      return {
        source: 'delta',
        file,
        text: null,
        canonical,
        issues: [
          error(
            'delta-against-old-format',
            `The canonical intent of "${capability}" is in the old format: a delta cannot apply to it. Write a complete ${kind.complete}.`,
          ),
        ],
      };
    }
    // An intent delta may replace a project section the risk policy names.
    const schema = kind === INTENT ? intentSchema(riskPolicy(root)) : kind.schema;
    const parsed = parseSectionDelta(delta, schema);
    return {
      source: 'delta',
      file,
      text: base === null ? null : applySectionDelta(base, parsed, schema),
      canonical,
      issues: checkSectionDelta(parsed, base, schema),
    };
  }

  if (oldFormat) {
    return {
      source: kind === INTENT ? 'canonical' : 'none',
      file: kind === INTENT ? projectPath(canonicalFile) : null,
      text: kind === INTENT ? canonical : null,
      canonical,
      issues: [
        error(
          'old-format-needs-complete-files',
          `The canonical intent of "${capability}" is in the old format: the change must supply a complete intent.md and spec.md for it.`,
        ),
      ],
    };
  }

  if (canonical !== null) {
    return { source: 'canonical', file: projectPath(canonicalFile), text: canonical, canonical, issues: [] };
  }

  return {
    source: 'none',
    file: null,
    text: null,
    canonical: null,
    issues:
      kind === INTENT
        ? [
            error(
              'spec-without-intent',
              `"${capability}" has no intent: neither the change nor ivk/intents holds an intent.md for it.`,
            ),
          ]
        : [],
  };
}

/**
 * Every capability a `flow: 2` change touches, with its merged intent and spec. The
 * canonical files are read from the project unless `canonicalText` gives them: for an
 * archived change, what they were before its archive replaced them.
 */
export function mergedCapabilities(
  change: Change,
  canonicalText: CanonicalText = (capability, name) => readIfExists(join(canonicalDir(change.root, capability), name)),
): MergedCapability[] {
  return touchedCapabilities(change).map((capability) => {
    const canonical = canonicalText(capability, 'intent.md');
    const oldFormat = canonical !== null && isOldFormat(canonical);
    return {
      capability,
      exists: canonical !== null,
      oldFormat,
      intent: mergeFile(change, capability, INTENT, oldFormat, canonicalText),
      spec: mergeFile(change, capability, SPEC, oldFormat, canonicalText),
    };
  });
}

/** The higher of the change's risk and the stored risk of every existing capability it touches. */
export function effectiveRisk(change: Change): Risk {
  return touchedCapabilities(change).reduce<Risk>((risk, capability) => {
    const exists = readIfExists(join(canonicalDir(change.root, capability), 'intent.md')) !== null;
    return higherRisk(risk, storedRisk(change, capability, exists));
  }, change.risk);
}
