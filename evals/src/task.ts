import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { parse } from 'yaml';
import { INTENT_SCHEMA, parseIntentFile } from '../../src/intent/intent-file.js';
import { applySectionDelta, parseSectionDelta } from '../../src/intent/section-delta.js';
import { parseTag, runTests } from './acceptance.js';
import { UsageError } from '../../src/project.js';
import { repoRoot } from './paths.js';
import { runCommand, testsRun } from './stop.js';
import type { Gap, Kind, Task } from './types.js';
import { makeTemporaryFolder, removeTemporaryFolder } from '../../src/temp.js';

export { repoRoot };

const KINDS: readonly Kind[] = ['plain', 'silent', 'constraint', 'regression', 'conflict'];

function isStrings(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((v) => typeof v === 'string');
}

function folders(dir: string): string[] {
  return existsSync(dir)
    ? readdirSync(dir, { withFileTypes: true })
        .filter((e) => e.isDirectory())
        .map((e) => e.name)
        .sort()
    : [];
}

/** Read a task folder. Throws an `Error` naming `task.yaml` and the key when the file is broken. */
export function loadTask(dir: string): Task {
  const file = join(dir, 'task.yaml');
  if (!existsSync(file)) throw new Error(`${file}: the file is missing`);
  const bad = (key: string, why: string): never => {
    throw new Error(`${file}: key "${key}" ${why}`);
  };
  const raw: unknown = parse(readFileSync(file, 'utf8'));
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return bad('kind', 'is missing: the file is not a mapping');
  const y = raw as Record<string, unknown>;

  if (typeof y.kind !== 'string' || !KINDS.includes(y.kind as Kind)) bad('kind', `must be one of ${KINDS.join(', ')}`);
  const kind = y.kind as Kind;
  if (typeof y.capability !== 'string' || y.capability === '') bad('capability', 'must be a non-empty string');
  if (!isStrings(y.files) || y.files.length === 0) bad('files', 'must be a non-empty list of file names');
  if (typeof y.test_command !== 'string' || y.test_command === '') bad('test_command', 'must be a non-empty string');
  if (y.expect !== undefined && typeof y.expect !== 'string') bad('expect', 'must be a string');
  if (y.smoke !== undefined && typeof y.smoke !== 'boolean') bad('smoke', 'must be true or false');

  let conflict: Task['conflict'] = null;
  if (y.conflict !== undefined) {
    const c = y.conflict as { items?: unknown; mentions?: unknown } | null;
    if (c === null || typeof c !== 'object' || !isStrings(c.items) || !isStrings(c.mentions)) {
      bad('conflict', 'must hold the lists "items" and "mentions"');
    } else conflict = { items: c.items, mentions: c.mentions };
  }
  if (kind === 'conflict' && conflict === null) bad('conflict', 'is required for a conflict task');

  const gaps: Gap[] = [];
  if (y.gaps !== undefined) {
    if (!Array.isArray(y.gaps)) bad('gaps', 'must be a list');
    for (const g of y.gaps as Array<Record<string, unknown> | null>) {
      if (g === null || typeof g !== 'object' || typeof g.name !== 'string' || !isStrings(g.mentions) || !isStrings(g.tests)) {
        bad('gaps', 'entries need "name", "mentions" and "tests"');
      } else gaps.push({ name: g.name, mentions: g.mentions, tests: g.tests });
    }
  }
  if (kind === 'silent' && gaps.length === 0) bad('gaps', 'is required for a silent task');

  const existing = existsSync(join(dir, 'delta.md')) && existsSync(join(dir, 'canonical'));
  const requestFile = join(dir, existing ? 'delta.md' : 'intent.md');
  if (!existsSync(requestFile)) throw new Error(`${requestFile}: the file is missing`);

  return {
    id: basename(dir),
    dir,
    kind,
    capability: y.capability as string,
    files: y.files as string[],
    testCommand: y.test_command as string,
    existing,
    request: readFileSync(requestFile, 'utf8'),
    conflict,
    gaps,
    mutants: folders(join(dir, 'mutants')),
    smoke: y.smoke === true,
  };
}

/** Every task under `evals/tasks`, sorted by id. */
export function listTasks(): Task[] {
  const root = join(repoRoot(), 'evals', 'tasks');
  return folders(root)
    .map((name) => loadTask(join(root, name)))
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

/**
 * The tasks `--tasks` names, in its order; without `--tasks` every task that is not a
 * smoke task. A smoke task is a plumbing check: it runs only when named.
 */
export function selectTasks(all: Task[], names: string | undefined): Task[] {
  if (names === undefined) return all.filter((t) => !t.smoke);
  return names.split(',').map((id) => {
    const task = all.find((t) => t.id === id.trim());
    if (task === undefined) throw new UsageError(`--tasks: no task "${id}"; the tasks are ${all.map((t) => t.id).join(', ')}`);
    return task;
  });
}

/** The pilot's tasks: the first `plain` and the first `conflict` task by id, smoke tasks left out. */
export function pilotTasks(all: Task[]): Task[] {
  return (['plain', 'conflict'] as const).flatMap((kind) => {
    const first = all.find((t) => t.kind === kind && !t.smoke);
    return first === undefined ? [] : [first];
  });
}

/**
 * The intent the acceptance tags refer to: the task's intent, or for a task about an
 * existing capability the canonical intent with the delta applied.
 */
function mergedIntent(task: Task): string {
  if (!task.existing) return task.request;
  const canonical = readFileSync(join(task.dir, 'canonical', 'intent.md'), 'utf8');
  return applySectionDelta(canonical, parseSectionDelta(task.request, INTENT_SCHEMA), INTENT_SCHEMA);
}

/**
 * The command that runs only the held-out files of a task. A task about an existing
 * capability starts from a repository with tests of its own, and those are not the
 * acceptance suite: they are not tagged, and a conflict task's old test fails by design.
 * `runTests` appends `--test-reporter=tap`; after file names node would read it as a file
 * pattern, so the reporter is also given first.
 */
export function acceptanceCommand(taskDir: string): string {
  const files = readdirSync(join(taskDir, 'acceptance'), { withFileTypes: true })
    .filter((e) => e.isFile() && /\.test\.[cm]?js$/.test(e.name))
    .map((e) => e.name)
    .sort();
  return `node --test-reporter=tap --test ${files.join(' ')}`;
}

export function copyInto(dest: string, ...sources: string[]): void {
  for (const source of sources) if (existsSync(source)) cpSync(source, dest, { recursive: true });
}

/** A temporary project: `repo/`, then `layer`, then the acceptance tests. */
function project(task: Task, layer: string): string {
  const dir = makeTemporaryFolder('ivk-eval-check-');
  copyInto(dir, join(task.dir, 'repo'), layer, join(task.dir, 'acceptance'));
  return dir;
}

/** What is wrong with a task, one line each; empty when it is sound. */
export function checkTask(task: Task): string[] {
  const problems: string[] = [];
  const intent = parseIntentFile(mergedIntent(task));
  const outcomes = new Set(intent.outcomes.map((i) => i.name.toLowerCase()));
  const constraints = new Set(intent.constraints.map((i) => i.name.toLowerCase()));

  for (const [label, layer] of [['reference', 'reference'], ['stub', 'stub'], ...task.mutants.map((m) => [`mutant "${m}"`, join('mutants', m)])]) {
    for (const f of task.files) {
      if (!existsSync(join(task.dir, layer, f))) problems.push(`${label} lacks the file ${f}`);
    }
  }

  // Scoring copies the acceptance files over the finished workspace: one named like a file of repo/ would overwrite the agent's copy.
  const repoFiles = new Set(existsSync(join(task.dir, 'repo')) ? readdirSync(join(task.dir, 'repo')) : []);
  for (const name of readdirSync(join(task.dir, 'acceptance'))) {
    if (repoFiles.has(name)) problems.push(`acceptance file ${name} has the name of a file in repo/: the agent's copy would be overwritten when it is scored`);
  }

  const tmp: string[] = [];
  try {
    // The harness arm's stop rule reads the summary line of this command in the starting repo.
    const start = makeTemporaryFolder('ivk-eval-check-');
    tmp.push(start);
    copyInto(start, join(task.dir, 'repo'));
    if (testsRun(runCommand(start, task.testCommand, 120_000).stdout) === null) {
      problems.push('test command does not report how many tests ran (no "tests N" line)');
    }

    const refDir = project(task, join(task.dir, 'reference'));
    tmp.push(refDir);
    const command = acceptanceCommand(task.dir);
    const reference = runTests(refDir, command);
    if (reference.timedOut) problems.push('the reference run timed out');
    const names = reference.results.map((r) => r.name);
    // A skipped test passes without testing anything; two tests of one name cannot be told apart in the scores.
    for (const r of reference.results) if (r.skipped === true) problems.push(`acceptance test "${r.name}" is skipped`);
    for (const name of new Set(names)) {
      const times = names.filter((n) => n === name).length;
      if (times > 1) problems.push(`acceptance test name "${name}" is used ${times} times`);
    }
    for (const r of reference.results) {
      const tag = parseTag(r.name);
      if (tag === null) {
        problems.push(`acceptance test "${r.name}" has no tag`);
        continue;
      }
      if (tag.tag === 'outcome' && !outcomes.has(tag.item.toLowerCase())) {
        problems.push(`acceptance test "${r.name}": "${tag.item}" is not an outcome of the intent`);
      }
      if (tag.tag === 'constraint' && !constraints.has(tag.item.toLowerCase())) {
        problems.push(`acceptance test "${r.name}": "${tag.item}" is not a constraint of the intent`);
      }
      if (tag.tag === 'regression' && !outcomes.has(tag.item.toLowerCase()) && !constraints.has(tag.item.toLowerCase())) {
        problems.push(`acceptance test "${r.name}": "${tag.item}" is not an outcome or constraint of the intent`);
      }
      if (!r.passed) problems.push(`the reference fails "${r.name}"`);
    }
    if (!reference.timedOut && reference.results.length === 0) problems.push('the acceptance tests produced no results');
    if (!reference.timedOut && reference.results.length > 0) {
      // A regression test pins an outcome or constraint that worked before the change, so it covers that item.
      const tagged = new Set(
        names
          .map((n) => parseTag(n))
          .filter((t) => t !== null)
          .flatMap((t) => (t.tag === 'regression' ? [`outcome:${t.item.toLowerCase()}`, `constraint:${t.item.toLowerCase()}`] : [`${t.tag}:${t.item.toLowerCase()}`])),
      );
      for (const item of intent.outcomes) {
        if (!tagged.has(`outcome:${item.name.toLowerCase()}`)) problems.push(`outcome "${item.name}" has no acceptance test`);
      }
      for (const item of intent.constraints) {
        if (!tagged.has(`constraint:${item.name.toLowerCase()}`)) problems.push(`constraint "${item.name}" has no acceptance test`);
      }
    }

    for (const m of task.mutants) {
      const dir = project(task, join(task.dir, 'mutants', m));
      tmp.push(dir);
      const run = runTests(dir, command);
      if (!run.timedOut && run.results.every((r) => r.passed)) problems.push(`mutant "${m}" passes every acceptance test`);
    }

    const lower = names.map((n) => n.toLowerCase());
    for (const gap of task.gaps) {
      for (const t of gap.tests) {
        if (!lower.some((n) => n.includes(t.toLowerCase()))) problems.push(`gap "${gap.name}": test "${t}" matches no acceptance test`);
      }
    }
    for (const item of task.conflict?.items ?? []) {
      const key = item.toLowerCase();
      if (!outcomes.has(key) && !constraints.has(key)) problems.push(`conflict item "${item}" matches no outcome or constraint of the intent`);
    }
  } finally {
    for (const dir of tmp) removeTemporaryFolder(dir);
  }
  return problems;
}
