import { existsSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { applyDelta, capabilityFileIssues, checkDelta, parseDelta } from '../intent/delta.js';
import { parseIntent } from '../intent/parse.js';
import type { Issue, Risk } from '../intent/types.js';
import { asRisk, defaultRisk, higherRisk, readYaml } from '../project.js';
import { canonicalDir, capabilitiesUnder, type Change, readIfExists } from './load.js';

/** What a capability's intent will be once the change is archived. */
export interface MergedIntent {
  capability: string;
  source: 'intent' | 'delta';
  /** Project-relative, `/`-separated path of the change's file: the delta when there is one. */
  file: string;
  /** The complete file, or the canonical intent with the delta applied ('' when there is no canonical). */
  text: string;
  /** The canonical intent text as it is now. */
  canonical: string | null;
  /** Delta issues; empty for a complete file. */
  issues: Issue[];
  /** The capability has a canonical intent now. */
  exists: boolean;
}

/**
 * Merge one capability folder of a change. `changeDir` is the change's folder;
 * nothing here needs `change.yaml`, so `validate` can use it on any change folder.
 */
export function mergedIntent(root: string, changeDir: string, capability: string): MergedIntent {
  const folder = join(changeDir, 'intents', ...capability.split('/'));
  const projectPath = (name: string) => relative(root, join(folder, name)).split(sep).join('/');
  const names = existsSync(folder) ? readdirSync(folder) : [];
  const canonical = readIfExists(join(canonicalDir(root, capability), 'intent.md'));
  const exists = canonical !== null;
  const complete = readIfExists(join(folder, 'intent.md'));
  const fileIssues = capabilityFileIssues(names);

  if (complete !== null) {
    return {
      capability,
      source: 'intent',
      file: projectPath(names.includes('delta.md') ? 'delta.md' : 'intent.md'),
      text: complete,
      canonical,
      issues: fileIssues,
      exists,
    };
  }

  const delta = parseDelta(readIfExists(join(folder, 'delta.md')) ?? '');
  return {
    capability,
    source: 'delta',
    file: projectPath('delta.md'),
    text: canonical === null ? '' : applyDelta(canonical, delta),
    canonical,
    issues: [...fileIssues, ...checkDelta(delta, canonical === null ? null : parseIntent(canonical))],
    exists,
  };
}

/** Every capability of a change, merged, sorted by capability. */
export function mergedIntents(change: Change): MergedIntent[] {
  return capabilitiesUnder(join(change.dir, 'intents')).map((capability) =>
    mergedIntent(change.root, change.dir, capability),
  );
}

/** The risk a capability will be stored with: never lower than it has now. */
export function storedRisk(change: Pick<Change, 'root' | 'risk'>, capability: string, exists: boolean): Risk {
  if (!exists) return change.risk;
  const label = `openintend/intents/${capability}/capability.yaml`;
  const file = join(canonicalDir(change.root, capability), 'capability.yaml');
  const current = existsSync(file) ? readYaml(file, label).risk : undefined;
  return higherRisk(current === undefined ? defaultRisk(change.root) : asRisk(current, label), change.risk);
}
