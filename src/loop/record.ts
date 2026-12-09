import { existsSync } from 'node:fs';
import { basename, join } from 'node:path';
import { stringify } from 'yaml';
import { writeAtomic } from '../atomic.js';
import { readYaml, UsageError } from '../project.js';
import { fileHint } from '../hints.js';

/** Why a loop may stop. */
export type StopReason = 'archived' | 'owner' | 'budget' | 'blocked' | 'no-progress';

/**
 * One event of a change's loop, as recorded in `loop.yaml`:
 * - `round`: the loop was asked and told to continue; `run` is the latest verify run then, or null.
 *   When that run recorded check results, `failing` holds the checks it did not pass and
 *   `spec` the hash of the spec it ran on; rounds recorded before then have neither.
 * - `stop`: the loop was asked and told it may stop.
 * - `block`: the agent said it cannot go on without the owner; `item` names what the block is about.
 * - `lift`: a block was ended without a new approval.
 */
export type LoopEvent =
  | { n: number; at: string; type: 'round'; run: number | null; failing?: string[]; spec?: string }
  | { n: number; at: string; type: 'stop'; reason: StopReason }
  | { n: number; at: string; type: 'block'; reason: string; item?: string }
  | { n: number; at: string; type: 'lift' };

/** An event before it has its number. */
export type NewLoopEvent = LoopEvent extends infer E ? (E extends LoopEvent ? Omit<E, 'n'> : never) : never;

const FILE = 'loop.yaml';
const STOP_REASONS: readonly string[] = ['archived', 'owner', 'budget', 'blocked', 'no-progress'];
const labelOf = (changeDir: string) => `openintend/changes/${basename(changeDir)}/${FILE}`;

const isCount = (value: unknown): boolean => typeof value === 'number' && Number.isInteger(value) && value > 0;

/** What is wrong with a recorded event, or null. Every field of every type is checked. */
function fault(value: unknown): string | null {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return 'an event must be a map';
  const event = value as Record<string, unknown>;
  if (!isCount(event.n)) return 'an event needs n, a whole number above zero';
  if (typeof event.at !== 'string' || event.at.trim() === '') return `event ${event.n} needs at, a time`;
  switch (event.type) {
    case 'round':
      if (!(event.run === null || isCount(event.run))) return `round ${event.n} needs run, a verify run's number or null`;
      if (event.failing !== undefined && !(Array.isArray(event.failing) && event.failing.every((c) => typeof c === 'string'))) {
        return `the failing checks of round ${event.n} must be a list of commands`;
      }
      return event.spec === undefined || typeof event.spec === 'string' ? null : `the spec of round ${event.n} must be a hash`;
    case 'stop':
      return typeof event.reason === 'string' && STOP_REASONS.includes(event.reason)
        ? null
        : `stop ${event.n} needs a reason: ${STOP_REASONS.join(', ')}`;
    case 'block':
      if (typeof event.reason !== 'string' || event.reason.trim() === '') return `block ${event.n} needs a reason`;
      return event.item === undefined || typeof event.item === 'string' ? null : `the item of block ${event.n} must be text`;
    case 'lift':
      return null;
    default:
      return `event ${event.n} has an unknown type; it must be round, stop, block or lift`;
  }
}

/** The events of a change's `loop.yaml`, a list under `events:`. No file, or an empty one, is []. A broken file is a UsageError. */
export function readEvents(changeDir: string): LoopEvent[] {
  const file = join(changeDir, FILE);
  if (!existsSync(file)) return [];
  const label = labelOf(changeDir);
  const events = readYaml(file, label).events;
  if (events === undefined || events === null) return [];
  if (!Array.isArray(events)) throw new UsageError(`Cannot read ${label}: events: must be a list of loop events`, fileHint(label, 'events: must be a list of loop events'));
  for (const event of events) {
    const why = fault(event);
    if (why !== null) throw new UsageError(`Cannot read ${label}: ${why}`, fileHint(label, why));
  }
  return events as LoopEvent[];
}

/** Append an event, numbered one past the highest recorded. */
export function appendEvent(changeDir: string, event: NewLoopEvent): LoopEvent {
  const events = readEvents(changeDir);
  const recorded = { n: events.reduce((max, e) => Math.max(max, e.n), 0) + 1, ...event } as LoopEvent;
  writeAtomic(join(changeDir, FILE), stringify({ events: [...events, recorded] }));
  return recorded;
}
