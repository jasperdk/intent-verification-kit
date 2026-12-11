import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { Risk } from '../intent/types.js';
import { asRisk, defaultRisk, higherRisk, readYaml } from '../project.js';
import { canonicalDir, type Change } from './load.js';

/** The risk a capability will be stored with: never lower than it has now. */
export function storedRisk(change: Pick<Change, 'root' | 'risk'>, capability: string, exists: boolean): Risk {
  if (!exists) return change.risk;
  const label = `openintend/intents/${capability}/capability.yaml`;
  const file = join(canonicalDir(change.root, capability), 'capability.yaml');
  const current = existsSync(file) ? readYaml(file, label).risk : undefined;
  return higherRisk(current === undefined ? defaultRisk(change.root) : asRisk(current, label), change.risk);
}
