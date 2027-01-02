import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { agentNext } from '../hints.js';
import { SPEC_SKILL } from '../skills.js';
import { asText, type CommandResult, readConfig, UsageError } from '../project.js';

/**
 * What Intent Verification Kit needs from a harness adapter, and where adapters are found. Nothing
 * here, or anywhere under `src/`, is specific to a harness: each adapter lives in the
 * package's `adapters/<name>/index.mjs`, outside `src/`, and translates one harness's
 * hook input, output and settings to the harness-neutral rules (`rules.ts`) and
 * commands. A harness is added by adding a folder there.
 */

export type HookState = 'current' | 'out of date' | 'missing' | 'disabled';

/** One hook as a harness's settings hold it: its state, and the text it is compared by. */
export interface SeenHook {
  /** `<harness> <event>`, as `hooks status` lists it. */
  id: string;
  /** The project-relative file it lives in. */
  file: string;
  state: HookState;
  text: string;
  /** How the hook runs the CLI (its command before the words that name the hook); null when missing. */
  prefix: string | null;
  /** The prefix `hooks install` would write in place of an out-of-date one; absent when it keeps the prefix (first-run). */
  upgrade?: string;
  /** What the person should know about this state that its name does not say, such as a settings file the harness's reader cannot read. */
  note?: string;
}

export interface InstallLine {
  id: string;
  file: string;
  action: 'added' | 'updated' | 'unchanged';
  /** What was written, for the output. */
  detail?: string;
}

export interface HarnessInstall {
  /** Project-relative path to the full new text of each file it changes. */
  writes: Record<string, string>;
  lines: InstallLine[];
  /** Lines printed as they are, such as a setting install leaves alone. */
  notes: string[];
  /** Files it would not touch, with the reason. */
  refused: string[];
}

/** A text a harness offers its agent by name and description; the agent reads the body when it takes the skill up. */
export interface Skill {
  name: string;
  description: string;
  body: string;
}

export type HookHandler = (input: string, env: NodeJS.ProcessEnv, cwd: string) => CommandResult;

export interface HarnessAdapter {
  name: string;
  /** Chosen when a project names no harness (`harnesses` in config.yaml). */
  byDefault?: boolean;
  /** `ivk hook <name> <event>`: each event's handler, answering with the harness's exit codes. */
  events: Record<string, HookHandler>;
  /** The project-relative files that wire this harness's hooks; the hooks protect them. */
  files: string[];
  /** Folders that hold those files; the hooks protect them from removal. */
  dirs: string[];
  /**
   * Whether a project path, in any folder, is a file of this harness that can wire or turn off
   * its hooks beyond `files`: the hooks and the guard read and protect these wherever they are.
   */
  owns?(path: string): boolean;
  /** Its hooks as these files hold them (path to text, null when there is no file). */
  seen(files: Record<string, string | null>): SeenHook[];
  /**
   * What an edit of these files adds that can change a call after this harness's hook
   * judged it, such as another hook or a plugin: one line each,
   * none when it adds nothing. The tool-call hook refuses such an edit; the guard does
   * not ask.
   */
  widens?(before: Record<string, string | null>, after: Record<string, string | null>): string[];
  /**
   * Its hooks merged into these files: what to write. `command` is the prefix asked for, if any;
   * `rename` turns an installed prefix that runs the CLI under an earlier name into its present one.
   */
  install(files: Record<string, string | null>, opts: { command?: string; defaultCommand: string; rename?: (prefix: string) => string }): HarnessInstall;
  /**
   * Where this harness reads a skill (project-relative), and the skill in its format.
   * `mark` is in the text: it says who wrote the file. Absent when the harness has no
   * place for skills.
   */
  skillFile?(skill: Skill, mark: string): { path: string; text: string };
  /** Lines `hooks status` prints for this harness, such as what it cannot see in the harness's own state. */
  statusNotes?: string[];
  /**
   * The absolute paths of the harness's settings outside any project, in the order it reads them
   * (machine-hooks). A harness without them cannot take its hooks from the machine.
   */
  machineFiles?(env: NodeJS.ProcessEnv): string[];
  /** Its hooks as the machine's files hold them (absolute path to text), with the project's files that can turn them off. */
  machineSeen?(machine: Record<string, string | null>, project: Record<string, string | null>): SeenHook[];
  /** What an edit of the machine's files adds that can change a call after this harness's hook judged it, as `widens` for the project's. */
  machineWidens?(before: Record<string, string | null>, after: Record<string, string | null>): string[];
  /** Whether the project's own files turn this harness's hooks off, wherever they are installed. */
  turnsOff?(project: Record<string, string | null>): boolean;
  /** The text to put in the machine's settings, as `hooks status` and `hooks install` print it. */
  machineEntry?(): string;
  /** The project folder a hook call is for. */
  projectRoot?(input: string, env: NodeJS.ProcessEnv, cwd: string): string;
  /** The answer to a hook call when the CLI that should judge it is not installed: `message` says why. */
  withoutCli?(event: string, input: string, message: string): CommandResult;
}

/** The package's `adapters/` folder, beside `src/` and `dist/`. */
const ADAPTERS_DIR = fileURLToPath(new URL('../../adapters/', import.meta.url));
const load = createRequire(import.meta.url);
let cache: HarnessAdapter[] | null = null;

/**
 * The files agents take their instructions from (ai-approver): AGENTS.md, each harness's own
 * instructions file (its adapter's `init.json`), and where each harness reads the installed skill.
 */
export function agentInstructionFiles(): string[] {
  const found = new Set<string>(['AGENTS.md']);
  if (existsSync(ADAPTERS_DIR)) {
    for (const entry of readdirSync(ADAPTERS_DIR, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      try {
        const init = JSON.parse(readFileSync(join(ADAPTERS_DIR, entry.name, 'init.json'), 'utf8')) as { file?: unknown };
        if (typeof init.file === 'string' && init.file !== '') found.add(init.file);
      } catch {
        // An adapter without init.json names no instructions file.
      }
    }
  }
  for (const harness of adapters()) {
    const at = harness.skillFile?.(SPEC_SKILL, '');
    if (at !== undefined) found.add(at.path);
  }
  return [...found];
}

/** Every adapter the package ships, by folder name. */
export function adapters(): HarnessAdapter[] {
  if (cache) return cache;
  const names = existsSync(ADAPTERS_DIR)
    ? readdirSync(ADAPTERS_DIR, { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && existsSync(join(ADAPTERS_DIR, entry.name, 'index.mjs')))
        .map((entry) => entry.name)
        .sort()
    : [];
  cache = names.map((name) => load(join(ADAPTERS_DIR, name, 'index.mjs')) as HarnessAdapter);
  return cache;
}

/** The adapter of one harness, or null when the package has none by that name. */
export function adapter(name: string): HarnessAdapter | null {
  return adapters().find((a) => a.name === name) ?? null;
}

/** The key of `ivk/config.yaml` that names a project's harnesses. */
export const HARNESSES_KEY = 'harnesses';

/**
 * The harnesses a parsed config names, as written and without checking them against the
 * package; null when it names none (no key, no value or an empty list). A single name
 * counts as a list of one, and what is not a name is left out: the hook and the guard
 * judge a drop by these, so a misspelt or later name still counts as chosen.
 */
export function chosenNames(config: Record<string, unknown>): string[] | null {
  const value = config[HARNESSES_KEY];
  const list = typeof value === 'string' ? [value] : Array.isArray(value) ? value : [];
  const names = [...new Set(list.filter((name): name is string => typeof name === 'string' && name.trim() !== ''))];
  return names.length === 0 ? null : names;
}

/** The names of the adapters chosen when a project names none. */
export function defaultNames(shipped: HarnessAdapter[] = adapters()): string[] {
  return shipped.filter((a) => a.byDefault === true).map((a) => a.name);
}

/** The names a parsed config chooses, the default when it names none. Never throws. */
export function resolvedNames(config: Record<string, unknown>, shipped: HarnessAdapter[] = adapters()): string[] {
  return chosenNames(config) ?? defaultNames(shipped);
}

/**
 * The adapters a parsed config chooses, in the order it names them; the default ones when it
 * names none. A value that is not a list of names, or a name the package has no adapter for,
 * throws the UsageError the commands give: they never act on a choice they cannot read.
 */
export function harnessesOf(config: Record<string, unknown>, shipped: HarnessAdapter[] = adapters()): HarnessAdapter[] {
  const value = config[HARNESSES_KEY];
  const known = shipped.map((a) => a.name);
  const fix = agentNext(`set ${HARNESSES_KEY} in ivk/config.yaml to a list of the harnesses the project's agents run: ${known.join(', ') || 'none'}`);
  if (value === undefined || value === null || (Array.isArray(value) && value.length === 0)) {
    return shipped.filter((a) => a.byDefault === true);
  }
  if (!Array.isArray(value) || !value.every((name) => typeof name === 'string' && name.trim() !== '')) {
    throw new UsageError(`Invalid ${HARNESSES_KEY} "${asText(value)}" in ivk/config.yaml: use a list of harness names (${known.join(', ')})`, fix);
  }
  const unknown = (value as string[]).find((name) => !known.includes(name));
  if (unknown !== undefined) {
    throw new UsageError(
      `Invalid ${HARNESSES_KEY} in ivk/config.yaml: this version has no adapter for the harness "${unknown}"; it has ${known.join(', ') || 'none'}`,
      fix,
    );
  }
  return [...new Set(value as string[])].map((name) => shipped.find((a) => a.name === name)!);
}

/** The adapters a project chooses; see `harnessesOf`. */
export function chosenAdapters(root: string, shipped: HarnessAdapter[] = adapters()): HarnessAdapter[] {
  return harnessesOf(readConfig(root), shipped);
}

/** The key of `ivk/config.yaml` that names the harnesses whose hooks the machine provides (machine-hooks). */
export const MACHINE_HOOKS_KEY = 'machine_hooks';

/**
 * The harnesses a parsed config names under `machine_hooks`, as written: a single name counts
 * as a list of one and what is not a name is left out, so the hook and the guard judge an
 * addition by what is written. Empty when it names none.
 */
export function machineNames(config: Record<string, unknown>): string[] {
  const value = config[MACHINE_HOOKS_KEY];
  const list = typeof value === 'string' ? [value] : Array.isArray(value) ? value : [];
  return [...new Set(list.filter((name): name is string => typeof name === 'string' && name.trim() !== ''))];
}

/**
 * `validate`'s check of `machine_hooks`: a list of chosen harnesses whose adapter can read the
 * machine's settings. Anything else throws the UsageError `validate` reports on the key's line.
 */
export function machineHooksOf(config: Record<string, unknown>, shipped: HarnessAdapter[] = adapters()): string[] {
  const value = config[MACHINE_HOOKS_KEY];
  if (value === undefined || value === null) return [];
  const chosen = resolvedNames(config, shipped);
  const fix = agentNext(`ask the owner: ${MACHINE_HOOKS_KEY} in ivk/config.yaml lists chosen harnesses (${chosen.join(', ')}) whose hooks the machine provides`);
  if (!Array.isArray(value) || !value.every((name) => typeof name === 'string' && name.trim() !== '')) {
    throw new UsageError(`Invalid ${MACHINE_HOOKS_KEY} "${asText(value)}" in ivk/config.yaml: use a list of chosen harnesses (${chosen.join(', ')})`, fix);
  }
  for (const name of value as string[]) {
    if (!chosen.includes(name)) {
      throw new UsageError(`Invalid ${MACHINE_HOOKS_KEY} in ivk/config.yaml: "${name}" is not a chosen harness (${chosen.join(', ')})`, fix);
    }
    if (shipped.find((a) => a.name === name)?.machineFiles === undefined) {
      throw new UsageError(`Invalid ${MACHINE_HOOKS_KEY} in ivk/config.yaml: the adapter of "${name}" cannot read a machine's settings`, fix);
    }
  }
  return [...new Set(value as string[])];
}

/** The chosen adapters a project takes from the machine; none when its config cannot be read. */
export function machineAdapters(root: string, chosen: HarnessAdapter[]): HarnessAdapter[] {
  let names: string[] = [];
  try {
    names = machineNames(readConfig(root));
  } catch {}
  return chosen.filter((a) => names.includes(a.name) && a.machineFiles !== undefined);
}
