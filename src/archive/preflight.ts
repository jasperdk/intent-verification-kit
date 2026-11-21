import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { gateStatus, isAcceptance, latestReview } from '../change/approvals.js';
import { baseDigest, computeDigests, readDigestInputs } from '../change/digest.js';
import { canonicalDir, type Change, changesDir, STEPS } from '../change/load.js';
import { parseIntent } from '../intent/parse.js';
import type { Risk } from '../intent/types.js';
import { validateIntent } from '../intent/validate.js';
import type { LedgerEvent } from '../ledger.js';
import { asRisk, defaultRisk, higherRisk, readYaml } from '../project.js';

export interface ArchivePlan {
  capabilities: Array<{ capability: string; intent: string; risk: Risk }>;
  /** Where the change folder moves to. */
  target: string;
  event: LedgerEvent;
}

export type Preflight = { refusals: string[]; plan?: undefined } | { refusals: []; plan: ArchivePlan };

const isPerformer = (value: string) => value === 'human' || /^agent:\S+/.test(value);
const PERFORMED_STEPS = ['intent', 'design', 'tasks', 'implement'];

/** The risk a capability will be stored with: never lower than it has now. */
function storedRisk(change: Change, capability: string, exists: boolean): Risk {
  if (!exists) return change.risk;
  const label = `openintend/intents/${capability}/capability.yaml`;
  const file = join(canonicalDir(change.root, capability), 'capability.yaml');
  const current = existsSync(file) ? readYaml(file, label).risk : undefined;
  return higherRisk(current === undefined ? defaultRisk(change.root) : asRisk(current, label), change.risk);
}

/**
 * Everything that must hold before archive writes anything. Reads only.
 * Returns every refusal, not just the first.
 */
export function preflight(change: Change, now: Date): Preflight {
  const refusals: string[] = [];
  const inputs = readDigestInputs(change);
  const digests = computeDigests(inputs);

  if (inputs.intents.length === 0) refusals.push('the change has no intent files');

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

  const capabilities = inputs.intents.map(({ path, content }) => {
    const exists = existsSync(join(canonicalDir(change.root, path), 'intent.md'));
    const risk = storedRisk(change, path, exists);
    for (const issue of validateIntent(parseIntent(content), risk)) {
      if (issue.level === 'error') {
        refusals.push(`${path}: ${issue.code} at risk "${risk}": ${issue.message}`);
      }
    }
    return { capability: path, intent: content, risk };
  });

  const date = now.toISOString().slice(0, 10);
  const target = join(changesDir(change.root), 'archive', `${date}-${change.id}`);
  if (existsSync(target)) refusals.push(`the archive folder for ${date}-${change.id} already exists`);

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
