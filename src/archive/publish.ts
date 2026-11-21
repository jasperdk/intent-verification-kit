import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { canonicalDir, type Change } from '../change/load.js';
import { appendEvent } from '../ledger.js';
import type { ArchivePlan } from './preflight.js';

export function ledgerFile(root: string): string {
  return join(root, 'openintend', 'ledger.jsonl');
}

/**
 * Write the reviewed result: canonical intents and their risk, then the change
 * folder into the archive, then the ledger event last. Not safe against
 * interruption or concurrent use.
 */
export function publish(change: Change, plan: ArchivePlan): void {
  for (const { capability, intent, risk } of plan.capabilities) {
    const dir = canonicalDir(change.root, capability);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'intent.md'), intent);
    writeFileSync(join(dir, 'capability.yaml'), `risk: ${risk}\n`);
  }
  mkdirSync(dirname(plan.target), { recursive: true });
  renameSync(change.dir, plan.target);
  appendEvent(ledgerFile(change.root), plan.event);
}
