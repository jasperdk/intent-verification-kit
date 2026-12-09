import { preflight } from '../archive/preflight.js';
import { archiveVerified } from '../archive/verified.js';
import { ledgerFile, publish } from '../archive/publish.js';
import { afterAcceptanceLine } from '../change/accepted.js';
import { loadChange } from '../change/load.js';
import { findEntry, readLedgerFile } from '../ledger.js';
import { type CommandResult, requireProjectRoot, usageGuard, UsageError } from '../project.js';
import { undoArchive } from '../archive/undo.js';
import { type Runner, shellRunner } from '../verify/run.js';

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

/**
 * Publish a change: a `flow: 2` change on passing checks, any other once reviewed. Checks everything first and, on any refusal,
 * exits 1 having written nothing. Archiving an archived change is a no-op.
 */
export function runArchive(opts: ArchiveOptions): CommandResult {
  return usageGuard(() => {
    const root = requireProjectRoot(opts.cwd);
    const out = (exitCode: 0 | 1, data: Record<string, unknown>, text: string): CommandResult =>
      opts.json
        ? { exitCode, stdout: JSON.stringify(data, null, 2), stderr: '' }
        : exitCode === 0
          ? { exitCode, stdout: text, stderr: '' }
          : { exitCode, stdout: '', stderr: text };

    if (opts.undo) {
      if (opts.fresh) throw new UsageError('--undo and --fresh cannot be used together');
      const { refusals, capabilities } = undoArchive(root, opts.change);
      if (refusals.length > 0) {
        return out(
          1,
          { change: opts.change, undone: false, refusals },
          [`${opts.change}: undo refused; nothing written`, ...refusals.map((r) => `  - ${r}`)].join('\n'),
        );
      }
      return out(
        0,
        { change: opts.change, undone: true, capabilities },
        `${opts.change}: archive taken back; the change is open again in openintend/changes/${opts.change}, ` +
          `the canonical files of ${capabilities.join(', ')} and the ledger are as they were before it`,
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
      const result = archiveVerified(change, opts.now ?? new Date(), opts.runner ?? shellRunner, opts.fresh === true);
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
        );
      }
      const { acceptance } = result;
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
      );
    }

    const result = preflight(change, opts.now ?? new Date());
    if (!result.plan) {
      return out(
        1,
        { change: change.id, archived: false, refusals: result.refusals },
        [`${change.id}: archive refused; nothing written`, ...result.refusals.map((r) => `  - ${r}`)].join('\n'),
      );
    }

    publish(change, result.plan);
    const capabilities = result.plan.capabilities.map((c) => c.capability);
    return out(
      0,
      { change: change.id, archived: true, capabilities, event: result.plan.event },
      `${change.id}: archived ${capabilities.length} capability(ies) (${capabilities.join(', ')}); one ledger event written`,
    );
  });
}
