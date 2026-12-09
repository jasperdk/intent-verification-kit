import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { type MergedFile, mergedCapabilities } from './capabilities.js';
import { readDigestContent } from './digest.js';
import { canonicalDir, capabilitiesUnder, type Change } from './load.js';

/**
 * The hashes of a `flow: 2` change. A change without `flow: 2` uses the step digests
 * of `digest.ts` instead; nothing here touches them.
 */
export interface Hashes {
  /**
   * What a person approves: `id`, `risk`, `corrects`, `capabilities`, the files under
   * `intents/` and, when the change has them, the round budget `loop.max_rounds` and
   * the `red:` mark.
   */
  approval: string;
  /** The canonical intent of every capability under the change's `intents/`, as it is now. */
  base: string;
  /** The merged intent of every capability the change touches. */
  intent: string;
  /** The merged spec of every capability the change touches. */
  spec: string;
}

const sha = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const byKey = <T>(items: T[], key: (item: T) => string) =>
  [...items].sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));

/**
 * A merged file as a hash sees it. A complete or canonical file is read again by
 * `readDigestContent`, so bytes that are not valid UTF-8 still count; a merged delta
 * is the text it produced.
 */
function mergedContent(root: string, merged: MergedFile) {
  // A folder with both files points `file` at its delta; `text` is the complete file then.
  if (merged.file === null || merged.source === 'delta' || merged.file.endsWith('/delta.md')) return merged.text;
  return readDigestContent(join(root, merged.file));
}

export function changeHashes(change: Change): Hashes {
  const capabilities = capabilitiesUnder(join(change.dir, 'intents'));
  // Files hash as `digest.ts` reads them: valid UTF-8 as text, anything else as bytes.
  const intents = capabilities.flatMap((capability) => {
    const folder = join(change.dir, 'intents', ...capability.split('/'));
    const intent = readDigestContent(join(folder, 'intent.md'));
    const delta = readDigestContent(join(folder, 'delta.md'));
    return [
      ...(intent === null ? [] : [{ key: capability, entry: [capability, intent] }]),
      ...(delta === null ? [] : [{ key: `${capability}/delta.md\u0000delta`, entry: [`${capability}/delta.md`, delta, 'delta'] }]),
    ];
  });
  const approval = sha([
    'intent-first',
    change.id,
    change.risk,
    change.corrects,
    change.capabilities,
    byKey(intents, (i) => i.key).map((i) => i.entry),
    // Only when set: a change without a budget hashes as it did before the key existed.
    ...(change.maxRounds === null ? [] : [['loop', change.maxRounds]]),
    // The same for the red mark: an unbound change hashes as before; removing the mark closes the gate.
    ...(change.red === null ? [] : [['red', change.red]]),
  ]);
  const base = sha(
    capabilities.map((capability) => [
      capability,
      readDigestContent(join(canonicalDir(change.root, capability), 'intent.md')),
    ]),
  );
  const merged = mergedCapabilities(change);
  return {
    approval,
    base,
    intent: sha(merged.map((m) => [m.capability, mergedContent(change.root, m.intent)])),
    spec: sha(merged.map((m) => [m.capability, mergedContent(change.root, m.spec)])),
  };
}
