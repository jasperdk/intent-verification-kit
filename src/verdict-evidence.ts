import type { LedgerRow } from './ledger.js';

/** A share printed with what it is taken from; `percent` is `null` below `MIN_VERDICTS`. */
export interface Share {
  count: number;
  of: number;
  percent: number | null;
}

/** Where a class stands against IDD's thresholds; Intent Verification Kit does not adopt them. */
export type Standing = 'fewer-than-20' | 'below-85' | '85-over-20' | '95-over-50';

/**
 * The verdict figures of one effective risk class. Counts only: nothing per
 * implementer or person. Reported, never acted on.
 */
export interface VerdictRates {
  risk: string;
  archived: number;
  /** Archived changes with a verdict: the sample. */
  verdicts: number;
  /** Archived changes without a verdict; never counted as met. */
  unknown: number;
  /** Latest verdict `met`, over the changes with a verdict; rounded down. */
  met: Share;
  /** Corrected by a later archived change, over the archived changes. */
  corrected: Share;
  /** Against IDD's thresholds: met counts a change only when no later change corrected it. */
  standing: { met: number; of: number; level: Standing };
}

/** Fewer verdicts than this in a class show counts and no percentage. */
export const MIN_VERDICTS = 5;
const RISK_ORDER = ['low', 'standard', 'high'];

/** `numerator * 100 >= percent * denominator`, without rounding. */
const atLeast = (count: number, of: number, percent: number) => count * 100 >= percent * of;

function standingOf(met: number, of: number): Standing {
  if (of < 20) return 'fewer-than-20';
  if (of >= 50 && atLeast(met, of, 95)) return '95-over-50';
  if (atLeast(met, of, 85)) return '85-over-20';
  return 'below-85';
}

/** Verdict figures per effective risk class: `low`, `standard`, `high`, then others in order of appearance. */
export function verdictRates(rows: LedgerRow[]): VerdictRates[] {
  const tallies = new Map<string, { archived: number; verdicts: number; met: number; corrected: number; clean: number }>();
  for (const row of rows) {
    const risk = row.risk === '' ? 'unknown' : row.risk;
    let t = tallies.get(risk);
    if (!t) {
      t = { archived: 0, verdicts: 0, met: 0, corrected: 0, clean: 0 };
      tallies.set(risk, t);
    }
    const corrected = row.correctedBy.length > 0;
    t.archived += 1;
    if (corrected) t.corrected += 1;
    if (row.verdict !== null) t.verdicts += 1;
    if (row.verdict === 'met') {
      t.met += 1;
      if (!corrected) t.clean += 1;
    }
  }
  const out: VerdictRates[] = [];
  for (const [risk, t] of tallies) {
    const shown = t.verdicts >= MIN_VERDICTS;
    out.push({
      risk,
      archived: t.archived,
      verdicts: t.verdicts,
      unknown: t.archived - t.verdicts,
      met: { count: t.met, of: t.verdicts, percent: shown ? Math.floor((100 * t.met) / t.verdicts) : null },
      corrected: { count: t.corrected, of: t.archived, percent: shown ? Math.round((100 * t.corrected) / t.archived) : null },
      standing: { met: t.clean, of: t.verdicts, level: standingOf(t.clean, t.verdicts) },
    });
  }
  const rank = (risk: string) => (RISK_ORDER.includes(risk) ? RISK_ORDER.indexOf(risk) : RISK_ORDER.length);
  return out.sort((a, b) => rank(a.risk) - rank(b.risk));
}

export const VERDICT_RATES_HEADING =
  "Verdicts per risk class, against IDD's thresholds (85% over 20, 95% over 50), which Intent Verification Kit does not adopt:";

const STANDING_WORDS: Record<Standing, string> = {
  'fewer-than-20': 'fewer than 20 verdicts',
  'below-85': 'below 85%',
  '85-over-20': 'at or above 85% over 20 or more',
  '95-over-50': 'at or above 95% over 50 or more',
};

const share = (s: Share) => `${s.count} of ${s.of}${s.percent === null ? '' : ` (${s.percent}%)`}`;

export function formatVerdictRates(c: VerdictRates): string {
  return (
    `${c.risk}: archived ${c.archived}, verdicts ${c.verdicts}, met ${share(c.met)}, ` +
    `corrected ${share(c.corrected)}, unknown ${c.unknown}; IDD's thresholds: ` +
    `${STANDING_WORDS[c.standing.level]}, met and not corrected ${c.standing.met} of ${c.standing.of}`
  );
}
