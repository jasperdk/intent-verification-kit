import { preflight } from '../archive/preflight.js';
import { ledgerFile, publish } from '../archive/publish.js';
import { loadChange } from '../change/load.js';
import { findEntry, readLedgerFile } from '../ledger.js';
import { type CommandResult, requireProjectRoot, usageGuard } from '../project.js';

export interface ArchiveOptions {
  cwd: string;
  change: string;
  json?: boolean;
  now?: Date;
}

/**
 * Publish a reviewed change. Checks everything first and, on any refusal,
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

    if (findEntry(readLedgerFile(ledgerFile(root)), opts.change)) {
      return out(
        0,
        { change: opts.change, archived: true, alreadyArchived: true },
        `${opts.change}: already archived; nothing written`,
      );
    }

    const change = loadChange(root, opts.change);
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
