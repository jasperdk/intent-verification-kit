import { canonicalLabel } from '../context/layout.js';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { Issue, Risk } from '../intent/types.js';
import { asRisk, defaultRisk, higherRisk, readYaml, RISKS } from '../project.js';
import { canonicalDir, isCapabilityPath } from './load.js';

/**
 * A risk statement (`risk_statements:` in `change.yaml`): an approved change states the
 * risk a capability is stored with once it is archived. `from` is the capability's
 * `currentRisk` as the owner saw it; `to` is at most `from`.
 */
export interface RiskStatement {
  capability: string;
  from: Risk;
  to: Risk;
  reason: string;
}

const isRiskName = (value: unknown): value is Risk => typeof value === 'string' && (RISKS as readonly string[]).includes(value);
const isEntry = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const KEYS = ['capability', 'from', 'to', 'reason'];

/** Whether one entry of `risk_statements:` is well-formed. */
function wellFormed(entry: unknown): entry is RiskStatement {
  return (
    isEntry(entry) &&
    Object.keys(entry).every((key) => KEYS.includes(key)) &&
    typeof entry.capability === 'string' &&
    isCapabilityPath(entry.capability) &&
    isRiskName(entry.from) &&
    isRiskName(entry.to) &&
    typeof entry.reason === 'string' &&
    entry.reason.trim() !== ''
  );
}

/** The well-formed statements of `risk_statements:`, in file order; never throws. */
export function readRiskStatements(value: unknown): RiskStatement[] {
  if (!Array.isArray(value)) return [];
  return value.filter(wellFormed).map(({ capability, from, to, reason }) => ({ capability, from, to, reason: reason.trim() }));
}

/** The capability has a canonical intent. */
export const isCanonical = (root: string, capability: string) => existsSync(join(canonicalDir(root, capability), 'intent.md'));

/**
 * The risk a capability is stored with as it is: its `capability.yaml`, or, when none is
 * stored, `fallback` (the gates give the policy source's `default_risk`, policy-gate-gaps) or
 * the project default. It leaves out the risk of any change.
 */
export function currentRisk(root: string, capability: string, fallback?: Risk): Risk {
  const label = `${canonicalLabel(root, capability)}/capability.yaml`;
  const file = join(canonicalDir(root, capability), 'capability.yaml');
  const value = existsSync(file) ? readYaml(file, label).risk : undefined;
  return value === undefined ? (fallback ?? defaultRisk(root)) : asRisk(value, label);
}

/** The statement a change makes about a capability, if any. */
export const statementFor = (statements: readonly RiskStatement[], capability: string) =>
  statements.find((s) => s.capability === capability);

/** Each statement whose `from` is no longer the capability's `currentRisk`, in words. */
export function movedStatements(root: string, statements: readonly RiskStatement[]): string[] {
  return statements
    .filter((s) => isCanonical(root, s.capability))
    .flatMap((s) => {
      const now = currentRisk(root, s.capability);
      return now === s.from ? [] : [`${s.capability} is ${now}, the approval saw ${s.from}`];
    });
}

const error = (code: string, message: string): Issue => ({ level: 'error', code, message });
const warning = (code: string, message: string): Issue => ({ level: 'warning', code, message });

/**
 * What `validate` says about `risk_statements:`. Errors are mistakes in the file itself;
 * warnings are what another change's archive can cause, so they never block other work.
 */
export function riskStatementIssues(root: string, value: unknown): Issue[] {
  if (value === undefined || value === null) return [];
  const shape = 'write a list of entries with "capability", "from", "to" (low, standard or high) and a "reason" that is not empty';
  if (!Array.isArray(value)) return [error('risk-statement-invalid', `risk_statements is not a list: ${shape}.`)];
  const issues: Issue[] = [];
  const seen = new Set<string>();
  value.forEach((entry, i) => {
    if (!wellFormed(entry)) {
      issues.push(error('risk-statement-invalid', `risk_statements entry ${i + 1} is not a risk statement: ${shape}.`));
      return;
    }
    if (seen.has(entry.capability)) {
      issues.push(error('risk-statement-invalid', `risk_statements names "${entry.capability}" more than once: keep one statement per capability.`));
      return;
    }
    seen.add(entry.capability);
    if (higherRisk(entry.to, entry.from) !== entry.from) {
      issues.push(error('risk-statement-raises', `The risk statement for "${entry.capability}" raises it from ${entry.from} to ${entry.to}: a statement only lowers a stored risk or keeps it.`));
      return;
    }
    if (!isCanonical(root, entry.capability)) {
      issues.push(warning('risk-statement-unknown', `The risk statement names "${entry.capability}", which has no canonical intent: archive refuses it.`));
      return;
    }
    const now = currentRisk(root, entry.capability);
    if (now !== entry.from) {
      issues.push(warning('risk-statement-moved', `The risk statement for "${entry.capability}" says it is ${entry.from}, but it is stored at ${now} now: the intent gate stays closed until the owner approves again.`));
    }
  });
  return issues;
}
