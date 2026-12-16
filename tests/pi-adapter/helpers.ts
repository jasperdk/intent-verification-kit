// Shared by the pi-adapter tests. The adapter is loaded per test (`piAdapter()`), so before it
// exists each test fails on its own rather than the whole file failing to load.
import { existsSync, mkdirSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll } from 'vitest';
import { check as claudeCheck } from '../../adapters/claude-code/index.mjs';
import { BLOCK_BEGIN, BLOCK_END } from '../../src/process-rules.js';
import { installHooks } from '../../src/hooks/installed.js';
import { REPO } from '../helpers/build.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, project, write } from '../helpers/project.js';

export const EXTENSION = '.pi/extensions/ivk.js';
export const SETTINGS = '.pi/settings.json';
export const SKILL = '.agents/skills/ivk-spec/SKILL.md';

/** A project config that chooses Claude Code and Pi (harness-choice). */
export const BOTH = 'version: 1\ndefault_risk: standard\nharnesses:\n  - claude-code\n  - pi\n';
/** A project config that chooses Pi only. */
export const PI_ONLY = 'version: 1\ndefault_risk: standard\nharnesses:\n  - pi\n';

/** An `AGENTS.md` holding the block `ivk init` writes: refusals of both adapters name it. */
export const AGENTS = `# Agents\n\n${BLOCK_BEGIN}\nThe rules.\n${BLOCK_END}\n`;

/**
 * Entries in the forms Pi 1.10 normalises before it matches (`normalizePath`, then minimatch,
 * which reads repeated separators and `..` segments). Each answer is what Pi's own matching gave
 * for an extension at `<root>/.pi/extensions/ivk.js`.
 */
export const normalisedOff = (root: string) => {
  const abs = `${root}/.pi/extensions/ivk.js`;
  return [
    '!extensions//ivk.js',
    '!extensions///ivk.js',
    '!**//ivk.js',
    '!x/../extensions/ivk.js',
    `!file://${abs}`,
    `!file://localhost${abs}`,
    `!file://${root}/.pi/extensions//ivk.js`,
    `!file://${root}/.pi/extensions/%69vk.js`,
    `!${root}/.pi//extensions/ivk.js`,
    `-file://${abs}`,
    `-file://localhost${abs}`,
    `-file://${root}/.pi/extensions/%69vk.js`,
  ];
};

/** What the extension sends `ivk hook pi pre-tool-use`. */
export interface Call {
  toolName?: unknown;
  input?: unknown;
  cwd?: string;
  root?: string;
}

type Result = { exitCode: number; stdout: string; stderr: string };

export interface PiAdapter {
  name: string;
  files: string[];
  dirs: string[];
  EXTENSION_FILE: string;
  SETTINGS: string;
  TRUST_NOTE: string;
  statusNotes: string[];
  check(call: Call, root: string): string | null;
  events: Record<string, (input: string, env: NodeJS.ProcessEnv, cwd: string) => Result>;
  seen(files: Record<string, string | null>): Array<{ id: string; file: string; state: string }>;
  skillFile(skill: { name: string; description: string; body: string }, mark: string): { path: string; text: string };
}

export interface ExtensionModule {
  extensionText(command: string | null): string;
  MAX_FAILED_STOPS: number;
}

export interface PathsModule {
  resolvePiPath(path: string, base: string, opts?: { platform?: NodeJS.Platform; home?: string }): string;
}

export interface SettingsModule {
  turnedOff(text: string | null, root?: string): boolean;
}

const load = async <T>(path: string): Promise<T> => (await import(pathToFileURL(join(REPO, path)).href)) as T;
export const piAdapter = () => load<PiAdapter>('adapters/pi/index.mjs');
export const extensionModule = () => load<ExtensionModule>('adapters/pi/extension.mjs');
export const pathsModule = () => load<PathsModule>('adapters/pi/paths.mjs');
export const settingsModule = () => load<SettingsModule>('adapters/pi/settings.mjs');

const temp: string[] = [];
afterAll(() => {
  for (const dir of temp) rmSync(dir, { recursive: true, force: true });
});

/** Keep a temporary folder until the tests end. */
export const keep = (dir: string) => {
  temp.push(dir);
  return dir;
};

/** A project choosing Claude Code and Pi, its AGENTS.md holding the rules block, with the hooks installed and change `demo` approved. */
export function approvedProject(config = BOTH): string {
  const root = keep(project({ ...flow2Files('demo'), ...flow2Files('open'), 'AGENTS.md': AGENTS, 'src/a.ts': 'export const a = 1;\n' }, config));
  approveIntentAs(root, 'demo');
  installHooks(root, {});
  return root;
}

/** A fresh project with this config and files. */
export const fresh = (files: Record<string, string> = {}, config = BOTH) => keep(project({ 'AGENTS.md': AGENTS, ...files }, config));

export const read = (root: string, path: string) => (existsSync(join(root, path)) ? readFileSync(join(root, path), 'utf8') : '');

/** The built CLI as the project's own package: `node_modules/ivk`, as `npm install ivk` gives. */
export function linkCli(root: string): void {
  mkdirSync(join(root, 'node_modules'), { recursive: true });
  symlinkSync(REPO, join(root, 'node_modules', 'ivk'), 'dir');
}

/** Pi's answer to a shell command. */
export const piShell = async (root: string, command: string, toolName = 'bash') =>
  (await piAdapter()).check({ toolName, input: { command }, cwd: root, root }, root);

/** Claude Code's answer to a shell command. */
export const claudeShell = (root: string, command: string, tool = 'Bash') => claudeCheck({ tool_name: tool, tool_input: { command } }, root);

/** Claude Code's answer to writing a file with this text. */
export const claudeWrite = (root: string, path: string, content: string) =>
  claudeCheck({ tool_name: 'Write', tool_input: { file_path: join(root, path), content } }, root);

/** A notice the stand-in's UI was given. */
export interface Notice {
  message: string;
  type?: string;
}

type Handler = (event: Record<string, unknown>, ctx: unknown) => unknown;

/**
 * A stand-in for Pi 1.10's extension interface: loads the project's extension file, calls its
 * default export with a `pi` whose `on` records handlers, and dispatches as Pi's runner does.
 * `tool_call`: handlers in order, the first `{ block: true }` wins, and a throw blocks the call
 * with its message (agent-session.ts). `agent_before_settle`: each handler sees the entries and
 * continuation proposed so far; a throw is reported and requests nothing.
 */
export async function host(root: string, cwd = root) {
  const url = `${pathToFileURL(join(root, EXTENSION)).href}?t=${Date.now()}-${Math.random()}`;
  const factory = (await import(url)).default as (pi: unknown) => unknown;
  const handlers = new Map<string, Handler[]>();
  const notices: Notice[] = [];
  const pi = {
    on: (event: string, handler: Handler) => handlers.set(event, [...(handlers.get(event) ?? []), handler]),
  };
  const ctx = { cwd, hasUI: true, mode: 'print', ui: { notify: (message: string, type?: string) => notices.push({ message, type }) } };
  await factory(pi);
  return {
    handlers,
    notices,
    /** `tool_call` for one call: null when it runs, else the reason the agent sees. */
    async toolCall(toolName: unknown, input: unknown): Promise<string | null> {
      const event = { type: 'tool_call', toolName, toolCallId: 'call-1', input };
      for (const handler of handlers.get('tool_call') ?? []) {
        let result: unknown;
        try {
          result = await handler(event, ctx);
        } catch (error) {
          return `Extension failed, blocking execution: ${error instanceof Error ? error.message : String(error)}`;
        }
        if (result && typeof result === 'object' && (result as { block?: unknown }).block === true) {
          return String((result as { reason?: unknown }).reason ?? '');
        }
      }
      return null;
    },
    /** `agent_before_settle`: whether one more turn is asked, and the messages it adds. */
    async beforeSettle(): Promise<{ continue: boolean; messages: string[] }> {
      let entries: Array<Record<string, unknown>> = [];
      let more = false;
      for (const handler of handlers.get('agent_before_settle') ?? []) {
        try {
          const result = (await handler({ type: 'agent_before_settle', entries, continue: more }, ctx)) as
            | { entries?: Array<Record<string, unknown>>; continue?: boolean }
            | undefined;
          if (result?.entries !== undefined) entries = result.entries;
          if (result?.continue !== undefined) more = result.continue;
        } catch {
          // Pi reports a failing handler and goes on; it asks for nothing.
        }
      }
      return { continue: more, messages: entries.filter((e) => e.type === 'custom_message').map((e) => String(e.content)) };
    },
  };
}

/** Put the extension file into a project. */
export async function withExtension(root: string, command: string | null = null): Promise<void> {
  write(root, { [EXTENSION]: (await extensionModule()).extensionText(command) });
}

/** Run with these environment variables set (undefined removes one), then put them back. */
export async function withEnv<T>(vars: Record<string, string | undefined>, run: () => Promise<T>): Promise<T> {
  const before = Object.fromEntries(Object.keys(vars).map((k) => [k, process.env[k]]));
  for (const [k, v] of Object.entries(vars)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  try {
    return await run();
  } finally {
    for (const [k, v] of Object.entries(before)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
}

export { write };
