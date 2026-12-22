import type { Risk } from '../intent/types.js';
import { higherRisk } from '../project.js';
import type { Change } from './load.js';
import { sourceDefaultRisk } from './policy.js';
import { currentRisk, statementFor } from './risk-statements.js';

/**
 * The risk a change is held to for a capability: its `currentRisk` raised by the change's
 * risk, or the change's risk for a new capability. A risk statement does not lower it. A
 * capability without a stored risk counts at the policy source's `default_risk`, so a branch's
 * own config raises no class (policy-gate-gaps).
 */
export function storedRisk(change: Pick<Change, 'root' | 'risk' | 'policyFrom'>, capability: string, exists: boolean): Risk {
  return exists ? higherRisk(currentRisk(change.root, capability, sourceDefaultRisk(change) ?? undefined), change.risk) : change.risk;
}

/**
 * The risk `archive` writes for a capability: what an approved risk statement of the
 * change states for it, otherwise `storedRisk`.
 */
export function archivedRisk(change: Pick<Change, 'root' | 'risk' | 'riskStatements'>, capability: string, exists: boolean): Risk {
  const statement = exists ? statementFor(change.riskStatements ?? [], capability) : undefined;
  return statement?.to ?? storedRisk(change, capability, exists);
}
