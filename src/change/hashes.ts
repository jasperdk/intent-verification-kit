import { itemReversalsOf, placeOf, reversalsOf } from './load.js';
import { createHash } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { CONTEXT_FILE } from '../context/context-file.js';
import { type MergedFile, mergedCapabilities } from './capabilities.js';
import { type DigestContent, readDigestContent } from './digest.js';
import { canonicalDir, capabilitiesUnder, type Change } from './load.js';

/** The hashes of a change. */
export interface Hashes {
  /**
   * What a person approves: `id`, `risk`, `corrects`, `capabilities`, the files under
   * `intents/` and, when the change has them, the round budget `loop.max_rounds`, the
   * `red:` mark and the risk statements.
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

/** The intent files of one capability in a change, as a digest reads them; `null` for one that is not there. */
export interface IntentFiles {
  capability: string;
  intent: DigestContent | null;
  delta: DigestContent | null;
}

/** The intent files under a change's `intents/` as they are on disk, sorted by capability. */
export function intentFiles(change: Pick<Change, 'dir'>): IntentFiles[] {
  return capabilitiesUnder(join(change.dir, 'intents')).map((capability) => {
    const folder = join(change.dir, 'intents', ...capability.split('/'));
    // Files hash as `digest.ts` reads them: valid UTF-8 as text, anything else as bytes.
    return { capability, intent: readDigestContent(join(folder, 'intent.md')), delta: readDigestContent(join(folder, 'delta.md')) };
  });
}

/** A context file a change supplies, under its `contexts/<context>/context.md`, as a digest reads it. */
export interface ContextFileContent {
  context: string;
  content: DigestContent;
}

/** The context files under a change's `contexts/` as they are on disk, sorted by context. */
export function changeContextFiles(change: Pick<Change, 'dir'>): ContextFileContent[] {
  const dir = join(change.dir, 'contexts');
  let names: string[];
  try {
    names = readdirSync(dir).sort();
  } catch {
    return [];
  }
  return names.flatMap((context) => {
    const content = readDigestContent(join(dir, context, CONTEXT_FILE));
    return content === null ? [] : [{ context, content }];
  });
}

/**
 * What a person approves, as one hash: the facts of `change.yaml`, the intent files and
 * the context files. `contexts` is read from the change folder unless given, as `history.ts`
 * gives those of an earlier commit.
 */
export function approvalHash(change: Change, files: IntentFiles[], contexts: ContextFileContent[] = changeContextFiles(change)): string {
  const intents = files.flatMap(({ capability, intent, delta }) => [
    ...(intent === null ? [] : [{ key: capability, entry: [capability, intent] }]),
    ...(delta === null ? [] : [{ key: `${capability}/delta.md\u0000delta`, entry: [`${capability}/delta.md`, delta, 'delta'] }]),
  ]);
  return sha([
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
    // And for risk statements: without any, or with an empty list, a change hashes as before.
    ...(change.riskStatementsValue === undefined || change.riskStatementsValue === null ||
    (Array.isArray(change.riskStatementsValue) && change.riskStatementsValue.length === 0)
      ? []
      : [['risk_statements', change.riskStatementsValue]]),
    // And for contexts (`contexts`): a change that places nothing and supplies no context file hashes as before.
    ...(Object.keys(placeOf(change)).length === 0 ? [] : [['place', change.placeValue]]),
    ...(contexts.length === 0 ? [] : [['contexts', contexts.map((c) => [c.context, c.content])]]),
    // And for decisions (`decision-records`): a change that supersedes and removes no decision hashes as before.
    ...reversalEntry(change),
    // And for items (`item-states`): a change that supersedes and removes no item hashes as before.
    ...itemReversalEntry(change),
  ]);
}

/** The decisions a change supersedes and removes, as the approval hash holds them: names compared as names are, sorted; none when empty. */
function reversalEntry(change: Change): unknown[] {
  const { supersede, remove } = reversalsOf(change);
  if (supersede.length === 0 && remove.length === 0) return [];
  const names = (list: string[]) => [...new Set(list.map((n) => n.replace(/\s+/g, ' ').toLowerCase()))].sort();
  return [['decisions', { supersede: names(supersede), remove: names(remove) }]];
}

/** The items a change supersedes and removes, as the approval hash holds them: ids, sorted; none when empty. */
function itemReversalEntry(change: Change): unknown[] {
  const { supersede, remove } = itemReversalsOf(change);
  if (supersede.length === 0 && remove.length === 0) return [];
  const ids = (list: string[]) => [...new Set(list.map((n) => n.replace(/\s+/g, '')))].sort();
  return [['items', { supersede: ids(supersede), remove: ids(remove) }]];
}

/** The hash of the canonical intents of some capabilities, as `read` gives them: the `base` of an approval. */
export function baseHash(capabilities: string[], read: (capability: string) => DigestContent | null): string {
  return sha(capabilities.map((capability) => [capability, read(capability)]));
}

export function changeHashes(change: Change): Hashes {
  const files = intentFiles(change);
  const approval = approvalHash(change, files);
  const base = baseHash(
    files.map((f) => f.capability),
    (capability) => readDigestContent(join(canonicalDir(change.root, capability), 'intent.md')),
  );
  const merged = mergedCapabilities(change);
  return {
    approval,
    base,
    intent: sha(merged.map((m) => [m.capability, mergedContent(change.root, m.intent)])),
    spec: sha(merged.map((m) => [m.capability, mergedContent(change.root, m.spec)])),
  };
}
