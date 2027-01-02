import { archiveWritesRecord, recordPathOf } from '../decision/protect.js';
import { ruleSetOfPath } from '../rules/sets.js';
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { runGate } from '../commands/gate.js';
import { EARLIER_WORKFLOW } from '../earlier-names.js';
import { adapters, agentInstructionFiles, machineNames, MACHINE_HOOKS_KEY, resolvedNames } from '../hooks/harness.js';
import { ARCHIVE_JOB_FILES, hookConfigFiles, REVIEW_APPROVAL_FILES, ownedHookFile, readHookFiles, treeHookFiles, WORKFLOW, weakened } from '../hooks/installed.js';
import { acceptanceRule, ACCEPTANCE_RULES, INTENT_GATE_RULES, intentGateRule, riskPolicy, setsRequest, weakerPolicy } from '../risk-policy.js';
import type { Risk } from '../intent/types.js';
import { requestOf } from '../change/request.js';
import { type JudgedChange, type RequestAsked, requestFindings } from './request.js';
import { agentNext, ownerNext } from '../hints.js';
import { PROJECT_FOLDER } from '../project.js';
import { covers, inZone, matchingFiles, zonesIn } from './zones.js';
import { coverageFindings } from './intent-coverage.js';
import { fileRouteFindings, ownerNameFindings, reviewRouteFindings } from './owners.js';
import { ROUTE_FILE, type RouteJudgement } from './owner-file.js';
import { namedFiles, OWNER_EVENTS, ownerEventCommands } from './events.js';
import { notApproved, notQueuable } from './approved.js';
import { QUEUE_FILE } from '../archive/queue.js';
import { fingerprint } from './fingerprint.js';
import { queuedBreakNotices } from './queued-validate.js';
import {
  type AskReview,
  approverNameFindings,
  approverRecordFindings,
  DEPENDENCY_FILES,
  type DigestAt,
  droppedWithRecord,
  handedIn,
  intentOpener,
  protectedFindings,
  queuedOnRecords,
  restingFindings,
} from './approver.js';
import { approverRecordsOf } from '../change/approver.js';
import { effectiveRisk, touchedCapabilities } from '../change/capabilities.js';
import { loadChange, openChangeIds } from '../change/load.js';
import { makeTemporaryFolder, removeTemporaryFolder } from '../temp.js';
import { closedByArchive } from './moved.js';
import { doubles, pathsIn } from './doubles.js';
import { refusalFindings } from './refused.js';
import { changedSettings, publishSettings } from './publish.js';
import { policyRecordsProblem } from '../change/policy.js';
import { readRiskStatements } from '../change/risk-statements.js';
import { canonicalPathOf } from '../context/layout.js';
import { BY_HAND, README_PATH, renderReadme } from '../readme/render.js';

/**
 * The guard for the rules an agent never breaks (moved from this repository's
 * `scripts/ci-guard.mjs`). It compares a pull request (head) with the commit it
 * branched from (base) and reports when the pull request
 *   A. closes a gate that was open (an approved file of an open change was edited).
 *      Only the `intent` gate counts: the spec, design
 *      and tasks are the agent's to edit, and later gates move with verify runs. An
 *      intent gate the pull request's own archive closed in another change is no finding
 *      but a notice (`closedGates`, see `moved.ts`), with or without the label. An edit of
 *      an approved intent keeps the gate open only when it carries the edits of archives on
 *      the base branch (carried-edits); one that only the pull request's own archive
 *      keeps open is a finding too (A2);
 *   B. changes the approvals or acceptances (`reviews:`) of an
 *      open change, or of a change it archives: those in the archive folder are compared
 *      with the open change of the base; or
 *   C. changes the ledger, a canonical intent or spec, or the archive other than by
 *      `ivk archive`. A verdict line in the ledger is always a finding: only
 *      the owner records one, with `ivk verdict`; or
 *   D. removes or alters an event in the `loop.yaml` of an open change. Appending
 *      events is what `ivk loop` and `ivk block` do, and passes; or
 *   U. adds, alters or removes a change's `refused.yaml`, which only the archive job writes,
 *      in any case or Unicode form of its name; an archive moves it unchanged (see `refused.ts`); or
 *   E. removes, changes or turns off one of Intent Verification Kit's installed hooks (a harness's
 *      settings entries and the CI guard workflow). Adding them, or updating them to what
 *      `ivk hooks install` writes, passes; or
 *   E2. takes a harness out of the choice (`harnesses` in config.yaml; no choice is the
 *      adapters' default): the owner's to do, with the label; or
 *   F. adds, changes or removes a file in a zone (`force_high` in config.yaml) without a
 *      covering change: one with risk `high` and an approved intent that the
 *      pull request works on (a file in its folder changed) or archives; or
 *   G. removes or narrows a zone: a zone of the base that no zone of the head covers; or
 *   G2. empties a zone: a zone that matches at least one file on the base and none on the
 *      head, whatever covering change the pull request has (zone-no-match); or
 *   P. with the coverage rule on (`require_intent`), changes a file outside `ivk/` and the
 *      exempt paths without a change with an open intent gate behind it; Q. switches that
 *      rule off or widens its exemptions (see `intent-coverage.ts`); or
 *   R. adds, changes or removes the owners' names (`owners` in config.yaml, see `owners.ts`); or
 *   H. makes the risk policy (`risk:` in config.yaml) weaker: the policy in effect on the
 *      head no longer requires a section the base required at some class, asks for an
 *      acceptance less often, or hands the intent approval to the policy where the base asked
 *      a person. The policies in effect are compared, not the text; or
 *   I. adds or changes a command under an owner event (`on.approved`, `on.accepted` in
 *      config.yaml), which runs with the owner's permissions when the owner runs that
 *      step, or adds, changes or removes a file such a command names on the base or the
 *      head. Removing or reordering commands passes. A changed config.yaml whose `on:`
 *      map cannot be read is a finding too; or
 *   J. changes `publish.via` or `publish.command` in config.yaml, the route owner steps
 *      publish by, or adds, changes or removes a file the command of the base or the
 *      head names: that command runs with the owner's permissions too; or
 *   K. archives a change the owner's decisions do not cover, or leaves a canonical file of
 *      its capabilities other than its archive gives, or changes one no archive writes (see
 *      `approved.ts`).
 *   S. adds or changes a policy record (`policy:` in an open change's change.yaml) that the
 *      base branch's risk policy does not give: the gates are read with the base's policy (and
 *      the tip's, the stricter winning), and the label does not waive it (configurable-gates).
 *   O. changes the project README (`README_PATH`) to anything other than what the base
 *      branch's tool writes from the head's canonical files. No owner step writes it, so the
 *      label does not waive it, and no finding the label waives turns it off.
 * A file of F, I or J that is a link is compared by the content it leads to.
 * With `allowOwnerStep` (the label `owner-step`) only the findings an owner step causes
 * by design are notices (see `ownerStep` below), and the findings F, G, G2, H, I, J, P, Q and R, which
 * only the owner's label waives; every other finding still fails.
 */

const CHANGES = 'ivk/changes';
const ARCHIVE = `${CHANGES}/archive`;
const INTENTS = 'ivk/intents';
const CONTEXTS = 'ivk/contexts';
/** The project's decision records (`decision-records`); a context's are under `ivk/contexts`. */
const DECISIONS = 'ivk/decisions';
/** The project rule set (inherited-rules); a context's is under `ivk/contexts/`. */
const RULES = 'ivk/rules';
const LEDGER = 'ivk/ledger.jsonl';
const CONFIG = 'ivk/config.yaml';

/** Every file and link under root/rel with its content, keyed by project-relative path: a link with what it leads to. */
function files(root: string, rel: string): Map<string, string> {
  const out = new Map<string, string>();
  const walk = (path: string) => {
    const abs = join(root, path);
    if (!existsSync(abs)) return;
    for (const entry of readdirSync(abs, { withFileTypes: true })) {
      const child = `${path}/${entry.name}`;
      if (entry.isDirectory()) walk(child);
      else if (entry.isFile()) out.set(child, readFileSync(join(root, child), 'utf8'));
      else if (entry.isSymbolicLink()) out.set(child, fingerprint(root, child) ?? '');
    }
  };
  walk(rel);
  return out;
}

/** Paths that were added, removed or changed between two file maps. */
function changed(before: Map<string, string>, after: Map<string, string>): string[] {
  const paths = new Set([...before.keys(), ...after.keys()]);
  return [...paths].filter((p) => before.get(p) !== after.get(p)).sort();
}

function read(root: string, path: string): string {
  const abs = join(root, path);
  // A folder there is no file: what the file held is then missing, which is a finding and no crash.
  return existsSync(abs) && statSync(abs).isFile() ? readFileSync(abs, 'utf8') : '';
}

/** The open changes of a project: the one list every command reads, which leaves out a folder that is a link (linked-change-folders). */
export function openChanges(root: string): string[] {
  return openChangeIds(root);
}

/**
 * The folders under `ivk/changes/` whose files the rules judge: the open changes, and a folder that is a
 * link with a `change.yaml` behind it. Such a folder is no change (the link itself is a finding where the
 * pull request made it), but its files are still judged by their paths, read through the link, so that an
 * edit behind it stays the finding it was (linked-change-folders, "Findings behind a link stay").
 */
function judgedFolders(root: string): string[] {
  const dir = join(root, CHANGES);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((id) => id !== 'archive' && existsSync(join(dir, id, 'change.yaml')))
    .sort();
}

/**
 * A gate of a change in `root`. An edit is carried only from the archives of `archives`
 * (carried-edits): the guard names the base branch's checkout, never the head's default branch.
 */
function gate(
  root: string,
  id: string,
  step: string,
  archives: string | undefined,
  policyFrom: string[],
  checkoutConfigFrom?: string,
): { open: boolean; reason: string; carriedFrom: string[]; policy: Record<string, unknown> | null } {
  const r = runGate({
    cwd: root,
    change: id,
    step,
    json: true,
    throughLink: true,
    policyFrom,
    ...(archives === undefined ? {} : { archives }),
    ...(checkoutConfigFrom === undefined ? {} : { checkoutConfigFrom }),
  });
  try {
    const out = JSON.parse(r.stdout) as { open?: unknown; reason?: unknown; carried?: unknown; policy?: unknown };
    const carriedFrom = Array.isArray(out.carried)
      ? [...new Set(out.carried.map((edit) => String((edit as { from?: unknown } | null)?.from)))]
      : [];
    const policy = out.open === true && out.policy !== null && typeof out.policy === 'object' ? (out.policy as Record<string, unknown>) : null;
    return { open: out.open === true, reason: typeof out.reason === 'string' ? out.reason : '', carriedFrom, policy };
  } catch {
    return { open: false, reason: (r.stderr || r.stdout || 'gate could not be read').trim(), carriedFrom: [], policy: null };
  }
}

/** A policy record as compared: its step, key and value; the commit is what the agent's checkout saw. */
const recordKey = (entry: unknown): string => {
  const e = (entry ?? {}) as Record<string, unknown>;
  // A request is compared too where the record names one (risk-policy-origin).
  return JSON.stringify(e.request === undefined ? [e.step, e.key, e.value] : [e.step, e.key, e.value, e.request]);
};

/** The `approvals` or `reviews` list of a change.yaml, as comparable text. */
function recorded(root: string, id: string, key: string): string {
  const text = read(root, `${CHANGES}/${id}/change.yaml`);
  if (!text) return '[]';
  try {
    const value = parse(text)?.[key];
    return JSON.stringify(Array.isArray(value) ? value : value == null ? [] : value);
  } catch {
    return `unreadable: ${text}`;
  }
}

/** The events of a loop.yaml, each as comparable text: [] without the file, null when it does not read. */
function loopEvents(root: string, path: string): string[] | null {
  const text = read(root, path);
  if (!text.trim()) return [];
  try {
    const events = parse(text)?.events;
    if (events == null) return [];
    return Array.isArray(events) ? events.map((event: unknown) => JSON.stringify(event)) : null;
  } catch {
    return null;
  }
}

/** The `policy:` value of a change.yaml as written, `[]` without one or when the file does not read. */
function policyValue(root: string, id: string): unknown {
  try {
    return parse(read(root, `${CHANGES}/${id}/change.yaml`) || '{}')?.policy ?? [];
  } catch {
    return [];
  }
}

/** The `approvals` or `reviews` list of a change.yaml as parsed values; null when it does not read. */
function list(root: string, id: string, key: string): unknown[] | null {
  try {
    const value = parse(read(root, `${CHANGES}/${id}/change.yaml`) || '{}')?.[key];
    return value == null ? [] : Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}

/**
 * True when a change.yaml's list only grew: the base list is the start of the head list.
 * `at` is where the head holds the change under `ivk/changes/`, when it is archived.
 */
function grew(base: string, head: string, id: string, key: string, at = id): boolean {
  const was = list(base, id, key);
  const now = list(head, at, key);
  if (was === null || now === null || now.length <= was.length) return false;
  return was.every((entry, i) => JSON.stringify(entry) === JSON.stringify(now[i]));
}

/**
 * What an added record says, for the notice the label turns it into: who it says made each
 * entry and when, and the approved files of the change that differ from the base beside it.
 */
function addedDetail(base: string, head: string, id: string, key: string, at: string): string {
  const was = list(base, id, key) ?? [];
  const now = list(head, at, key) ?? [];
  const field = (entry: unknown, name: string) => String((entry as Record<string, unknown> | null)?.[name] ?? 'unknown');
  const who = now.slice(was.length).map((entry) => `by "${field(entry, 'by')}" at ${field(entry, 'at')}`);
  const approvedOf = (root: string, folder: string) => new Map([...files(root, `${CHANGES}/${folder}/intents`), ...files(root, `${CHANGES}/${folder}/contexts`)]);
  const before = new Map([...approvedOf(base, id)].map(([path, text]) => [`${CHANGES}/${at}${path.slice(`${CHANGES}/${id}`.length)}`, text]));
  const beside = changed(before, approvedOf(head, at));
  // `at` is a path under the changes folder, an archive folder included, as `rest` takes it.
  const other = rest(base, id) === rest(head, at) ? [] : [`${CHANGES}/${at}/change.yaml (other than its records)`];
  const approved = [...beside, ...other];
  return `: added ${who.join(', ')}${approved.length > 0 ? `; approved files changed beside it: ${approved.join(', ')}` : ''}`;
}

/** A change.yaml without its approvals and reviews, as comparable text. */
function rest(root: string, id: string): string {
  try {
    const { approvals: _a, reviews: _r, ...other } = parse(read(root, `${CHANGES}/${id}/change.yaml`) || '{}') ?? {};
    return JSON.stringify(other);
  } catch {
    return 'unreadable';
  }
}

/**
 * True when every file this pull request changed in a change folder is one an owner
 * step writes, so a gate it closes was closed by that step:
 *   - an override: exactly one approved file, approvals and reviews unchanged, and beside it
 *     only companion files (`COMPANIONS`) for which `alone` says the override alone closed
 *     the gate (override-with-spec-edits);
 *   - an acceptance (`accept`): at least one added to `reviews:`, and nothing
 *     else changed but `fidelity.md`, files added under `reviews/`, and a change.yaml
 *     whose approvals and reviews only grew.
 */
function ownerStepEdit(base: string, head: string, id: string, alone: () => boolean = () => false): boolean {
  const dir = `${CHANGES}/${id}`;
  const before = files(base, dir);
  const paths = changed(before, files(head, dir)).map((p) => p.slice(dir.length + 1));
  const same = (key: string) => recorded(base, id, key) === recorded(head, id, key);
  const approved = paths.filter((p) => /^(change\.yaml|intents\/.+|contexts\/.+)$/.test(p));
  if (approved.length === 1 && same('approvals') && same('reviews')) {
    const companions = paths.filter((p) => p !== approved[0]);
    if (companions.length === 0) return true;
    if (companions.every(isCompanion) && flowOnBase(base, id) === 2 && alone()) return true;
  }
  if (!grew(base, head, id, 'reviews')) return false;
  return paths.every(
    (p) =>
      p === 'fidelity.md' ||
      (p.startsWith('reviews/') && !before.has(`${dir}/${p}`)) ||
      (p === 'change.yaml' && rest(base, id) === rest(head, id) && (same('approvals') || grew(base, head, id, 'approvals'))),
  );
}

/**
 * The companion files of an override (override-with-spec-edits): the change's files under
 * `specs/`, its `design.md` and its `tasks.md`, and no other. No intent gate hashes them.
 */
const COMPANIONS = ['specs', 'design.md', 'tasks.md'];
const isCompanion = (path: string) => path === 'design.md' || path === 'tasks.md' || path.startsWith('specs/');

/** The `flow:` of a change's change.yaml on the base branch: an override may be of the head's. */
function flowOnBase(base: string, id: string): unknown {
  try {
    return (parse(read(base, `${CHANGES}/${id}/change.yaml`)) as Record<string, unknown> | null)?.flow;
  } catch {
    return undefined;
  }
}

/**
 * Whether an override alone closed the intent gate of change `id`, whose companion files changed
 * beside it (the caller also asks that the pull request archives no change, as an override's never
 * does, so that a gate an archive closed or helped close stays a finding): on a copy of the head's project folder with the companion files as on the base
 * branch, the change touches the same capabilities, has the same effective risk, and its intent
 * gate is closed for the same `reason`. Anything that cannot be worked out is false: fails closed.
 */
function overrideAlone(base: string, head: string, id: string, reason: string, policyFrom: string[]): boolean {
  const copy = makeTemporaryFolder('ivk-guard-');
  try {
    cpSync(join(head, PROJECT_FOLDER), join(copy, PROJECT_FOLDER), { recursive: true });
    const dir = `${CHANGES}/${id}`;
    for (const name of COMPANIONS) {
      rmSync(join(copy, dir, name), { recursive: true, force: true });
      if (existsSync(join(base, dir, name))) cpSync(join(base, dir, name), join(copy, dir, name), { recursive: true });
    }
    const without = loadChange(copy, id, { throughLink: true });
    const withThem = loadChange(head, id, { throughLink: true });
    if (JSON.stringify(touchedCapabilities(without)) !== JSON.stringify(touchedCapabilities(withThem))) return false;
    if (effectiveRisk(without) !== effectiveRisk(withThem)) return false;
    const closed = gate(copy, id, 'intent', base, policyFrom);
    return !closed.open && closed.reason === reason;
  } catch {
    return false;
  } finally {
    removeTemporaryFolder(copy);
  }
}

/** What a verdict line says, for the notice: the verdict and its date. */
function verdictDetail(line: string): string {
  try {
    const entry = JSON.parse(line) as Record<string, unknown>;
    return `: "${String(entry.verdict ?? 'unknown')}" of ${String(entry.date ?? 'no date')}`;
  } catch {
    return '';
  }
}

/** The `policy` fact of a ledger line that archives change `id`, `[]` for any other line. */
function policyFactOf(line: string, id: string): unknown[] {
  try {
    const entry = JSON.parse(line);
    return entry?.type === 'archive' && String(entry.id ?? '') === id && Array.isArray(entry.policy) ? entry.policy : [];
  } catch {
    return [];
  }
}

/** The change ID of a ledger line and whether it is a verdict. */
function ledgerLine(line: string): { id: string; verdict: boolean } {
  try {
    const entry = JSON.parse(line);
    return { id: String(entry.id ?? entry.change ?? ''), verdict: entry?.type === 'verdict' };
  } catch {
    return { id: '', verdict: false };
  }
}

/**
 * The declared risk of a change: `risk:` in its change.yaml, else `default_risk` of `configRoot`:
 * for a head, the base branch's, so a pull request's own config raises no change (policy-gate-gaps).
 */
function riskOf(root: string, id: string, configRoot = root): string {
  try {
    const risk = parse(read(root, `${CHANGES}/${id}/change.yaml`))?.risk;
    if (risk !== undefined) return String(risk);
    return String(parse(read(configRoot, CONFIG))?.default_risk ?? 'standard');
  } catch {
    return '';
  }
}

/** A change that covers zone paths: risk `high` and an open `intent` gate, which a change of the earlier workflow never has. */
function isCovering(root: string, id: string, policyFrom: string[]): boolean {
  // The class comes from the base branch, as the gate's policy does: `policyFrom` names it first.
  return riskOf(root, id, policyFrom[0] ?? root) === 'high' && gate(root, id, 'intent', undefined, policyFrom).open;
}

export interface GuardOptions {
  base: string;
  head: string;
  allowOwnerStep?: boolean;
  /**
   * The tip of the base branch, when it is not `base` (the commit the branch started from):
   * its zones, owner commands, publish route, hooks, risk policy and defaults count too, and
   * the stricter of the two wins (untrusted-pull-requests).
   */
  tip?: string;
  /**
   * What git tracks on each side, by path: mode and object. Gives the submodules and the
   * committed package files of a zone, which a walk of the folders does not see.
   */
  tracked?: { base: Map<string, string>; head: Map<string, string> };
  /**
   * Whether a commit is on the base branch (configurable-gates): a policy record names the default
   * branch's commit. Given by \`ivk guard\`, which has git; without it only the record's shape is judged.
   */
  onBaseBranch?: (commit: string) => boolean;
  /**
   * What GitHub says about a change's request (risk-policy-origin), asked only where the base
   * branch's policy requires one and a pull request works on such a change. Without it every
   * request it would ask about is a finding.
   */
  askRequest?: (request: number) => RequestAsked;
  /**
   * What GitHub says about the review an approver record names (ai-approver), asked only for a change the pull
   * request queues or archives on such a record. Without it every such record is a finding.
   */
  askReview?: AskReview;
  /** The digest of a step of a change at the commit a record's review was given at (ai-approver). */
  digestAt?: DigestAt;
  /**
   * The judgement of a changed archive job's script (owner-file-review), made by \`ivk guard\` from
   * git and GitHub. Without it a changed script is a finding, as before the route.
   */
  ownerFile?: RouteJudgement;
}

const RANK: Record<string, number> = { low: 0, standard: 1, high: 2 };

/** The harnesses a project chooses, the default when it names none; null when config.yaml does not parse. */
function choiceIn(root: string): string[] | null {
  try {
    const config = parse(read(root, CONFIG)) ?? {};
    return resolvedNames(typeof config === 'object' && !Array.isArray(config) ? (config as Record<string, unknown>) : {});
  } catch {
    return null;
  }
}

/** The harnesses a project lists under machine_hooks (machine-hooks); none when config.yaml does not parse. */
function machineIn(root: string): string[] {
  try {
    const config = parse(read(root, CONFIG)) ?? {};
    return typeof config === 'object' && !Array.isArray(config) ? machineNames(config as Record<string, unknown>) : [];
  } catch {
    return [];
  }
}

/** The defaults a weaker value of lets more through: the default risk, and whether replays are required. */
function defaultsOf(root: string): { risk: string; replays: boolean } | null {
  try {
    const config = (parse(read(root, CONFIG)) ?? {}) as Record<string, unknown>;
    const verify = (config.verify ?? {}) as Record<string, unknown>;
    return {
      risk: String(config.default_risk ?? 'standard'),
      replays: verify.replay_required === true && Array.isArray(verify.test_paths) && verify.test_paths.length > 0,
    };
  } catch {
    return null;
  }
}

/** The hint of a finding: take the change to `path` out of the pull request. */
const putBack = (path: string, why: string) =>
  agentNext(`take the change to ${path} out of the pull request (git checkout <base> -- ${path}): ${why}`);
const OWNER_LABEL = ownerNext('when this pull request holds the owner\'s own record, the owner adds the label owner-step');

/** Compare two project folders. */
export function guard({ base, head, allowOwnerStep = false, tip, tracked, onBaseBranch, askRequest, askReview, digestAt, ownerFile }: GuardOptions): {
  violations: string[];
  notices: string[];
  /** The findings an owner step causes by design: what the label `owner-step` covers. */
  ownerStep: string[];
  /** Intent gates the pull request's own archive closed in other changes: no findings, with or without the label. */
  closedGates: string[];
} {
  const found: string[] = [];
  const closedGates: string[] = [];
  /** Findings an owner step causes by design: an added approval, acceptance or review, a verdict line. */
  const owner = new Set<string>();
  const byOwner = (finding: string) => {
    found.push(finding);
    owner.add(finding);
  };
  const baseOpen = judgedFolders(base);
  const headOpen = judgedFolders(head);
  /** The head's open changes: only a plain folder is a change, so only one covers work (linked-change-folders). */
  const plainOpen = openChanges(head);
  /** Where the gates read the risk policy: the base branch, and its tip where it differs; the stricter wins (configurable-gates). */
  const policyFrom = tip === undefined ? [base] : [base, tip];

  const archiveDirs = (root: string) =>
    existsSync(join(root, ARCHIVE))
      ? readdirSync(join(root, ARCHIVE), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name)
      : [];
  const baseArchive = archiveDirs(base);
  /** Changes this pull request archived: change ID -> its new archive folder. */
  const archived = new Map<string, string>();
  for (const id of baseOpen.filter((c) => !headOpen.includes(c))) {
    const folder = archiveDirs(head).find(
      (name) => !baseArchive.includes(name) && /^\d{4}-\d{2}-\d{2}-/.test(name) && name.slice(11) === id,
    );
    if (folder) archived.set(id, `${ARCHIVE}/${folder}`);
  }

  const newFolders = [...archived.values()];
  /** Canonical files that changed and that no archive of this pull request writes: the flat layout and the contexts. */
  const canonical = (root: string) => new Map([...files(root, INTENTS), ...files(root, CONTEXTS), ...files(root, RULES), ...files(root, DECISIONS)]);
  const foreign = changed(canonical(base), canonical(head)).filter((path) => {
    // A decision record is written or marked only by an archive of this pull request (decision-records).
    if (recordPathOf(path) !== null) return !newFolders.some((folder) => archiveWritesRecord(join(head, folder), base, path));
    // A rule set is written like a capability, from the change's intents/<rule set>/ and specs/<rule set>/ (inherited-rules).
    const rules = ruleSetOfPath(path);
    const at = rules !== null ? { context: null, capability: rules.set, name: rules.name } : canonicalPathOf(path);
    if (at === null) return true;
    // `archive` writes a context file from the change's contexts/<context>/context.md (contexts).
    if (at.capability === null) {
      return !(at.name === 'context.md' && newFolders.some((folder) => existsSync(join(head, folder, 'contexts', at.context!, 'context.md'))));
    }
    // It writes <capability>/intent.md and <capability>/capability.yaml, and
    // <capability>/spec.md, from the change's intents/ and specs/; and <capability>/items.yaml
    // from either (`item-states`).
    const { capability, name } = at;
    if (!['intent.md', 'spec.md', 'capability.yaml', 'items.yaml'].includes(name)) return true;
    const sources =
      ({ 'intent.md': ['intents'], 'spec.md': ['specs'], 'capability.yaml': ['intents', 'specs'], 'items.yaml': ['intents', 'specs'] } as Record<string, string[]>)[name] ?? [];
    return !newFolders.some(
      (folder) =>
        sources.some((dir) =>
          [dir === 'specs' ? 'spec.md' : 'intent.md', 'delta.md'].some((file) => existsSync(join(head, folder, dir, capability, file))),
        ) ||
        // A risk statement makes archive write the capability.yaml it names (stored-risk);
        // rule K checks that it holds what the approved statement gives.
        (name === 'capability.yaml' && statedIn(head, folder).includes(capability)) ||
        // A change that places a capability writes its files at the new place and removes them at the old one (contexts);
        // rule K checks that they are what the archive gives.
        placedIn(head, folder).includes(capability),
    );
  });
  const before = read(base, LEDGER);
  const after = read(head, LEDGER);
  /** What this pull request archived, in the order of the ledger lines it added. */
  const inOrder = (after.startsWith(before) ? after.slice(before.length) : '')
    .split('\n')
    .filter((l) => l.trim())
    .flatMap((line) => {
      const { id, verdict } = ledgerLine(line);
      const folder = verdict ? undefined : archived.get(id);
      return folder === undefined ? [] : [{ id, folder: folder.slice(ARCHIVE.length + 1) }];
    });

  // A. A gate that was open stays open, or the pull request's own archive closed it. An edit
  // counts as carried only from the base branch's archives.
  const reported = new Set<string>();
  for (const id of baseOpen.filter((c) => headOpen.includes(c))) {
    if (!gate(base, id, 'intent', base, policyFrom).open) continue;
    const now = gate(head, id, 'intent', base, policyFrom);
    if (now.open) continue;
    reported.add(id);
    const closed = closedByArchive({ base, head, id, reason: now.reason, archived: inOrder, foreign });
    if (closed) {
      closedGates.push(
        `${id}: archiving ${closed.by.join(', ')} in this pull request closed its "intent" gate (${closed.moved}). ` +
          `No file of "${id}" was changed. It stays closed until its intent fits the new text and a person approves it again. ` +
          `${agentNext(`once this is merged, correct the files under ${CHANGES}/${id}/intents/ where they no longer fit`)} ` +
          ownerNext(`ivk approve ${id}`),
      );
      continue;
    }
    // A gate the head's config alone closed, by weakening the base's policy, zones or default risk:
    // that is the owner's policy step (rule H), which only the owner's label waives (configurable-gates).
    const byConfig = gate(head, id, 'intent', base, policyFrom, base).open;
    (ownerStepEdit(base, head, id, () => archived.size === 0 && overrideAlone(base, head, id, now.reason, policyFrom)) || byConfig ? byOwner : (f: string) => found.push(f))(
      `${id}: the "intent" gate was open and is now closed (${now.reason}). ` +
        'Approved files of an open change are never edited; say what looks wrong instead. ' +
        agentNext(`put the approved files of "${id}" back as they are on the base branch, and say what looks wrong in the issue`),
    );
  }

  // A2. An intent gate that only the pull request's own archives keep open, by an edit carried
  // from them: the approval is only claimed. An edit counts once its archive is on the base branch.
  for (const id of headOpen.filter((c) => !reported.has(c))) {
    const own = gate(head, id, 'intent', head, policyFrom);
    if (!own.open || own.carriedFrom.length === 0 || gate(head, id, 'intent', base, policyFrom).open) continue;
    found.push(
      `${id}: its "intent" gate is open only by edits carried from ${own.carriedFrom.join(', ')}, and an edit counts ` +
        "only from an archive that is on the base branch. The owner's approval does not cover the edit yet. " +
        agentNext(`take the edit of ${CHANGES}/${id}/intents/ out of this pull request, and carry it in a pull request of its own once the archive is merged`),
    );
  }

  // S. A policy record says a gate the risk policy opened (configurable-gates). Only verify writes it, from the
  // default branch's policy, so each entry a pull request adds or changes must be one the base's policy gives,
  // name a commit of the base branch where the guard can tell, and be of the one shape verify writes.
  const judgePolicy = (id: string, at: string, given: () => Set<string>, again: string) => {
    const value = policyValue(head, at);
    if (JSON.stringify(value) === JSON.stringify(policyValue(base, id))) return;
    const path = `${CHANGES}/${at}/change.yaml`;
    const shape = policyRecordsProblem(value);
    if (shape !== null) {
      found.push(
        `${path}: policy: is not what ivk verify writes (${shape}). ` +
          'A policy record holds exactly step, key, value and commit, and only ivk verify writes policy:. ' +
          agentNext(again),
      );
      return;
    }
    const now = Array.isArray(value) ? (value as Array<Record<string, unknown>>) : [];
    const foreign = onBaseBranch === undefined ? [] : now.filter((e) => typeof e.commit === 'string' && !onBaseBranch(e.commit));
    if (foreign.length > 0) {
      found.push(
        `${path}: policy: names a commit that is not on the base branch (${foreign.map((e) => String(e.commit).slice(0, 12)).join(', ')}). ` +
          "A policy record names the default branch's commit its setting was read from, and only ivk verify writes policy:. " +
          agentNext(again),
      );
      return;
    }
    const allowed = given();
    const wrong = now.filter((entry) => !allowed.has(recordKey(entry)));
    if (wrong.length > 0) {
      const shown = wrong.map((x) => `${String(x.step)} ${String(x.key)}: ${String(x.value)}`);
      found.push(
        `${path}: policy: records a gate the base branch's risk policy does not open (${shown.join('; ')}). ` +
          "A gate opens by policy only as the default branch's risk policy says, and only ivk verify writes policy:. " +
          agentNext(again),
      );
    }
  };
  for (const id of headOpen) {
    judgePolicy(
      id,
      id,
      () =>
        new Set(
          ['intent', 'accept'].flatMap((step) => {
            const g = gate(head, id, step, base, policyFrom);
            return g.policy === null ? [] : [recordKey(g.policy)];
          }),
        ),
      `take the change to ${CHANGES}/${id}/change.yaml out of the pull request (git checkout <base> -- ${CHANGES}/${id}/change.yaml), ` +
        `then run ivk verify ${id} on a checkout whose default branch gives the policy`,
    );
  }
  // A change this pull request archives: its records are those of the ledger line it adds, which rule N
  // holds to what the archive gives with the base's policy.
  const addedLines = after.startsWith(before) ? after.slice(before.length).split('\n').filter((l) => l.trim()) : [];
  for (const [id, folder] of archived) {
    judgePolicy(
      id,
      folder.slice(CHANGES.length + 1),
      () => new Set(addedLines.flatMap((line) => policyFactOf(line, id)).map(recordKey)),
      `take the archive back with ivk archive ${id} --undo, put policy: of "${id}" back as it is on the base branch, ` +
        `run ivk verify ${id} and archive again`,
    );
  }

  // B. Approvals, acceptances and reviews are recorded by the owner only. `at` is where the
  // head holds the change under ivk/changes/: the archive, when this pull request archived it.
  const held = [
    ...headOpen.map((id) => ({ id, at: id })),
    ...[...archived].map(([id, folder]) => ({ id, at: folder.slice(CHANGES.length + 1) })),
  ];
  for (const { id, at } of held) {
    const back = (path: string) =>
      at === id
        ? putBack(path, 'the owner records these')
        : agentNext(
            `take the archive back with ivk archive ${id} --undo, put the approvals and reviews of "${id}" back ` +
              'as they are on the base branch, and archive again: the owner records these',
          );
    for (const key of ['approvals', 'reviews']) {
      if (recorded(base, id, key) !== recorded(head, at, key)) {
        const added = grew(base, head, id, key, at);
        (added ? byOwner : (f: string) => found.push(f))(
          `${CHANGES}/${at}/change.yaml: ${key} changed${added ? addedDetail(base, head, id, key, at) : ''}. ` +
            'Only the repository owner records an approval or an acceptance. ' +
            `${back(`${CHANGES}/${at}/change.yaml`)} ${OWNER_LABEL}`,
        );
      }
    }
    const dir = `${CHANGES}/${at}/reviews`;
    const was = `${CHANGES}/${id}/reviews`;
    // The records of the base, by the path the head holds them under.
    const before = new Map([...files(base, was)].map(([path, text]) => [`${dir}${path.slice(was.length)}`, text]));
    for (const path of changed(before, files(head, dir))) {
      (before.has(path) ? (f: string) => found.push(f) : byOwner)(`${path}: acceptance records are written only by "ivk accept". ${back(path)} ${OWNER_LABEL}`);
    }
  }

  // L. An open change that holds the owner's approval or acceptance on record, current or not,
  // does not disappear unseen: dropping it is the owner's decision, which the label covers.
  for (const id of baseOpen.filter((c) => !headOpen.includes(c) && !archived.has(c))) {
    const held = ['approvals', 'reviews'].some((key) => (list(base, id, key) ?? [1]).length > 0) || files(base, `${CHANGES}/${id}/reviews`).size > 0;
    if (!held) continue;
    byOwner(
      `${CHANGES}/${id}: an open change that holds the owner's approval or acceptance is dropped: this pull request neither keeps ` +
        'it open nor archives it. Only the owner drops such a change, with the label owner-step on the pull request. ' +
        `${agentNext(`put ${CHANGES}/${id} back as it is on the base branch, or archive it with ivk archive ${id}`)} ${OWNER_LABEL}`,
    );
  }

  // V3. So does an open change that holds an approver record (ai-approver): a refusal went to the owner, a yes is on record.
  for (const id of baseOpen.filter((c) => !headOpen.includes(c) && !archived.has(c))) {
    const dropped = droppedWithRecord(base, id);
    if (dropped !== null) byOwner(dropped);
  }
  // V2. No pull request writes an approver record: with the label as without.
  found.push(
    ...approverRecordFindings(base, head, [
      ...headOpen.map((id) => ({ id, before: baseOpen.includes(id) ? `${CHANGES}/${id}/change.yaml` : null, after: `${CHANGES}/${id}/change.yaml` })),
      ...[...archived].map(([id, folder]) => ({ id, before: `${CHANGES}/${id}/change.yaml`, after: `${folder}/change.yaml` })),
    ]),
  );

  // The archive lines this pull request added, by change ID: rule N works out their facts again.
  const newLines = new Map<string, Record<string, unknown>>();
  for (const line of (after.startsWith(before) ? after.slice(before.length) : '').split('\n').filter((l) => l.trim())) {
    try {
      const data = JSON.parse(line) as Record<string, unknown>;
      // The line K pairs with the archive (any line but a verdict), so a changed `type` is a fact that differs too.
      if (data !== null && typeof data === 'object' && !Array.isArray(data) && data.type !== 'verdict' && typeof data.id === 'string') newLines.set(data.id, data);
    } catch {
      // A line that does not read is rule C's.
    }
  }

  // K. What was archived is what the owner decided on: a record that was forged and taken out again leaves no difference for B.
  const listed = new Map(inOrder.map((one) => [one.id, one.folder]));
  for (const [id, folder] of archived) if (!listed.has(id)) listed.set(id, folder.slice(ARCHIVE.length + 1));
  const tipStricter =
    tip !== undefined &&
    (weakerPolicy(riskPolicy(tip), riskPolicy(base)).length > 0 || (RANK[defaultsOf(tip)?.risk ?? 'standard'] ?? 1) > (RANK[defaultsOf(base)?.risk ?? 'standard'] ?? 1));
  found.push(
    ...notApproved({ base, head, archived: [...listed].map(([id, folder]) => ({ id, folder })), foreign, config: tipStricter ? tip : undefined, lines: newLines }),
  );
  // K for a queued archive (archive-after-merge): each change whose queue record the pull request adds or
  // changes is archived on the bench as if this pull request archived it, and judged the same way.
  const queued = headOpen.filter((id) => {
    const record = `${CHANGES}/${id}/${QUEUE_FILE}`;
    return existsSync(join(head, record)) && fingerprint(base, record) !== fingerprint(head, record);
  });
  found.push(...notQueuable({ base, head, queued, config: tipStricter ? tip : undefined }));
  // archive-keeps-main-green: what a queued archive would break in another open change, as notices only.
  const queuedNotices = queuedBreakNotices(head, queued);
  // V4. A change queued or archived on an approver record (ai-approver): the base branch holds the record and
  // names its login, and GitHub shows the review. The label covers none of it.
  found.push(
    ...restingFindings({
      base,
      policyFrom,
      changes: [
        ...queued.map((id) => ({ id, records: queuedOnRecords(head, id, policyFrom) })),
        ...[...archived.keys()].map((id) => ({ id, records: approverRecordsOf(newLines.get(id)?.approver).filter((r) => r.answer === 'approved') })),
      ],
      askReview,
      digestAt,
    }),
  );

  // Today's rules for decisions too: a change approved on the tip since the branch started keeps the
  // approved files the tip has. A branch that leaves them as they started, or makes them the tip's, passes.
  if (tip !== undefined) {
    // Only an approval the tip got after the branch started: an edit of a change approved at the start
    // is rule A's, which the label covers for an owner step such as an override.
    const approvedSince = (c: string) => (list(tip, c, 'approvals') ?? []).length > (list(base, c, 'approvals') ?? []).length;
    for (const id of judgedFolders(tip).filter(approvedSince)) {
      const approvedFiles = (root: string) =>
        JSON.stringify([...files(root, `${CHANGES}/${id}/intents`), ...files(root, `${CHANGES}/${id}/contexts`)].sort(), null) + rest(root, id);
      const [start, now, there] = [approvedFiles(base), approvedFiles(head), approvedFiles(tip)];
      if (now === start || now === there) continue;
      found.push(
        `${CHANGES}/${id}: the default branch has approved it since this branch started, and this pull request changes its ` +
          'approved files (change.yaml, intents/ or contexts/). ' +
          agentNext(`merge the default branch, and leave the approved files of "${id}" as they are there`),
      );
    }
  }

  // D. The loop record of an open change only grows: the events it had stay as they were.
  for (const id of baseOpen.filter((c) => headOpen.includes(c))) {
    const path = `${CHANGES}/${id}/loop.yaml`;
    const was = loopEvents(base, path);
    // A base file that does not read is not this pull request's doing.
    if (was === null || was.length === 0) continue;
    const now = loopEvents(head, path);
    const kept = now !== null && was.every((event, i) => now[i] === event);
    if (!kept) {
      found.push(
        `${path}: an event recorded earlier was removed or changed. The loop record is written only by ` +
          '"ivk loop" and "ivk block", which append to it. ' +
          putBack(path, 'only ivk loop and ivk block write it'),
      );
    }
  }

  // D, for an archive: the loop record in the archive starts with every event the base holds for the change.
  for (const [id, folder] of archived) {
    const was = loopEvents(base, `${CHANGES}/${id}/loop.yaml`);
    if (was === null || was.length === 0) continue;
    const path = `${folder}/loop.yaml`;
    const now = loopEvents(head, path);
    if (now !== null && now.length >= was.length && was.every((event, i) => now[i] === event)) continue;
    found.push(
      `${path}: the loop record in the archive does not hold every event the base branch has for "${id}", as it was. ` +
        'The loop record is written only by "ivk loop" and "ivk block", and "ivk archive" moves it as it is. ' +
        agentNext(`take the archive back with ivk archive ${id} --undo, put ${CHANGES}/${id}/loop.yaml back as it is on the base branch, and archive again`),
    );
  }

  // U. The archive job's refusal record (refused-record-bound): no owner step writes it.
  found.push(...refusalFindings({ base, head, archived }));

  // C. The ledger, canonical intents and the archive change only through `ivk archive`.
  const added: string[] = [];
  if (after !== before) {
    if (!after.startsWith(before)) {
      found.push(
        `${LEDGER}: earlier lines were changed. The ledger is append-only and never edited by hand. ` +
          putBack(LEDGER, 'only ivk archive appends to it'),
      );
    } else {
      for (const line of after.slice(before.length).split('\n').filter((l) => l.trim())) {
        const { id, verdict } = ledgerLine(line);
        if (verdict) {
          byOwner(
            `${LEDGER}: a verdict on "${id}" was added${verdictDetail(line)}. Only the repository owner records a verdict, with "ivk verdict". ` +
              `${putBack(LEDGER, 'the owner records a verdict')} ${OWNER_LABEL}`,
          );
          continue;
        }
        added.push(id);
        if (!archived.has(id)) {
          found.push(
            `${LEDGER}: line for "${id}" was added without archiving that change in this pull request. ` +
              agentNext(`take the line out of the pull request, or archive "${id}" with ivk archive ${id}`),
          );
        }
      }
    }
  }
  for (const id of archived.keys()) {
    if (added.filter((a) => a === id).length !== 1) {
      found.push(
        `${LEDGER}: "${id}" was moved to the archive without exactly one new ledger line. ` +
          agentNext(`take the archive back with ivk archive ${id} --undo, then run ivk archive ${id} again`),
      );
    }
  }

  for (const path of changed(files(base, ARCHIVE), files(head, ARCHIVE))) {
    if (!newFolders.some((folder) => path.startsWith(`${folder}/`))) {
      found.push(
        `${path}: changed outside an archive. Archived changes are never edited by hand. ` +
          putBack(path, 'a new change corrects an archived one (ivk new <id> --corrects <change>)'),
      );
    }
  }

  for (const path of foreign) {
    found.push(
      `${path}: changed outside an archive. Canonical intents and specs, and decision records, are written only by "ivk archive". ` +
        putBack(path, 'a canonical file changes through a change and its archive'),
    );
  }

  // E. Intent Verification Kit's installed hooks are not removed, changed or turned off. Where the
  // pull request changes a hook file, the hooks of the base branch's tip count too, for that kind
  // of file only (the guard workflows, or a harness's settings): a hook file the branch left as it
  // started is no finding, however the tip has changed since.
  const workflows = [WORKFLOW, EARLIER_WORKFLOW];
  const touched = [...new Set([...hookConfigFiles(), ...treeHookFiles(base), ...treeHookFiles(head)])].filter(
    (path) => fingerprint(base, path) !== fingerprint(head, path),
  );
  const touchedKind = (file: string) => touched.some((path) => workflows.includes(path) === workflows.includes(file));
  const weakenedHooks = [
    ...weakened(readHookFiles(base, false), readHookFiles(head, false)),
    ...(tip === undefined ? [] : weakened(readHookFiles(tip, false), readHookFiles(head, false)).filter((hook) => touchedKind(hook.file))),
  ].filter((hook, i, all) => all.findIndex((h) => h.id === hook.id && h.file === hook.file) === i);
  // A harness the base branch takes from the machine has no hook in the project to weaken, but the
  // project's files still must not turn the machine's off (machine-hooks). The base's list decides.
  const fromMachine = adapters().filter((a) => machineIn(base).includes(a.name));
  const ownedBy = (file: string) => fromMachine.some((a) => a.files.includes(file) || a.owns?.(file) === true);
  for (const harness of fromMachine) {
    const [was, now] = [readHookFiles(base, false).files, readHookFiles(head, false).files];
    if (harness.turnsOff === undefined || harness.turnsOff(was) || !harness.turnsOff(now)) continue;
    const file = harness.files.find((f) => fingerprint(base, f) !== fingerprint(head, f)) ?? harness.files[0];
    found.push(
      `${file}: turns off the ${harness.name} hooks the machine provides (${MACHINE_HOOKS_KEY}). ` +
        'Agents never weaken the hooks. ' +
        putBack(file, 'the owner changes the hooks'),
    );
  }
  for (const { id, file, note } of weakenedHooks.filter((hook) => !ownedBy(hook.file))) {
    found.push(
      `${file}: the Intent Verification Kit hook "${id}" was removed, changed or turned off. ` +
        (note === undefined ? '' : `${note} `) +
        'Agents never weaken the hooks; "ivk hooks install" adds or updates them. ' +
          putBack(file, 'or run ivk hooks install to bring the hooks up to date'),
    );
  }

  // E1. The archive job (archive-after-merge) runs its workflow and script with a credential that may
  // push to the default branch: once there, neither changes in a pull request, nor goes.
  // owner-file-review: the script alone passes by an owner's approving review at the head; the label never covers either file.
  const routeNotices: string[] = [];
  for (const path of ARCHIVE_JOB_FILES) {
    const was = fingerprint(base, path);
    if (was === null || was === fingerprint(head, path)) continue;
    const how = existsSync(join(head, path)) ? 'changed' : 'removed';
    if (path !== ROUTE_FILE) {
      found.push(
        `${path}: the archive job was ${how}. It runs with a credential that may push to the default branch, so a pull request ` +
          'does not change it; the owner does, outside the guard. The route for an owner\'s review (owner_file_review) does not cover it: ' +
          `\`${path}\` is never on the route. ${putBack(path, 'the archive job is changed only by the owner')}`,
      );
      continue;
    }
    if (ownerFile?.passes === true) {
      routeNotices.push(ownerFile.notice);
      continue;
    }
    const at = ownerFile === undefined ? '' : ` at ${ownerFile.head}`;
    const why = ownerFile === undefined ? 'the guard did not judge the route' : ownerFile.why;
    found.push(
      `${path}: the archive job's script was ${how}${at}. It runs with a credential that may push to the default branch, so it passes ` +
        `only by an owner's approving review of the pull request at its head commit${at}, where owner_file_review is on; here it cannot: ${why}. ` +
        `${putBack(path, 'the archive job is changed only by the owner')} ` +
        ownerNext('where the route applies, review the pull request at its head commit and approve it; otherwise change the script outside the guard'),
    );
  }
  // E1, the review-approval job (approve-by-review): it records approvals with the same credential.
  for (const path of REVIEW_APPROVAL_FILES) {
    const was = fingerprint(base, path);
    if (was === null || was === fingerprint(head, path)) continue;
    found.push(
      `${path}: the review-approval job was ${existsSync(join(head, path)) ? 'changed' : 'removed'}. It records intent approvals ` +
        'with a credential that may push to the default branch, so a pull request does not change it; the owner does, outside the guard. ' +
        putBack(path, 'the review-approval job is changed only by the owner'),
    );
  }

  // E2. A harness is taken out of the choice (`harnesses` in config.yaml) only by the owner. No
  // choice counts as the adapters' default. Against the tip too, but only when the pull request
  // changed the choice: being behind is no finding. A choice that cannot be read drops all.
  const [baseChoice, headChoice] = [choiceIn(base), choiceIn(head)];
  const tipChoice = tip === undefined ? null : choiceIn(tip);
  const choiceChanged = JSON.stringify(headChoice) !== JSON.stringify(baseChoice);
  const dropped = [
    ...new Set(
      [...(baseChoice ?? []), ...(choiceChanged ? (tipChoice ?? []) : [])].filter((name) => headChoice === null || !headChoice.includes(name)),
    ),
  ];
  for (const name of dropped) {
    byOwner(
      `${CONFIG}: the harness "${name}" was dropped from harnesses${headChoice === null ? ' (the file does not parse)' : ''}. ` +
        'An agent of a harness that is not chosen is checked only by the pre-push hook and the CI guard, so only the owner ' +
        `takes one out of the choice, with the label "owner-step". ${putBack(CONFIG, 'the owner changes the harnesses chosen')} ${OWNER_LABEL}`,
    );
  }

  // E3. A harness is added to machine_hooks only by the owner (machine-hooks): the guard then stops
  // reporting its hook files as removed, and cannot see whether a machine has the hooks.
  const baseMachine = machineIn(base);
  for (const name of machineIn(head).filter((n) => !baseMachine.includes(n))) {
    byOwner(
      `${CONFIG}: the harness "${name}" was added to ${MACHINE_HOOKS_KEY}. The project would then take its hooks from the machine, ` +
        'which the guard cannot see, so only the owner switches it on, with the label "owner-step". ' +
        `${putBack(CONFIG, 'the owner adds a harness to machine_hooks')} ${OWNER_LABEL}`,
    );
  }

  // F. A zone path needs a covering change. The zones of the base and the head both count.
  // F, G, H, I, J, P and Q are waived by the owner's label only, so they count as owner-step findings.
  const baseZones = zonesIn(base).patterns;
  const headZones = zonesIn(head).patterns;
  const tipZones = tip === undefined ? [] : zonesIn(tip).patterns;
  const zones = [...new Set([...headZones, ...baseZones, ...tipZones])];
  // A submodule and a committed file in a package folder, which the walk of the folders skips.
  const trackedPaths =
    tracked === undefined
      ? []
      : [...new Set([...tracked.base.keys(), ...tracked.head.keys()])].filter((path) => {
          const [was, now] = [tracked.base.get(path) ?? '', tracked.head.get(path) ?? ''];
          const unseen = was.startsWith('160000') || now.startsWith('160000') || path.split('/').includes('node_modules');
          return unseen && was !== now && inZone(zones, path) !== undefined;
        });
  const zonePaths = [...new Set([...zones.flatMap((zone) => [...matchingFiles(base, zone), ...matchingFiles(head, zone)]), ...trackedPaths])]
    .filter((path) => trackedPaths.includes(path) || fingerprint(base, path) !== fingerprint(head, path))
    .sort();
  if (zonePaths.length > 0) {
    const worksOn = (id: string) => changed(files(base, `${CHANGES}/${id}`), files(head, `${CHANGES}/${id}`)).length > 0;
    const covered =
      plainOpen.some((id) => worksOn(id) && isCovering(head, id, policyFrom)) ||
      [...archived.keys()].some((id) => isCovering(base, id, policyFrom));
    if (!covered) {
      for (const path of zonePaths) {
        byOwner(
          `${path}: in the zone "${inZone(zones, path)}" (force_high in ${CONFIG}), and no change at high risk with an ` +
            'approved intent covers this pull request. Do this work in a change with "flow: 2" and "risk: high"; ' +
            "raising a change's risk to high is an edit of its change.yaml that the owner approves. " +
            `${putBack(path, 'work in a zone needs a high-risk change')} ` +
            ownerNext('open or raise a change at risk high for this work and approve its intent'),
        );
      }
    }
  }

  // P and Q. The coverage rule (intent-coverage): a covering change at any risk, judged as for the zones.
  const worksOnChange = (id: string) => changed(files(base, `${CHANGES}/${id}`), files(head, `${CHANGES}/${id}`)).length > 0;
  const coveredAtAnyRisk = () =>
    plainOpen.some((id) => worksOnChange(id) && gate(head, id, 'intent', undefined, policyFrom).open) ||
    [...archived.keys()].some((id) => gate(base, id, 'intent', undefined, policyFrom).open);
  for (const finding of coverageFindings({ base, head, tip, tracked, covered: coveredAtAnyRisk })) byOwner(finding);

  // V5. While the base branch hands a step to the approver (ai-approver), a protected path needs a change whose
  // intent a person approved; waived by the owner's label only, as F is.
  if (handedIn(policyFrom)) {
    const candidates = [...hookConfigFiles(), ...treeHookFiles(base), ...treeHookFiles(head), CONFIG, ...DEPENDENCY_FILES, ...agentInstructionFiles()];
    const paths = [...new Set([...candidates.filter((path) => fingerprint(base, path) !== fingerprint(head, path)), ...zonePaths])].sort();
    if (paths.length > 0) {
      const worked = [
        ...plainOpen.filter(worksOnChange).map((id) => ({ id, by: intentOpener(head, id, policyFrom) })),
        ...[...archived.keys()].map((id) => ({ id, by: intentOpener(base, id, policyFrom) })),
      ];
      const judgedPaths = protectedFindings({ paths, worked });
      for (const finding of judgedPaths.findings) byOwner(finding);
      queuedNotices.push(...judgedPaths.notices);
    }
  }

  // V1. The approvers' names (ai-approver) change only by the owner: an approver's review opens gates by them.
  for (const finding of approverNameFindings(base, head)) byOwner(finding);
  // R. The owners' names (owner-identities) change only by the owner: the label counts by them.
  for (const finding of ownerNameFindings(base, head)) byOwner(finding);
  // R2. The review route (approve-by-review) is turned on or off only by the owner.
  for (const finding of reviewRouteFindings(base, head)) byOwner(finding);
  // R3. The owner-file route (owner-file-review) is turned on or off only by the owner.
  for (const finding of fileRouteFindings(base, head)) byOwner(finding);

  // M. A path added under a name that differs from a protected one only in upper and lower
  // case or in Unicode form: a Mac or Windows takes the two for one, the rules do not. The
  // layout folders are named exactly, also in a project that has neither yet.
  const hookFiles = new Set(hookConfigFiles());
  const isProtected = (path: string) => path === PROJECT_FOLDER || path.startsWith(`${PROJECT_FOLDER}/`) || hookFiles.has(path) || ownedHookFile(path) || inZone(zones, path) !== undefined;
  for (const { path, of } of doubles(pathsIn(base), pathsIn(head), isProtected, [INTENTS, CONTEXTS])) {
    found.push(
      `${path}: a double of ${of}, which it differs from only in upper and lower case or in Unicode form. A Mac or ` +
        'Windows takes the two for one file, and only one of them would be judged. ' +
        agentNext(`give ${path} the name of the path it doubles, or another name`),
    );
  }

  // G. A zone is removed or narrowed only by the owner.
  for (const zone of baseZones) {
    if (!headZones.some((kept) => covers(kept, zone))) {
      byOwner(
        `${CONFIG}: the zone "${zone}" was removed or narrowed. ` +
          'Zones under force_high are shrunk only by the owner, with the label "owner-step". ' +
          `${putBack(CONFIG, 'the owner shrinks zones')} ${OWNER_LABEL}`,
      );
    }
  }

  // G2. A zone the pull request's own work emptied (zone-no-match): it matched files on the
  // base and matches none on the head. Decided by paths only; a covering change does not waive it.
  for (const zone of [...new Set([...baseZones, ...headZones])]) {
    if (matchingFiles(base, zone).length > 0 && matchingFiles(head, zone).length === 0) {
      byOwner(
        `${CONFIG}: the zone "${zone}" matched files on the base and matches none on the head: this pull request ` +
          'removed or moved every file it protects. A covering change does not waive it; only the owner\'s label "owner-step" does. ' +
          ownerNext('correct the zone in force_high so that it protects the files where they are now, or, when the zone is meant to stay as it is, add the label owner-step'),
      );
    }
  }

  // H. The risk policy is lowered only by the owner.
  // Against the tip too, but only when the pull request changed the policy: being behind is no finding.
  const headPolicy = riskPolicy(head);
  const policyChanged = JSON.stringify(headPolicy) !== JSON.stringify(riskPolicy(base));
  const weaker = [
    ...new Set([...weakerPolicy(riskPolicy(base), headPolicy), ...(tip !== undefined && policyChanged ? weakerPolicy(riskPolicy(tip), headPolicy) : [])]),
  ];
  if (weaker.length > 0) {
    byOwner(
      `${CONFIG}: the risk policy is weaker: ${weaker.join('; ')}. ` +
        'The risk policy (risk: in config.yaml) is lowered only by the owner, with the label "owner-step". ' +
        `${putBack(CONFIG, 'the owner lowers the risk policy')} ${OWNER_LABEL}`,
    );
  }

  // The defaults: a lower default risk, or a replay requirement that ends, compared with the
  // stricter of the start and the tip, and only when the pull request changed it.
  const [startDefaults, headDefaults, tipDefaults] = [defaultsOf(base), defaultsOf(head), tip === undefined ? null : defaultsOf(tip)];
  if (startDefaults !== null && headDefaults !== null) {
    const defaultsOnly = 'A lower default lets more through without a person asked, so only the owner lowers it, with the label "owner-step".';
    if (headDefaults.risk !== startDefaults.risk) {
      const stricter = [startDefaults, tipDefaults].filter((d) => d !== null).sort((a, b) => (RANK[b!.risk] ?? 1) - (RANK[a!.risk] ?? 1))[0]!;
      if ((RANK[headDefaults.risk] ?? 1) < (RANK[stricter.risk] ?? 1)) {
        byOwner(
          `${CONFIG}: a default is weaker: default_risk ${stricter.risk} -> ${headDefaults.risk}. ${defaultsOnly} ` +
            `${putBack(CONFIG, 'the owner lowers a default')} ${OWNER_LABEL}`,
        );
      }
    }
    // A higher default risk is stronger only where the rules of the new class are no looser
    // for a step than those of the old one: the policy need not rise with the class (policy-gate-gaps).
    const [was, now] = [startDefaults.risk, headDefaults.risk] as [Risk, Risk];
    if ((RANK[now] ?? 1) > (RANK[was] ?? 1) && RANK[now] !== undefined && RANK[was] !== undefined) {
      const [before, after] = [riskPolicy(base), headPolicy];
      const looser = [
        ...(INTENT_GATE_RULES.indexOf(intentGateRule(after, now)) > INTENT_GATE_RULES.indexOf(intentGateRule(before, was)) ? ['the intent approval'] : []),
        ...(ACCEPTANCE_RULES.indexOf(acceptanceRule(after, now)) < ACCEPTANCE_RULES.indexOf(acceptanceRule(before, was)) ? ['the acceptance'] : []),
      ];
      if (looser.length > 0) {
        byOwner(
          `${CONFIG}: a default is weaker: default_risk ${was} -> ${now} hands ${looser.join(' and ')} to the risk policy, ` +
            `as its rules at ${now} are looser than at ${was}. ${defaultsOnly} ` +
            `${putBack(CONFIG, 'the owner raises a default to a looser class')} ${OWNER_LABEL}`,
        );
      }
    }
    if (headDefaults.replays !== startDefaults.replays && !headDefaults.replays && (startDefaults.replays || tipDefaults?.replays === true)) {
      byOwner(
        `${CONFIG}: a default is weaker: the replay requirement ends (verify.replay_required with verify.test_paths). ${defaultsOnly} ` +
          `${putBack(CONFIG, 'the owner ends a requirement')} ${OWNER_LABEL}`,
      );
    }
  }

  // I. A command that runs at an owner step, and the files it names, change only by the owner.
  const baseEvents = ownerEventCommands(base);
  const tipEvents = tip === undefined ? null : ownerEventCommands(tip);
  const headEvents = ownerEventCommands(head);
  const ownerOnly =
    'A command under an owner event (on.approved, on.accepted) runs with the owner\'s permissions when the owner ' +
    'runs that step, so only the owner adds or changes it, or a file it names, with the label "owner-step".';
  if (headEvents.error !== undefined && fingerprint(base, CONFIG) !== fingerprint(head, CONFIG)) {
    byOwner(
      `${CONFIG}: its on: map cannot be read (${headEvents.error}), so the commands under owner events cannot be checked. ` +
        `${ownerOnly} ${putBack(CONFIG, 'or make on: a map of events to commands')} ${OWNER_LABEL}`,
    );
  }
  const named = new Map<string, string>();
  for (const event of OWNER_EVENTS) {
    const before = baseEvents.commands.get(event) ?? [];
    const after = headEvents.commands.get(event) ?? [];
    for (const command of after.filter((c) => !before.includes(c))) {
      byOwner(
        `${CONFIG}: the command "${command}" under on.${event} is new or changed. ${ownerOnly} ` +
          `${putBack(CONFIG, 'an owner-event command is the owner\'s')} ${OWNER_LABEL}`,
      );
    }
    for (const command of [...before, ...after, ...(tipEvents?.commands.get(event) ?? [])]) {
      for (const path of namedFiles(command, [base, head])) {
        if (!named.has(path)) named.set(path, `"${command}" under on.${event}`);
      }
    }
  }
  for (const [path, by] of [...named].sort(([a], [b]) => a.localeCompare(b))) {
    if (fingerprint(base, path) === fingerprint(head, path)) continue;
    byOwner(
      `${path}: named by ${by}, and added, changed or removed. ${ownerOnly} ` +
        `${putBack(path, 'a file an owner-event command runs is the owner\'s')} ${OWNER_LABEL}`,
    );
  }

  // J. The route owner steps publish by, and the files its command names, change only by the owner.
  const basePublish = publishSettings(base);
  const headPublish = publishSettings(head);
  const publishOnly =
    'A publish command runs with the owner\'s permissions when the owner records a decision, so only the owner ' +
    'changes the publish route, or a file its command names, with the label "owner-step".';
  if (headPublish.error !== undefined) {
    if (basePublish.set.size > 0) {
      byOwner(
        `${CONFIG}: the publish route cannot be read (${headPublish.error}). ` +
          `${publishOnly} ${putBack(CONFIG, 'or make it valid YAML with the same publish: map')} ${OWNER_LABEL}`,
      );
    }
  } else {
    const settings = changedSettings(basePublish, headPublish);
    if (settings.length > 0) {
      byOwner(
        `${CONFIG}: how owner steps are published changed: ${settings.join('; ')}. ` +
          `${publishOnly} ${putBack(CONFIG, 'the publish route is the owner\'s')} ${OWNER_LABEL}`,
      );
    }
  }
  const publishFiles = new Map<string, string>();
  for (const { command } of [basePublish, headPublish, ...(tip === undefined ? [] : [publishSettings(tip)])]) {
    if (command === null) continue;
    for (const path of namedFiles(command, [base, head])) if (!publishFiles.has(path)) publishFiles.set(path, command);
  }
  for (const [path, command] of [...publishFiles].sort(([a], [b]) => a.localeCompare(b))) {
    if (fingerprint(base, path) === fingerprint(head, path)) continue;
    byOwner(
      `${path}: named by publish.command "${command}", and added, changed or removed. ${publishOnly} ` +
        `${putBack(path, 'a file the publish command runs is the owner\'s')} ${OWNER_LABEL}`,
    );
  }

  // O. The project README (project-readme) is written by ivk only. It may stay as it is on the base, stale or
  // not, or be what this tool, the base branch's, writes from the head's canonical files. The pull
  // request's own code is never run, so a change to the README's format leaves it alone (see `archive`).
  {
    const read = (root: string) => {
      try {
        return readFileSync(join(root, ...README_PATH.split('/')), 'utf8');
      } catch {
        return null;
      }
    };
    const now = read(head);
    // A canonical file already found changed outside an archive: what the README should be is not known.
    // Only a finding the label does not waive counts (readme-hardening): one it waives, such as a
    // force_high zone finding on a canonical path, would otherwise turn this finding off with it.
    const canonicalFound = found.some((f) => !owner.has(f) && /^ivk\/(intents|contexts|rules|decisions)\//.test(f));
    if (now !== read(base) && !canonicalFound) {
      let written: string | null = null;
      try {
        written = renderReadme(head);
      } catch {
        // Canonical files that cannot be read: what the README should be is not known.
      }
      if (now !== written) {
        found.push(
          `${README_PATH}: not what the base branch's ivk writes from this pull request's canonical files. ${BY_HAND} ` +
            agentNext(`put ${README_PATH} back as it is on the base branch, or run ivk archive <change> again after merging it`),
        );
      }
    }
  }

  // T. The request of each change the pull request adds, changes, queues or archives (risk-policy-origin), where the
  // base branch's policy requires one: GitHub decides whether it counts, and the label owner-step covers none of it.
  if (policyFrom.some((root) => setsRequest(riskPolicy(root)))) {
    const yamlRequest = (path: string): number | null => {
      try {
        return requestOf((parse(read(head, path) || '{}') as Record<string, unknown> | null)?.request);
      } catch {
        return null;
      }
    };
    const changes: JudgedChange[] = [];
    // Every judged folder, a linked one too: its request is judged as before (linked-change-folders,
    // "Findings behind a link stay"), even though such a folder is no change and covers nothing.
    for (const id of headOpen) {
      const dir = `${CHANGES}/${id}`;
      if (changed(files(base, dir), files(head, dir)).length === 0) continue;
      const g = gate(head, id, 'intent', base, policyFrom);
      changes.push({ id, path: `${dir}/change.yaml`, gated: requestOf(g.policy?.request), named: yamlRequest(`${dir}/change.yaml`) });
    }
    for (const [id, folder] of archived) {
      const value = policyValue(head, folder.slice(CHANGES.length + 1));
      const intent = Array.isArray(value) ? (value as Array<Record<string, unknown> | null>).find((r) => r?.step === 'intent') : undefined;
      changes.push({ id, path: `${folder}/change.yaml`, gated: requestOf(intent?.request), named: yamlRequest(`${folder}/change.yaml`), archivedAs: folder });
    }
    const requests = requestFindings({ base, head, tip, required: true, changes, ask: askRequest });
    found.push(...requests.findings);
    queuedNotices.push(...requests.notices);
  }

  const ownerStep = found.filter((f) => owner.has(f));
  return allowOwnerStep
    ? { violations: found.filter((f) => !owner.has(f)), notices: [...ownerStep, ...routeNotices, ...queuedNotices], ownerStep, closedGates }
    : { violations: found, notices: [...routeNotices, ...queuedNotices], ownerStep, closedGates };
}

/** The capabilities the `place:` of an archived change names (contexts), read without trusting the file. */
function placedIn(head: string, folder: string): string[] {
  try {
    const data = parse(readFileSync(join(head, folder, 'change.yaml'), 'utf8')) as { place?: unknown } | null;
    const place = data?.place;
    return place !== null && typeof place === 'object' && !Array.isArray(place) ? Object.keys(place) : [];
  } catch {
    return [];
  }
}

/** The capabilities the risk statements of an archived change name, read without trusting the file. */
function statedIn(head: string, folder: string): string[] {
  try {
    const data = parse(readFileSync(join(head, folder, 'change.yaml'), 'utf8')) as { risk_statements?: unknown } | null;
    return readRiskStatements(data?.risk_statements).map((s) => s.capability);
  } catch {
    return [];
  }
}
