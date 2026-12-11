import { join } from 'node:path';

export function ledgerFile(root: string): string {
  return join(root, 'openintend', 'ledger.jsonl');
}
