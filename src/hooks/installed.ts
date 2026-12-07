import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join } from 'node:path';

/**
 * The hooks OpenIntend installs into a project, in one place: their files, the text
 * `hooks install` writes, and the state each one is in. `hooks install`, `hooks
 * status`, `validate`, the tool-call hook and the guard all read them from here, so
 * they agree on what "current", "out of date" and "weakened" mean.
 *
 * An installed entry is recognised by the last words of its command, not by the
 * command prefix, so a project may run the CLI however it likes.
 */

/** Folders that hold a harness's hook settings. */
export const HOOK_DIRS = ['.claude'];
export const SETTINGS = '.claude/settings.json';
export const LOCAL_SETTINGS = '.claude/settings.local.json';
export const WORKFLOW = '.github/workflows/openintend-guard.yml';
export const CLAUDE_MATCHER = 'Bash|Edit|Write|MultiEdit|NotebookEdit';
export const DEFAULT_COMMAND = 'npx --no-install openintend';

export const HOOK_IDS = ['claude-code pre-tool-use', 'claude-code stop', 'ci guard workflow', 'git pre-push'] as const;
export type HookId = (typeof HOOK_IDS)[number];
export type HookState = 'current' | 'out of date' | 'missing' | 'disabled';

/** The text of each file a hook lives in; null when the file does not exist. */
export interface HookFiles {
  settings: string | null;
  local: string | null;
  workflow: string | null;
  prePush: string | null;
}

export interface HookReport {
  id: HookId;
  /** Where it lives, relative to the project; for the pre-push hook as git names it. */
  file: string;
  state: HookState;
}

const PRE_TOOL_USE_TAIL = 'hook claude-code pre-tool-use';
const STOP_TAIL = 'hook claude-code stop';
const GUARD_TAIL = 'guard "origin/$BASE_REF"';
const PRE_PUSH_MARK = '# Written by "openintend hooks install"';

type Json = Record<string, unknown>;
const isObject = (value: unknown): value is Json => typeof value === 'object' && value !== null && !Array.isArray(value);

/** The PreToolUse entry `install` writes. */
export function preToolUseEntry(prefix: string): Json {
  return { matcher: CLAUDE_MATCHER, hooks: [{ type: 'command', command: `${prefix} ${PRE_TOOL_USE_TAIL}`, timeout: 10 }] };
}

/** The Stop entry `install` writes. */
export function stopEntry(prefix: string): Json {
  return { hooks: [{ type: 'command', command: `${prefix} ${STOP_TAIL}` }] };
}

/** The CI guard workflow `install` writes. */
export function workflowText(prefix: string): string {
  return `name: Guard

# Written by "openintend hooks install": the OpenIntend guard fails a pull request that
# breaks a process rule. The label owner-step, which only the owner adds, turns its
# findings into notices. Update it with "openintend hooks install", not by hand.
on:
  pull_request:
    types: [opened, synchronize, reopened, labeled, unlabeled]

permissions:
  contents: read

concurrency:
  group: guard-\${{ github.ref }}
  cancel-in-progress: true

jobs:
  guard:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0 # the guard compares with the base branch
      - uses: actions/setup-node@v4
        with:
          node-version: 26
          cache: npm
      - run: npm ci
      - name: OpenIntend guard
        env:
          BASE_REF: \${{ github.base_ref }}
          GUARD_ALLOW_OWNER_STEP: \${{ contains(github.event.pull_request.labels.*.name, 'owner-step') && '1' || '0' }}
        run: ${prefix} ${GUARD_TAIL}
`;
}

/** The git pre-push hook `install --pre-push` writes. */
export function prePushText(prefix: string, base: string): string {
  return `#!/bin/sh
${PRE_PUSH_MARK}: the OpenIntend guard runs before every push.
# Update it with "openintend hooks install --pre-push", not by hand.
: "\${CLAUDE_PROJECT_DIR:=$(git rev-parse --show-toplevel)}"
export CLAUDE_PROJECT_DIR
exec ${prefix} guard ${base}
`;
}

/** The text before a known tail of a command, or null when the command does not end with it. */
function prefixOf(command: unknown, tail: string): string | null {
  if (typeof command !== 'string') return null;
  const text = command.trim();
  return text.endsWith(` ${tail}`) ? text.slice(0, -(tail.length + 1)) : null;
}

/** The command prefix of the guard workflow, or null when the text is not OpenIntend's workflow. */
export function workflowPrefix(text: string): string | null {
  const m = /^\s*run: (.+) guard "origin\/\$BASE_REF"\s*$/m.exec(text);
  return m ? m[1] : null;
}

/** The prefix and base of an OpenIntend pre-push hook, or null when the text is not one. */
export function prePushParts(text: string): { prefix: string; base: string } | null {
  if (!text.includes(PRE_PUSH_MARK)) return null;
  const m = /^exec (.+) guard (\S+)\s*$/m.exec(text);
  return m ? { prefix: m[1], base: m[2] } : null;
}

/** The settings as an object, or null when the text is missing or does not parse as a JSON object. */
function parseSettings(text: string | null): Json | null {
  if (text === null) return null;
  try {
    const value: unknown = JSON.parse(text);
    return isObject(value) ? value : null;
  } catch {
    return null;
  }
}

/** An OpenIntend entry under an event of the settings: where it is, and its command prefix. */
interface Found {
  index: number;
  entry: unknown;
  prefix: string;
}

function findEntry(settings: Json | null, event: 'PreToolUse' | 'Stop', tail: string): Found | null {
  const hooks = settings?.hooks;
  const entries = isObject(hooks) ? hooks[event] : undefined;
  if (!Array.isArray(entries)) return null;
  for (const [index, entry] of entries.entries()) {
    const list = isObject(entry) ? entry.hooks : undefined;
    if (!Array.isArray(list)) continue;
    for (const hook of list) {
      const prefix = isObject(hook) ? prefixOf(hook.command, tail) : null;
      if (prefix !== null) return { index, entry, prefix };
    }
  }
  return null;
}

const disabled = (settings: Json | null) => settings?.disableAllHooks === true;
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** A hook's state and the text it is compared by. */
interface Seen {
  state: HookState;
  text: string;
}

function seen(files: HookFiles): Record<HookId, Seen> {
  const settings = parseSettings(files.settings);
  const local = parseSettings(files.local);
  const off = disabled(settings) || disabled(local);

  const claude = (event: 'PreToolUse' | 'Stop', tail: string, make: (prefix: string) => Json): Seen => {
    const found = findEntry(settings, event, tail);
    const text = JSON.stringify({ entry: found?.entry ?? null, off });
    if (found === null) return { state: 'missing', text };
    if (off) return { state: 'disabled', text };
    return { state: same(found.entry, make(found.prefix)) ? 'current' : 'out of date', text };
  };

  const file = (text: string | null, current: (text: string) => boolean): Seen => {
    if (text === null) return { state: 'missing', text: '' };
    return { state: current(text) ? 'current' : 'out of date', text };
  };
  const workflowCurrent = (text: string) => {
    const prefix = workflowPrefix(text);
    return prefix !== null && text === workflowText(prefix);
  };
  const prePushCurrent = (text: string) => {
    const parts = prePushParts(text);
    return parts !== null && text === prePushText(parts.prefix, parts.base);
  };

  return {
    'claude-code pre-tool-use': claude('PreToolUse', PRE_TOOL_USE_TAIL, preToolUseEntry),
    'claude-code stop': claude('Stop', STOP_TAIL, stopEntry),
    'ci guard workflow': files.workflow !== null && workflowPrefix(files.workflow) === null
      ? { state: 'missing', text: '' }
      : file(files.workflow, workflowCurrent),
    'git pre-push': files.prePush !== null && prePushParts(files.prePush) === null
      ? { state: 'missing', text: '' }
      : file(files.prePush, prePushCurrent),
  };
}

/**
 * The hooks a change of these files weakens: a hook that was there before and, after,
 * is no longer current with a different text. Adding a hook, updating it to current,
 * and edits that leave OpenIntend's entries alone weaken nothing.
 */
export function weakened(before: HookFiles, after: HookFiles): HookId[] {
  const b = seen(before);
  const a = seen(after);
  return HOOK_IDS.filter((id) => b[id].state !== 'missing' && a[id].state !== 'current' && a[id].text !== b[id].text);
}

function readOrNull(path: string | null): string | null {
  return path !== null && existsSync(path) ? readFileSync(path, 'utf8') : null;
}

/** The pre-push hook's path as git names it for this project, or null outside a git repository. */
export function prePushPath(root: string): string | null {
  const r = spawnSync('git', ['rev-parse', '--git-path', 'hooks/pre-push'], { cwd: root, encoding: 'utf8' });
  if (r.error || r.status !== 0) return null;
  const path = r.stdout.trim();
  return isAbsolute(path) ? path : join(root, path);
}

/** The hook files of a project, as they are on disk. The pre-push hook is read only when asked. */
export function readHookFiles(root: string, withPrePush = true): HookFiles {
  return {
    settings: readOrNull(join(root, SETTINGS)),
    local: readOrNull(join(root, LOCAL_SETTINGS)),
    workflow: readOrNull(join(root, WORKFLOW)),
    prePush: withPrePush ? readOrNull(prePushPath(root)) : null,
  };
}

/** The file each hook lives in. */
export function hookFile(id: HookId, root?: string): string {
  if (id === 'ci guard workflow') return WORKFLOW;
  if (id === 'git pre-push') {
    const path = root ? prePushPath(root) : null;
    return path === null || root === undefined ? '.git/hooks/pre-push' : path.startsWith(`${root}/`) ? path.slice(root.length + 1) : path;
  }
  return SETTINGS;
}

/** The state of every hook in a project. */
export function hookStates(root: string): HookReport[] {
  const states = seen(readHookFiles(root));
  return HOOK_IDS.map((id) => ({ id, file: hookFile(id, root), state: states[id].state }));
}

export interface InstallOptions {
  /** How the Claude Code hooks and the pre-push hook run the CLI. */
  command?: string;
  /** How the CI guard workflow runs the CLI; defaults to `command`. */
  ciCommand?: string;
  prePush?: boolean;
  /** The ref the pre-push hook compares with; defaults to `origin/<default branch>`. */
  base?: string;
  dryRun?: boolean;
}

export interface InstallResult {
  /** One line per hook: the file, and what was added, updated or left. */
  lines: string[];
  /** Files it would not touch, with the reason. */
  refused: string[];
}

function defaultBase(root: string): string {
  const r = spawnSync('git', ['symbolic-ref', '--short', 'refs/remotes/origin/HEAD'], { cwd: root, encoding: 'utf8' });
  return !r.error && r.status === 0 && r.stdout.trim() !== '' ? r.stdout.trim() : 'origin/main';
}

function writeFile(path: string, text: string, mode?: number): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
  if (mode !== undefined) chmodSync(path, mode);
}

/**
 * Write OpenIntend's hooks into a project, merged into what is there. Each file is
 * written only when its text changes; a file it cannot read as OpenIntend's, or as
 * JSON settings, is reported and left unchanged.
 */
export function installHooks(root: string, opts: InstallOptions): InstallResult {
  const lines: string[] = [];
  const refused: string[] = [];
  const verb = (what: 'added' | 'updated') => (opts.dryRun ? `would ${what === 'added' ? 'add' : 'update'}` : what);
  const files = readHookFiles(root);
  const states = seen(files);

  // Claude Code: both entries in one settings file.
  const settingsPath = join(root, SETTINGS);
  const settings = files.settings === null ? {} : parseSettings(files.settings);
  if (settings === null) {
    refused.push(`${SETTINGS}: not a JSON object; left unchanged. Fix it, then run "openintend hooks install" again.`);
  } else {
    const hooks = isObject(settings.hooks) ? settings.hooks : {};
    if (settings.hooks !== undefined && !isObject(settings.hooks)) {
      refused.push(`${SETTINGS}: "hooks" is not an object; left unchanged.`);
    } else {
      let changed = false;
      const place = (id: HookId, event: 'PreToolUse' | 'Stop', tail: string, make: (prefix: string) => Json) => {
        const found = findEntry(settings, event, tail);
        const entry = make(opts.command ?? found?.prefix ?? DEFAULT_COMMAND);
        const list = Array.isArray(hooks[event]) ? [...(hooks[event] as unknown[])] : [];
        if (found !== null && same(found.entry, entry)) {
          lines.push(`${SETTINGS}: unchanged ${id}`);
          return;
        }
        if (found === null) list.push(entry);
        else list[found.index] = entry;
        hooks[event] = list;
        settings.hooks = hooks;
        changed = true;
        lines.push(`${SETTINGS}: ${verb(found === null ? 'added' : 'updated')} ${id} (${JSON.stringify(entry)})`);
      };
      place('claude-code pre-tool-use', 'PreToolUse', PRE_TOOL_USE_TAIL, preToolUseEntry);
      place('claude-code stop', 'Stop', STOP_TAIL, stopEntry);
      if (states['claude-code pre-tool-use'].state === 'disabled') {
        lines.push(`${SETTINGS}: note: hooks are turned off by "disableAllHooks"; install does not change that setting`);
      }
      if (changed && !opts.dryRun) writeFile(settingsPath, `${JSON.stringify(settings, null, 2)}\n`);
    }
  }

  // The CI guard workflow.
  const ciPrefix = opts.ciCommand ?? opts.command ?? (files.workflow ? workflowPrefix(files.workflow) : null) ?? DEFAULT_COMMAND;
  if (files.workflow !== null && workflowPrefix(files.workflow) === null) {
    refused.push(`${WORKFLOW}: exists and is not OpenIntend's guard workflow; left unchanged.`);
  } else {
    const text = workflowText(ciPrefix);
    if (files.workflow === text) lines.push(`${WORKFLOW}: unchanged ci guard workflow`);
    else {
      lines.push(`${WORKFLOW}: ${verb(files.workflow === null ? 'added' : 'updated')} ci guard workflow (runs "${ciPrefix} guard")`);
      if (!opts.dryRun) writeFile(join(root, WORKFLOW), text);
    }
  }

  // The git pre-push hook, only when asked for.
  if (opts.prePush) {
    const path = prePushPath(root);
    if (path === null) {
      refused.push('pre-push: not a git repository; no pre-push hook written.');
    } else {
      const parts = files.prePush === null ? null : prePushParts(files.prePush);
      const where = hookFile('git pre-push', root);
      if (files.prePush !== null && parts === null) {
        refused.push(`${where}: a pre-push hook that is not OpenIntend's is there; left unchanged.`);
      } else {
        const text = prePushText(opts.command ?? parts?.prefix ?? DEFAULT_COMMAND, opts.base ?? parts?.base ?? defaultBase(root));
        if (files.prePush === text) lines.push(`${where}: unchanged git pre-push`);
        else {
          lines.push(`${where}: ${verb(files.prePush === null ? 'added' : 'updated')} git pre-push (runs the guard before every push)`);
          if (!opts.dryRun) writeFile(path, text, 0o755);
        }
      }
    }
  }

  return { lines, refused };
}
