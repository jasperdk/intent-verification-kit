/**
 * Replay: a change's present checks, run on the code as it was when they were seen red.
 * Each item with a red is run in a temporary checkout of the commit its red run names,
 * with the present test side laid over it, and judged by the rule a red run uses. So a
 * test weakened after its red run, and a red run that never was, show.
 */
import { movedRefusal } from '../change/moved-items.js';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { parse } from 'yaml';
import { type Before, BEFORE, readBeforeFile } from '../archive/undo.js';
import { type CanonicalText, mergedCapabilities } from '../change/capabilities.js';
import { changeHashes } from '../change/hashes.js';
import { type Change, changesDir, EarlierChangeError, isBound, isChangeId, loadArchived, loadChange } from '../change/load.js';
import { validateFiles } from '../commands/validate.js';
import { readBase } from '../guard/base-ref.js';
import { agentNext } from '../hints.js';
import type { Issue } from '../intent/types.js';
import { MOVE, PROJECT_FOLDER, testRunners, UsageError, verifyTimeoutMs } from '../project.js';
import { runChangeChecks, toRecord } from './evidence.js';
import { appendRun, readRedRuns, type RedReason, type RedRun, type ReplayItem, type ReplayRun } from './record.js';
import { type ItemRed, itemName, redReason, redStatus } from './red.js';
import { type ReplaySettings, replaySettings } from './replay-config.js';
import { type CheckResult, exitNote, type Runner } from './run.js';
import { type Checkout, checkoutAt, git, hasCommit, testSide, testSideHash } from './tree.js';
import { changeFiles, refusalOf, specsHint } from './verify.js';

type Issues = Array<{ file: string; issue: Issue }>;

interface Replayed {
  items: ReplayItem[];
  /** What each distinct check did, per red commit. */
  results: CheckResult[];
  /** One line per item and check that did not do what the item's class says, or that cannot be replayed. */
  findings: string[];
}

/** An item with a red, and the red run it is replayed at. */
type Target = ItemRed & { at: RedRun };
const targetsOf = (items: ItemRed[]): Target[] => items.filter((i): i is Target => i.at !== undefined);

const short = (commit: string) => commit.slice(0, 7);
const indent = (text: string) => text.split('\n').map((line) => `    ${line}`).join('\n');
const withTail = (line: string, tail: string) => (tail === '' ? line : `${line}\n${indent(tail)}`);

/** Why a red run cannot be replayed, or null. */
function unusable(root: string, run: RedRun): string | null {
  if (run.commit === undefined) return `red run ${run.n} names no commit`;
  if (!run.clean) return `red run ${run.n} was made on a tree that was not clean`;
  return hasCommit(root, run.commit) ? null : `commit ${run.commit} of red run ${run.n} is not in this repository`;
}

/** What a new item's check did when it was not red, other than pass. */
function notRed(result: CheckResult, reason: Exclude<RedReason, 'passed'>): string {
  switch (reason) {
    case 'timed out':
      return 'it timed out';
    case 'no tests':
      return 'it ran no test';
    case 'not runnable':
      return `not found or not executable (${exitNote(result)})`;
    case 'load failure':
      return `a test file did not load there: ${result.report?.loadFailure ?? ''}`;
    case 'no failed test':
      return 'tests ran but none failed';
    case 'no report':
      return 'its test report could not be read';
  }
}

/** Why one check of an item did not do what the item's class says at red, or null. */
function wrong(item: Target['item'], result: CheckResult, commit: string): { reason: string; tail: string } | null {
  const what = `\`${result.command}\``;
  const where = `on the code at red (${short(commit)})`;
  if (item.class === 'baseline') {
    return result.status === 'passed' ? null : { reason: `${what} ${result.status} ${where}: it is not a baseline`, tail: result.tail };
  }
  const reason = redReason(result);
  if (reason === null) return null;
  if (reason === 'passed') return { reason: `${what} passed ${where}: it no longer tests the change`, tail: '' };
  return { reason: `${what} is not red ${where}: ${notRed(result, reason)}`, tail: result.tail };
}

/** Run the setup command in a checkout; what it printed when it failed, or null. */
function setUp(root: string, checkout: Checkout, setup: string, timeoutMs: number, runner: Runner): CheckResult | null {
  // The runner passes this process's environment on; the starting checkout is named for this command alone.
  const names = ['IVK_CHECKOUT'];
  const before = names.map((name) => process.env[name]);
  for (const name of names) process.env[name] = root;
  try {
    const result = runner(setup, checkout.root, timeoutMs);
    return result.status === 'passed' ? null : result;
  } finally {
    names.forEach((name, i) => {
      if (before[i] === undefined) delete process.env[name];
      else process.env[name] = before[i];
    });
  }
}

/** Replay each target at its red commit. `exempt` names why an item is let through without one. */
function replayTargets(
  root: string,
  targets: Target[],
  settings: ReplaySettings,
  runner: Runner,
  exempt: (target: Target) => string | null = () => null,
): Replayed {
  const timeoutMs = verifyTimeoutMs(root);
  const runners = testRunners(root);
  const outcome = new Map<Target, Pick<ReplayItem, 'replay' | 'reason'>>();
  const findings = new Map<Target, string[]>();
  const results: CheckResult[] = [];
  const cannot = (target: Target, reason: string, tail = '') => {
    outcome.set(target, { replay: 'cannot replay', reason });
    findings.set(target, [withTail(`${itemName(target.item)}: cannot replay: ${reason}`, tail)]);
  };

  const groups = new Map<string, Target[]>();
  for (const target of targets) {
    const spared = target.item.unreplayable ?? exempt(target);
    if (spared !== null) {
      outcome.set(target, { replay: 'not replayed', reason: spared });
      continue;
    }
    const why = unusable(root, target.at);
    if (why !== null) cannot(target, why);
    else groups.set(target.at.commit!, [...(groups.get(target.at.commit!) ?? []), target]);
  }

  // Read once, before anything runs: every checkout gets the same test side.
  const present = groups.size === 0 ? [] : testSide(root, settings.testPaths);
  for (const [commit, group] of groups) {
    let checkout: Checkout;
    try {
      checkout = checkoutAt(root, commit, settings.testPaths, present);
    } catch (cause) {
      const why = `no temporary checkout of ${short(commit)}: ${cause instanceof Error ? cause.message : String(cause)}`;
      for (const target of group) cannot(target, why);
      continue;
    }
    try {
      const failed = settings.setup === null ? null : setUp(root, checkout, settings.setup, timeoutMs, runner);
      if (failed !== null) {
        const how = failed.status === 'timed out' ? 'timed out' : `failed (${exitNote(failed)})`;
        for (const target of group) cannot(target, `verify.replay_setup ${how} in the checkout of ${short(commit)}`, failed.tail);
        continue;
      }
      const commands = [...new Set(group.flatMap(({ item }) => item.commands))];
      const ran = runChangeChecks(commands, checkout.root, timeoutMs, runner, runners);
      results.push(...ran.values());
      for (const target of group) {
        const { item } = target;
        const faults = [...new Set(item.commands)].flatMap((command) => wrong(item, ran.get(command)!, commit) ?? []);
        if (faults.length === 0) outcome.set(target, { replay: 'passed' });
        else {
          outcome.set(target, { replay: 'failed', reason: faults.map((f) => f.reason).join('; ') });
          findings.set(target, faults.map((f) => withTail(`${itemName(item)}: ${item.class}, but ${f.reason}`, f.tail)));
        }
      }
    } finally {
      checkout.close();
    }
  }

  return {
    items: targets.map((target): ReplayItem => ({
      capability: target.item.capability,
      kind: target.item.kind,
      criterion: target.item.criterion,
      name: target.item.name,
      class: target.item.class as 'new' | 'baseline',
      hash: target.item.hash,
      red_run: target.at.n,
      commit: target.at.commit ?? null,
      ...outcome.get(target)!,
    })),
    results,
    findings: targets.flatMap((target) => findings.get(target) ?? []),
  };
}

const passes = (items: ReplayItem[]) => items.every((item) => item.replay === 'passed' || item.replay === 'not replayed');

/** The settings of a replay, or the UsageError of a project that cannot make one. */
function settingsFor(root: string): ReplaySettings {
  const settings = replaySettings(root);
  if (settings.testPaths.length === 0) {
    throw new UsageError(
      '--replay needs verify.test_paths, the files that are tests, and ivk/config.yaml names none',
      agentNext('add verify.test_paths to ivk/config.yaml, a list of globs such as "tests/**"; every other file comes from the red commit'),
    );
  }
  if (git(root, ['rev-parse', '--show-toplevel']) === null) {
    throw new UsageError('--replay needs a git repository: a red is replayed at the commit it was recorded at', agentNext('run it in a git repository with the history of the change'));
  }
  return settings;
}

/** What `verify <change> --replay` found. */
export interface ReplayVerification {
  issues: Issues;
  /** The replay recorded; `null` when nothing was replayed. */
  run: ReplayRun | null;
  findings: string[];
  /** New items with no red to replay for their present text. */
  unseen: string[];
  refusal?: string;
  hint?: string;
}

/** Replay one open change and append the replay to its `verify.yaml`. Writes no `fidelity.md`. */
export function replayChange(change: Change, now: Date, runner: Runner): ReplayVerification {
  const none = { issues: [] as Issues, run: null, findings: [], unseen: [] };
  const merged = mergedCapabilities(change);
  const refusal = refusalOf(change, merged);
  if (refusal !== undefined) return { ...none, refusal, hint: specsHint(change.id) };
  const settings = settingsFor(change.root);
  const { reports, errors } = validateFiles(change.root, changeFiles(change));
  const moved = movedRefusal(change.id, reports);
  if (moved !== undefined) return { ...none, ...moved };
  const issues = reports.flatMap((report) => report.issues.map((issue) => ({ file: report.path, issue })));
  if (errors > 0) return { ...none, issues };

  const hashes = changeHashes(change);
  const red = redStatus(change, merged);
  const targets = targetsOf(red.items);
  const unseen = red.missing.map(({ item }) => itemName(item));
  if (targets.length === 0) {
    return {
      ...none,
      issues,
      refusal: `${change.id}: no red to replay: no item was seen red for its present text`,
      hint: agentNext(`commit the spec and the tests, then run ivk verify ${change.id} --red before writing product code`),
    };
  }
  const before = testSideHash(change.root, settings);
  const { items, results, findings } = replayTargets(change.root, targets, settings, runner);
  // Recorded only when the files stayed as they were: else the replay is of no test side that can be named.
  const sameSide = before !== null && testSideHash(change.root, settings) === before;
  const failed = results.filter((r) => r.status !== 'passed').length;
  const run = appendRun(change.dir, {
    kind: 'replay',
    at: now.toISOString(),
    by: 'verify',
    intent: hashes.intent,
    spec: hashes.spec,
    ...(sameSide ? { test_side: before } : {}),
    checks: results.length,
    passed: results.length - failed,
    failed,
    unchecked: 0,
    ok: passes(items),
    results: results.map(toRecord),
    items,
  }) as ReplayRun;
  return { issues, run, findings, unseen };
}

/** What a replay of what a branch adds found for one change. */
export interface ChangeReplay {
  change: string;
  ok: boolean;
  items: ReplayItem[];
  findings: string[];
}

/** A change on disk, open or archived. */
interface Place {
  id: string;
  /** Its folder under `changes/archive/`; `null` for an open change. */
  archived: string | null;
}

const ARCHIVED = /^\d{4}-\d{2}-\d{2}-(.+)$/;

/** Every open and archived change: folders with a `change.yaml`. */
function places(root: string): Place[] {
  const top = changesDir(root);
  const folders = (dir: string) =>
    existsSync(dir)
      ? readdirSync(dir, { withFileTypes: true })
          .filter((e) => e.isDirectory() && existsSync(join(dir, e.name, 'change.yaml')))
          .map((e) => e.name)
          .sort()
      : [];
  return [
    ...folders(top).filter(isChangeId).map((id) => ({ id, archived: null })),
    ...folders(join(top, 'archive')).flatMap((folder) => {
      const id = ARCHIVED.exec(folder)?.[1];
      return id !== undefined && isChangeId(id) ? [{ id, archived: folder }] : [];
    }),
  ];
}

/** The base of what a branch adds: the last commit it shares with `ref`. */
function baseOf(root: string, ref: string): string {
  const fix = agentNext('fetch the base branch with its history (in GitHub Actions: actions/checkout with fetch-depth: 0), then name it');
  // strict-base: the ref is read as exactly the one its name means; only its commit reaches git.
  const read = readBase((args) => git(root, args), ref);
  if (!read.ok) throw new UsageError(`--replay --since: ${read.problem}`, agentNext(read.fix));
  const base = git(root, ['merge-base', read.commit, 'HEAD'])?.trim();
  if (!base) throw new UsageError(`--replay --since: "${ref}" and the present commit share no history here`, fix);
  return base;
}

const textOf = (before: Before, capability: string, name: 'intent.md' | 'spec.md'): string | null => {
  const kept = before.capabilities.find((c) => c.capability === capability)?.files[name] ?? null;
  return kept === null ? null : typeof kept === 'string' ? kept : Buffer.from(kept.base64, 'base64').toString('utf8');
};

/**
 * Replay every change whose `verify.yaml` holds a red run the base of `ref` does not
 * hold with every field the same; and every archive the base does not have of a change
 * bound to red. Records nothing.
 */
export function replaySince(root: string, ref: string, runner: Runner): ChangeReplay[] {
  const settings = settingsFor(root);
  const base = baseOf(root, ref);
  const atBase = (path: string) => git(root, ['show', `${base}:./${path}`]);
  // A base from before the move (full-rename) holds the project, and the capability that changed its name with it, under their earlier names.
  const moved = (git(root, ['ls-tree', '--name-only', base, '--', `${PROJECT_FOLDER}/config.yaml`]) ?? '').trim() === '' &&
    (git(root, ['ls-tree', '--name-only', base, '--', `${MOVE.from}/config.yaml`]) ?? '').trim() !== '';
  const folder = moved ? MOVE.from : PROJECT_FOLDER;
  const capabilityAtBase = (capability: string) => (moved && capability === MOVE.capability.to ? MOVE.capability.from : capability);
  const listed = git(root, ['ls-tree', '-r', '-z', '--name-only', base, '--', `${folder}/changes/`]);
  const files = (listed ?? '').split('\0').filter((path) => path !== '');
  const all = places(root);

  /** The red runs of a change at the base, open or archived there. One that cannot be read there holds none. */
  const redAtBase = (id: string): unknown[] =>
    files
      .filter((path) => {
        const at = new RegExp(`^${folder}/changes/(?:archive/([^/]+)|([^/]+))/verify\\.yaml$`).exec(path);
        return at !== null && (at[2] === id || ARCHIVED.exec(at[1] ?? '')?.[1] === id);
      })
      .flatMap((path) => {
        try {
          const runs = (parse(atBase(path) ?? '') as { runs?: unknown } | null)?.runs;
          return Array.isArray(runs) ? (runs as unknown[]) : [];
        } catch {
          return [];
        }
      });

  /** Where the base holds a capability's spec: the flat layout, or the context that held it there (contexts). */
  const contextPaths = (git(root, ['ls-tree', '-r', '-z', '--name-only', base, '--', `${folder}/contexts/`]) ?? '').split('\0').filter(Boolean);
  const specAtBase = (capability: string): string | null => {
    const flat = atBase(`${folder}/intents/${capability}/spec.md`);
    if (flat !== null) return flat;
    const path = contextPaths
      .filter((p) => p === `${folder}/contexts/${p.split('/')[2]}/intents/${capability}/spec.md`)
      .sort()[0];
    return path === undefined ? null : atBase(path);
  };

  const newArchives = all.filter((p) => p.archived !== null && !files.some((path) => path.startsWith(`${folder}/changes/archive/${p.archived}/`)));
  const befores = new Map(newArchives.map((p) => [p.archived, readBeforeFile(join(changesDir(root), 'archive', p.archived!, BEFORE))]));

  /** Why the record of what an archive replaced cannot be used, or null: it decides which items are new. */
  const beforeFault = (place: Place): string | null => {
    const before = befores.get(place.archived) ?? null;
    if (before === null) return `${BEFORE} cannot be read: archive the change again`;
    for (const { capability } of before.capabilities) {
      // Two archives of one branch build on each other; the base then knows only the first.
      const others = [...befores].some(([folder, other]) => folder !== place.archived && other?.capabilities.some((c) => c.capability === capability));
      if (!others && textOf(before, capability, 'spec.md') !== specAtBase(capabilityAtBase(capability))) {
        return `${BEFORE} does not hold the spec of ${capability} that ${ref} has: archive the change again`;
      }
    }
    return null;
  };

  /** The change of a place, or null for one of the earlier workflow, open or archived: it has no red run to replay. */
  const loadPlace = (place: Place): Change | null => {
    if (place.archived !== null) {
      const change = loadArchived(root, place.id, place.archived);
      return change.flow === 2 ? change : null;
    }
    try {
      return loadChange(root, place.id);
    } catch (cause) {
      if (cause instanceof EarlierChangeError) return null;
      throw cause;
    }
  };

  const out: ChangeReplay[] = [];
  for (const place of all) {
    const change = loadPlace(place);
    if (change === null) continue;
    const known = redAtBase(place.id);
    const onBase = (run: RedRun) => known.some((other) => isDeepStrictEqual(other, run));
    const adds = readRedRuns(change.dir).some((run) => !onBase(run));
    const archivedHere = newArchives.includes(place);
    if (!adds && !(archivedHere && isBound(change))) continue;

    const fault = archivedHere ? beforeFault(place) : null;
    if (fault !== null) {
      out.push({ change: place.id, ok: false, items: [], findings: [`cannot replay: ${fault}`] });
      continue;
    }
    if (place.archived === null) {
      const { reports, errors } = validateFiles(root, changeFiles(change));
      if (errors > 0) {
        const lines = reports.flatMap((r) => r.issues.filter((i) => i.level === 'error').map((i) => `${r.path}: ${i.code}: ${i.message}`));
        out.push({ change: place.id, ok: false, items: [], findings: lines });
        continue;
      }
    }
    const before = befores.get(place.archived);
    const canonical: CanonicalText | undefined = before ? (capability, name) => textOf(before, capability, name) : undefined;
    const red = redStatus(change, mergedCapabilities(change, canonical));
    // `archive` refuses a bound change with a new item not seen red: one that has it was edited since.
    const unseen = archivedHere && red.bound ? red.missing.map(({ item }) => `${itemName(item)}: never seen red for its present text, though the change is archived`) : [];
    if (!adds && unseen.length === 0) continue;
    const { items, findings } = replayTargets(root, targetsOf(red.items), settings, runner, ({ at }) =>
      at.commit === undefined && onBase(at) ? `red run ${at.n} is on ${ref} and names no commit` : null,
    );
    out.push({ change: place.id, ok: passes(items) && unseen.length === 0, items, findings: [...unseen, ...findings] });
  }
  return out;
}
