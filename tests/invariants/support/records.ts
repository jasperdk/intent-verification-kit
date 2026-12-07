import fc from 'fast-check';
import type { Approval, Change, Decision2 } from '../../../src/change/load.js';
import type { Hashes } from '../../../src/change/hashes.js';
import type { Risk } from '../../../src/intent/types.js';
import type { VerifyRun } from '../../../src/verify/record.js';

/**
 * Generators of the records the gates read, made directly instead of through the
 * commands: sequence numbers are small so that they tie, and hashes come from three
 * values, one of them common, so that both matches and mismatches occur. No command would write most of
 * these combinations; the gates must hold their order for all of them.
 */

// Weighted towards one value: a gate opens only when several records agree with the
// files as they are, and evenly drawn hashes would almost never agree.
const hash = fc.oneof({ weight: 8, arbitrary: fc.constant('h1') }, { weight: 1, arbitrary: fc.constant('h2') }, { weight: 1, arbitrary: fc.constant('h3') });
const seq = fc.integer({ min: 1, max: 6 });
const at = fc.integer({ min: 0, max: 5 }).map((n) => `2026-01-01T00:00:0${n}.000Z`);
const by = fc.constant('test:reviewer');

export const risk: fc.Arbitrary<Risk> = fc.constantFrom('low', 'standard', 'high');

export const hashes: fc.Arbitrary<Hashes> = fc.record({ approval: hash, base: hash, intent: hash, spec: hash });

const approval: fc.Arbitrary<Approval> = fc.record({ seq, step: fc.constant('intent' as const), by, at, digest: hash, base: hash });

const decision: fc.Arbitrary<Decision2> = fc.record(
  {
    seq,
    n: fc.integer({ min: 1, max: 4 }),
    by,
    at,
    // Old and new answers alike: an acceptance recorded before decision-words is read as before.
    decision: fc.constantFrom('accept', 'accept', 'accept-with-gaps', 'fix', 'revise-intent', 'accept-deviation', 'correct', 'reopen'),
    reason: fc.constant('because'),
    intent: hash,
    spec: hash,
    run: fc.integer({ min: 1, max: 4 }),
  },
  { requiredKeys: ['seq', 'n', 'by', 'at', 'decision', 'intent', 'spec'] },
);

const run: fc.Arbitrary<VerifyRun> = fc.record({
  n: fc.integer({ min: 1, max: 4 }),
  at,
  by: fc.constantFrom('verify' as const, 'archive' as const),
  intent: hash,
  spec: hash,
  checks: fc.constant(2),
  passed: fc.integer({ min: 0, max: 2 }),
  failed: fc.integer({ min: 0, max: 2 }),
  unchecked: fc.constant(0),
  ok: fc.boolean(),
});

export interface Records {
  risk: Risk;
  hashes: Hashes;
  approvals: Approval[];
  decisions: Decision2[];
  runs: VerifyRun[];
}

export const records: fc.Arbitrary<Records> = fc.record({
  risk,
  hashes,
  approvals: fc.array(approval, { maxLength: 3 }),
  decisions: fc.array(decision, { maxLength: 3 }),
  runs: fc.array(run, { maxLength: 3 }),
});

/** The part of a `flow: 2` change the gates read, as a `Change`. Nothing here is on disk. */
export function changeOf(r: Pick<Records, 'risk' | 'approvals' | 'decisions'>): Change {
  return {
    id: 'f',
    root: '',
    dir: '',
    risk: r.risk,
    implementer: 'agent:test',
    performers: {},
    approvals: r.approvals,
    reviews: [],
    bootstrapApprovals: [],
    flow: 2,
    corrects: [],
    capabilities: [],
    decisions: r.decisions,
  } as unknown as Change;
}

export const showRecords = ([r]: [Records]): string =>
  [
    `risk ${r.risk}; hashes now: approval ${r.hashes.approval}, base ${r.hashes.base}, intent ${r.hashes.intent}, spec ${r.hashes.spec}`,
    ...r.approvals.map((a) => `approval seq ${a.seq} of ${a.digest} on base ${a.base}`),
    ...r.decisions.map((d) => `decision seq ${d.seq}: ${d.decision} of intent ${d.intent}, spec ${d.spec}`),
    ...r.runs.map((v) => `run ${v.n}: ${v.ok ? 'passed' : 'failed'} on intent ${v.intent}, spec ${v.spec}`),
  ].join('\n');
