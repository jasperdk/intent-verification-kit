/**
 * The reference model of a `flow: 2` change: what the documentation (`README.md` and
 * the pages under `docs/`) says must be true after
 * a sequence of workflow steps, in a handful of counters.
 *
 * It is written from the rules, not from the code under test. It imports nothing from
 * `src/`, never mentions the reason a gate gives for being closed, and does not
 * follow the order in which the gate code makes its checks. Each rule below names the
 * sentence of the documentation it restates; `INVARIANTS.md` lists them side by side.
 *
 * Time is a step counter: every step that happens gets the next tick, so "after" is
 * a comparison of two numbers. A file is a counter too: every edit gives it a number
 * it never had before, so "the same content" is the same number.
 */

export type Risk = 'low' | 'standard' | 'high';
export type Decision = 'accept' | 'accept-with-gaps' | 'fix' | 'revise-intent';

const ORDER: Record<Risk, number> = { low: 0, standard: 1, high: 2 };

export const higher = (a: Risk, b: Risk): Risk => (ORDER[a] >= ORDER[b] ? a : b);

/**
 * What was seen of the merged intent and spec: one counter per edit of the change's own
 * intent and spec, and two for a capability the change only touches, which the archives of
 * other changes edit: its other text, and the words of its unchecked row (0: a check shows it).
 */
interface Seen {
  intent: number;
  spec: number;
  elsewhere: number;
  elsewhereRow: number;
}

export interface Model {
  /** The risk in `change.yaml`. */
  risk: Risk;
  /** The risk the capability is stored with, once a change on it was archived. */
  stored: Risk | null;
  tick: number;
  /** The last approval: when, and what it covered: the risk and the intent as they were. */
  approval: { at: number; risk: Risk; intent: number } | null;
  /** When an acceptance last answered `revise-intent`. */
  reopenAt: number | null;
  files: Seen;
  /**
   * The last edit to a file a check could read that is neither the intent nor the
   * spec: `design.md`, `tasks.md` or `progress.md`. With the intent and the spec it is the
   * checked state of the sequences: they edit no file outside the change.
   */
  other: number;
  /** The last verify run: what it saw, whether every check passed, and when. */
  run: (Seen & { other: number; passed: boolean; at: number }) | null;
  /** The last review decision: which, what it saw, and when. */
  decision: (Seen & { kind: Decision; at: number }) | null;
  ledgerLines: number;
  archived: boolean;
  /** The spec leaves a row unchecked: nothing shows that it holds. */
  unchecked: boolean;
  /** The risk an approved risk statement of the change gives the capability; null without one. */
  stated: Risk | null;
}

export function start(risk: Risk, stored: Risk | null = null, ledgerLines = 0, unchecked = true, stated: Risk | null = null): Model {
  return {
    unchecked,
    stated,
    risk,
    stored,
    tick: 0,
    approval: null,
    reopenAt: null,
    files: { intent: 0, spec: specContent(0, unchecked), elsewhere: 0, elsewhereRow: 0 },
    other: 0,
    run: null,
    decision: null,
    ledgerLines,
    archived: false,
  };
}

const next = (m: Model): Model => ({ ...m, tick: m.tick + 1 });
const sameOwn = (a: Seen, b: Seen) => a.intent === b.intent && a.spec === b.spec;
const sameFiles = (a: Seen, b: Seen) => sameOwn(a, b) && a.elsewhere === b.elsewhere && a.elsewhereRow === b.elsewhereRow;
/** A row of the merged intent and spec is unchecked: the change's own, or one where it only touches. */
export const anyUnchecked = (m: Model): boolean => m.unchecked || m.files.elsewhereRow !== 0;

/**
 * "A change's effective risk is the higher of its own risk and the stored risk of
 * every capability it touches."
 */
export const effectiveRisk = (m: Model): Risk => (m.stored === null ? m.risk : higher(m.risk, m.stored));

/**
 * "The approval covers `change.yaml` (its `id`, `risk`, `corrects` and `capabilities`
 * ...) and every file under the change's `intents/`, by hash. An edit to either closes
 * the `intent` gate." A `revise-intent` sends the change back until it is approved again.
 */
export function intentOpen(m: Model): boolean {
  if (m.approval === null) return false;
  // By hash: what counts is that the covered content is what was approved, not when
  // it was edited. A risk set to another value and back is the approved content again.
  const covered = m.approval.risk === m.risk && m.approval.intent === m.files.intent;
  return covered && (m.reopenAt === null || m.approval.at > m.reopenAt);
}

const runCurrent = (m: Model) => m.run !== null && m.run.passed && sameFiles(m.run, m.files);

/**
 * "An acceptance is asked only when there is something for a person to decide: at `high`
 * effective risk, when a row is `unchecked` or the latest acceptance answered `fix`."
 */
export function reviewNeeded(m: Model): boolean {
  return effectiveRisk(m) === 'high' && (anyUnchecked(m) || m.decision?.kind === 'fix');
}

/**
 * The review gate is open when nobody is asked. When a review is asked, it takes an
 * open intent gate and a decision that accepts and is "tied to what it was made on": the
 * change's own files, and each unchecked row in the words it had. "A row that got a check
 * ends nothing", and neither does anything else another archive changed.
 */
export function reviewOpen(m: Model): boolean {
  if (effectiveRisk(m) !== 'high') return true;
  if (!intentOpen(m)) return false;
  if (!reviewNeeded(m)) return true;
  if (m.decision === null) return false;
  const accepted = m.decision.kind === 'accept' || m.decision.kind === 'accept-with-gaps';
  const shown = m.files.elsewhereRow === 0 || m.files.elsewhereRow === m.decision.elsewhereRow;
  return accepted && sameOwn(m.decision, m.files) && shown;
}

/** What `gate <change> archive` reports: both earlier gates, and the last run passed on these files. */
export function archiveOpen(m: Model): boolean {
  return intentOpen(m) && reviewOpen(m) && runCurrent(m);
}

export const gates = (m: Model) => ({ intent: intentOpen(m), review: reviewOpen(m), archive: archiveOpen(m) });

/** An edit to a file under `intents/`: covered by the approval, and it changes the merged intent. */
export function editIntent(m: Model): Model {
  const n = next(m);
  return { ...n, files: { ...n.files, intent: n.tick } };
}

/**
 * The spec's content as a number: its other text (the tick of its last edit) and whether
 * its constraint is unchecked. Content is compared by hash, so a check given and taken
 * away again is the spec it was before.
 */
const specContent = (text: number, unchecked: boolean) => text * 2 + (unchecked ? 1 : 0);

/** "Edits to the spec, `design.md` or `tasks.md` close nothing." The spec is still what runs and reviews saw. */
export function editSpec(m: Model): Model {
  const n = next(m);
  return { ...n, files: { ...n.files, spec: specContent(n.tick, n.unchecked) } };
}

/**
 * The spec gives the constraint a check, or declares it `CHECK: none`: an edit of the
 * spec, which leaves the rest of its text as it was.
 */
export function setChecked(m: Model, checked: boolean): Model {
  const n = next(m);
  const text = Math.floor(n.files.spec / 2);
  return { ...n, unchecked: !checked, files: { ...n.files, spec: specContent(text, !checked) } };
}

/** Another archive changes text of a capability the change only touches, or words its unchecked row anew, or gives it a check. */
export function elsewhere(m: Model, what: 'text' | 'unchecked' | 'checked'): Model {
  const n = next(m);
  const files =
    what === 'text'
      ? { ...n.files, elsewhere: n.tick }
      : { ...n.files, elsewhereRow: what === 'unchecked' ? n.tick : 0 };
  return { ...n, files };
}

/** An edit to the implementer or a performer in `change.yaml`: covered by nothing, and no check reads it as a file of its own. */
export const editOther = (m: Model): Model => next(m);

/**
 * An edit to `design.md`, `tasks.md` or `progress.md`: it closes no gate, and it is a
 * file "a check command could read", so a run made before it is not a run of the
 * files as they are.
 */
export function editFile(m: Model): Model {
  const n = next(m);
  return { ...n, other: n.tick };
}

/** Setting `risk` in `change.yaml`, which the approval covers. */
export const setRisk = (m: Model, risk: Risk): Model => ({ ...next(m), risk });

export function approve(m: Model): Model {
  const n = next(m);
  return { ...n, approval: { at: n.tick, risk: n.risk, intent: n.files.intent } };
}

/** `verify` asks for no gate: it records what the checks did on the files as they are. */
export function verify(m: Model, passed: boolean): Model {
  const n = next(m);
  return { ...n, run: { ...n.files, other: n.other, passed, at: n.tick } };
}

/**
 * "When the latest run in `verify.yaml` passed ... and no file has changed since, it
 * runs no check": the last run passed, on the intent and the spec as they are, and no
 * other file was edited since.
 */
export const reusable = (m: Model): boolean => runCurrent(m) && m.run!.other === m.other;

/**
 * A review is recorded only when one is asked, of a change whose intent gate is open
 * and whose latest run passed on the files as they are. After `correct`, "a review of
 * a different" result is needed: a run newer than that decision.
 */
export function canDecide(m: Model): boolean {
  if (!reviewNeeded(m) || !intentOpen(m) || !runCurrent(m)) return false;
  return m.decision?.kind !== 'fix' || m.run!.at > m.decision.at;
}

/** `accept` is "refused while any row is `unchecked`": that takes `accept-with-gaps`. */
export function decide(m: Model, kind: Decision): { model: Model; refused: boolean } {
  if (!canDecide(m) || (kind === 'accept' && anyUnchecked(m))) return { model: next(m), refused: true };
  const n = next(m);
  return {
    refused: false,
    model: { ...n, decision: { ...n.files, kind, at: n.tick }, reopenAt: kind === 'revise-intent' ? n.tick : n.reopenAt },
  };
}

export type ArchiveOutcome = 'archived' | 'refused-gate' | 'refused-check';

/**
 * "Archive publishes only what was approved, verified and, when an acceptance was asked,
 * accepted." It asks for the intent gate and the review gate. Then it publishes on the
 * last run when that run can be reused, whatever the checks would do now: it does not
 * run them. Otherwise it runs the checks itself, so a run of other files opens nothing.
 * A refusal before the checks writes nothing; a failing check leaves the run it recorded.
 */
export function archive(m: Model, checksPass: boolean): { model: Model; outcome: ArchiveOutcome } {
  if (!intentOpen(m) || !reviewOpen(m)) return { model: next(m), outcome: 'refused-gate' };
  const reused = reusable(m);
  const ran = reused ? next(m) : verify(m, checksPass);
  if (!reused && !checksPass) return { model: ran, outcome: 'refused-check' };
  return {
    outcome: 'archived',
    // "Archiving a later change never lowers it: the stored risk becomes the higher of the two",
    // "unless an approved risk statement says otherwise" (stored-risk).
    model: { ...ran, archived: true, ledgerLines: ran.ledgerLines + 1, stored: ran.stated ?? effectiveRisk(ran) },
  };
}
