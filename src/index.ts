/**
 * The library entry point: what `import` of the package gives. Only what is named here
 * is the library; every other module of the package may change in any release.
 *
 * Named re-exports only, never `export *`, so nothing is exported by accident. Nothing
 * here records an approval, an acceptance, a review or a verdict, or saves a
 * `change.yaml`; `tests/public-interfaces.test.ts` fails if that changes.
 */

// Intent files: parse and validate.
export { parseIntentFile, validateIntentFile } from './intent/intent-file.js';
export type { IntentCheck, IntentFile } from './intent/intent-file.js';
export type { AcceptanceRule, ClassPolicy, RiskPolicy } from './risk-policy.js';

// Specs: parse and validate against their intent.
export { parseSpec, validateSpec } from './intent/spec-file.js';
export type { Baseline, Check, ConstraintCheck, ReplayMark, SpecCriterion, SpecFile, SpecScenario } from './intent/spec-file.js';

// Deltas of the earlier workflow: parse and check against the canonical intent they
// change. A flow 2 delta is read by `intent/section-delta.ts`, which is not exported.
export { checkDelta, parseDelta } from './intent/delta.js';
export type { Delta, DeltaItem, DeltaOperation, DeltaScenario, ItemAction, ItemOperation, ItemTarget, ReplaceOperation } from './intent/delta.js';

// Reading an open change.
export { loadChange } from './change/load.js';
export type { Answer, Approval, Change, Decision, Decision2, RecordedAnswer, ReviewRecord, Step } from './change/load.js';

// Shared types.
export type { Section, SectionDoc, SItem } from './intent/sections.js';
export type { Constraint, Criterion, Element, ElementName, Heading, IntentDoc, Issue, Range, Risk, Scenario } from './intent/types.js';
