import { placeOf } from '../change/load.js';
import { createHash } from 'node:crypto';
import { addedPath, changeDecisions, checkedDecisions, decisionRefusals, decisionsHash } from '../decision/change.js';
import { existsSync, mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { afterAcceptance, type AfterAcceptance, withAfterAcceptance } from '../change/accepted.js';
import { effectiveRisk, type MergedCapability, mergedCapabilities, touchedCapabilities } from '../change/capabilities.js';
import type { ApproverRecord } from '../change/approver.js';
import { acceptanceAsked, acceptingDecision, approverGateRecords, flowGates, latestRun, policyRecords, reviewBlocker, waitsForAcceptance } from '../change/gates.js';
import { changeHashes, type Hashes } from '../change/hashes.js';
import { canonicalDir, capabilitiesUnder, type Change, readBytesIfExists, readIfExists, reservedNameMessage } from '../change/load.js';
import { archivedRisk, storedRisk } from '../change/merged.js';
import type { PolicyRecord } from '../change/policy.js';
import type { Risk } from '../intent/types.js';
import { type AcceptingAnswer, type ArchiveEvent3, appendLine, type CarriedFrom, findEntry, type PublishedContent, readLedgerFile } from '../ledger.js';
import { readEvents } from '../loop/record.js';
import { higherRisk, testRunners, verifyTimeoutMs } from '../project.js';
import { readRuns, recordPublished, type VerifyRun } from '../verify/record.js';
import { removedItems } from '../verify/evidence.js';
import { checkedState } from '../verify/state.js';
import { countChanged, failureLine } from '../verify/report.js';
import type { Runner } from '../verify/run.js';
import { coverageRefusals } from '../change/coverage.js';
import { itemRefusals } from '../items/change.js';
import { changeCommands, verifyChange } from '../verify/verify.js';
import { NOT_ANSWERED, reportAnswerer } from '../verify/results.js';
import { placeWith } from '../verify/selection.js';
import { writeQueueRecord } from './queue.js';
import { missingAdvice, missingLine, noReproduction, redStatus, REPRODUCTION_ADVICE } from '../verify/red.js';
import { replayOwed } from '../verify/replay-owed.js';
import { archiveTarget, blockedTargets, destinationRefusals, isPerformer } from './preflight.js';
import { ledgerFile } from './publish.js';
import { readBefore, writeBefore } from './undo.js';
import { riskStatementIssues } from '../change/risk-statements.js';
import { contextOf, placeLabel, placesOf } from '../context/layout.js';
import { applyPlan, placeRefusals, publishPlan, type PublishPlan } from './plan.js';

export interface VerifiedArchive {
  refusals: string[];
  event?: ArchiveEvent3;
  capabilities: string[];
  /** The run the change was published on, or the failed run `archive` recorded. */
  run?: VerifyRun;
  /** True when `archive` ran no check and published on an earlier passing run. */
  reused?: boolean;
  /** For a change published with an acceptance: whether files changed after it. */
  acceptance?: AfterAcceptance;
  /** `--queue`: the queue record was written. */
  queued?: boolean;
  /** The owner's acceptance is all that is missing, and the owner could record it now. */
  waiting?: boolean;
}

const PERFORMED_STEPS = ['intent', 'spec', 'implement'];

/** How `archive` runs: queued for the job (`--queue`), or answered from test reports without running a command (`--results --no-run`). */
export interface ArchiveMode {
  queue?: boolean;
  /** The commit `--queue` runs at: written to the queue record. */
  queuedOn?: string;
  /** Test reports that answer the test selections (`--results`). */
  results?: string;
  /** Run no command: a check the reports do not answer is a refusal. */
  noRun?: boolean;
}

/** The checks of a change that are no test selection of the project's test runners. */
function unselected(change: Change): string[] {
  const runners = testRunners(change.root);
  return changeCommands(change).filter((command) => placeWith(command, runners).placement.kind !== 'selection');
}

/** What `archive --queue` refuses beyond `archive`: a check the archive job could not answer. */
function unselectedRefusals(change: Change): string[] {
  return unselected(change).map((command) => `${command}: is no test selection; the archive job answers only test selections, from the test reports, and runs no command`);
}

/** The `accept:` refusal of a change when its reason is one that may only wait for the owner, without asking the runs. */
function waitingReason(change: Change, checked: Checked): string | null {
  if (checked.risk === null) return null;
  const gate = flowGates(change, checked.hashes, readRuns(change.dir), checked.risk).accept;
  if (gate.open) return null;
  const candidate = gate.reason === 'no acceptance' || gate.reason === 'stale' || gate.reason.startsWith('stale: ') || gate.reason === 'answered fix';
  return candidate ? `accept: ${gate.reason}` : null;
}

/** The `accept:` refusal of a change when it only waits for the owner's acceptance (`waitsForAcceptance`). */
function waitingRefusal(change: Change, checked: Checked): string | null {
  if (checked.risk === null) return null;
  const runs = readRuns(change.dir);
  const gate = flowGates(change, checked.hashes, runs, checked.risk).accept;
  if (gate.open) return null;
  return waitsForAcceptance(change, checked.hashes, runs, gate.reason) ? `accept: ${gate.reason}` : null;
}

/** Whether the only refusal is a missing acceptance the owner could record now: the archive job leaves such a change queued. */
function onlyWaiting(change: Change, checked: Checked, refusals: string[]): boolean {
  return refusals.length === 1 && refusals[0] === waitingRefusal(change, checked);
}

interface Checked {
  refusals: string[];
  merged: MergedCapability[];
  /** Capabilities whose intent the change supplies: only those get a new `intent.md`. */
  intents: Set<string>;
  /** The risk each capability is stored with, for those whose stored risk can be read. */
  stored: Map<string, Risk>;
  /** The risk `archive` writes for each of them: a risk statement's, otherwise the stored risk. */
  archived: Map<string, Risk>;
  /** The effective risk; `null` when a stored risk cannot be read and the known risk is below `high`. */
  risk: Risk | null;
  performers: Record<string, string>;
  hashes: Hashes;
  /** Everything archive publishes from, in one value: compared before and after the checks run. */
  fingerprint: string;
  /** What archive writes and removes (`plan.ts`); null while a refusal stands. */
  plan: PublishPlan | null;
  /** The refusals that are gates (`intent`, `accept`): the guard asks them on its own (guard-line-facts). */
  gates: string[];
  /** The refusals only the agent's machine can judge: its archive folder, the date, a replay of its working tree. */
  machine: string[];
}

/**
 * Every refusal that can be found without running a check. Reads only. A capability
 * whose `capability.yaml` (or folder) cannot be read is never read through.
 */
function check(change: Change, now: Date): Checked {
  const { root, id } = change;
  const refusals: string[] = [];
  const gateRefusals: string[] = [];
  const machine: string[] = [];
  const capabilities = touchedCapabilities(change);
  if (capabilities.length === 0 && (change.riskStatements ?? []).length === 0) refusals.push('the change touches no capability');
  for (const issue of riskStatementIssues(root, change.riskStatementsValue)) {
    if (issue.level === 'error' || issue.code === 'risk-statement-unknown') refusals.push(`${issue.code}: ${issue.message}`);
  }

  for (const capability of capabilities) {
    const reserved = reservedNameMessage(capability);
    if (reserved) refusals.push(`${capability}: ${reserved}`);
  }

  const merged = mergedCapabilities(change);
  for (const m of merged) {
    for (const issue of [...m.intent.issues, ...m.spec.issues]) {
      if (issue.level === 'error') refusals.push(`${m.capability}: ${issue.code}: ${issue.message}`);
    }
    if (m.intent.source !== 'none' && m.spec.source === 'none') {
      refusals.push(`${m.capability} has an intent but no spec: write ivk/changes/${id}/specs/${m.capability}/spec.md`);
    }
  }

  refusals.push(...coverageRefusals(change, merged));

  // Red before green, for a bound change: before any check runs.
  const red = redStatus(change, merged);
  if (red.bound && red.missing.length > 0) {
    refusals.push(...red.missing.map(missingLine), `${red.missing.length} new item(s) not seen red: ${missingAdvice(id)}`);
  }
  if (red.reproduction === 'missing') refusals.push(`${noReproduction(change.corrects)}: ${REPRODUCTION_ADVICE}`);

  // 1. Publish targets. 1a. The effective risk, without reading a blocked path.
  const intents = new Set(capabilitiesUnder(join(change.dir, 'intents')));
  refusals.push(...placeRefusals(change, intents));
  for (const m of merged) {
    const places = placesOf(root, m.capability);
    if (places.length > 1) {
      refusals.push(`${m.capability} lives in two places: ${places.map((p) => `${placeLabel(p)}/${m.capability}`).join(' and ')}`);
    }
  }
  const stored = new Map<string, Risk>();
  const archived = new Map<string, Risk>();
  const riskUnreadable: string[] = [];
  let known: Risk = change.risk;
  for (const m of merged) {
    const names = [...(intents.has(m.capability) ? ['intent.md'] : []), 'spec.md', 'capability.yaml'];
    const target = Object.hasOwn(placeOf(change), m.capability) ? placeOf(change)[m.capability] : contextOf(root, m.capability);
    const blocked = blockedTargets(root, m.capability, names, target);
    for (const { refusal } of blocked) refusals.push(refusal);
    if (blocked.some(({ name, unreadable }) => unreadable && (name === undefined || name === 'capability.yaml'))) {
      riskUnreadable.push(m.capability);
      continue;
    }
    const risk = storedRisk(change, m.capability, m.exists);
    stored.set(m.capability, risk);
    archived.set(m.capability, archivedRisk(change, m.capability, m.exists));
    known = higherRisk(known, risk);
  }
  // Risk only rises: a known `high` holds whatever a blocked file says.
  const risk = riskUnreadable.length === 0 ? effectiveRisk(change) : known === 'high' ? 'high' : null;

  // 2. The destination.
  const destination = destinationRefusals(root, id, now);
  refusals.push(...destination);
  machine.push(...destination);

  // 3. The gates, at the risk from 1a.
  const hashes = changeHashes(change);
  const gates = flowGates(change, hashes, readRuns(change.dir), risk ?? known);
  if (!gates.intent.open) gateRefusals.push(`intent: ${gates.intent.reason}`);
  if (risk === null) {
    for (const capability of riskUnreadable) {
      gateRefusals.push(`accept not checked: the risk stored for ${capability} cannot be read`);
    }
  } else if (!gates.accept.open) {
    gateRefusals.push(`accept: ${gates.accept.reason}`);
  }
  refusals.push(...gateRefusals);

  // A replay of these files, when the project asks for one.
  const owed = replayOwed(change, hashes);
  if (owed !== null) {
    const refusal = `${owed}: run "ivk verify ${id} --replay" (verify.replay_required in ivk/config.yaml)`;
    refusals.push(refusal);
    machine.push(refusal);
  }

  // 4. Performers.
  if (!isPerformer(change.implementer)) {
    refusals.push('implementer in change.yaml must be "human" or "agent:<name>"');
  }
  const performers: Record<string, string> = {};
  for (const step of PERFORMED_STEPS) {
    const who = change.performers[step];
    if (who === undefined) continue;
    if (isPerformer(who)) performers[step] = who;
    else refusals.push(`the ${step} performer must be "human" or "agent:<name>", not a person's name`);
  }

  // 5. What the change corrects.
  const ledger = readLedgerFile(ledgerFile(root));
  for (const corrected of change.corrects) {
    if (!findEntry(ledger, corrected)) refusals.push(`corrects: "${corrected}" is not an archived change`);
  }

  const changeYaml = readBytesIfExists(join(change.dir, 'change.yaml'))?.toString('base64') ?? null;
  // 6. Decisions (`decision-records`): written as the design says, a reversal named in change.yaml.
  refusals.push(...decisionRefusals(change));
  // 7. Items (`item-states`): a superseded or removed outcome or constraint is named in change.yaml.
  refusals.push(...itemRefusals(change, merged));
  for (const d of changeDecisions(change).decisions) {
    if (existsSync(join(root, addedPath(d)))) refusals.push(`${addedPath(d)} exists already: decision "${d.name}" would replace a published record`);
  }

  const plan =
    refusals.length > 0 ? null : publishPlan(change, merged, intents, (capability) => archived.get(capability), now.toISOString().slice(0, 10));
  const fingerprint = createHash('sha256')
    .update(
      JSON.stringify([
        changeYaml,
        hashes,
        risk,
        [...stored],
        [...archived],
        merged.map((m) => [m.intent.text, m.spec.text]),
        plan === null ? null : [plan.writes.map((w) => [w.path, w.bytes.toString('base64')]), plan.removes],
      ]),
    )
    .digest('hex');
  return { refusals, merged, intents, stored, archived, risk, performers, hashes, fingerprint, plan, gates: gateRefusals, machine };
}

/**
 * Archive a `flow: 2` change. Every refusal that needs no check is collected first;
 * any refusal and nothing is run or written. Then the checks run once more
 * (`verifyChange`, recorded in `verify.yaml`); a failing run refuses, leaving only
 * that run and the rewritten `fidelity.md`. Before publishing, the read-only checks
 * are made again and must find exactly what they found before the checks ran, so
 * what is published is what was approved, verified and reviewed. Then the merged
 * `intent.md` and `spec.md` and `capability.yaml` of each capability, the change
 * folder into the archive, and the ledger line last.
 */
export function archiveVerified(change: Change, now: Date, runner: Runner, fresh = false, mode: ArchiveMode = {}): VerifiedArchive {
  const before = check(change, now);
  const capabilities = before.merged.map((m) => m.capability);
  // --queue: a missing acceptance may be all that is left; whether it only waits is asked after the run.
  const deferred = mode.queue ? waitingReason(change, before) : null;
  const refusals = before.refusals.filter((r) => r !== deferred);
  if (mode.queue) refusals.push(...unselectedRefusals(change));
  if (refusals.length > 0) return { refusals, capabilities, ...(onlyWaiting(change, before, refusals) ? { waiting: true } : {}) };

  const reusable = fresh ? undefined : reusableRun(change, before.hashes);
  let run: VerifyRun;
  if (reusable) {
    run = reusable;
  } else {
    // Answered from the reports only (the archive job): a check they cannot answer is a refusal, never a command started.
    // Without --no-run, as verify --results: selections from the reports, every other command run.
    const timeoutMs = verifyTimeoutMs(change.root);
    const answer =
      mode.results === undefined
        ? undefined
        : reportAnswerer(change.root, mode.results, testRunners(change.root), mode.noRun ? undefined : (command) => runner(command, change.root, timeoutMs));
    if (mode.noRun) {
      const unanswered = unselected(change);
      if (unanswered.length > 0) return { refusals: unanswered.map((command) => `${NOT_ANSWERED}: ${command}`), capabilities };
    }
    const v = verifyChange(change, 'archive', now, runner, answer);
    if (v.refusal !== undefined) return { refusals: [v.refusal], capabilities };
    if (v.run === null) {
      const problems = v.issues
        .filter(({ issue }) => issue.level === 'error')
        .map(({ file, issue }) => `${issue.line === undefined ? file : `${file}:${issue.line}`} ${issue.code} ${issue.message}`);
      return { refusals: [...problems, 'validation failed; no check was run'], capabilities };
    }
    run = v.run;
    if (!v.ok) {
      return {
        refusals: [
          ...v.failures.map(failureLine),
          ...(run.checks === 0 ? ['no check ran; at least one check must run'] : []),
        ],
        capabilities,
        run,
      };
    }
  }

  const after = check(change, now);
  const waits = mode.queue ? waitingRefusal(change, after) : null;
  const candidate = mode.queue ? waitingReason(change, after) : null;
  // A reason that could wait but cannot now (a fix answer without a newer run) says why.
  const blocker = reviewBlocker(change, after.hashes, readRuns(change.dir))?.reason;
  const left = after.refusals.filter((r) => r !== waits).map((r) => (r === candidate && blocker !== undefined ? `${r} (${blocker})` : r));
  if (left.length > 0) return { refusals: left, capabilities, run };
  if (
    after.fingerprint !== before.fingerprint ||
    run.intent !== before.hashes.intent ||
    run.spec !== before.hashes.spec ||
    after.risk === null
  ) {
    return {
      refusals: [`the change or its canonical files changed while the checks ran; run "ivk archive ${change.id}" again`],
      capabilities,
      run,
    };
  }

  if (mode.queue) {
    writeQueueRecord(change.dir, { run: run.n, intent: before.hashes.intent, spec: before.hashes.spec, queued_on: mode.queuedOn ?? '' });
    return { refusals: [], capabilities, run, reused: reusable !== undefined, queued: true, ...(waits !== null ? { waiting: true } : {}) };
  }

  const { event, accepted } = lineFacts(change, after, run, now);

  // What is replaced, kept for `archive --undo`; read before anything is written.
  const plan = after.plan!;
  const replaced = readBefore(change, after.merged.map((m) => m.capability), plan);
  applyPlan(change.root, plan);
  event.content = publishedContent(change.root, after.merged.map((m) => m.capability));
  recordPublished(change.dir, run.n);
  if (accepted) {
    const report = join(change.dir, 'fidelity.md');
    writeFileSync(report, withAfterAcceptance(readIfExists(report) ?? `# Fidelity: ${change.id}\n`, accepted));
  }
  const target = archiveTarget(change.root, change.id, now);
  mkdirSync(dirname(target), { recursive: true });
  renameSync(change.dir, target);
  writeBefore(target, replaced);
  appendLine(ledgerFile(change.root), event);
  return { refusals: [], event, capabilities, run, reused: reusable !== undefined, ...(accepted ? { acceptance: accepted } : {}) };
}

/**
 * The facts of an archive's ledger line, but its content hashes, which are worked out once
 * the canonical files are written: from the change as `archive` finds it before it
 * publishes, and the run it publishes on. The guard works them out again with this function
 * (rule N). Read before the folder moves.
 */
function lineFacts(change: Change, after: Checked, run: VerifyRun, now: Date): { event: ArchiveEvent3; accepted?: AfterAcceptance } {
  const runs = readRuns(change.dir);
  const red = redStatus(change, after.merged);
  // Only counted: a block or a spent budget is no gate.
  const loop = readEvents(change.dir);
  const counts = countChanged(after.merged);
  // An acceptance is on the ledger line (key `review`) only when a person's decision opened the gate.
  const decision = acceptingDecision(change, after.hashes);
  // The published state, compared before anything is written: whether files changed after the acceptance.
  // Only where the risk policy may ask for one: an acceptance left from an earlier policy does not count.
  const asked = acceptanceAsked(change, after.risk ?? undefined);
  const accepted = asked && decision ? afterAcceptance(change, decision) : undefined;
  const event: ArchiveEvent3 = {
    v: 3,
    type: 'archive',
    id: change.id,
    date: now.toISOString().slice(0, 10),
    risk: after.risk!,
    implementer: change.implementer,
    performers: after.performers,
    ...counts,
    verify_runs: runs.length,
    failed_runs: runs.filter((r) => !r.ok).length,
    rounds: loop.filter((e) => e.type === 'round').length,
    approvals: change.approvals.length,
    blocks: loop.filter((e) => e.type === 'block').length,
    spec_versions: new Set(runs.map((r) => r.spec)).size,
    run: run.n,
    run_by: run.by,
    review:
      asked && decision && accepted
        ? {
            decision: decision.decision as AcceptingAnswer,
            revisions: change.decisions.length,
            changed_after: accepted.state === 'changed' ? true : accepted.state === 'same' ? false : null,
            changed_files: accepted.changed,
          }
        : null,
    corrects: change.corrects,
    removed: removedItems(after.merged).length,
    no_progress_stops: loop.filter((e) => e.type === 'stop' && e.reason === 'no-progress').length,
    red: red.seen,
    red_to_baseline: red.turnedBaseline,
    ...carriedFacts(change),
    // Configurable gates: only when the risk policy opened a gate instead of a person.
    ...policyFacts(change, after.risk ?? undefined),
    // ai-approver: only when an approver's recorded review opened a gate instead of a person.
    ...approverFacts(change, after.risk ?? undefined),
    // Contexts (`contexts`): only when the archive writes a context file or moves a capability.
    ...(after.plan !== null && Object.keys(after.plan.contexts).length > 0 ? { contexts: after.plan.contexts } : {}),
    ...(after.plan !== null && Object.keys(after.plan.moves).length > 0 ? { moves: after.plan.moves } : {}),
    // Decisions (`decision-records`): only when the archive writes or marks a record.
    ...(after.plan !== null && Object.keys(after.plan.decisions).length > 0 ? { decisions: after.plan.decisions } : {}),
  };
  return { event, ...(accepted ? { accepted } : {}) };
}

/** The `policy` fact of a ledger line: the gates the risk policy opened; absent when it opened none. */
function policyFacts(change: Change, risk?: Risk): { policy?: PolicyRecord[] } {
  const records = policyRecords(change, risk);
  return records.length === 0 ? {} : { policy: records };
}

/** The `approver` fact of a ledger line: the gates an approver's recorded review opened; absent when it opened none. */
function approverFacts(change: Change, risk?: Risk): { approver?: ApproverRecord[] } {
  const records = approverGateRecords(change, risk).filter((r) => r.answer === 'approved');
  return records.length === 0 ? {} : { approver: records };
}

/** The `carried` fact of a ledger line: each archive, capability and item an edit was carried from, once; absent when none was. */
function carriedFacts(change: Change): { carried?: CarriedFrom[] } {
  const gate = flowGates(change, changeHashes(change), []).intent;
  if (!gate.open || gate.carried === undefined) return {};
  const seen = new Map<string, CarriedFrom>();
  for (const { from, capability, item } of gate.carried) seen.set(JSON.stringify([from, capability, item]), { from, capability, item });
  return { carried: [...seen.values()] };
}

/**
 * The facts of the ledger line `archive` writes for a change, worked out again from its
 * archived folder, put back as an open change of a project that holds the canonical files as
 * they were before it (the guard's bench): `date` is the archive folder's, and `run` the run
 * its `verify.yaml` says it was published on. Without content hashes; null for a fact that
 * cannot be told, with the reason.
 */
export function factsOnBench(change: Change, date: string, published: number | null): { facts: ArchiveEvent3 } | { reason: string } {
  const after = check(change, new Date(`${date}T12:00:00.000Z`));
  if (after.risk === null) return { reason: 'the risk of a capability it touches cannot be read' };
  // A refusal of archive stops the facts: none is compared (guard-line-facts). Those only the agent's
  // machine judges are left out, as for rule K: the plan is then worked out without them.
  const refusals = after.refusals.filter((r) => !after.machine.includes(r));
  if (refusals.length > 0) return { reason: `ivk archive would refuse it: ${refusals.join('; ')}` };
  const plan = after.plan ?? publishPlan(change, after.merged, after.intents, (capability) => after.archived.get(capability), date);
  const run = readRuns(change.dir).find((r) => r.n === published);
  if (run === undefined) return { reason: 'its verify.yaml names no run it was published on' };
  return { facts: lineFacts(change, { ...after, plan }, run, new Date(`${date}T12:00:00.000Z`)).event };
}

/**
 * What `archive` (or `archive --queue`) would refuse of a change on the bench, for the guard's
 * rule K: every refusal but the gates, which the guard asks on its own, and those only the
 * agent's machine can judge. No check is run (guard-line-facts).
 */
export function benchRefusals(change: Change, date: string, queued = false): string[] {
  const checked = check(change, new Date(`${date}T12:00:00.000Z`));
  const left = new Set([...checked.gates, ...checked.machine]);
  return [...checked.refusals.filter((r) => !left.has(r)), ...(queued ? unselectedRefusals(change) : [])];
}

/** The content hashes of each capability's canonical files as they stand now. */
export function publishedContent(root: string, capabilities: string[]): Record<string, PublishedContent> {
  const hash = (bytes: Buffer | null) => (bytes === null ? null : createHash('sha256').update(bytes).digest('hex'));
  const content: Record<string, PublishedContent> = {};
  for (const capability of capabilities) {
    const dir = canonicalDir(root, capability);
    const context = contextOf(root, capability);
    content[capability] = {
      intent: hash(readBytesIfExists(join(dir, 'intent.md'))),
      spec: hash(readBytesIfExists(join(dir, 'spec.md'))) ?? '',
      ...(context === null ? {} : { context }),
    };
  }
  return content;
}

/**
 * The run `archive` may publish on without running a check: the latest run, when it
 * passed with at least one check, on the intent and spec as they are now, and the
 * checked state it recorded is the checked state now. A run that recorded no state
 * (made before runs recorded one, or of files that changed under it) is never reused.
 */
function reusableRun(change: Change, hashes: Hashes): VerifyRun | undefined {
  const run = latestRun(readRuns(change.dir));
  if (!run || !run.ok || run.checks === 0 || run.state === undefined) return undefined;
  if (run.intent !== hashes.intent || run.spec !== hashes.spec) return undefined;
  // A run made before a decision in scope was added or changed did not run its checks (decision-records).
  if (run.decisions !== decisionsHash(checkedDecisions(change))) return undefined;
  return checkedState(change.root, change.id) === run.state ? run : undefined;
}
