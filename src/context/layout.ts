import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { CONTEXT_FILE, type ContextFile, parseContextFile } from './context-file.js';
import { isRuleSetName, ruleSetDir, ruleSetLabel } from '../rules/sets.js';

/**
 * Where canonical capabilities live: the flat layout, `ivk/intents/<capability>/`, or a
 * context, `ivk/contexts/<context>/intents/<capability>/`. A capability is named by its
 * name alone; the place it lives is found here. A project without `ivk/contexts/` has
 * the flat layout only, and every answer is the one it had before contexts existed.
 */

/** The files that make a folder a place a capability lives. */
export const CANONICAL_FILES = ['intent.md', 'spec.md', 'capability.yaml'] as const;

/** A context name: one segment that starts with a letter or digit. */
export function isContextName(name: string): boolean {
  return /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(name);
}

export const contextsDir = (root: string) => join(root, 'ivk', 'contexts');

/** The project path of a context's folder. */
export const contextLabel = (context: string) => `ivk/contexts/${context}`;

/** The project path of the folder capabilities of a place live under: `null` is the flat layout. */
export const placeLabel = (context: string | null) => (context === null ? 'ivk/intents' : `${contextLabel(context)}/intents`);

/** The folder capabilities of a place live under. */
export const placeDir = (root: string, context: string | null) =>
  context === null ? join(root, 'ivk', 'intents') : join(contextsDir(root), context, 'intents');

const isDir = (path: string) => {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
};
const isFile = (path: string) => {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
};

/** Every folder under `ivk/contexts/`, sorted; none without that folder. */
export function contextFolders(root: string): string[] {
  const dir = contextsDir(root);
  let names: string[];
  try {
    names = readdirSync(dir);
  } catch {
    return [];
  }
  return names.filter((name) => isDir(join(dir, name))).sort();
}

/** The contexts of a project: folders under `ivk/contexts/` with a valid name, sorted. */
export function contextNames(root: string): string[] {
  return contextFolders(root).filter(isContextName);
}

/** Whether a capability folder at a place holds a canonical file. */
const holds = (root: string, context: string | null, capability: string) =>
  CANONICAL_FILES.some((name) => isFile(join(placeDir(root, context), ...capability.split('/'), name)));

/** Every place that holds a canonical file of the capability: the flat layout (`null`) first, then contexts by name. */
export function placesOf(root: string, capability: string): Array<string | null> {
  // A rule set lives at its own folder, named by its name: it has no place.
  if (isRuleSetName(capability)) return [];
  return [null, ...contextNames(root)].filter((context) => holds(root, context, capability));
}

/** The context a capability lives in, `null` for the flat layout, which is also where a capability with no place goes. */
export function contextOf(root: string, capability: string): string | null {
  if (isRuleSetName(capability)) return null;
  const names = contextNames(root);
  if (names.length === 0 || holds(root, null, capability)) return null;
  return names.find((context) => holds(root, context, capability)) ?? null;
}

/** The folder of a capability where it lives. */
export function capabilityDir(root: string, capability: string): string {
  const rules = ruleSetDir(root, capability);
  if (rules !== undefined) return rules;
  return join(placeDir(root, contextOf(root, capability)), ...capability.split('/'));
}

/** The project path of a capability's folder where it lives, for messages. */
export function canonicalLabel(root: string, capability: string): string {
  return folderLabel(contextOf(root, capability), capability);
}

/** The project path of a capability's folder at a place; a rule set's folder wherever the place. */
export function folderLabel(context: string | null, capability: string): string {
  return ruleSetLabel(capability) ?? `${placeLabel(context)}/${capability}`;
}

/** The parsed context file of a context, or null when it cannot be read. */
export function readContext(root: string, context: string): ContextFile | null {
  try {
    return parseContextFile(readFileSync(join(contextsDir(root), context, CONTEXT_FILE), 'utf8'));
  } catch {
    return null;
  }
}

/**
 * The capability a canonical project path belongs to, and the file in it: `ivk/intents/<capability>/<name>`
 * or `ivk/contexts/<context>/intents/<capability>/<name>`. For `ivk/contexts/<context>/context.md`,
 * `capability` is null. Null for any other path.
 */
export function canonicalPathOf(path: string): { context: string | null; capability: string | null; name: string } | null {
  const flatPath = /^ivk\/intents\/(.+)\/([^/]+)$/.exec(path);
  if (flatPath) return { context: null, capability: flatPath[1], name: flatPath[2] };
  const inContext = /^ivk\/contexts\/([^/]+)\/intents\/(.+)\/([^/]+)$/.exec(path);
  if (inContext) return { context: inContext[1], capability: inContext[2], name: inContext[3] };
  const file = /^ivk\/contexts\/([^/]+)\/([^/]+)$/.exec(path);
  if (file) return { context: file[1], capability: null, name: file[2] };
  return null;
}
