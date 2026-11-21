import { createHash } from 'node:crypto';
import { join } from 'node:path';
import type { Risk } from '../intent/types.js';
import { canonicalDir, capabilitiesUnder, type Change, readIfExists, type Step } from './load.js';

export interface DigestInputs {
  id: string;
  risk: Risk;
  /**
   * The change's intent files: an `intent.md` as its capability path, a `delta.md`
   * as `<capability>/delta.md` marked `delta: true`, each with its content. The
   * marker keeps a delta apart from a nested capability folder named `delta.md`.
   */
  intents: Array<{ path: string; content: string; delta?: true }>;
  design: string | null;
  tasks: string | null;
  fidelity: string | null;
  /** The canonical files the change would create or replace, as they are now. */
  base: Array<{ capability: string; intent: string | null; capabilityYaml: string | null }>;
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

export function readDigestInputs(change: Change): DigestInputs {
  const capabilities = capabilitiesUnder(join(change.dir, 'intents'));
  return {
    id: change.id,
    risk: change.risk,
    intents: capabilities.flatMap((capability) => {
      const folder = join(change.dir, 'intents', ...capability.split('/'));
      const intent = readIfExists(join(folder, 'intent.md'));
      const delta = readIfExists(join(folder, 'delta.md'));
      return [
        ...(intent === null ? [] : [{ path: capability, content: intent }]),
        ...(delta === null ? [] : [{ path: `${capability}/delta.md`, content: delta, delta: true as const }]),
      ];
    }),
    design: readIfExists(join(change.dir, 'design.md')),
    tasks: readIfExists(join(change.dir, 'tasks.md')),
    fidelity: readIfExists(join(change.dir, 'fidelity.md')),
    base: capabilities.map((capability) => ({
      capability,
      intent: readIfExists(join(canonicalDir(change.root, capability), 'intent.md')),
      capabilityYaml: readIfExists(join(canonicalDir(change.root, capability), 'capability.yaml')),
    })),
  };
}

export function changeDigests(change: Change): Record<Step, string> {
  return computeDigests(readDigestInputs(change));
}
