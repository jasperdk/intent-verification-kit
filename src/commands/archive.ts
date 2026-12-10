import { readFileSync } from 'node:fs';
import { preflight } from '../archive/preflight.js';
import { archiveVerified } from '../archive/verified.js';
import { ledgerFile, publish } from '../archive/publish.js';
import { gateStatus, isAcceptance, latestReview } from '../change/approvals.js';
import { afterAcceptanceLine } from '../change/accepted.js';
import { changeDigests } from '../change/digest.js';
import { flowGates } from '../change/gates.js';
import { changeHashes } from '../change/hashes.js';
import { type Change, loadChange, STEPS } from '../change/load.js';
import { agentNext } from '../hints.js';
import { gateHint, gateHint2 } from './gate.js';
import { findEntry, readLedgerFile } from '../ledger.js';
import { type CommandResult, requireProjectRoot, usageGuard, UsageError } from '../project.js';
import { followDefaultBranch, startOver } from '../archive/follow.js';
import { undoArchive } from '../archive/undo.js';
import { type Runner, shellRunner } from '../verify/run.js';
import { eventsKey, type Fired, fireEvent, withWarnings } from '../events.js';

export interface ArchiveOptions {
  cwd: string;
  change: string;
  json?: boolean;
  now?: Date;
  /** Runs the checks of a `flow: 2` change; tests pass a fake. */
  runner?: Runner;
  /** Run the checks of a `flow: 2` change again, whatever the earlier runs say. */
  fresh?: boolean;
  /** Take back an archive that is not on the default branch (`--undo`). */
  undo?: boolean;
}

/** What to do after a refused archive of a `flow: 2` change: the owner's step when a gate before it is closed. */
function archiveHint2(change: Change): string {
  let gates: ReturnType<typeof flowGates> | null = null;
  try {
    gates = flowGates(change, changeHashes(change), []);
  } catch {
    // A file the gates read is broken; the refusal names it, and the agent's step follows.
  }
  if (gates && (!gates.intent.open || !gates.accept.open)) return gateHint2(change.id, 'accept', gates);
  return agentNext(
    `resolve what is listed above, run openintend verify ${change.id} until it passes, then openintend archive ${change.id} again`,
  );
}

/** What to do after a refused archive of a change of the earlier workflow. */
function archiveHint(change: Change): string {
  const digests = changeDigests(change);
  const closed = STEPS.find((step) => !gateStatus(change, digests, step).ok);
  if (closed !== undefined) return gateHint(change.id, closed);
  if (!isAcceptance(latestReview(change)?.decision)) return gateHint(change.id, 'fidelity');
  return agentNext(`resolve what is listed above, then run openintend archive ${change.id} again`);
}

/**
 * Publish a change: a `flow: 2` change on passing checks, any other once reviewed. Checks everything first and, on any refusal,
 * exits 1 having written nothing. Archiving an archived change is a no-op, but for a branch
 * that merged the default branch since: its ledger line is put after the default branch's.
 */
export function runArchive(opts: ArchiveOptions): CommandResult {
  return usageGuard(() => {
    const root = requireProjectRoot(opts.cwd);
    const out = (exitCode: 0 | 1, data: Record<string, unknown>, text: string, hint?: string, fired: Fired | null = null): CommandResult => {
      const warnings = withWarnings('', fired ?? []);
      if (opts.json) {
        const body = { ...data, ...(opts.undo || data.alreadyArchived ? {} : eventsKey(fired, root)), ...(hint === undefined ? {} : { hint }) };
        return { exitCode, stdout: JSON.stringify(body, null, 2), stderr: warnings };
      }
      return exitCode === 0
        ? { exitCode, stdout: text, stderr: warnings }
        : { exitCode, stdout: '', stderr: hint === undefined ? text : `${text}\n${hint}` };
    };
    const now = opts.now ?? new Date();
    /** `archived` fires after the ledger line, the canonical files and the archived folder are written. */
    const fireArchived = (change: Change, written: unknown): Fired => {
      // The line as written, with the `prev` the ledger added; the event itself if it cannot be read back.
      let ledger = written;
      try {
        const last = readFileSync(ledgerFile(root), 'utf8').trimEnd().split('\n').at(-1);
        if (last !== undefined) ledger = JSON.parse(last) as unknown;
      } catch {
        // keep the event
      }
      return fireEvent(root, 'archived', { change: change.id, risk: change.risk, at: now.toISOString() }, { ledger });
    };

    if (opts.undo) {
      if (opts.fresh) throw new UsageError('--undo and --fresh cannot be used together', agentNext(`run openintend archive ${opts.change} --undo alone`));
      const { refusals, capabilities } = undoArchive(root, opts.change);
      if (refusals.length > 0) {
        return out(
          1,
          { change: opts.change, undone: false, refusals },
          [`${opts.change}: undo refused; nothing written`, ...refusals.map((r) => `  - ${r}`)].join('\n'),
          agentNext(
            `resolve what is listed above and run openintend archive ${opts.change} --undo again; ` +
              `a merged archive stays, and a new change corrects it (openintend new <id> --corrects ${opts.change})`,
          ),
        );
      }
      return out(
        0,
        { change: opts.change, undone: true, capabilities },
        `${opts.change}: archive taken back; the change is open again in openintend/changes/${opts.change}, ` +
          `the canonical files of ${capabilities.join(', ')} and the ledger are as they were before it`,
      );
    }

    // Asked before the ledger is read as one: during a merge it holds git's conflict markers.
    const follow = followDefaultBranch(root, opts.change);
    if (follow.outcome === 'refused') {
      const branch = follow.branch ?? 'the default branch';
      return out(
        1,
        { change: opts.change, archived: true, alreadyArchived: true, refusals: follow.refusals },
        [`${opts.change}: already archived, and its ledger line cannot follow ${branch}; nothing written`, ...follow.refusals.map((r) => `  - ${r}`)].join('\n'),
        agentNext(
          follow.mergeFirst
            ? `merge ${branch}, then run openintend archive ${opts.change} again`
            : startOver(opts.change, branch),
        ),
      );
    }
    if (follow.outcome === 'followed') {
      return out(
        0,
        { change: opts.change, archived: true, alreadyArchived: true, followed: true },
        `${opts.change}: already archived; its ledger line now follows the default branch's`,
      );
    }

    if (findEntry(readLedgerFile(ledgerFile(root)), opts.change)) {
      return out(
        0,
        { change: opts.change, archived: true, alreadyArchived: true },
        `${opts.change}: already archived; nothing written`,
      );
    }

    const change = loadChange(root, opts.change);
    if (change.flow === 2) {
      const result = archiveVerified(change, now, opts.runner ?? shellRunner, opts.fresh === true);
      const { capabilities, event, run } = result;
      const reused = result.reused === true;
      if (!event) {
        const written = run
          ? `verify run ${run.n} is recorded in verify.yaml and fidelity.md, nothing else written`
          : 'nothing written';
        return out(
          1,
          { change: change.id, archived: false, refusals: result.refusals, run: run ?? null },
          [`${change.id}: archive refused; ${written}`, ...result.refusals.map((r) => `  - ${r}`)].join('\n'),
          archiveHint2(change),
        );
      }
      const { acceptance } = result;
      const fired = fireArchived(change, event);
      return out(
        0,
        { change: change.id, archived: true, capabilities, event, run: run?.n ?? null, reused, ...(acceptance ? { acceptance } : {}) },
        `${change.id}: archived ${capabilities.length} capability(ies) (${capabilities.join(', ')}); ${
          reused
            ? `verify run ${run?.n} passed earlier and no file has changed since, so no check was run again`
            : `verify run ${run?.n} passed`
        }; one ledger line written` +
          // A change with an acceptance says whether the files published are those it was made on.
          (acceptance
            ? `\n${afterAcceptanceLine(acceptance)}${acceptance.state === 'changed' && acceptance.files !== null ? ': see fidelity.md' : ''}`
            : ''),
        undefined,
        fired,
      );
    }

    const result = preflight(change, now);
    if (!result.plan) {
      return out(
        1,
        { change: change.id, archived: false, refusals: result.refusals },
        [`${change.id}: archive refused; nothing written`, ...result.refusals.map((r) => `  - ${r}`)].join('\n'),
        archiveHint(change),
      );
    }

    publish(change, result.plan);
    const capabilities = result.plan.capabilities.map((c) => c.capability);
    const fired = fireArchived(change, result.plan.event);
    return out(
      0,
      { change: change.id, archived: true, capabilities, event: result.plan.event },
      `${change.id}: archived ${capabilities.length} capability(ies) (${capabilities.join(', ')}); one ledger event written`,
      undefined,
      fired,
    );
  });
}
