import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join } from 'node:path';
import { adapters, type HookState, type SeenHook } from './harness.js';

export type { HookState } from './harness.js';

/**
 * The hooks OpenIntend installs into a project, in one place: their files, the text
 * `hooks install` writes, and the state each one is in. `hooks install`, `hooks
 * status`, `validate`, the tool-call hook and the guard all read them from here, so
 * they agree on what "current", "out of date" and "weakened" mean. The CI guard
 * workflow and the git pre-push hook are here; each harness adapter (`harness.ts`)
 * adds its own settings files and hooks.
 */

export const WORKFLOW = '.github/workflows/openintend-guard.yml';
export const DEFAULT_COMMAND = 'npx --no-install openintend';
export const WORKFLOW_ID = 'ci guard workflow';
export const PRE_PUSH_ID = 'git pre-push';

/** The text of each file a hook lives in (project-relative path; null when there is no file), and the pre-push hook. */
export interface HookFiles {
  files: Record<string, string | null>;
  prePush: string | null;
}

export interface HookReport {
  id: string;
  /** Where it lives, relative to the project; for the pre-push hook as git names it. */
  file: string;
  state: HookState;
}

const GUARD_TAIL = 'guard "origin/$BASE_REF" --head .openintend-pr';
const PRE_PUSH_MARK = '# Written by "openintend hooks install"';

/** The folder the guard workflow checks the pull request out into: read, never run. */
export const PR_FOLDER = '.openintend-pr';

/**
 * The CI guard workflow `install` writes. It runs on `pull_request_target`, so the
 * workflow, the guard and the CLI build that judge a pull request are the base
 * branch's: the base is checked out, installed and run; the pull request is checked
 * out into PR_FOLDER without credentials and only read, by `guard --head`.
 */
export function workflowText(prefix: string): string {
  return `name: Guard

# Written by "openintend hooks install": the OpenIntend guard fails a pull request that
# breaks a process rule. It runs from the base branch (pull_request_target): this
# workflow, the guard and the CLI build that judge a pull request are the base branch's,
# and the pull request is checked out into ${PR_FOLDER} only to be read, never run. The
# label owner-step, which only the owner adds, turns the findings an owner step causes
# into notices; every other finding still fails. Make this check required on the base
# branch. Update it with "openintend hooks install", not by hand.
on:
  pull_request_target:
    types: [opened, synchronize, reopened, labeled, unlabeled]

permissions:
  contents: read

concurrency:
  group: guard-\${{ github.event.pull_request.number }}
  cancel-in-progress: true

jobs:
  guard:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - name: Check out the judge (the base branch)
        uses: actions/checkout@v4
        with:
          persist-credentials: false
      - name: Check out the pull request (read, never run)
        uses: actions/checkout@v4
        with:
          ref: \${{ github.event.pull_request.head.sha }}
          path: ${PR_FOLDER}
          fetch-depth: 0 # the guard compares with the base branch
          persist-credentials: false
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

/**
 * The workflow in the words it gets when the product is renamed (the change
 * product-name). The guard that judges a pull request is the base branch's, so it must
 * know this text before the pull request that writes it. Nothing here writes it yet.
 */
function renamedWorkflowText(prefix: string): string {
  return workflowText(prefix)
    .replaceAll('"openintend hooks install"', '"ivk hooks install"')
    .replaceAll('OpenIntend guard', 'Intent Verification Kit guard');
}

/** The git pre-push hook `install --pre-push` writes. */
export function prePushText(prefix: string, base: string): string {
  return `#!/bin/sh
${PRE_PUSH_MARK}: the OpenIntend guard runs before every push.
# Update it with "openintend hooks install --pre-push", not by hand.
exec ${prefix} guard ${base}
`;
}

/**
 * The command prefix of the guard workflow, or null when the text is not OpenIntend's
 * workflow. An older workflow, without `--head`, still reads as OpenIntend's, so
 * `hooks install` updates it.
 */
export function workflowPrefix(text: string): string | null {
  const m = /^\s*run: (.+) guard "origin\/\$BASE_REF"(?: --head \.openintend-pr)?\s*$/m.exec(text);
  return m ? m[1] : null;
}

/** The prefix and base of an OpenIntend pre-push hook, or null when the text is not one. */
export function prePushParts(text: string): { prefix: string; base: string } | null {
  if (!text.includes(PRE_PUSH_MARK)) return null;
  const m = /^exec (.+) guard (\S+)\s*$/m.exec(text);
  return m ? { prefix: m[1], base: m[2] } : null;
}

/** Every project file that wires a hook: each adapter's, and the guard workflow. */
export function hookConfigFiles(): string[] {
  return [...adapters().flatMap((a) => a.files), WORKFLOW];
}

/** Folders that hold a hook file, which the hooks protect from removal. */
export function hookConfigDirs(): string[] {
  return [...adapters().flatMap((a) => a.dirs), '.github', '.github/workflows', '.git/hooks'];
}

function own(
  text: string | null,
  prefixOf: (text: string) => string | null,
  current: (text: string) => boolean,
): { state: HookState; text: string; prefix: string | null } {
  const prefix = text === null ? null : prefixOf(text);
  if (text === null || prefix === null) return { state: 'missing', text: '', prefix: null };
  return { state: current(text) ? 'current' : 'out of date', text, prefix };
}

/** Every hook as these files hold them, in the order `hooks status` lists them. */
function seen(files: HookFiles): SeenHook[] {
  const workflow = files.files[WORKFLOW] ?? null;
  const prePush = files.prePush;
  return [
    ...adapters().flatMap((a) => a.seen(files.files)),
    {
      id: WORKFLOW_ID,
      file: WORKFLOW,
      ...own(
        workflow,
        workflowPrefix,
        (text) => text === workflowText(workflowPrefix(text)!),
      ),
    },
    {
      id: PRE_PUSH_ID,
      file: '.git/hooks/pre-push',
      ...own(
        prePush,
        (text) => prePushParts(text)?.prefix ?? null,
        (text) => {
          const parts = prePushParts(text)!;
          return text === prePushText(parts.prefix, parts.base);
        },
      ),
    },
  ];
}

/**
 * The hooks a change of these files weakens: a hook that was there before whose text
 * changed, and that afterwards is not current or runs a different command prefix. A
 * hook reads as current for whatever prefix it has, so a hand edit that swaps the
 * prefix for a no-op (`true`, `echo`) is caught by the prefix. Adding a hook, updating
 * it to current with the same prefix, giving the workflow its exact wording after the
 * rename, and edits that leave OpenIntend's entries alone weaken nothing. Choosing
 * another prefix is `hooks install --command`'s, run by a person.
 */
export function weakened(before: HookFiles, after: HookFiles): Array<{ id: string; file: string }> {
  const b = new Map(seen(before).map((h) => [h.id, h]));
  return seen(after)
    .filter((a) => {
      const was = b.get(a.id);
      if (was === undefined || was.state === 'missing' || a.text === was.text) return false;
      const renamed = a.id === WORKFLOW_ID && a.prefix !== null && a.text === renamedWorkflowText(a.prefix);
      return (a.state !== 'current' && !renamed) || a.prefix !== was.prefix;
    })
    .map(({ id, file }) => ({ id, file }));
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
  const files: Record<string, string | null> = {};
  for (const path of hookConfigFiles()) files[path] = readOrNull(join(root, path));
  return { files, prePush: withPrePush ? readOrNull(prePushPath(root)) : null };
}

/** The pre-push hook's path for output: project-relative when it is inside the project. */
function prePushShown(root: string): string {
  const path = prePushPath(root);
  if (path === null) return '.git/hooks/pre-push';
  return path.startsWith(`${root}/`) ? path.slice(root.length + 1) : path;
}

/** The state of every hook in a project. */
export function hookStates(root: string): HookReport[] {
  return seen(readHookFiles(root)).map(({ id, file, state }) => ({
    id,
    file: id === PRE_PUSH_ID ? prePushShown(root) : file,
    state,
  }));
}

export interface InstallOptions {
  /** How the harness hooks and the pre-push hook run the CLI. */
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
 * settings, is reported and left unchanged.
 */
export function installHooks(root: string, opts: InstallOptions): InstallResult {
  const lines: string[] = [];
  const refused: string[] = [];
  const verb = (action: 'added' | 'updated' | 'unchanged') =>
    action === 'unchanged' ? 'unchanged' : opts.dryRun ? `would ${action === 'added' ? 'add' : 'update'}` : action;
  const files = readHookFiles(root);

  // Each harness's own settings.
  for (const harness of adapters()) {
    const result = harness.install(files.files, { command: opts.command, defaultCommand: DEFAULT_COMMAND });
    for (const line of result.lines) {
      lines.push(`${line.file}: ${verb(line.action)} ${line.id}${line.action === 'unchanged' || !line.detail ? '' : ` (${line.detail})`}`);
    }
    lines.push(...result.notes);
    refused.push(...result.refused);
    if (!opts.dryRun) for (const [path, text] of Object.entries(result.writes)) writeFile(join(root, path), text);
  }

  // The CI guard workflow.
  const workflow = files.files[WORKFLOW] ?? null;
  const ciPrefix = opts.ciCommand ?? opts.command ?? (workflow ? workflowPrefix(workflow) : null) ?? DEFAULT_COMMAND;
  if (workflow !== null && workflowPrefix(workflow) === null) {
    refused.push(`${WORKFLOW}: exists and is not OpenIntend's guard workflow; left unchanged.`);
  } else {
    const text = workflowText(ciPrefix);
    if (workflow === text) lines.push(`${WORKFLOW}: unchanged ${WORKFLOW_ID}`);
    else {
      lines.push(`${WORKFLOW}: ${verb(workflow === null ? 'added' : 'updated')} ${WORKFLOW_ID} (runs "${ciPrefix} guard")`);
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
      const where = prePushShown(root);
      if (files.prePush !== null && parts === null) {
        refused.push(`${where}: a pre-push hook that is not OpenIntend's is there; left unchanged.`);
      } else {
        const text = prePushText(opts.command ?? parts?.prefix ?? DEFAULT_COMMAND, opts.base ?? parts?.base ?? defaultBase(root));
        if (files.prePush === text) lines.push(`${where}: unchanged ${PRE_PUSH_ID}`);
        else {
          lines.push(`${where}: ${verb(files.prePush === null ? 'added' : 'updated')} ${PRE_PUSH_ID} (runs the guard before every push)`);
          if (!opts.dryRun) writeFile(path, text, 0o755);
        }
      }
    }
  }

  return { lines, refused };
}
