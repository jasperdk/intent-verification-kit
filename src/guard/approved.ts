import { appendFileSync, cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { mergedCapabilities } from '../change/capabilities.js';
import { flowGates, waitsForAcceptance } from '../change/gates.js';
import { readRuns } from '../verify/record.js';
import { changeHashes } from '../change/hashes.js';
import { capabilitiesUnder, type Change, changesDir, loadChange, readBytesIfExists } from '../change/load.js';
import { archivedRisk } from '../change/merged.js';
import { agentNext, ownerNext } from '../hints.js';
import { CONFIG_PATH, PROJECT_FOLDER, UsageError } from '../project.js';
import { benchRefusals, factsOnBench, publishedContent } from '../archive/verified.js';
import { parse } from 'yaml';
import { fingerprint } from './fingerprint.js';
import { applyPlan, planPaths, publishPlan } from '../archive/plan.js';
import { ARCHIVE_LINE_KEYS } from '../ledger.js';
import { canonicalLabel } from '../context/layout.js';

/**
 * Rule K of the guard: what a pull request archives is what the owner's decisions cover.
 *
 * Records that equal the base's prove nothing: one can be forged for an archive and taken
 * out again. So the decision `archive` made is made again here, with this build's code. A
 * temporary project (the bench) starts as the base branch's config, canonical files and ledger;
 * each archived change is put in it as an open change, in the order of the ledger lines,
 * is asked its gates, and writes what `archive` writes. What the canonical files are then
 * is what they have to be on the head.
 *
 * The bench holds no file of the pull request but the archived changes: the risk policy,
 * the default risk and the stored risks are the base's. No check of a spec is run.
 */

const ARCHIVE = 'ivk/changes/archive';
const INTENTS = 'ivk/intents';
const CONTEXTS = 'ivk/contexts';
/** The project's decision records (`decision-records`); a context's are under `ivk/contexts`. */
const DECISIONS = 'ivk/decisions';
const RULES = 'ivk/rules';
const CANONICAL = ['intent.md', 'spec.md', 'capability.yaml'] as const;

export interface ArchivedChanges {
  base: string;
  head: string;
  /** The changes this pull request archived, in the order of their ledger lines, with their archive folder's name. */
  archived: Array<{ id: string; folder: string }>;
  /** The canonical files rule C reports, project-relative: not reported twice. */
  foreign: readonly string[];
  /** The project whose config the bench takes, when it is not `base`: the tip of the base branch, where it is stricter. */
  config?: string;
  /** The ledger line the pull request added for each archived change, by its ID: rule N works its facts out again. */
  lines?: ReadonlyMap<string, Record<string, unknown>>;
}

/** Every finding of rule K, for the owner's label to never cover. */
export function notApproved({ base, head, archived, foreign, config, lines }: ArchivedChanges): string[] {
  if (archived.length === 0) return [];
  const found: string[] = [];
  const bench = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-bench-')));
  try {
    // The base's ledger too: `archive` checks what a change corrects against it.
    for (const [from, path] of [[config ?? base, CONFIG_PATH], [base, INTENTS], [base, CONTEXTS], [base, RULES], [base, DECISIONS], [base, LEDGER]] as const) {
      if (existsSync(join(from, path))) cpSync(join(from, path), join(bench, path), { recursive: true });
    }
    const touched = new Set<string>();
    /** Every path the archives wrote or removed on the bench (contexts). */
    const planned = new Set<string>();
    let judged = true;
    for (const { id, folder } of archived) {
      const at = `${ARCHIVE}/${folder}`;
      const back = `take the archive back with ivk archive ${id} --undo, put what the owner decided on back as it is on the base branch, and archive again`;
      try {
        const change = onBench(bench, head, id, at, base);
        for (const { what, owner } of closedGates(change)) {
          found.push(`${at}: archived, but ${what}. Only what the owner decided on is archived. ${agentNext(back)} ${ownerNext(owner)}`);
        }
        // K. What archive itself would refuse on the base, beyond the gates (guard-line-facts).
        for (const refusal of benchRefusals(change, folder.slice(0, 10))) {
          found.push(`${at}: archived, but ivk archive refuses it on the base branch: ${refusal}. Only what archive allows is archived. ${agentNext(back)}`);
        }
        // N. The facts of its ledger line, worked out before it is published on the bench.
        const line = lines?.get(id);
        const worked = line === undefined ? null : factsOnBench(change, folder.slice(0, 10), publishedOf(join(head, at)));
        const { capabilities: published, paths } = publishOnBench(change, folder.slice(0, 10));
        for (const capability of published) touched.add(capability);
        for (const path of paths) planned.add(path);
        if (line !== undefined && worked !== null) found.push(...lineFindings(id, line, worked, publishedContent(bench, published)));
        rmSync(change.dir, { recursive: true, force: true });
      } catch (cause) {
        judged = false;
        found.push(`${at}: cannot be judged (${reasonOf(cause)}), so it is not known to be what the owner approved. ${agentNext(back)}`);
      }
      // The next archive is judged on the ledger the agent's machine had: this line follows the base's.
      const line = lines?.get(id);
      if (line !== undefined) appendLedgerLine(bench, line);
    }
    // After a change that could not be judged, what the canonical files should be is not known.
    if (judged) {
      found.push(...differences(bench, head, [...touched].sort(), [...planned].sort(), archived.map(({ id }) => id).join(', ')));
      found.push(...writtenByNone(bench, base, head, touched, planned, foreign));
    }
  } finally {
    rmSync(bench, { recursive: true, force: true });
  }
  return found;
}

const LEDGER = `${PROJECT_FOLDER}/ledger.jsonl`;

export interface QueuedChanges {
  base: string;
  head: string;
  /** The open changes whose queue record the pull request adds or changes. */
  queued: string[];
  /** The project whose config the bench takes, when it is not `base`. */
  config?: string;
}

/**
 * Rule K for a queued archive (archive-after-merge): each queued change is put on a bench of
 * the base branch's config and canonical files, in turn, is asked its gates and writes what
 * `archive` would write. The head holds none of it: the job writes it after the merge. A
 * missing acceptance the owner could record now is no finding: the job waits for it.
 */
export function notQueuable({ base, head, queued, config }: QueuedChanges): string[] {
  if (queued.length === 0) return [];
  const found: string[] = [];
  const bench = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-bench-')));
  try {
    // The base's ledger too, as for an archive in the pull request (guard-line-facts).
    for (const [from, path] of [[config ?? base, CONFIG_PATH], [base, INTENTS], [base, CONTEXTS], [base, RULES], [base, DECISIONS], [base, LEDGER]] as const) {
      if (existsSync(join(from, path))) cpSync(join(from, path), join(bench, path), { recursive: true });
    }
    const today = new Date().toISOString().slice(0, 10);
    for (const id of queued) {
      const at = `${changesDir(head).slice(head.length + 1)}/${id}`;
      const back = `take the queue record out (git checkout <base> -- ${at}/queued.yaml), put what the owner decided on back as it is on the base branch, and queue again`;
      try {
        const change = onBench(bench, head, id, at, base);
        for (const { what, owner } of closedGates(change, true)) {
          found.push(`${at}: queued for the archive, but ${what}. Only what the owner decided on is archived. ${agentNext(back)} ${ownerNext(owner)}`);
        }
        // K. What archive --queue itself would refuse on the base, beyond the gates (guard-line-facts).
        for (const refusal of benchRefusals(change, today, true)) {
          found.push(`${at}: queued for the archive, but ivk archive --queue refuses it on the base branch: ${refusal}. Only what archive allows is archived. ${agentNext(back)}`);
        }
        publishOnBench(change, today);
        rmSync(change.dir, { recursive: true, force: true });
      } catch (cause) {
        found.push(`${at}: queued for the archive, but cannot be judged (${reasonOf(cause)}), so it is not known to be what the owner approved. ${agentNext(back)}`);
      }
    }
  } finally {
    rmSync(bench, { recursive: true, force: true });
  }
  return found;
}

/** Append a ledger line to the bench's ledger, after a line break when its last line has none. */
function appendLedgerLine(bench: string, line: Record<string, unknown>): void {
  const file = join(bench, LEDGER);
  mkdirSync(dirname(file), { recursive: true });
  const before = existsSync(file) ? readFileSync(file, 'utf8') : '';
  appendFileSync(file, `${before === '' || before.endsWith('\n') ? '' : '\n'}${JSON.stringify(line)}\n`);
}

/** The run an archived change's `verify.yaml` says it was published on, or null. */
function publishedOf(folder: string): number | null {
  try {
    const n = (parse(readBytesIfExists(join(folder, 'verify.yaml'))?.toString('utf8') ?? '') as { published?: unknown } | null)?.published;
    return typeof n === 'number' ? n : null;
  } catch {
    return null;
  }
}

/**
 * Rule N: where the ledger line differs from the facts worked out again, one finding that
 * names each fact with both values. Facts only the agent's machine knows (whether files
 * changed after an acceptance, and which), the link to the line before, and keys this
 * version does not know are left alone.
 */
function lineFindings(
  id: string,
  line: Record<string, unknown>,
  worked: { facts: object } | { reason: string },
  content: Record<string, unknown>,
): string[] {
  const next = agentNext(`take the archive back with ivk archive ${id} --undo and archive again: ivk archive writes the line`);
  if ('reason' in worked) return [`${LEDGER}: the line of "${id}" cannot be worked out again (${worked.reason}). ${next}`];
  const shown = (value: unknown) => (value === undefined ? 'missing' : JSON.stringify(value));
  const differ: string[] = [];
  const compare = (fact: string, inLine: unknown, should: unknown) => {
    if (JSON.stringify(inLine) !== JSON.stringify(should)) differ.push(`${fact}: ${shown(inLine)} in the line, ${shown(should)} worked out`);
  };
  const facts = worked.facts as Record<string, unknown>;
  for (const [fact, should] of Object.entries(facts)) {
    if (fact === 'review' || fact === 'policy') continue;
    compare(fact, line[fact], should);
  }
  // Configurable gates: the step, key and value of each record; the commit is the default branch the archive saw, which the bench has not.
  const withoutCommit = (value: unknown) =>
    Array.isArray(value) ? value.map((e) => { const { commit: _c, ...rest } = (e ?? {}) as Record<string, unknown>; return rest; }) : value;
  if ('policy' in facts || line.policy !== undefined) compare('policy', withoutCommit(line.policy), withoutCommit(facts.policy));
  // The other direction: every key this version knows that the line holds and the archive does not give
  // (carried edits, contexts, moves, decisions, and any key added later). `review`, `policy` and `content` are compared on their own.
  for (const fact of ARCHIVE_LINE_KEYS) {
    if (fact === 'prev' || fact === 'review' || fact === 'policy' || fact === 'content' || fact in facts) continue;
    if (line[fact] !== undefined) compare(fact, line[fact], undefined);
  }
  const review = facts.review as Record<string, unknown> | null;
  const said = line.review as Record<string, unknown> | null | undefined;
  if (review === null || said === null || said === undefined || typeof said !== 'object') compare('review', said === undefined || said === null ? said : 'an acceptance', review === null ? null : 'an acceptance');
  else for (const fact of ['decision', 'revisions']) compare(`review.${fact}`, said[fact], review[fact]);
  // The content hashes in full, both ways: each capability and each file of either side (the place, `context`, too).
  const record = (value: unknown): Record<string, unknown> =>
    value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
  const workedContent = content as Record<string, Record<string, unknown>>;
  const lineContent = record(line.content);
  if (line.content !== undefined && record(line.content) !== line.content) compare('content', line.content, workedContent);
  else
    for (const capability of new Set([...Object.keys(workedContent), ...Object.keys(lineContent)])) {
      const hashes = workedContent[capability];
      if (hashes === undefined) {
        compare(`content.${capability}`, lineContent[capability], undefined);
        continue;
      }
      const said = record(lineContent[capability]);
      for (const file of new Set([...Object.keys(hashes), ...Object.keys(said)])) compare(`content.${capability}.${file}`, said[file], hashes[file]);
    }
  return differ.length === 0 ? [] : [`${LEDGER}: the line of "${id}" does not hold what its archive gives: ${differ.join('; ')}. ${next}`];
}

const reasonOf = (cause: unknown): string =>
  cause instanceof UsageError ? cause.reason : cause instanceof Error ? cause.message.split('\n')[0] : String(cause);

/** `archive` moves a folder of plain files: a link in it was put there by something else. */
function refuseLinks(dir: string, prefix = ''): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) refuseLinks(join(dir, entry.name), `${prefix}${entry.name}/`);
    else if (!entry.isFile()) throw new Error(`${prefix}${entry.name} is a link or no file`);
  }
}

/** The archived change as an open change of the bench. One of the earlier workflow is refused there, as everywhere. */
function onBench(bench: string, head: string, id: string, at: string, base: string): Change {
  refuseLinks(join(head, at));
  const dir = join(changesDir(bench), id);
  mkdirSync(dirname(dir), { recursive: true });
  cpSync(join(head, at), dir, { recursive: true });
  // The bench has no git history: an approval without a binding is looked up in the pull request's.
  // An edit is carried only from the base branch's archives (carried-edits).
  // The gates read the risk policy the bench took: the base's, or the tip's where it is stricter (configurable-gates).
  return { ...loadChange(bench, id), history: head, archives: base, policyFrom: [bench] };
}

/** The decisions an archive needs that the change does not hold, and the owner's way to give each. */
function closedGates(change: Change, queued = false): Array<{ what: string; owner: string }> {
  const uncovered = (reason: string) => ({
    what: `the owner's approval does not cover it (${reason})`,
    owner: `ivk approve ${change.id}, when the archived text is wanted`,
  });
  // Without verify runs: whether the checks ran is CI's to find out, by running them.
  const hashes = changeHashes(change);
  const { intent, accept } = flowGates(change, hashes, []);
  if (!intent.open) return [uncovered(intent.reason)];
  if (accept.open) return [];
  // Queued: the job leaves a change that only waits for the owner's acceptance queued until it is there.
  if (queued && waitsForAcceptance(change, hashes, readRuns(change.dir), accept.reason)) return [];
  return [
    {
      what: `the owner's acceptance is missing (${accept.reason})`,
      owner: `ivk accept ${change.id}, once the archive is taken back and ivk verify ${change.id} passes`,
    },
  ];
}

/** Write what `archive` writes for the change into the bench (`plan.ts`), and give the capabilities it touches and the paths it wrote or removed. */
export function publishOnBench(change: Change, date: string): { capabilities: string[]; paths: string[] } {
  // Everything is worked out before anything is written, as `archive` does.
  const intents = new Set(capabilitiesUnder(join(change.dir, 'intents')));
  const merged = mergedCapabilities(change);
  const exists = new Map(merged.map((m) => [m.capability, m.exists]));
  const plan = publishPlan(change, merged, intents, (capability) => archivedRisk(change, capability, exists.get(capability) ?? false), date);
  applyPlan(change.root, plan);
  return { capabilities: merged.map((m) => m.capability), paths: planPaths(plan) };
}

/** Whether a path, or a folder it is in, is a link. */
function isLinked(root: string, path: string): boolean {
  const segments = path.split('/');
  return segments.some((_, i) => {
    try {
      return lstatSync(join(root, ...segments.slice(0, i + 1))).isSymbolicLink();
    } catch {
      return false;
    }
  });
}

/** The canonical files of the head that are not what the archives give. */
function differences(bench: string, head: string, capabilities: string[], planned: string[], ids: string): string[] {
  // Each capability where it lives on the bench, and every path an archive wrote or removed: a moved capability's old place too.
  const paths = [...new Set([...capabilities.flatMap((capability) => CANONICAL.map((name) => `${canonicalLabel(bench, capability)}/${name}`)), ...planned])].sort();
  return paths.flatMap((path) => {
    const next = agentNext('take the archives back with ivk archive <change> --undo, newest first, and archive again: nothing else writes this file');
    if (isLinked(head, path)) {
      return [`${path}: is a link, or lies behind one. A canonical file is a plain file that ivk archive writes. ${next}`];
    }
    const is = readBytesIfExists(join(head, path));
    const should = readBytesIfExists(join(bench, path));
    if (is === null ? should === null : should !== null && is.equals(should)) return [];
    return [`${path}: differs from what the archive of ${ids} gives on the base branch's text. ${next}`];
  });
}

/** Every file and link under `ivk/intents`, `ivk/contexts` and `ivk/decisions` of a project, project-relative. */
function canonicalTree(root: string): string[] {
  const found: string[] = [];
  const walk = (path: string) => {
    if (!existsSync(join(root, path))) return;
    for (const entry of readdirSync(join(root, path), { withFileTypes: true })) {
      if (entry.isDirectory()) walk(`${path}/${entry.name}`);
      else found.push(`${path}/${entry.name}`);
    }
  };
  walk(INTENTS);
  walk(CONTEXTS);
  walk(DECISIONS);
  walk(RULES);
  return found;
}

/**
 * The files under `ivk/intents` and `ivk/contexts` that changed although no archive writes them. Rule C
 * goes by the names in an archive folder and so lets a file through that only looks like
 * one an archive writes; here the capabilities come from what the archives wrote, at the
 * place each lives on the bench.
 */
function writtenByNone(
  bench: string,
  base: string,
  head: string,
  touched: ReadonlySet<string>,
  planned: ReadonlySet<string>,
  foreign: readonly string[],
): string[] {
  // Each capability where it lives once the archives are published, never another place of the same name (contexts-hardening).
  const written = new Set([...[...touched].flatMap((capability) => CANONICAL.map((name) => `${canonicalLabel(bench, capability)}/${name}`)), ...planned]);
  return [...new Set([...canonicalTree(base), ...canonicalTree(head)])]
    .filter((path) => !written.has(path) && !foreign.includes(path) && fingerprint(base, path) !== fingerprint(head, path))
    .sort()
    .map(
      (path) =>
        `${path}: changed, and no archive of this pull request writes it. Canonical files are written only by "ivk archive". ` +
        agentNext(`take the change to ${path} out of the pull request (git checkout <base> -- ${path})`),
    );
}
