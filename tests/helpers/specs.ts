import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { mergedCapabilities } from '../../src/change/capabilities.js';
import { loadChange } from '../../src/change/load.js';
import { REPO, repoFile } from './docs.js';

/**
 * The spec of every capability of this repository, by capability: the canonical one, or,
 * while the change `id` is open, the one it will leave. A change that deletes or renames
 * tests alters the checks that name them, and until it is archived only its own specs say so.
 */
export function specsWith(id: string): Map<string, string> {
  const specs = new Map(
    readdirSync(join(REPO, 'openintend/intents')).map((name): [string, string] => [name, repoFile(`openintend/intents/${name}/spec.md`)]),
  );
  if (existsSync(join(REPO, 'openintend/changes', id))) {
    for (const merged of mergedCapabilities(loadChange(REPO, id))) if (merged.spec.text !== null) specs.set(merged.capability, merged.spec.text);
  }
  return specs;
}

/** The specs every open change will leave, as `[capability, spec]`: a test renamed there is named by its own spec until it is archived. */
export function openSpecs(): Array<[string, string]> {
  const ids = readdirSync(join(REPO, 'openintend/changes')).filter((id) => existsSync(join(REPO, 'openintend/changes', id, 'change.yaml')));
  return ids.flatMap((id) =>
    mergedCapabilities(loadChange(REPO, id)).flatMap((merged): Array<[string, string]> => (merged.spec.text === null ? [] : [[merged.capability, merged.spec.text]])),
  );
}
