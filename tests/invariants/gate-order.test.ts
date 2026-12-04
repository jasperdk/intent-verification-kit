import fc from 'fast-check';
import { test } from 'vitest';
import { flowGates } from '../../src/change/gates.js';
import { changeOf, records, showRecords } from './support/records.js';
import { checkInvariant } from './support/run.js';

// gate-order: no gate is open after a closed one. Archive open implies review open
// and intent open; at high risk review open implies intent open.
test('a later gate is never open while an earlier one is closed, for any records', () => {
  const reach = { 'archive-open': 0, 'review-open-at-high': 0, 'intent-closed': 0, 'tied-sequence-numbers': 0 };

  const property = fc.property(records, (r) => {
    const gates = flowGates(changeOf(r), r.hashes, r.runs, r.risk);

    if (gates.archive.open) reach['archive-open'] += 1;
    if (r.risk === 'high' && gates.review.open) reach['review-open-at-high'] += 1;
    if (!gates.intent.open) reach['intent-closed'] += 1;
    if (r.approvals.some((a) => r.decisions.some((d) => d.seq === a.seq))) reach['tied-sequence-numbers'] += 1;

    if (gates.archive.open && !gates.review.open) throw new Error('archive is open while review is closed');
    if (gates.archive.open && !gates.intent.open) throw new Error('archive is open while intent is closed');
    if (r.risk === 'high' && gates.review.open && !gates.intent.open) {
      throw new Error('review is open at high risk while intent is closed');
    }
  });

  checkInvariant('gate-order', property, { runs: 2000, reach, show: showRecords });
});
