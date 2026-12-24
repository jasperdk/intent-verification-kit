import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { inZone, zonesIn } from '../guard/zones.js';
import { backtickPaths } from '../intent/draft-findings.js';
import { UsageError } from '../project.js';
import { touchedCapabilities } from './capabilities.js';
import { capabilitiesUnder, changesDir, loadChange } from './load.js';

/**
 * The changes in flight (draft-checks): the other open changes of the checkout that touch
 * a capability of a change, or name a zone path in a zone the change also names. A list for
 * the drafter to read, not a verdict: nothing here says whether two changes conflict, and a
 * change that is not in the checkout (an open pull request, another branch) is not seen.
 */
export interface InFlight {
  change: string;
  /** The capabilities both changes touch, sorted. */
  capabilities: string[];
  /** The `force_high` zones both changes name a path in, in the order the config lists them. */
  zones: string[];
}

/** The line that heads a list that is not empty. */
export const IN_FLIGHT_HEAD =
  'In flight (other open changes that share a capability or a zone; a list to read, it does not say whether they conflict):';
/** The line `status` prints when no other open change shares anything. */
export const IN_FLIGHT_NONE = 'In flight: no other open change shares a capability or a zone';

/** The open changes: folders under `changes/` with a `change.yaml`, except `archive`, sorted. */
function openIds(root: string): string[] {
  const dir = changesDir(root);
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && e.name !== 'archive' && existsSync(join(dir, e.name, 'change.yaml')))
    .map((e) => e.name)
    .sort();
}

/**
 * The capabilities an open change touches. A change whose `change.yaml` cannot be used (it
 * does not read, or is of the earlier workflow) is still in flight: it gives the
 * capabilities its `intents/` and `specs/` folders name.
 */
function capabilitiesOf(root: string, id: string): string[] {
  try {
    return touchedCapabilities(loadChange(root, id));
  } catch (cause) {
    if (!(cause instanceof UsageError)) throw cause;
    const dir = join(changesDir(root), id);
    return [...new Set([...capabilitiesUnder(join(dir, 'intents')), ...capabilitiesUnder(join(dir, 'specs'), ['spec.md', 'delta.md'])])].sort();
  }
}

/** The Markdown files under a folder, as absolute paths; a link is not followed. */
function markdownUnder(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return markdownUnder(full);
    return entry.isFile() && entry.name.endsWith('.md') ? [full] : [];
  });
}

/** The zones an open change names a path in: in its intent, spec, design or task list. */
function zonesOf(root: string, id: string, patterns: readonly string[]): Set<string> {
  const named = new Set<string>();
  if (patterns.length === 0) return named;
  const dir = join(changesDir(root), id);
  const files = [...markdownUnder(join(dir, 'intents')), ...markdownUnder(join(dir, 'specs')), join(dir, 'design.md'), join(dir, 'tasks.md')];
  for (const file of files) {
    let text: string;
    try {
      if (!statSync(file).isFile()) continue;
      text = readFileSync(file, 'utf8');
    } catch {
      continue;
    }
    for (const { path } of backtickPaths(text)) {
      const zone = inZone(patterns, path);
      if (zone !== undefined) named.add(zone);
    }
  }
  return named;
}

/** The changes in flight for the open change `id`, sorted by ID. Reads only. */
export function inFlight(root: string, id: string): InFlight[] {
  const patterns = zonesIn(root).patterns;
  const capabilities = new Set(capabilitiesOf(root, id));
  const zones = zonesOf(root, id, patterns);
  return openIds(root)
    .filter((other) => other !== id)
    .flatMap((other): InFlight[] => {
      const shared = capabilitiesOf(root, other).filter((capability) => capabilities.has(capability));
      const theirs = zones.size === 0 ? new Set<string>() : zonesOf(root, other, patterns);
      const sharedZones = patterns.filter((pattern) => zones.has(pattern) && theirs.has(pattern));
      return shared.length === 0 && sharedZones.length === 0 ? [] : [{ change: other, capabilities: shared, zones: [...new Set(sharedZones)] }];
    });
}

/** The list as `status` and `new` print it: a head line and one line per change; `[]` when nothing is in flight. */
export function inFlightLines(list: readonly InFlight[]): string[] {
  if (list.length === 0) return [];
  return [
    IN_FLIGHT_HEAD,
    ...list.map(({ change, capabilities, zones }) => {
      const parts = [
        ...(capabilities.length > 0 ? [`${capabilities.length === 1 ? 'capability' : 'capabilities'} ${capabilities.join(', ')}`] : []),
        ...(zones.length > 0 ? [`${zones.length === 1 ? 'zone' : 'zones'} ${zones.join(', ')}`] : []),
      ];
      return `  ${change}: ${parts.join('; ')}`;
    }),
  ];
}
