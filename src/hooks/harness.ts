import { existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { CommandResult } from '../project.js';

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
  /** `ivk hook <name> <event>`: each event's handler, answering with the harness's exit codes. */
  events: Record<string, HookHandler>;
  /** The project-relative files that wire this harness's hooks; the hooks protect them. */
  files: string[];
  /** Folders that hold those files; the hooks protect them from removal. */
  dirs: string[];
  /** Its hooks as these files hold them (path to text, null when there is no file). */
  seen(files: Record<string, string | null>): SeenHook[];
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
}

/** The package's `adapters/` folder, beside `src/` and `dist/`. */
const ADAPTERS_DIR = fileURLToPath(new URL('../../adapters/', import.meta.url));
const load = createRequire(import.meta.url);
let cache: HarnessAdapter[] | null = null;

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
