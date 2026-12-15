// Shared by the opencode-adapter tests. The adapter is loaded per test (`oc()`), so before it
// exists each test fails on its own rather than the whole file failing to load.
import { rmSync, symlinkSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll } from 'vitest';
import { REPO } from '../helpers/build.js';
import { project, write } from '../helpers/project.js';

export const PLUGIN = '.opencode/plugins/ivk.js';
export const PLUGIN_ID = 'intent-verification-kit';
export const ID = 'demo';
export const DIR = `ivk/changes/${ID}`;
/** An `AGENTS.md` holding the block `ivk init` writes: refusals of both adapters name it. */
export const AGENTS = '# Agents\n\n<!-- ivk:begin -->\nThe rules.\n<!-- ivk:end -->\n';

export interface Call {
  tool: unknown;
  input?: unknown;
  codemode?: boolean;
  directory?: string;
  root?: string;
}

export interface OpencodeAdapter {
  name: string;
  files: string[];
  dirs: string[];
  check(call: Call, root: string): string | null;
  events: Record<string, (input: string, env: NodeJS.ProcessEnv, cwd: string) => { exitCode: number; stdout: string; stderr: string }>;
  seen(files: Record<string, string | null>): Array<{ id: string; file: string; state: string }>;
  skillFile(skill: { name: string; description: string; body: string }, mark: string): { path: string; text: string };
  pluginOff(texts: Record<string, string | null>): boolean;
}

export interface PatchReader {
  parsePatch(text: string): { hunks: Array<Record<string, unknown>> } | { error: string };
  patchedTexts(
    text: string,
    read: (path: string) => string | null,
  ): { files: Array<{ path: string; after: string | null }> } | { error: string };
}

export const oc = async (): Promise<OpencodeAdapter> =>
  (await import(pathToFileURL(join(REPO, 'adapters/opencode/index.mjs')).href)) as OpencodeAdapter;
export const patchReader = async (): Promise<PatchReader> =>
  (await import(pathToFileURL(join(REPO, 'adapters/opencode/patch.mjs')).href)) as PatchReader;
export const pluginModule = async (): Promise<{
  pluginText(command: string | null): string;
}> => (await import(pathToFileURL(join(REPO, 'adapters/opencode/plugin.mjs')).href)) as { pluginText(command: string | null): string };

const temp: string[] = [];
afterAll(() => {
  for (const dir of temp) rmSync(dir, { recursive: true, force: true });
});

/** A project that chooses opencode (and Claude Code), with the rules block in `AGENTS.md`. */
export function fresh(files: Record<string, string> = {}, harnesses = '[claude-code, opencode]'): string {
  const root = project({ 'AGENTS.md': AGENTS, ...files }, `version: 1\ndefault_risk: standard\nharnesses: ${harnesses}\n`);
  temp.push(root);
  return root;
}

/** Keep a temporary folder made elsewhere until the tests end. */
export const keep = (dir: string) => temp.push(dir);

/** The built CLI as the project's own package: `node_modules/ivk`, as `npm install ivk` gives. */
export function linkCli(root: string): void {
  mkdirSync(join(root, 'node_modules'), { recursive: true });
  symlinkSync(REPO, join(root, 'node_modules', 'ivk'), 'dir');
}

/** Put the plugin file into a project. */
export async function withPlugin(root: string, command: string | null = null): Promise<void> {
  write(root, { [PLUGIN]: (await pluginModule()).pluginText(command) });
}

/**
 * A stand-in for opencode 2's plugin interface: loads the project's plugin file, runs its
 * `setup` with a `ctx` whose `tool.hook` records each callback, and calls `execute.before`
 * as opencode's promise adapter does: a throw (or a rejected promise) rejects the call
 * with its message; otherwise the call runs.
 */
export async function host(root: string, directory = root) {
  const url = `${pathToFileURL(join(root, PLUGIN)).href}?t=${Date.now()}-${Math.random()}`;
  const plugin = (await import(url)).default as {
    id: string;
    setup(ctx: unknown): unknown;
  };
  const hooks = new Map<string, Array<(event: Record<string, unknown>) => unknown>>();
  const ctx = {
    app: { version: '2.5.1' },
    location: {
      directory,
      project: { id: 'p', directory: root, canonical: root },
    },
    options: {},
    tool: {
      hook: async (name: string, callback: (event: Record<string, unknown>) => unknown) => {
        hooks.set(name, [...(hooks.get(name) ?? []), callback]);
        return { dispose: async () => {} };
      },
    },
  };
  await plugin.setup(ctx);
  return {
    id: plugin.id,
    hooks,
    /** `execute.before` for one call: null when it runs, else the message the agent sees. */
    async before(tool: string, input: unknown, codemode = false): Promise<string | null> {
      const event = {
        tool,
        input,
        codemode,
        sessionID: 's',
        agent: 'build',
        messageID: 'm',
        id: 'c',
      };
      try {
        for (const callback of hooks.get('execute.before') ?? []) await callback(event);
        return null;
      } catch (error) {
        return error instanceof Error ? error.message : String(error);
      }
    },
  };
}
