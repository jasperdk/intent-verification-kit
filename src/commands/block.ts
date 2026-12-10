import { ledgerFile } from '../archive/publish.js';
import { loadChange } from '../change/load.js';
import { findEntry, readLedgerFile } from '../ledger.js';
import { appendEvent, readEvents } from '../loop/record.js';
import { loopState } from '../loop/state.js';
import { type CommandResult, requireProjectRoot, usageGuard, UsageError } from '../project.js';
import { openChangeIds } from './status.js';
import { agentNext, ownerNext, refused } from '../hints.js';
import { fireEvent, withWarnings } from '../events.js';

export interface BlockOptions {
  cwd: string;
  change: string;
  /** `--reason`: why the agent cannot go on without the owner. */
  reason?: string;
  /** `--item`: the outcome, constraint, criterion or scenario the block is about. */
  item?: string;
  /** `--lift`: end the standing block without a new approval. */
  lift?: boolean;
  now?: Date;
}

/**
 * Record that the agent cannot go on without the owner, or lift that block. A block
 * is the agent's statement, not a decision: it needs no interactive terminal and
 * closes no gate. While it stands `loop` answers `stop (blocked)`. A second block
 * while one stands, and a lift with none standing, are refused and write nothing.
 */
export function runBlock(opts: BlockOptions): CommandResult {
  return usageGuard(() => {
    const root = requireProjectRoot(opts.cwd);
    const id = opts.change;
    const reason = opts.reason?.trim();
    const item = opts.item?.trim();

    if (opts.lift) {
      if (opts.reason !== undefined || opts.item !== undefined) {
        throw new UsageError('Use --lift alone: a lift takes no --reason and no --item', agentNext(`run openintend block ${id} --lift with no other option`));
      }
    } else {
      if (reason === undefined || reason === '') {
        throw new UsageError(
          `Give the reason: openintend block ${id} --reason "<text>", or --lift to end a block`,
          agentNext(`run openintend block ${id} --reason "<text>", saying why the change cannot go on`),
        );
      }
      if (item === '') {
        throw new UsageError(
          '--item is empty: name the outcome, constraint, criterion or scenario, or leave it out',
          agentNext('give --item the name of an outcome, constraint, criterion or scenario, or leave it out'),
        );
      }
    }

    if (!openChangeIds(root).includes(id) && findEntry(readLedgerFile(ledgerFile(root)), id)) {
      throw new UsageError(`"${id}" is archived: a block is for an open change`, agentNext('nothing to block: correct an archived change with openintend new <id> --corrects ' + id));
    }
    // Not open and not in the ledger: loadChange reports it as unknown.
    const change = loadChange(root, id);
    if (change.flow !== 2) {
      throw new UsageError(
        `"${id}" is not an intent-driven change: openintend block is for changes with flow: 2`,
        agentNext('stop and say in the issue or to the owner why the change cannot go on'),
      );
    }

    const standing = loopState(change, readEvents(change.dir)).blocked;
    const at = (opts.now ?? new Date()).toISOString();

    if (opts.lift) {
      if (standing === null) return refused(`${id}: no block stands, nothing to lift`, agentNext(`nothing to lift: openintend loop ${id} names the next step`));
      appendEvent(change.dir, { at, type: 'lift' });
      return { exitCode: 0, stdout: `${id}: block lifted`, stderr: '' };
    }

    if (standing !== null) {
      return refused(
        `${id}: a block already stands (${standing.reason}); the owner answers it, or openintend block ${id} --lift`,
        ownerNext(`read the block, then openintend approve ${id} or openintend block ${id} --lift`),
      );
    }
    appendEvent(change.dir, { at, type: 'block', reason: reason as string, ...(item === undefined ? {} : { item }) });
    // `blocked` fires after the block is in loop.yaml.
    const fired = fireEvent(root, 'blocked', { change: id, risk: change.risk, at }, { reason, ...(item === undefined ? {} : { item }) });
    return {
      exitCode: 0,
      stdout: `${id}: blocked. Next (owner): read the block, then openintend approve ${id} or openintend block ${id} --lift`,
      stderr: withWarnings('', fired),
    };
  });
}
