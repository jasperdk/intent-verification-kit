import { isUtf8 } from 'node:buffer';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import type { Risk } from '../intent/types.js';
import { canonicalDir, capabilitiesUnder, type Change, readBytesIfExists, type Step } from './load.js';

/**
 * What a file contributes to a digest. Valid UTF-8 is its text, hashed as it always
 * was. Anything else is its bytes, which a UTF-8 read would turn into U+FFFD and
 * so lose; the array form cannot equal any text.
 */
export type DigestContent = string | ['bytes', string];

export interface DigestInputs {
  id: string;
  risk: Risk;
  /**
   * The change's intent files: an `intent.md` as its capability path, a `delta.md`
   * as `<capability>/delta.md` marked `delta: true`, each with its content. The
   * marker keeps a delta apart from a nested capability folder named `delta.md`.
   */
  intents: Array<{ path: string; content: DigestContent; delta?: true }>;
  design: DigestContent | null;
  tasks: DigestContent | null;
  fidelity: DigestContent | null;
  /** The canonical files the change would create or replace, as they are now. */
  base: Array<{ capability: string; intent: DigestContent | null; capabilityYaml: DigestContent | null }>;
}

const sha = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const byKey = <T>(items: T[], key: (item: T) => string) =>
  [...items].sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));

export function baseDigest(inputs: DigestInputs): string {
  return sha(byKey(inputs.base, (b) => b.capability).map((b) => [b.capability, b.intent, b.capabilityYaml]));
}

/**
 * One digest per step. Each includes the digest of the step before it, so a
 * change upstream changes every digest downstream.
 */
export function computeDigests(inputs: DigestInputs): Record<Step, string> {
  const intent = sha([
    'intent',
    inputs.id,
    inputs.risk,
    // An intent.md entry hashes as it did before delta files existed.
    byKey(inputs.intents, (i) => `${i.path}${i.delta ? '\u0000delta' : ''}`).map((i) =>
      i.delta ? [i.path, i.content, 'delta'] : [i.path, i.content],
    ),
  ]);
  const design = sha(['design', inputs.design, intent]);
  const tasks = sha(['tasks', inputs.tasks, design]);
  const fidelity = sha(['fidelity', inputs.fidelity, tasks]);
  const archive = sha(['archive', fidelity, baseDigest(inputs)]);
  return { intent, design, tasks, fidelity, archive };
}

/** A file as the digest sees it, or `null` when there is no regular file there. */
export function readDigestContent(file: string): DigestContent | null {
  const bytes = readBytesIfExists(file);
  if (bytes === null) return null;
  return isUtf8(bytes) ? bytes.toString('utf8') : ['bytes', bytes.toString('base64')];
}

export function readDigestInputs(change: Change): DigestInputs {
  const capabilities = capabilitiesUnder(join(change.dir, 'intents'));
  return {
    id: change.id,
    risk: change.risk,
    intents: capabilities.flatMap((capability) => {
      const folder = join(change.dir, 'intents', ...capability.split('/'));
      const intent = readDigestContent(join(folder, 'intent.md'));
      const delta = readDigestContent(join(folder, 'delta.md'));
      return [
        ...(intent === null ? [] : [{ path: capability, content: intent }]),
        ...(delta === null ? [] : [{ path: `${capability}/delta.md`, content: delta, delta: true as const }]),
      ];
    }),
    design: readDigestContent(join(change.dir, 'design.md')),
    tasks: readDigestContent(join(change.dir, 'tasks.md')),
    fidelity: readDigestContent(join(change.dir, 'fidelity.md')),
    base: capabilities.map((capability) => ({
      capability,
      intent: readDigestContent(join(canonicalDir(change.root, capability), 'intent.md')),
      capabilityYaml: readDigestContent(join(canonicalDir(change.root, capability), 'capability.yaml')),
    })),
  };
}

export function changeDigests(change: Change): Record<Step, string> {
  return computeDigests(readDigestInputs(change));
}
