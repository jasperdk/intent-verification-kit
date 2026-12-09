import { execFileSync } from 'node:child_process';
import { isUtf8 } from 'node:buffer';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { INTENT_SCHEMA } from '../intent/intent-file.js';
import { parseSectionDelta } from '../intent/section-delta.js';
import { parseSections } from '../intent/sections.js';
import { type DigestContent, readDigestContent } from './digest.js';
import { type Approval, canonicalDir, capabilitiesUnder, type Change, readIfExists } from './load.js';

/**
 * What an intent approval of a `flow: 2` change is bound to in the canonical intents,
 * beyond the change's own files. A capability the change supplies a complete `intent.md`
 * for is bound whole, under the key `<capability>`. A capability it changes with a
 * `delta.md` is bound by its named items only: one key `<capability>: <Kind> "<name>"`
 * per outcome or constraint the delta adds, modifies or removes, holding a hash of that
 * item's text in the canonical intent, or `null` when the canonical intent has none.
 */
export type Binding = Record<string, string | null>;

/** A canonical intent's content by capability, as the digest reads it; `null` when there is none. */
type CanonicalReader = (capability: string) => DigestContent | null;

const sha = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const normalise = (text: string) => text.replace(/\s+/g, ' ').trim().toLowerCase();

/** The capabilities under a change's `intents/`, with whether each is a delta. */
function capabilities(change: Change): Array<{ capability: string; delta: string | null }> {
  return capabilitiesUnder(join(change.dir, 'intents')).map((capability) => {
    const folder = join(change.dir, 'intents', ...capability.split('/'));
    // A folder with a complete intent.md is bound whole, whether or not it also has a delta.
    const complete = readIfExists(join(folder, 'intent.md')) !== null;
    return { capability, delta: complete ? null : readIfExists(join(folder, 'delta.md')) };
  });
}

/** True when the change binds any capability by its named items. */
export function hasDelta(change: Change): boolean {
  return capabilities(change).some((c) => c.delta !== null);
}

/** The text of the item `name` of `section` in an intent, heading to last line, or null. */
function itemText(intent: DigestContent | null, section: string, name: string): string | null {
  if (typeof intent !== 'string') return null;
  const doc = parseSections(intent, INTENT_SCHEMA);
  const found = doc.sections.find((s) => normalise(s.name) === normalise(section));
  const item = found?.items.find((i) => normalise(i.name) === normalise(name));
  if (!item) return null;
  return intent.split(/\r?\n/).slice(item.line - 1, item.endLine).join('\n').trimEnd();
}

/** The binding of a change against canonical intents as `read` gives them. */
export function bindingOf(change: Change, read: CanonicalReader): Binding {
  const binding: Binding = {};
  for (const { capability, delta } of capabilities(change)) {
    const canonical = read(capability);
    if (delta === null) {
      binding[capability] = canonical === null ? null : sha(canonical);
      continue;
    }
    const kinds = new Map(INTENT_SCHEMA.sections.flatMap((s) => (s.item ? [[normalise(s.name), s.item.kind]] : [])));
    for (const operation of parseSectionDelta(delta, INTENT_SCHEMA).operations) {
      if (operation.kind !== 'items') continue;
      const kind = kinds.get(normalise(operation.section));
      if (!kind) continue;
      for (const item of operation.items) {
        const text = itemText(canonical, operation.section, item.name);
        binding[`${capability}: ${kind} "${item.name}"`] = text === null ? null : sha(text);
      }
    }
  }
  return binding;
}

/** The canonical intents as they are on disk now. */
export function currentReader(change: Change): CanonicalReader {
  return (capability) => readDigestContent(join(canonicalDir(change.root, capability), 'intent.md'));
}

const canonicalPath = (capability: string) => `openintend/intents/${capability}/intent.md`;

function gitBytes(root: string, args: string[]): Buffer | null {
  try {
    return execFileSync('git', args, { cwd: root, stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 });
  } catch {
    return null;
  }
}

const found = new Map<string, Map<string, DigestContent | null> | null>();

/**
 * The canonical intents whose base hash (as `changeHashes` computes `base`) is `base`,
 * looked up in the git history of HEAD: the text the owner read when they approved. `null`
 * when git, the history or a matching commit is missing.
 */
function canonicalInHistory(change: Change, base: string): Map<string, DigestContent | null> | null {
  const caps = capabilitiesUnder(join(change.dir, 'intents'));
  const key = JSON.stringify([change.root, base, caps]);
  if (found.has(key)) return found.get(key)!;
  let result: Map<string, DigestContent | null> | null = null;
  const log = gitBytes(change.root, ['log', '--format=%H', 'HEAD', '--', ...caps.map(canonicalPath)]);
  for (const commit of log === null ? [] : log.toString('utf8').split('\n').filter(Boolean)) {
    const contents = new Map<string, DigestContent | null>();
    for (const capability of caps) {
      const bytes = gitBytes(change.root, ['show', `${commit}:./${canonicalPath(capability)}`]);
      contents.set(capability, bytes === null ? null : isUtf8(bytes) ? bytes.toString('utf8') : ['bytes', bytes.toString('base64')]);
    }
    if (sha(caps.map((capability) => [capability, contents.get(capability) ?? null])) === base) {
      result = contents;
      break;
    }
  }
  found.set(key, result);
  return result;
}

/** The binding an approval was made on: recorded with it, or found in git history; `null` when neither. */
function approvedBinding(change: Change, approval: Approval): Binding | null {
  if (approval.bound && typeof approval.bound === 'object') return approval.bound;
  if (typeof approval.base !== 'string') return null;
  const contents = canonicalInHistory(change, approval.base);
  return contents === null ? null : bindingOf(change, (capability) => contents.get(capability) ?? null);
}

/**
 * Why the canonical intents moved under an intent approval whose base no longer matches:
 * `[]` when nothing the change binds moved (an unrelated archive), one line per key that
 * moved otherwise, or `null` when the change binds no named item or the binding it was
 * approved on cannot be known; the gate then closes as `canonical changed`, as before.
 */
export function movedSinceApproval(change: Change, approval: Approval): string[] | null {
  if (!hasDelta(change)) return null;
  const then = approvedBinding(change, approval);
  if (then === null) return null;
  const now = bindingOf(change, currentReader(change));
  const keys = [...new Set([...Object.keys(then), ...Object.keys(now)])];
  return keys
    .filter((key) => (then[key] ?? null) !== (now[key] ?? null))
    .map((key) => {
      const was = then[key] ?? null;
      const is = now[key] ?? null;
      if (!key.includes('"')) return `${key}: the canonical intent changed`;
      return `${key} ${was === null ? 'added' : is === null ? 'removed' : 'altered'} by another archive`;
    });
}
