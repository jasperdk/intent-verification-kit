/**
 * Red before green: whether each new item of a `flow: 2` change was seen failing in a
 * red run for the text it has now. One pure function (`redStatusOf`) decides it; `verify`,
 * `gate`, `archive`, `status`, `loop`, `show` and the fidelity report read its result.
 */
import { type ClassedItem, classifyItems, itemKey } from '../change/classes.js';
import { type MergedCapability, mergedCapabilities } from '../change/capabilities.js';
import { changedItems } from '../change/coverage.js';
import { type Change, isBound } from '../change/load.js';
import { removedItems } from './evidence.js';
import { ERROR_REASONS, readRedRuns, readReplays, type RedItem, type RedReason, type RedRun, type ReplayItem, type ReplayResult, type ReplayRun } from './record.js';
import type { CheckResult } from './run.js';

/**
 * Whether a check of a new item is red in a red run: `null` when it is, else why not.
 * A check that is not a test selection is red when it failed with an exit code other
 * than `126` or `127`; a test selection only when its report lists a failed test and no
 * file that failed to load. Whatever cannot be classified is not red. Pure.
 */
export function redReason(result: CheckResult): RedReason | null {
  if (result.status === 'passed') return 'passed';
  if (result.status === 'timed out') return 'timed out';
  if (result.status === 'no tests') return 'no tests';
  // Not started (no exit code), not executable or not found: it never reached the behaviour.
  if (result.exitCode === null || result.exitCode === 126 || result.exitCode === 127) return 'not runnable';
  if (result.report === undefined) return null;
  if (result.report === null) return 'no report';
  if (result.report.loadFailure !== null) return 'load failure';
  if (result.report.failed > 0) return null;
  return result.report.ran > 0 ? 'no failed test' : 'no tests';
}

/**
 * What the red runs say about one item. `red`: seen red in `run` for its present hash;
 * `stale`: a red run (`run`, the latest) saw it red with another hash, none with this one;
 * `error`: not seen red, and the latest red run of its present hash (`run`) saw its
 * checks fail only as errors; `none`: never seen red; `nothing`: a new item with no
 * command to run; `baseline` and `regression` need no red.
 */
export type RedState =
  | { state: 'red'; run: number }
  | { state: 'stale'; run: number }
  | { state: 'error'; run: number }
  | { state: 'none' }
  | { state: 'nothing' }
  | { state: 'baseline' }
  | { state: 'regression' };

export interface ItemRed {
  item: ClassedItem;
  red: RedState;
  /**
   * The red run whose commit a replay of the item uses: for an item seen red, that run;
   * for a baseline, the latest red run that held it with its present hash. Absent when
   * there is none: the item has no red to replay.
   */
  at?: RedRun;
  /** What the latest replay of that red found for the item's present text; absent when it was never replayed. */
  replay?: ReplayResult;
}

/**
 * Where a bound change that corrects an archived one stands with its reproduction, the
 * new item that shows the fault. `not asked`: the change corrects nothing or is not
 * bound; `seen`: a new item is seen red; `pending`: a new item waits for its red;
 * `only removes`: the correction only takes something out, so nothing can be shown;
 * `missing`: nothing in the change failed, or can fail, before the correction.
 */
export type Reproduction = 'not asked' | 'seen' | 'pending' | 'only removes' | 'missing';

export interface RedStatus {
  /** The change says `red: required`: every new item must be seen red. */
  bound: boolean;
  /** At least one red run is on record. */
  recorded: boolean;
  items: ItemRed[];
  /** New items not seen red for their present text (`none` or `stale`). */
  missing: ItemRed[];
  /** New items seen red. */
  seen: number;
  /** Baselines that a red run held as new: items turned baseline after a red run. */
  turnedBaseline: number;
  reproduction: Reproduction;
}

const refOf = (capability: string, item: { kind: string; criterion: string | null; name: string }) =>
  `${capability}\u0000${itemKey({ kind: item.kind as 'scenario' | 'constraint', criterion: item.criterion, name: item.name })}`;

/**
 * The latest red run that ran the item as new with its present hash, when there its
 * checks that failed all failed as errors (`not_red` an error reason). A red run
 * recorded before reasons existed has none, and is read as recorded.
 */
function erroredIn(item: ClassedItem, entries: Array<{ run: number; entry: RedItem }>, runs: RedRun[]): number | undefined {
  const latest = entries.find(({ entry }) => entry.class === 'new' && entry.hash === item.hash);
  if (latest === undefined) return undefined;
  const run = runs.find((r) => r.n === latest.run);
  const commands = new Set(item.commands);
  const failing = (run?.results ?? []).filter((r) => commands.has(r.command) && r.status !== 'passed');
  const errors = failing.every((r) => r.not_red !== undefined && ERROR_REASONS.includes(r.not_red));
  return failing.length > 0 && errors ? latest.run : undefined;
}

/** What `redStatusOf` needs to know of a change's correction. */
export interface Correction {
  /** The change names an archived change in `corrects`. */
  corrects: boolean;
  /** Its spec removes an item and its intent adds or modifies no outcome and no constraint. */
  takesOut: boolean;
}

/** The rule, over the classed items and the red runs. Pure. */
export function redStatusOf(
  items: ClassedItem[],
  redRuns: RedRun[],
  bound: boolean,
  replays: ReplayRun[] = [],
  correction: Correction = { corrects: false, takesOut: false },
): RedStatus {
  // Latest run first: an item seen red in several runs is shown with the latest.
  const runs = [...redRuns].sort((a, b) => b.n - a.n);
  const entries = (item: ClassedItem) =>
    runs.flatMap((run) => run.items.filter((e) => refOf(e.capability, e) === refOf(item.capability, item)).map((entry) => ({ run: run.n, entry })));

  const stateOf = (item: ClassedItem): Pick<ItemRed, 'item' | 'red'> => {
    if (item.class === 'regression') return { item, red: { state: 'regression' } };
    if (item.class === 'baseline') return { item, red: { state: 'baseline' } };
    if (item.commands.length === 0) return { item, red: { state: 'nothing' } };
    const held = entries(item).filter(({ entry }) => entry.class === 'new' && entry.red);
    const now = held.find(({ entry }) => entry.hash === item.hash);
    if (now) return { item, red: { state: 'red', run: now.run } };
    const error = erroredIn(item, entries(item), runs);
    if (error !== undefined) return { item, red: { state: 'error', run: error } };
    if (held.length > 0) return { item, red: { state: 'stale', run: held[0].run } };
    return { item, red: { state: 'none' } };
  };
  const replayed = [...replays].sort((a, b) => b.n - a.n).flatMap((run) => run.items);
  const replayOf = (item: ClassedItem, at: RedRun): ReplayItem | undefined =>
    replayed.find((e) => refOf(e.capability, e) === refOf(item.capability, item) && e.hash === item.hash && e.red_run === at.n);
  const out: ItemRed[] = items.map((classed): ItemRed => {
    const { item, red } = stateOf(classed);
    const n =
      red.state === 'red'
        ? red.run
        : red.state === 'baseline' && item.commands.length > 0
          ? entries(item).find(({ entry }) => entry.hash === item.hash)?.run
          : undefined;
    const at = runs.find((run) => run.n === n);
    if (at === undefined) return { item, red };
    const replay = replayOf(item, at)?.replay;
    return { item, red, at, ...(replay === undefined ? {} : { replay }) };
  });
  const turnedBaseline = items.filter((item) => item.class === 'baseline' && entries(item).some(({ entry }) => entry.class === 'new')).length;
  const missing = out.filter(({ red }) => red.state === 'none' || red.state === 'stale' || red.state === 'error');
  const seen = out.filter(({ red }) => red.state === 'red').length;
  const reproduction = ((): Reproduction => {
    if (!bound || !correction.corrects) return 'not asked';
    if (seen > 0) return 'seen';
    if (missing.length > 0) return 'pending';
    return correction.takesOut && items.every((item) => item.class === 'regression') ? 'only removes' : 'missing';
  })();
  return { bound, recorded: redRuns.length > 0, items: out, missing, seen, turnedBaseline, reproduction };
}

/** Whether a change's spec removes a scenario or constraint check while its intent adds and modifies nothing. */
function takesOut(change: Change, merged: MergedCapability[]): boolean {
  const removes = removedItems(merged).some((item) => item.kind !== 'criterion');
  return removes && merged.every((m) => {
    const { outcomes, constraints } = changedItems(change.root, m);
    return outcomes.length === 0 && constraints.length === 0;
  });
}

/** The red status of a change as its files and `verify.yaml` are now. */
export function redStatus(change: Change, merged: MergedCapability[] = mergedCapabilities(change)): RedStatus {
  const corrects = change.corrects.length > 0;
  return redStatusOf(classifyItems(merged), readRedRuns(change.dir), isBound(change), readReplays(change.dir), {
    corrects,
    takesOut: corrects && takesOut(change, merged),
  });
}

/**
 * The red of an item in a word, as the fidelity report, `show` and `status --json` say
 * it: `run <n>`, `stale`, `no red`, `baseline`, `regression`, or `-` when there is
 * nothing to run or, on an unbound change without a red run, nothing recorded.
 */
export function redLabel(red: RedState, status: Pick<RedStatus, 'bound' | 'recorded'>): string {
  if (!status.bound && !status.recorded) return '-';
  switch (red.state) {
    case 'red':
      return `run ${red.run}`;
    case 'stale':
      return 'stale';
    case 'none':
      return 'no red';
    case 'error':
      return 'error';
    case 'nothing':
      return '-';
    default:
      return red.state;
  }
}

/**
 * The red of an item as the fidelity report says it: `redLabel` and, for an item seen
 * red, what is known of its replay. `run <n>` alone: never replayed.
 */
export function redWithReplay({ item, red, replay }: ItemRed, status: Pick<RedStatus, 'bound' | 'recorded'>): string {
  const label = redLabel(red, status);
  if (red.state !== 'red') return label;
  // The mark is in the spec, so its reason is shown whether or not anybody ran a replay.
  if (item.unreplayable !== null) return `${label}, not replayed: ${item.unreplayable}`;
  if (replay === 'passed') return `${label}, replayed`;
  if (replay === 'failed') return `${label}, replay failed`;
  return replay === 'cannot replay' ? `${label}, cannot replay` : label;
}

export const itemName = (item: { capability: string; name: string }) => `${item.capability} > ${item.name}`;

/** One line per new item not seen red, as `verify`, `archive` and `status` name it. */
export function missingLine({ item, red }: ItemRed): string {
  if (red.state === 'stale') {
    return `${itemName(item)}: new, its red is stale: its text or a CHECK line changed after red run ${red.run}`;
  }
  if (red.state === 'error') {
    return `${itemName(item)}: new, no red on record: in red run ${red.run} its checks failed only for a reason that is not red`;
  }
  return `${itemName(item)}: new, no red on record`;
}

/** What to do about the items not seen red. */
export function missingAdvice(id: string): string {
  return (
    `run "openintend verify ${id} --red" before writing product code; once the code passes, ` +
    'revert the edit that made a red stale, or declare the item a baseline with a reason'
  );
}

/** Why a correcting change without a reproduction is refused, as `verify`, `gate` and `archive` say it. */
export function noReproduction(corrects: string[]): string {
  return `corrects ${corrects.join(', ')} but has no check that failed before the correction`;
}

/** What does not count as the reproduction, and what does; follows `noReproduction`. */
export const REPRODUCTION_ADVICE =
  'a baseline, a regression or an item with no command to run is no reproduction; ' +
  'write a scenario that shows the fault and see it fail on the code from before the correction';

/** The step that writes the reproduction, as `status` and `loop` name it. */
export const REPRODUCE = 'write the scenario that reproduces the fault in the spec';

/** The note of the red step in `status` and `loop`. */
export function redStepNote(missing: ItemRed[]): string {
  const stale = missing.filter(({ red }) => red.state === 'stale').map(({ item }) => itemName(item));
  const none = missing.filter(({ red }) => red.state === 'none' || red.state === 'error').map(({ item }) => itemName(item));
  return [
    'before writing product code',
    ...(none.length > 0 ? [`no red: ${none.join('; ')}`] : []),
    ...(stale.length > 0 ? [`red is stale: ${stale.join('; ')} (revert the edit, or declare a baseline with a reason)`] : []),
  ].join('; ');
}
