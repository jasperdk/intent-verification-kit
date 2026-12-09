/**
 * Red before green: whether each new item of a `flow: 2` change was seen failing in a
 * red run for the text it has now. One pure function (`redStatusOf`) decides it; `verify`,
 * `gate`, `archive`, `status`, `loop`, `show` and the fidelity report read its result.
 */
import { type ClassedItem, classifyItems, itemKey } from '../change/classes.js';
import { type MergedCapability, mergedCapabilities } from '../change/capabilities.js';
import { type Change, isBound } from '../change/load.js';
import { readRedRuns, type RedItem, type VerifyRun } from './record.js';

/**
 * What the red runs say about one item. `red`: seen red in `run` for its present hash;
 * `stale`: a red run (`run`, the latest) saw it red with another hash, none with this one;
 * `none`: never seen red; `nothing`: a new item with no command to run; `baseline` and
 * `regression` need no red.
 */
export type RedState =
  | { state: 'red'; run: number }
  | { state: 'stale'; run: number }
  | { state: 'none' }
  | { state: 'nothing' }
  | { state: 'baseline' }
  | { state: 'regression' };

export interface ItemRed {
  item: ClassedItem;
  red: RedState;
}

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
}

type RedRun = VerifyRun & { items: RedItem[] };

const refOf = (capability: string, item: { kind: string; criterion: string | null; name: string }) =>
  `${capability}\u0000${itemKey({ kind: item.kind as 'scenario' | 'constraint', criterion: item.criterion, name: item.name })}`;

/** The rule, over the classed items and the red runs. Pure. */
export function redStatusOf(items: ClassedItem[], redRuns: RedRun[], bound: boolean): RedStatus {
  // Latest run first: an item seen red in several runs is shown with the latest.
  const runs = [...redRuns].sort((a, b) => b.n - a.n);
  const entries = (item: ClassedItem) =>
    runs.flatMap((run) => run.items.filter((e) => refOf(e.capability, e) === refOf(item.capability, item)).map((entry) => ({ run: run.n, entry })));

  const out: ItemRed[] = items.map((item): ItemRed => {
    if (item.class === 'regression') return { item, red: { state: 'regression' } };
    if (item.class === 'baseline') return { item, red: { state: 'baseline' } };
    if (item.commands.length === 0) return { item, red: { state: 'nothing' } };
    const held = entries(item).filter(({ entry }) => entry.class === 'new' && entry.red);
    const now = held.find(({ entry }) => entry.hash === item.hash);
    if (now) return { item, red: { state: 'red', run: now.run } };
    if (held.length > 0) return { item, red: { state: 'stale', run: held[0].run } };
    return { item, red: { state: 'none' } };
  });
  const turnedBaseline = items.filter((item) => item.class === 'baseline' && entries(item).some(({ entry }) => entry.class === 'new')).length;
  return {
    bound,
    recorded: redRuns.length > 0,
    items: out,
    missing: out.filter(({ red }) => red.state === 'none' || red.state === 'stale'),
    seen: out.filter(({ red }) => red.state === 'red').length,
    turnedBaseline,
  };
}

/** The red status of a change as its files and `verify.yaml` are now. */
export function redStatus(change: Change, merged: MergedCapability[] = mergedCapabilities(change)): RedStatus {
  return redStatusOf(classifyItems(merged), readRedRuns(change.dir), isBound(change));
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
    case 'nothing':
      return '-';
    default:
      return red.state;
  }
}

export const itemName = (item: { capability: string; name: string }) => `${item.capability} > ${item.name}`;

/** One line per new item not seen red, as `verify`, `archive` and `status` name it. */
export function missingLine({ item, red }: ItemRed): string {
  if (red.state === 'stale') {
    return `${itemName(item)}: new, its red is stale: its text or a CHECK line changed after red run ${red.run}`;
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

/** The note of the red step in `status` and `loop`. */
export function redStepNote(missing: ItemRed[]): string {
  const stale = missing.filter(({ red }) => red.state === 'stale').map(({ item }) => itemName(item));
  const none = missing.filter(({ red }) => red.state === 'none').map(({ item }) => itemName(item));
  return [
    'before writing product code',
    ...(none.length > 0 ? [`no red: ${none.join('; ')}`] : []),
    ...(stale.length > 0 ? [`red is stale: ${stale.join('; ')} (revert the edit, or declare a baseline with a reason)`] : []),
  ].join('; ');
}
