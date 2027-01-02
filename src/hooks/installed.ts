import { spawnSync } from 'node:child_process';
import { chmodSync, type Dirent, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join } from 'node:path';
import { riskPolicy, setsRequest } from '../risk-policy.js';
import { EARLIER_PR_FOLDER, EARLIER_PRE_PUSH_MARKS, EARLIER_WORKFLOW, movedCommand, outdatedPrefix, upgradedPrefix } from '../earlier-names.js';
import { adapters, chosenAdapters, type HarnessAdapter, type HookState, machineAdapters, type SeenHook } from './harness.js';
import { ownersIn } from '../owners.js';
import { ownerFileReviewOf, readConfig } from '../project.js';

export { movedCommand };

export type { HookState } from './harness.js';

/**
 * The hooks Intent Verification Kit installs into a project, in one place: their files, the text
 * `hooks install` writes, and the state each one is in. `hooks install`, `hooks
 * status`, `validate`, the tool-call hook and the guard all read them from here, so
 * they agree on what "current", "out of date" and "weakened" mean. The CI guard
 * workflow and the git pre-push hook are here; each harness adapter (`harness.ts`)
 * adds its own settings files and hooks.
 */

export const WORKFLOW = '.github/workflows/ivk-guard.yml';
export const DEFAULT_COMMAND = 'npx --no-install ivk';
export const WORKFLOW_ID = 'ci guard workflow';
/** The guard workflow under its earlier name: a hook of its own, so that neither file can change unseen beside the other. */
export const EARLIER_WORKFLOW_ID = 'ci guard workflow under its earlier name';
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
  /** What its state does not say, from the harness's adapter. */
  note?: string;
  /** Where it is installed: in the project, or in the machine's settings (machine-hooks). Given only where a project takes a harness from the machine. */
  place?: 'project' | 'machine';
}

const PRE_PUSH_MARK = '# Written by "ivk hooks install"';

/** The folder the guard workflow checks the pull request out into: read, never run. */
export const PR_FOLDER = '.ivk-pr';

/** Where the guard workflow puts the pull request before the guard reads it: outside the judge's folder, in the runner's temporary folder. */
export const READ_PR_FOLDER = '"$RUNNER_TEMP/ivk-pr"';

/**
 * The CI guard workflow `install` writes. It runs on `pull_request_target`, so the
 * workflow, the guard and the CLI build that judge a pull request are the base branch's:
 * the base is checked out, its packages installed and its CLI run. The pull request is
 * fetched after that, also from a fork, without credentials, and moved out of the judge's
 * folder; the guard only reads it, by `guard --head`.
 *
 * With `owners` (owner-identities: the project names its owners) the job may also read pull
 * requests, and the guard step alone gets the job's token, to ask GitHub who opened the pull
 * request, added the label and pushed to it. Without, the text is as before. Where a class also
 * requires a request (`risk.<class>.request: required`), the job may also read issues, to ask
 * who marked and changed a change's request (risk-policy-origin).
 */
export function workflowText(
  prefix: string,
  { owners = false, requests = false, fileReview = false }: { owners?: boolean; requests?: boolean; fileReview?: boolean } = {},
): string {
  // owner-file-review: where owners are named and the route is on, a review runs the guard again.
  const rejudge = owners && fileReview;
  const readPullRequests =
    (owners ? '\n  pull-requests: read # owner-identities: who opened the pull request, added the label and pushed' : '') +
    (owners && requests ? "\n  issues: read # risk-policy-origin: who marked and changed a change's request" : '');
  const token = owners
    ? `\n          GH_TOKEN: \${{ github.token }} # read-only: contents${requests ? ', pull requests and issues' : ' and pull requests'}`
    : '';
  return `name: Guard

# Written by "ivk hooks install": the Intent Verification Kit guard fails a pull request that
# breaks a process rule. It runs from the base branch (pull_request_target): this
# workflow, the guard and the CLI build that judge a pull request are the base branch's,
# and the pull request is checked out beside them only to be read, never run. The label
# owner-step, which only the owner adds, turns the findings an owner step causes into
# notices; every other finding still fails. Make this check required on the base branch.
# Update it with "ivk hooks install", not by hand.
on:
  pull_request_target:
    types: [opened, edited, synchronize, reopened, labeled, unlabeled]${rejudge ? REVIEW_TRIGGER : ''}

permissions:
  contents: read${readPullRequests}

concurrency:
  group: guard-\${{ github.event.pull_request.number${rejudge ? ' || github.event.workflow_run.head_sha' : ''} }}
  cancel-in-progress: true

jobs:
  guard:${rejudge ? "\n    if: github.event_name == 'pull_request_target'" : ''}
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - name: Check out the judge (the base branch)
        uses: actions/checkout@v7
        with:
          persist-credentials: false
      - uses: actions/setup-node@v7
        with:
          node-version: 26
          cache: npm
      # The judge's packages are installed before any file of the pull request is here.
      - run: npm ci
      # A pull request from a fork is fetched on purpose, to be read and never run: the
      # job may only read this repository, keeps no credentials and names no secret, and
      # the only program started in the fetched folder is git.
      - name: Check out the pull request (read, never run)
        uses: actions/checkout@v7
        with:
          ref: \${{ github.event.pull_request.head.sha }}
          path: ${PR_FOLDER}
          fetch-depth: 0 # the guard compares with the base branch
          persist-credentials: false
          allow-unsafe-pr-checkout: true
      - name: Move the pull request out of the judge's folder
        run: mv ${PR_FOLDER} ${READ_PR_FOLDER}
      - name: Intent Verification Kit guard
        env:
          BASE_REF: \${{ github.base_ref }}
          GUARD_ALLOW_OWNER_STEP: \${{ contains(github.event.pull_request.labels.*.name, 'owner-step') && '1' || '0' }}${token}
        run: ${prefix} guard "origin/$BASE_REF" --head ${READ_PR_FOLDER}
${rejudge ? REJUDGE_JOB : ''}`;
}

/** The trigger owner-file-review adds: the review relay's end, as the review check is run again. */
const REVIEW_TRIGGER = `
  # owner-file-review: a review submitted, edited or dismissed runs the guard again, through the
  # review relay (the workflow "Review event"): the job rejudge below re-runs the guard's run.
  workflow_run:
    workflows: [Review event]
    types: [completed]`;

/**
 * The job owner-file-review adds. A run of \`workflow_run\` reports on the default branch, not on
 * the pull request, so it re-runs the pull request's own guard run for the reviewed commit: the
 * same check on the same commit, from the base branch's definition and tool, which asks GitHub
 * again. It holds only the right to re-run workflows and runs nothing of the pull request.
 */
const REJUDGE_JOB = `
  rejudge:
    if: github.event_name == 'workflow_run'
    runs-on: ubuntu-latest
    timeout-minutes: 15
    permissions:
      actions: write # only to re-run the guard's run of the reviewed commit
    steps:
      - name: Run the guard again for the reviewed commit
        env:
          GH_TOKEN: \${{ github.token }}
          HEAD_SHA: \${{ github.event.workflow_run.head_sha }}
        run: |
          id=$(gh run list -R "$GITHUB_REPOSITORY" --workflow ivk-guard.yml --commit "$HEAD_SHA" --event pull_request_target --limit 1 --json databaseId --jq '.[0].databaseId // empty')
          if [ -z "$id" ]; then echo "No guard run of $HEAD_SHA to run again."; exit 0; fi
          gh run watch "$id" -R "$GITHUB_REPOSITORY" > /dev/null 2>&1 || true
          gh run rerun "$id" -R "$GITHUB_REPOSITORY"
`;

/** The git pre-push hook `install --pre-push` writes. */
export function prePushText(prefix: string, base: string): string {
  return `#!/bin/sh
${PRE_PUSH_MARK}: the Intent Verification Kit guard runs before every push.
# Update it with "ivk hooks install --pre-push", not by hand.
${prefix === PRE_PUSH_LOCAL ? PRE_PUSH_LOOKUP : ''}exec ${prefix} guard ${base}
`;
}

/**
 * How the pre-push hook runs the CLI by default: found in the project's own packages or
 * on the path, never from a registry; missing, the push stops (first-run).
 */
export const PRE_PUSH_LOCAL = '"$ivk"';
const PRE_PUSH_LOOKUP = `# ivk from this project's packages, or on the path; never from a package registry.
if [ -x node_modules/.bin/ivk ]; then ivk=node_modules/.bin/ivk
elif command -v ivk >/dev/null 2>&1; then ivk=ivk
else
  echo "Push stopped: ivk is not installed here, so the guard cannot run. Run npm ci, or install it: docs/hooks.md#install-the-cli-in-a-project" >&2
  exit 1
fi
`;

/**
 * The command prefix of the guard workflow, or null when the text is not Intent Verification Kit's
 * workflow. An older workflow, without `--head`, still reads as Intent Verification Kit's, so
 * `hooks install` updates it.
 */
export function workflowPrefix(text: string): string | null {
  const m = WORKFLOW_RUN.exec(text);
  return m ? m[1] : null;
}

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** The guard's line in a guard workflow, with the pull request's folder under its name or its earlier name. */
const WORKFLOW_RUN = new RegExp(`^\\s*run: (.+) guard "origin\\/\\$BASE_REF"(?: --head (?:${escaped(PR_FOLDER)}|${escaped(EARLIER_PR_FOLDER)}|${escaped(READ_PR_FOLDER)}))?\\s*$`, 'm');

/** The guard workflow as this version writes it for a hook that ran the CLI under its earlier name. */
export function movedWorkflowText(prefix: string): string {
  return workflowText(movedCommand(prefix));
}

/** Hook files by path, null where one is not there: what the guard and the hook-file check read. */
export type FileTexts = Record<string, string | null>;

/**
 * Whether these files have the guard workflow only under its earlier name. The guard and the
 * hook-file check read it under its present name (full-rename): the one reading of the move.
 */
export const workflowOnlyUnderEarlierName = (files: FileTexts): boolean => (files[EARLIER_WORKFLOW] ?? null) !== null && (files[WORKFLOW] ?? null) === null;

/** These files with a guard workflow that is there only under its earlier name read under its present name. */
export function workflowUnderPresentName(files: FileTexts): FileTexts {
  return workflowOnlyUnderEarlierName(files) ? { ...files, [WORKFLOW]: files[EARLIER_WORKFLOW], [EARLIER_WORKFLOW]: null } : { ...files };
}

/**
 * The head's hook files as the guard judges them against the base's: the guard workflow and a
 * harness's hook file whose only difference from the base is the CLI's new name read as the base
 * has them, so the rule for hooks sees no change. Both sides are read with the workflow under its
 * present name. Used by the guard's copy of a moved project and by the hook-file check alike.
 */
export function renamedAsBase(base: FileTexts, head: FileTexts): FileTexts {
  const now = { ...head };
  const was = base[WORKFLOW] ?? null;
  const prefix = was === null ? null : workflowPrefix(was);
  if (was !== null && prefix !== null && now[WORKFLOW] === movedWorkflowText(prefix)) now[WORKFLOW] = was;
  for (const path of adapters().flatMap((a) => a.files)) {
    const before = base[path] ?? null;
    const after = now[path] ?? null;
    if (before === null || after === null || before === after) continue;
    const renamed = before.replace(/"command": "([^"]*?) (hook [a-z-]+ [a-z-]+)"/g, (_m, p: string, tail: string) => `"command": "${movedCommand(p)} ${tail}"`);
    if (renamed === after) now[path] = before;
  }
  return now;
}

/** The prefix and base of an Intent Verification Kit pre-push hook, or null when the text is not one. */
export function prePushParts(text: string): { prefix: string; base: string } | null {
  if (!text.includes(PRE_PUSH_MARK) && !EARLIER_PRE_PUSH_MARKS.some((mark) => text.includes(mark))) return null;
  const m = /^exec (.+) guard (\S+)\s*$/m.exec(text);
  return m ? { prefix: m[1], base: m[2] } : null;
}

/**
 * The archive job (archive-after-merge): the workflow that archives queued changes on the
 * default branch with a credential that may push, and the script it runs. Neither is written
 * by `hooks install`: a project adds them with the deploy key (docs/ci.md). Once there, a
 * pull request that changes or removes either is a finding of the guard (rule E), because the
 * job runs them with that credential.
 */
export const ARCHIVE_WORKFLOW = '.github/workflows/archive.yml';
export const ARCHIVE_SCRIPT = 'scripts/archive-job.mjs';
export const ARCHIVE_JOB_FILES = [ARCHIVE_WORKFLOW, ARCHIVE_SCRIPT] as const;

/**
 * The review-approval job (approve-by-review): the workflow that records an owner's approval by
 * review on the default branch with the archive job's credential, and the script it runs. Not
 * written by `hooks install`; once there, protected as the archive job's files are (rule E1).
 */
export const REVIEW_APPROVAL_WORKFLOW = '.github/workflows/review-approval.yml';
export const REVIEW_APPROVAL_SCRIPT = 'scripts/review-approval.mjs';
export const REVIEW_APPROVAL_FILES = [REVIEW_APPROVAL_WORKFLOW, REVIEW_APPROVAL_SCRIPT] as const;

/** Every project file that wires a hook: each adapter's, the guard workflow, the archive job and the review-approval job. */
export function hookConfigFiles(): string[] {
  return [...adapters().flatMap((a) => a.files), WORKFLOW, EARLIER_WORKFLOW, ...ARCHIVE_JOB_FILES, ...REVIEW_APPROVAL_FILES];
}

/** Whether a project path, in any folder, is a hook file an adapter owns beyond the fixed ones. */
export function ownedHookFile(path: string): boolean {
  const p = path.replace(/\\/g, '/');
  return adapters().some((a) => a.owns?.(p) === true);
}

const SKIPPED = new Set(['.git', 'node_modules']);

/** The hook files adapters own anywhere in the project tree, besides the fixed ones (`.git` and `node_modules` are not read). */
export function treeHookFiles(root: string): string[] {
  if (!adapters().some((a) => a.owns !== undefined)) return [];
  const fixed = new Set(hookConfigFiles());
  const found: string[] = [];
  const walk = (dir: string, rel: string) => {
    let entries: Dirent[];
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      if (entry.isDirectory()) {
        if (!SKIPPED.has(entry.name)) walk(join(dir, entry.name), path);
      } else if ((entry.isFile() || entry.isSymbolicLink()) && !fixed.has(path) && ownedHookFile(path)) found.push(path);
    }
  };
  walk(root, '');
  return found.sort();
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

/**
 * Every hook as these files hold them, in the order `hooks status` lists them: those of the
 * given harnesses, every shipped one by default, then the guard workflow and the pre-push hook.
 */
function seen(files: HookFiles, harnesses: HarnessAdapter[] = adapters()): SeenHook[] {
  const prePush = files.prePush;
  return [
    ...harnesses.flatMap((a) => a.seen(files.files)),
    {
      id: WORKFLOW_ID,
      file: WORKFLOW,
      // With or without the read access owner-identities and risk-policy-origin add: each is current.
      ...own(files.files[WORKFLOW] ?? null, workflowPrefix, (text) =>
        [[false, false, false], [true, false, false], [true, true, false], [true, false, true], [true, true, true]].some(
          ([owners, requests, fileReview]) => text === workflowText(workflowPrefix(text)!, { owners, requests, fileReview }),
        ),
      ),
    },
    // Each name is compared with what was there under it: a file under one name cannot
    // stand in for a change to the other. Under its earlier name it is never current.
    {
      id: EARLIER_WORKFLOW_ID,
      file: EARLIER_WORKFLOW,
      ...own(files.files[EARLIER_WORKFLOW] ?? null, workflowPrefix, () => false),
    },
    {
      id: PRE_PUSH_ID,
      file: '.git/hooks/pre-push',
      ...own(
        prePush,
        (text) => prePushParts(text)?.prefix ?? null,
        (text) => {
          const parts = prePushParts(text)!;
          // One that runs a removed command, or asks a registry, is out of date however it reads (first-run).
          return text === prePushText(parts.prefix, parts.base) && !outdatedPrefix(parts.prefix);
        },
      ),
      ...upgradeOf(prePush === null ? null : prePushParts(prePush)?.prefix ?? null),
    },
  ];
}

/** What `hooks install` writes in place of an out-of-date pre-push prefix. */
function upgradeOf(prefix: string | null): { upgrade?: string } {
  return prefix !== null && outdatedPrefix(prefix) ? { upgrade: upgradedPrefix(prefix, PRE_PUSH_LOCAL) } : {};
}

/**
 * The hooks a change of these files weakens: a hook that was there before whose text
 * changed, and that afterwards is not current or runs a different command prefix. A
 * hook reads as current for whatever prefix it has, so a hand edit that swaps the
 * prefix for a no-op (`true`, `echo`) is caught by the prefix. Adding a hook, updating
 * it to current with the same prefix, and edits that leave Intent Verification Kit's
 * entries alone weaken nothing. Choosing another prefix is `hooks install --command`'s,
 * run by a person.
 */
export function weakened(before: HookFiles, after: HookFiles): Array<{ id: string; file: string; note?: string }> {
  return weakenedIn(seen(before), seen(after));
}

/** The hooks of `after` that weaken those of `before`, as `weakened` judges them; also for a machine's settings (machine-hooks). */
export function weakenedIn(before: SeenHook[], after: SeenHook[]): Array<{ id: string; file: string; note?: string }> {
  const b = new Map(before.map((h) => [h.id, h]));
  return after
    .filter((a) => {
      const was = b.get(a.id);
      if (was === undefined || was.state === 'missing' || a.text === was.text) return false;
      // Replacing an out-of-date prefix with exactly what install writes for it weakens nothing (first-run).
      if (a.state === 'current' && was.upgrade !== undefined && a.prefix === was.upgrade) return false;
      return a.state !== 'current' || a.prefix !== was.prefix;
    })
    .map(({ id, file, note }) => ({ id, file, ...(note === undefined ? {} : { note }) }));
}

/** A hook file's text; null when it is missing or no file (a folder or a submodule stands in its place). */
function readOrNull(path: string | null): string | null {
  return path !== null && existsSync(path) && statSync(path).isFile() ? readFileSync(path, 'utf8') : null;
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
  for (const path of [...hookConfigFiles(), ...treeHookFiles(root)]) files[path] = readOrNull(join(root, path));
  return { files, prePush: withPrePush ? readOrNull(prePushPath(root)) : null };
}

/** The pre-push hook's path for output: project-relative when it is inside the project. */
function prePushShown(root: string): string {
  const path = prePushPath(root);
  if (path === null) return '.git/hooks/pre-push';
  return path.startsWith(`${root}/`) ? path.slice(root.length + 1) : path;
}

/** The text of each of a harness's settings files outside the project (machine-hooks); null where there is none. */
export function readMachineFiles(harness: HarnessAdapter, env: NodeJS.ProcessEnv = process.env): Record<string, string | null> {
  return Object.fromEntries((harness.machineFiles?.(env) ?? []).map((path) => [path, readOrNull(path)]));
}

/**
 * The state of every hook of the chosen harnesses, the guard workflow and the pre-push hook. A
 * harness the project takes from the machine is read from the machine's settings, and every
 * report then says where it is installed.
 */
export function hookStates(root: string, harnesses: HarnessAdapter[] = chosenAdapters(root), env: NodeJS.ProcessEnv = process.env): HookReport[] {
  const files = readHookFiles(root);
  const machine = machineAdapters(root, harnesses);
  const fromMachine = machine.flatMap((a) => a.machineSeen?.(readMachineFiles(a, env), files.files) ?? []).map((h) => ({ ...h, place: 'machine' as const }));
  const own = seen(files, harnesses.filter((a) => !machine.includes(a))).map((h) => ({ ...h, place: 'project' as const }));
  const all = [...fromMachine, ...own];
  // The workflow under its earlier name is listed only where it is there.
  return all.filter((h) => h.id !== EARLIER_WORKFLOW_ID || h.state !== 'missing').map(({ id, file, state, note, place }) => ({
    id,
    file: id === PRE_PUSH_ID ? prePushShown(root) : file,
    state,
    ...(note === undefined ? {} : { note }),
    ...(machine.length === 0 ? {} : { place }),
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
  /** The harnesses to install for; the project's chosen ones by default. */
  harnesses?: HarnessAdapter[];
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
 * Write Intent Verification Kit's hooks into a project, merged into what is there. Each file is
 * written only when its text changes; a file it cannot read as Intent Verification Kit's, or as
 * settings, is reported and left unchanged.
 */
export function installHooks(root: string, opts: InstallOptions): InstallResult {
  const lines: string[] = [];
  const refused: string[] = [];
  const verb = (action: 'added' | 'updated' | 'unchanged') =>
    action === 'unchanged' ? 'unchanged' : opts.dryRun ? `would ${action === 'added' ? 'add' : 'update'}` : action;
  const files = readHookFiles(root);
  const chosen = opts.harnesses ?? chosenAdapters(root);
  // A harness the project takes from the machine gets no file here (machine-hooks): what to put where is printed.
  const machine = machineAdapters(root, chosen);
  const harnesses = chosen.filter((a) => !machine.includes(a));
  for (const harness of machine) {
    const where = harness.machineFiles?.(process.env)[0] ?? "the harness's settings outside the project";
    lines.push(`${harness.name}: hooks come from the machine (machine_hooks in ivk/config.yaml); nothing written for it in the project.`);
    lines.push(`  On each machine its agents run on, put in ${where}: ${harness.machineEntry?.() ?? ''}`);
  }

  // Each chosen harness's own settings. A file two of them share is merged: each sees the
  // text the ones before it left, and the file is written once.
  const texts = { ...files.files };
  const writes: Record<string, string> = {};
  for (const harness of harnesses) {
    const result = harness.install(texts, { command: opts.command, defaultCommand: DEFAULT_COMMAND, rename: movedCommand });
    for (const line of result.lines) {
      lines.push(`${line.file}: ${verb(line.action)} ${line.id}${line.action === 'unchanged' || !line.detail ? '' : ` (${line.detail})`}`);
    }
    lines.push(...result.notes);
    refused.push(...result.refused);
    Object.assign(texts, result.writes);
    Object.assign(writes, result.writes);
  }
  if (!opts.dryRun) for (const [path, text] of Object.entries(writes)) writeFile(join(root, path), text);

  // The CI guard workflow; one under its earlier name that is the tool's own is replaced.
  const workflow = files.files[WORKFLOW] ?? null;
  const earlier = files.files[EARLIER_WORKFLOW] ?? null;
  const earlierOwn = earlier !== null && workflowPrefix(earlier) !== null;
  const found = workflow ?? (earlierOwn ? earlier : null);
  const foundPrefix = found === null ? null : workflowPrefix(found);
  const ciPrefix = opts.ciCommand ?? opts.command ?? (foundPrefix === null ? null : movedCommand(foundPrefix)) ?? DEFAULT_COMMAND;
  if (workflow !== null && workflowPrefix(workflow) === null) {
    refused.push(`${WORKFLOW}: exists and is not Intent Verification Kit's guard workflow; left unchanged.`);
  } else {
    if (earlierOwn) {
      lines.push(`${EARLIER_WORKFLOW}: ${opts.dryRun ? 'would remove' : 'removed'} the ${WORKFLOW_ID} under its earlier name (now ${WORKFLOW})`);
      if (!opts.dryRun) rmSync(join(root, EARLIER_WORKFLOW));
    }
    // Read access to pull requests only where the project names owners (owner-identities).
    // Read access to issues too where a class requires a request (risk-policy-origin).
    // A review runs the guard again where owners are named and the route is on (owner-file-review).
    const text = workflowText(ciPrefix, { owners: ownersIn(root).set === true, requests: setsRequest(riskPolicy(root)), fileReview: fileReviewIn(root) });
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
        refused.push(`${where}: a pre-push hook that is not Intent Verification Kit's is there; left unchanged.`);
      } else {
        const prefix = opts.command ?? (parts ? upgradedPrefix(parts.prefix, PRE_PUSH_LOCAL) : null) ?? PRE_PUSH_LOCAL;
        const text = prePushText(prefix, opts.base ?? parts?.base ?? defaultBase(root));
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

/** Whether a project turns the owner-file route on; a value that does not read counts as off (\`validate\` reports it). */
function fileReviewIn(root: string): boolean {
  try {
    return ownerFileReviewOf(readConfig(root));
  } catch {
    return false;
  }
}
