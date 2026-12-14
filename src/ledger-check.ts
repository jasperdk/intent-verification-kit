import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { ledgerFile } from './archive/publish.js';
import { canonicalDir, readBytesIfExists } from './change/load.js';
import { MOVE } from './earlier-names.js';
import { lineHash, readLedgerFile } from './ledger.js';

export interface LedgerProblem {
  line: number;
  /** `chain`: `prev` does not match. `unchained`: no `prev` after the chain started. `content`: a canonical file differs. */
  kind: 'chain' | 'unchained' | 'content';
  capability?: string;
  file?: string;
  message: string;
}

export interface LedgerCheck {
  ok: boolean;
  /** Non-blank lines in the ledger. */
  lines: number;
  /** The first line that carries `prev`; `null` when none does. */
  chainStart: number | null;
  /** Lines written before the chain: not chained and without content hashes. Not failures. */
  unchained: number[];
  /** The capabilities whose canonical files were compared, in ledger order. */
  capabilities: string[];
  problems: LedgerProblem[];
}

const sha = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');

/**
 * The ledger checked against itself and the canonical files: every chained line's
 * `prev` against the line before it, and each capability's canonical `intent.md` and
 * `spec.md` against the latest line that published content for it. Reads only.
 */
export function checkLedger(root: string): LedgerCheck {
  const entries = readLedgerFile(ledgerFile(root));
  const problems: LedgerProblem[] = [];
  const unchained: number[] = [];
  let chainStart: number | null = null;

  entries.forEach((entry, index) => {
    const chained = Object.hasOwn(entry.data, 'prev');
    if (chainStart === null && !chained) {
      unchained.push(entry.line);
      return;
    }
    chainStart ??= entry.line;
    if (!chained) {
      problems.push({ line: entry.line, kind: 'unchained', message: `no prev, after the chain started at line ${chainStart}` });
      return;
    }
    const before = entries[index - 1];
    const prev = entry.data.prev;
    if (before === undefined) {
      if (prev !== null) problems.push({ line: entry.line, kind: 'chain', message: 'prev is not null but no line comes before it' });
    } else if (prev === null) {
      problems.push({ line: entry.line, kind: 'chain', message: `prev is null but line ${before.line} comes before it` });
    } else if (prev !== lineHash(before.raw)) {
      problems.push({ line: entry.line, kind: 'chain', message: `prev does not match the hash of line ${before.line}` });
    }
  });

  // The latest line that published content for each capability.
  const latest = new Map<string, { line: number; intent: unknown; spec: unknown }>();
  for (const entry of entries) {
    const content = entry.data.content;
    if (entry.kind !== 'event' || content === null || typeof content !== 'object' || Array.isArray(content)) continue;
    for (const [named, hashes] of Object.entries(content as Record<string, unknown>)) {
      // The capability that changed its name with the move (full-rename) is read under its new name.
      const capability = named === MOVE.capability.from && !existsSync(canonicalDir(root, named)) ? MOVE.capability.to : named;
      const h = (hashes ?? {}) as Record<string, unknown>;
      latest.delete(capability);
      latest.set(capability, { line: entry.line, intent: h.intent ?? null, spec: h.spec ?? null });
    }
  }
  const intentsDir = resolve(root, 'ivk', 'intents');
  const capabilities: string[] = [];
  for (const [capability, published] of latest) {
    const dir = resolve(canonicalDir(root, capability));
    const inside = relative(intentsDir, dir);
    if (capability === '' || inside === '' || inside.startsWith('..') || inside.startsWith(sep) || resolve(intentsDir, inside) !== dir) {
      problems.push({ line: published.line, kind: 'content', capability, message: `"${capability}" is not a capability under ivk/intents` });
      continue;
    }
    capabilities.push(capability);
    for (const name of ['intent', 'spec'] as const) {
      const file = `ivk/intents/${inside.split(sep).join('/')}/${name}.md`;
      const bytes = readBytesIfExists(join(dir, `${name}.md`));
      const expected = published[name];
      let message: string | undefined;
      if (expected === null) {
        if (bytes !== null) message = `${file} exists; line ${published.line} published none for ${capability}`;
      } else if (bytes === null) {
        message = `${file} is missing; line ${published.line} published it for ${capability}`;
      } else if (sha(bytes) !== expected) {
        message = `${file} differs from what line ${published.line} published for ${capability}`;
      }
      if (message) problems.push({ line: published.line, kind: 'content', capability, file, message });
    }
  }

  problems.sort((a, b) => a.line - b.line);
  return { ok: problems.length === 0, lines: entries.length, chainStart, unchained, capabilities, problems };
}

/** The check as `ledger --check` prints it. */
export function formatCheck(check: LedgerCheck): string {
  const range = (lines: number[]) => (lines.length === 0 ? '' : `lines ${lines[0]}-${lines.at(-1)}`);
  const head = [
    `${check.lines} line(s)`,
    check.chainStart === null ? 'no line carries a chain yet' : `chained from line ${check.chainStart}`,
    `${check.capabilities.length} capability(ies) checked`,
  ].join('; ');
  const out = [head];
  if (check.unchained.length > 0) out.push(`${range(check.unchained)} written before the chain: not chained, no content hashes`);
  for (const p of check.problems) out.push(`line ${p.line}: ${p.message}`);
  out.push(check.ok ? 'ledger: ok' : `ledger: ${check.problems.length} problem(s)`);
  return out.join('\n');
}
