import { join } from 'node:path';
import { asText, CONFIG_PATH, readYaml, UsageError } from '../project.js';

/** What a project's config.yaml says about publishing owner steps, as written and whether or not it can be used. */
export interface PublishSettings {
  /** `publish.via` and `publish.command` that are there, or `publish` when it is no map, each as text. */
  set: Map<string, string>;
  /** The command, when it is text. */
  command: string | null;
  /** Why config.yaml cannot be read; then `set` is empty. */
  error?: string;
}

const shown = (value: unknown): string => (typeof value === 'string' ? JSON.stringify(value) : asText(value));

/** The publish settings of the project at `root`. */
export function publishSettings(root: string): PublishSettings {
  let publish: unknown;
  try {
    publish = readYaml(join(root, CONFIG_PATH), 'openintend/config.yaml').publish;
  } catch (cause) {
    if (!(cause instanceof UsageError)) throw cause;
    return { set: new Map(), command: null, error: cause.reason };
  }
  if (publish === undefined || publish === null) return { set: new Map(), command: null };
  if (typeof publish !== 'object' || Array.isArray(publish)) return { set: new Map([['publish', shown(publish)]]), command: null };
  const map = publish as Record<string, unknown>;
  const set = new Map(['via', 'command'].filter((key) => key in map).map((key) => [`publish.${key}`, shown(map[key])]));
  return { set, command: typeof map.command === 'string' ? map.command : null };
}

/** Each setting that is not the same in both, as `<key> <base> -> <head>`. */
export function changedSettings(base: PublishSettings, head: PublishSettings): string[] {
  return [...new Set([...base.set.keys(), ...head.set.keys()])]
    .filter((key) => base.set.get(key) !== head.set.get(key))
    .map((key) => `${key} ${base.set.get(key) ?? 'not set'} -> ${head.set.get(key) ?? 'not set'}`);
}
