/**
 * The reference model of a `flow: 2` change: what the README says must be true after
 * a sequence of workflow steps, in a handful of counters.
 *
 * It is written from the rules, not from the code under test. It imports nothing from
 * `src/`, never mentions the reason a gate gives for being closed, and does not
 * follow the order in which the gate code makes its checks. Each rule below names the
 * README sentence it restates; `INVARIANTS.md` lists them side by side.
 *
 * Time is a step counter: every step that happens gets the next tick, so "after" is
 * a comparison of two numbers. A file is a counter too: every edit gives it a number
 * it never had before, so "the same content" is the same number.
 */

export type Risk = 'low' | 'standard' | 'high';
export type Decision = 'accept' | 'accept-deviation' | 'correct' | 'reopen';

const ORDER: Record<Risk, number> = { low: 0, standard: 1, high: 2 };

export const higher = (a: Risk, b: Risk): Risk => (ORDER[a] >= ORDER[b] ? a : b);

/** What was seen of the change's files: one counter per edit of the intent and of the spec. */
interface Seen {
  intent: number;
  spec: number;
}

export interface Model {
  /** The risk in `change.yaml`. */
  risk: Risk;
  /** The risk the capability is stored with, once a change on it was archived. */
  stored: Risk | null;
  tick: number;
  /** The last approval: when, and what it covered: the risk and the intent as they were. */
  approval: { at: number; risk: Risk; intent: number } | null;
  /** When a review last decided `reopen`. */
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
}

export function start(risk: Risk, stored: Risk | null = null, ledgerLines = 0): Model {
  return {
    risk,
    stored,
    tick: 0,
    approval: null,
    reopenAt: null,
    files: { intent: 0, spec: 0 },
    other: 0,
    run: null,
    decision: null,
    ledgerLines,
    archived: false,
  };
}

const next = (m: Model): Model => ({ ...m, tick: m.tick + 1 });
const sameFiles = (a: Seen, b: Seen) => a.intent === b.intent && a.spec === b.spec;

/**
 * "A change's effective risk is the higher of its own risk and the stored risk of
 * every capability it touches."
 */
export const effectiveRisk = (m: Model): Risk => (m.stored === null ? m.risk : higher(m.risk, m.stored));

/**
 * "The approval covers `change.yaml` (its `id`, `risk`, `corrects` and `capabilities`
 * ...) and every file under the change's `intents/`, by hash. An edit to either closes
 * the `intent` gate." A `reopen` sends the change back until it is approved again.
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
 * "`review` | `openintend review <change>` by a person, after a passing verify" and
 * asked at `high` only. A review is "tied to the intent and the spec": it stands for
 * the files it saw.
 */
export function reviewOpen(m: Model): boolean {
  if (effectiveRisk(m) !== 'high') return true;
  if (!intentOpen(m) || m.decision === null) return false;
  const accepted = m.decision.kind === 'accept' || m.decision.kind === 'accept-deviation';
  return accepted && sameFiles(m.decision, m.files);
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

/** "Edits to the spec, `design.md` or `tasks.md` close nothing." The spec is still what runs and reviews saw. */
export function editSpec(m: Model): Model {
  const n = next(m);
  return { ...n, files: { ...n.files, spec: n.tick } };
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
 * A review is asked at `high` only, of a change whose intent gate is open and whose
 * latest run passed on the files as they are. After `correct`, "a review of a
 * different" result is needed: a run newer than that decision.
 */
export function canDecide(m: Model): boolean {
  if (effectiveRisk(m) !== 'high' || !intentOpen(m) || !runCurrent(m)) return false;
  return m.decision?.kind !== 'correct' || m.run!.at > m.decision.at;
}

export function decide(m: Model, kind: Decision): { model: Model; refused: boolean } {
  if (!canDecide(m)) return { model: next(m), refused: true };
  const n = next(m);
  return {
    refused: false,
    model: { ...n, decision: { ...n.files, kind, at: n.tick }, reopenAt: kind === 'reopen' ? n.tick : n.reopenAt },
  };
}

export type ArchiveOutcome = 'archived' | 'refused-gate' | 'refused-check';

/**
 * "Archive publishes only what was approved, verified and reviewed." It asks for the
 * intent gate and, at high risk, the review gate. Then it publishes on the last run
 * when that run can be reused, whatever the checks would do now: it does not run
 * them. Otherwise it runs the checks itself, so a run of other files opens nothing. A
 * refusal before the checks writes nothing; a failing check leaves the run it recorded.
 */
export function archive(m: Model, checksPass: boolean): { model: Model; outcome: ArchiveOutcome } {
  if (!intentOpen(m) || !reviewOpen(m)) return { model: next(m), outcome: 'refused-gate' };
  const reused = reusable(m);
  const ran = reused ? next(m) : verify(m, checksPass);
  if (!reused && !checksPass) return { model: ran, outcome: 'refused-check' };
  return {
    outcome: 'archived',
    // "Archiving a later change never lowers it: the stored risk becomes the higher of the two."
    model: { ...ran, archived: true, ledgerLines: ran.ledgerLines + 1, stored: effectiveRisk(ran) },
  };
}
