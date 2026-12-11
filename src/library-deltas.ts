import { INTENT_SCHEMA } from './intent/intent-file.js';
import { checkSectionDelta, parseSectionDelta, type SectionDelta } from './intent/section-delta.js';
import { SPEC_SCHEMA } from './intent/spec-file.js';
import type { Issue } from './intent/types.js';

/** What a delta changes: an intent (`intents/<capability>/delta.md`) or a spec (`specs/<capability>/delta.md`). */
export type DeltaKind = 'intent' | 'spec';

const SCHEMAS = { intent: INTENT_SCHEMA, spec: SPEC_SCHEMA } as const;

/** Parse a delta. Never throws: what cannot be placed is kept for `checkDelta` to report. */
export function parseDelta(markdown: string, kind: DeltaKind): SectionDelta {
  return parseSectionDelta(markdown, SCHEMAS[kind]);
}

/**
 * The issues of a delta against the canonical `intent.md` or `spec.md` it changes, as
 * `validate` reports them; `canonicalText` is `null` when the capability has none.
 */
export function checkDelta(delta: SectionDelta, canonicalText: string | null, kind: DeltaKind): Issue[] {
  return checkSectionDelta(delta, canonicalText, SCHEMAS[kind]);
}
