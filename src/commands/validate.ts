import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { contextReports, hasContextLanguage } from '../context/checks.js';
import { decisionReports } from '../decision/validate.js';
import { canonicalIds, mergedIds, withIds } from '../items/change.js';
import { contextNames, placeDir } from '../context/layout.js';
import { governedDifferIssues, inheritedDifferIssues, notARuleSet, placeRuleSetIssues, reservedRuleIssue, ruleSetIntentIssues, ruleSetSpecIssues } from '../rules/issues.js';
import { capabilityRules, changeRuleSets, contextAfter, possibleRuleSets, projectRuleSets, rulesFor } from '../rules/scope.js';
import { isRuleSetName, ruleSetDir, ruleSetOfPath } from '../rules/sets.js';
import { effectiveRisk, emptyReason, isEmptyChange, type MergedCapability, mergedCapabilities } from '../change/capabilities.js';
import { baselineIssues, canonicalSpecOf, deltaBaselineIssues, plainIssue } from '../change/classes.js';
import { withMovedItems } from '../change/moved-items.js';
import { type Change, EarlierChangeError, linkedChangeFolders, loadChange, RED_REQUIRED, readIfExists, reservedSegment } from '../change/load.js';
import { storedRisk } from '../change/merged.js';
import { otherHolders, requestOf, requestProblem } from '../change/request.js';
import { intentApproved } from '../change/gates.js';
import { checkConfig } from '../config.js';
import { INTENT_WORD_LIMIT, intentSchema, isOldFormat, parseIntentFile, validateIntentFile } from '../intent/intent-file.js';
import { parseSectionDelta } from '../intent/section-delta.js';
import { parseSections } from '../intent/sections.js';
import { deltaSecurityListIssues, SECURITY_LISTS } from '../intent/security-lists.js';
import { emptyDeltaItemIssues } from '../intent/empty-items.js';
import { deltaItems, intentItems, itemFindings, zoneFindings } from '../intent/draft-findings.js';
import { changedItems } from '../change/coverage.js';
import { parseSpec, validateSpec } from '../intent/spec-file.js';
import { inZone, matchingFiles, zonesIn } from '../guard/zones.js';
import { intentRuleIn } from '../intent-rule.js';
import { guidanceIssues } from '../guidance.js';
import { adapters, machineNames, resolvedNames } from '../hooks/harness.js';
import { localOnly, MACHINE_NO_PACKAGE } from './hooks.js';
import { hookStates } from '../hooks/installed.js';
import type { Issue, Risk } from '../intent/types.js';
import { DEFAULT_POLICY, policyIssues, type RiskPolicy, riskPolicy, sectionKey } from '../risk-policy.js';
import {
  asRisk,
  CONFIG_KEYS,
  CONFIG_PATH,
  type CommandResult,
  defaultRisk as projectDefaultRisk,
  readConfig,
  readYaml,
  requireProjectRoot,
  usageGuard,
  UsageError,
} from '../project.js';
import { agentNext, fileHint, ownerNext } from '../hints.js';
import { hintIssue } from '../issue-hints.js';
import { addedWords } from '../summary.js';
import { approverRecordsProblem } from '../change/approver.js';
import { policyRecordsProblem } from '../change/policy.js';
import { riskStatementIssues } from '../change/risk-statements.js';
import { README_PATH, readmeState } from '../readme/render.js';
import { approversIn, ownersAmongApprovers } from '../approvers.js';
import { ownersIn, ownersWithoutValue } from '../owners.js';

const INTENT_FILE = 'intent.md';
const DELTA_FILE = 'delta.md';
const SPEC_FILE = 'spec.md';
const CHANGE_FILE = 'change.yaml';
const MERGED = ' (in the merged intent)';
const MERGED_SPEC = ' (in the merged spec)';
const OLD_FORMAT_MESSAGE =
  'This intent is in the old format; the next change to it must supply a complete intent.md and spec.md.';

export interface ValidateOptions {
  cwd: string;
  path?: string;
  risk?: Risk;
  json?: boolean;
}

export interface FileReport {
  path: string;
  /** The risk the file was validated at; null for a file that holds no intent (a hook file) and a change that cannot be judged. */
  risk: Risk | null;
  issues: Issue[];
}

const HOOK_CODES: Record<string, string> = {
  missing: 'hook-missing',
  'out of date': 'hook-out-of-date',
  disabled: 'hooks-disabled',
};

/**
 * Warnings for a project that has installed at least one of Intent Verification Kit's hooks: each
 * hook that is missing, out of date or turned off, on the file it lives in. A project
 * with no installed hook gets none; `ivk hooks status` reports it.
 */
export function hookReports(root: string): FileReport[] {
  // The hooks of the chosen harnesses; a name the package has no adapter for is reported on config.yaml.
  let config: Record<string, unknown> = {};
  try {
    config = readConfig(root);
  } catch {}
  // A harness the machine provides is left out: validate reads no machine, so it answers the same everywhere (machine-hooks).
  const machine = machineNames(config);
  const names = resolvedNames(config).filter((name) => !machine.includes(name));
  const hooks = hookStates(root, adapters().filter((a) => names.includes(a.name)));
  const byFile = new Map<string, Issue[]>();
  if (machine.length > 0 && localOnly(root)) {
    byFile.set('ivk/config.yaml', [{ level: 'warning', code: 'machine-hooks-no-package', message: MACHINE_NO_PACKAGE }]);
  }
  if (hooks.every((h) => h.state === 'missing')) return [...byFile].map(([path, issues]) => ({ path, risk: null, issues: issues.map((issue) => hintIssue(root, path, issue)) }));
  for (const hook of hooks) {
    if (hook.state === 'current' || (hook.id === 'git pre-push' && hook.state === 'missing')) continue;
    const message =
      hook.state === 'disabled'
        ? `the Intent Verification Kit hook "${hook.id}" is turned off by "disableAllHooks"`
        : `the Intent Verification Kit hook "${hook.id}" is ${hook.state}: run "ivk hooks install"`;
    byFile.set(hook.file, [...(byFile.get(hook.file) ?? []), { level: 'warning', code: HOOK_CODES[hook.state], message }]);
  }
  return [...byFile].map(([path, issues]) => ({ path, risk: null, issues: issues.map((issue) => hintIssue(root, path, issue)) }));
}

/**
 * The project README (`project-readme`): a warning when it is missing, in an older format, or
 * otherwise not what the tool writes from the canonical files. Warnings only, so that a new
 * version of the tool that writes it differently breaks no project.
 */
export function readmeReports(root: string): FileReport[] {
  const state = readmeState(root);
  if (state.state === 'current') return [];
  const issue: Issue =
    state.state === 'missing'
      ? { level: 'warning', code: 'readme-missing', message: `there is no ${README_PATH}, the project overview: run "ivk init" to write it` }
      : state.state === 'older'
        ? {
            level: 'warning',
            code: 'readme-format-old',
            message: `${README_PATH} is in format ${state.format}, older than this version's: run "ivk init" to rewrite it`,
          }
        : {
            level: 'warning',
            code: 'readme-stale',
            message:
              state.format === null
                ? `${README_PATH} was not written by ivk: move it elsewhere and run "ivk init" to write the project overview`
                : `${README_PATH} is not what ivk writes from the canonical files: run "ivk init" to rewrite it`,
          };
  return [{ path: README_PATH, risk: null, issues: [{ ...issue, hint: agentNext(`run ivk init and commit ${README_PATH}`) }] }];
}

/**
 * The project's own templates and instructions (`ivk/templates/`,
 * `ivk/instructions/`): a file whose name the folder does not accept, and a
 * template its artefact's parser cannot read as one.
 */
/**
 * A change folder that is a link (linked-change-folders): an error against the link, wherever it
 * leads. It is no change folder, so nothing behind it is validated.
 */
export function linkedFolderReports(root: string): FileReport[] {
  return linkedChangeFolders(root).map((name) => {
    const path = `ivk/changes/${name}`;
    const issue: Issue = {
      level: 'error',
      code: 'change-folder-link',
      message: `the change folder ${path} is a link, and a change folder is a plain folder: no command reads it as a change`,
    };
    return { path, risk: null, issues: [hintIssue(root, path, issue)] };
  });
}

export function guidanceReports(root: string): FileReport[] {
  return guidanceIssues(root).map(({ path, issues }) => ({
    path,
    risk: null,
    issues: issues.map((issue) => hintIssue(root, path, issue)),
  }));
}

/**
 * The zones under `force_high` in `ivk/config.yaml`: an error for a value that
 * is not a list of path patterns, a warning for a pattern that matches no file.
 * Nothing for a project without zones.
 */
export function zoneReports(root: string): FileReport[] {
  const { patterns, issues } = zonesIn(root);
  const found: Issue[] = [
    ...issues.map((message): Issue => ({ level: 'error', code: 'force-high-invalid', message })),
    ...patterns
      .filter((pattern) => matchingFiles(root, pattern).length === 0)
      .map((pattern): Issue => ({
        level: 'warning',
        code: 'force-high-no-match',
        message: `force_high: the zone "${pattern}" matches no file of the project`,
      })),
  ];
  return found.length === 0 ? [] : [{ path: 'ivk/config.yaml', risk: null, issues: found }];
}

/**
 * The coverage rule (`require_intent`, `intent_exempt`) in `ivk/config.yaml`: an
 * error for a value it cannot use, a warning for an exempt pattern that matches no file.
 * Nothing for a project without the keys.
 */
export function intentRuleReports(root: string): FileReport[] {
  const { exempt, issues } = intentRuleIn(root);
  const found: Issue[] = [
    ...issues.map((message): Issue => ({ level: 'error', code: 'require-intent-invalid', message })),
    ...exempt
      .filter((pattern) => matchingFiles(root, pattern).length === 0)
      .map((pattern): Issue => ({
        level: 'warning',
        code: 'intent-exempt-no-match',
        message: `intent_exempt: the pattern "${pattern}" matches no file of the project`,
      })),
  ];
  return found.length === 0 ? [] : [{ path: 'ivk/config.yaml', risk: null, issues: found }];
}

/**
 * `owners` (owner-identities): an error for each value that is not a GitHub login, and a
 * warning for a key with no value, which names no one as an absent key does. A config
 * that does not read is reported elsewhere.
 */
function ownersReport(root: string): Issue[] {
  const owners = ownersIn(root);
  if (owners.set === null) return [];
  const invalid = owners.issues.map((message): Issue => ({ level: 'error', code: 'owners-invalid', message }));
  if (!ownersWithoutValue(readConfig(root))) return invalid;
  return [
    ...invalid,
    {
      level: 'warning',
      code: 'owners-no-value',
      message: 'owners has no value, so it names no one: the guard counts the label owner-step without asking GitHub who made the owner step',
    },
  ];
}

/**
 * `approvers` (ai-approver): an error for each value that is not a GitHub login, and for a login
 * that `owners` names too, which is no approver. Each on the line of the key.
 */
function approversReport(root: string, text: string): Issue[] {
  const approvers = approversIn(root);
  if (approvers.set === null) return [];
  const index = text.split(/\r?\n/).findIndex((l) => /^approvers\s*:/.test(l));
  const line = index < 0 ? undefined : index + 1;
  const both = ownersAmongApprovers(readConfig(root));
  return [
    ...approvers.issues.map((message): Issue => ({ level: 'error', code: 'approvers-invalid', message, line })),
    ...both.map(
      (login): Issue => ({
        level: 'error',
        code: 'approver-is-owner',
        message: `approvers: "${login}" is named under owners too, so it is no approver: an owner's review is a person's, and an approver is an app's account of its own`,
        line,
      }),
    ),
  ];
}

/**
 * `ivk/config.yaml` checked as a whole: unknown and not-read keys, the
 * `version`, each read key's value (with the message of the command that reads it)
 * and the zones under `force_high`, as one report. `invalid` lists the read keys whose
 * value is refused. A config that cannot be read is left to the commands.
 */
export function configReport(root: string): { reports: FileReport[]; invalid: string[] } {
  let text: string;
  try {
    text = readFileSync(join(root, CONFIG_PATH), 'utf8');
  } catch {
    return { reports: [], invalid: [] };
  }
  const { issues, invalid } = checkConfig(text, CONFIG_KEYS);
  const found = [
    ...[...issues, ...policyIssues(text)].sort((a, b) => (a.line ?? 0) - (b.line ?? 0)),
    ...zoneReports(root).flatMap((report) => report.issues),
    ...intentRuleReports(root).flatMap((report) => report.issues),
    ...ownersReport(root),
    ...approversReport(root, text),
  ];
  const path = 'ivk/config.yaml';
  const hinted = found.map((issue) => hintIssue(root, path, issue));
  return { reports: hinted.length === 0 ? [] : [{ path, risk: null, issues: hinted }], invalid };
}

/**
 * `intent.md`, `delta.md`, `spec.md` and `change.yaml` files under `dir`; each is
 * filtered later by where it is.
 */
function intentFilesUnder(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const found: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...intentFilesUnder(full));
    else if ([INTENT_FILE, DELTA_FILE, SPEC_FILE, CHANGE_FILE].includes(entry.name)) found.push(full);
  }
  return found;
}

/** Why `file` is not a regular file that can be read. */
function whyNotAFile(file: string): string {
  try {
    return statSync(file).isDirectory() ? 'it is a folder, not a file' : 'it is not a regular file';
  } catch (cause) {
    return cause instanceof Error ? cause.message.split('\n')[0] : String(cause);
  }
}

export function projectIntentFiles(root: string): string[] {
  const files = [null, ...contextNames(root)].flatMap((context) => intentFilesUnder(placeDir(root, context)));
  // The rule sets: the project's and each context's (inherited-rules).
  for (const set of possibleRuleSets(root)) files.push(...intentFilesUnder(ruleSetDir(root, set)!));
  const changes = join(root, 'ivk', 'changes');
  if (existsSync(changes)) {
    for (const entry of readdirSync(changes, { withFileTypes: true })) {
      if (entry.isDirectory() && entry.name !== 'archive') {
        files.push(...intentFilesUnder(join(changes, entry.name, 'intents')));
        files.push(...intentFilesUnder(join(changes, entry.name, 'specs')));
        // For a change whose `capabilities:` names a capability with no file.
        const changeYaml = join(changes, entry.name, CHANGE_FILE);
        if (existsSync(changeYaml)) files.push(changeYaml);
      }
    }
  }
  return files;
}

/**
 * Where a project-relative path sits: a canonical capability file, or a file of an
 * open change's `intents/` or `specs/` folder. `null` for anything else.
 */
function placeOf(
  relativePath: string,
): { change: string | null; folder: 'intents' | 'specs'; capability: string; name: string; ruleSet?: true } | null {
  const rules = ruleSetOfPath(relativePath);
  if (rules) return { change: null, folder: 'intents', capability: rules.set, name: rules.name, ruleSet: true };
  const canonical = /^ivk\/(?:intents|contexts\/[^/]+\/intents)\/(.+)\/([^/]+)$/.exec(relativePath);
  if (canonical) return { change: null, folder: 'intents', capability: canonical[1], name: canonical[2] };
  const inChange = /^ivk\/changes\/([^/]+)\/(intents|specs)\/(.+)\/([^/]+)$/.exec(relativePath);
  if (inChange && inChange[1] !== 'archive') {
    return {
      change: inChange[1],
      folder: inChange[2] as 'intents' | 'specs',
      capability: inChange[3],
      name: inChange[4],
    };
  }
  return null;
}

/** The `approver:` records of a change.yaml must be the shape the review-recording workflow writes (ai-approver). */
function approverRecordIssues(change: Change): Issue[] {
  let doc: Record<string, unknown> | null;
  try {
    doc = change.doc.toJS() as Record<string, unknown> | null;
  } catch {
    return [];
  }
  const problem = approverRecordsProblem(doc?.approver, doc?.policy);
  if (problem === null) return [];
  let line: number | undefined;
  try {
    const index = readFileSync(join(change.dir, 'change.yaml'), 'utf8').split(/\r?\n/).findIndex((l) => /^approver\s*:/.test(l));
    line = index < 0 ? undefined : index + 1;
  } catch {
    line = undefined;
  }
  return [
    {
      level: 'error',
      code: 'approver-record-invalid',
      message: `approver: is not what the review-recording workflow writes (${problem}): only that workflow writes approver:, on the default branch, a list with at most one record per step, each with exactly step, answer, login, account_id, digest, review, at and reason`,
      line,
    },
  ];
}

/** The `policy:` records of a change.yaml must be the shape verify writes (configurable-gates). */
function policyRecordIssues(change: Change): Issue[] {
  let value: unknown;
  try {
    value = (change.doc.toJS() as Record<string, unknown> | null)?.policy;
  } catch {
    return [];
  }
  const problem = policyRecordsProblem(value);
  return problem === null
    ? []
    : [
        {
          level: 'error',
          code: 'policy-record-invalid',
          message: `policy: is not what ivk verify writes (${problem}): only ivk verify writes policy:, a list of records with exactly step, key, value and commit. Run ivk verify ${change.id} again.`,
        },
      ];
}

/** `request:` of a change.yaml (risk-policy-origin): an issue number, which no other change names. */
function requestIssues(root: string, change: Change): Issue[] {
  let value: unknown;
  try {
    value = (change.doc.toJS() as Record<string, unknown> | null)?.request;
  } catch {
    return [];
  }
  if (value === undefined || value === null) return [];
  let line: number | undefined;
  try {
    const index = readFileSync(join(change.dir, 'change.yaml'), 'utf8').split(/\r?\n/).findIndex((l) => /^request\s*:/.test(l));
    line = index < 0 ? undefined : index + 1;
  } catch {
    line = undefined;
  }
  const problem = requestProblem(value);
  if (problem !== null) return [{ level: 'error', code: 'request-invalid', message: problem, line }];
  const request = requestOf(value)!;
  const others = otherHolders([root], change.id, request);
  return others.length === 0
    ? []
    : [
        {
          level: 'error',
          code: 'request-twice',
          message: `request #${request} is named by ${others.join(', ')} too: a request serves one change, open or archived`,
          line,
        },
      ];
}

const wrongFormat = (message: string): Issue => ({ level: 'error', code: 'wrong-format-for-flow', message, line: 1 });

/** An error for a capability path with a segment that is a reserved file name. */
function reservedIssue(capability: string): Issue | undefined {
  const name = reservedSegment(capability);
  if (name === undefined) return undefined;
  return {
    level: 'error',
    code: 'reserved-capability-name',
    message: `"${capability}" has a segment "${name}", a file name Intent Verification Kit uses in a capability folder; rename the capability`,
  };
}

/**
 * The warning for a draft that asks the owner to read more than the limit. Nothing once
 * an approval of the intent is recorded, also when its gate has closed again: the files
 * are then the owner's to change.
 */
function tooLongIssue(change: Change): Issue | undefined {
  if (change.approvals.some((approval) => approval.step === 'intent')) return undefined;
  const added = addedWords(change);
  const total = added.reduce((sum, { words }) => sum + words, 0);
  if (total <= INTENT_WORD_LIMIT) return undefined;
  const parts = added.map(({ capability, words }) => `${capability} ${words}`).join(', ');
  return {
    level: 'warning',
    code: 'intent-too-long',
    message: `the owner reads ${total} words of this draft before approving it; the limit is ${INTENT_WORD_LIMIT} (${parts})`,
  };
}

/**
 * The draft findings of one intent file (draft-checks): what fixed rules find in the text
 * of a draft, as warnings. Nothing once an approval of the intent is recorded, also when
 * its gate has closed again, as for `intent-too-long`: the files are then the owner's.
 */
function draftFindings(change: Change, name: string, text: string, override: Risk | undefined, policy: RiskPolicy, zones: string[]): Issue[] {
  if (change.approvals.some((approval) => approval.step === 'intent')) return [];
  if (name === INTENT_FILE && isOldFormat(text)) return [];
  const items = name === INTENT_FILE ? intentItems(parseIntentFile(text, policy)) : deltaItems(text);
  const zoned = zones.length === 0 ? [] : zoneFindings(text, override ?? effectiveRisk(change), (path) => inZone(zones, path));
  return [...itemFindings(items), ...zoned].sort((a, b) => (a.line ?? 0) - (b.line ?? 0));
}

const hasErrors = (issues: Issue[]) => issues.some((issue) => issue.level === 'error');

/**
 * The intent-only state (intent-first-workflow): while a change has no spec file of its own
 * for a capability, the outcomes and constraints its intent adds or modifies there are not
 * reported as unserved by the canonical spec it keeps. `verify` and `archive` still ask the
 * change's own spec to cover them (`coverage.ts`), from the same list of changed items.
 */
function withoutChangedUnserved(root: string, capability: MergedCapability, issues: Issue[]): Issue[] {
  const changed = changedItems(root, capability);
  const key = (name: string) => name.replace(/\s+/g, ' ').trim().toLowerCase();
  const outcomes = new Set(changed.outcomes.map(key));
  const constraints = new Set(changed.constraints.map(key));
  return issues.filter((issue) => {
    if (issue.code === 'outcome-not-served') {
      const name = /^Outcome "(.*)" of the intent is served by no criterion\.$/s.exec(issue.message)?.[1];
      return name === undefined || !outcomes.has(key(name));
    }
    if (issue.code === 'constraint-not-covered') {
      const name = /^Constraint "(.*)" of the intent is served by no criterion and not listed under Constraint Checks\.$/s.exec(issue.message)?.[1];
      return name === undefined || !constraints.has(key(name));
    }
    return true;
  });
}

/** The line of the `Serves:` of the criterion an issue message names (`Criterion "<name>"`) in a spec delta; undefined when the delta has none. */
function deltaServesLine(delta: string, message: string): number | undefined {
  const name = /^Criterion "([^"]*)"/.exec(message)?.[1];
  if (name === undefined) return undefined;
  const norm = (text: string) => text.replace(/\s+/g, ' ').trim().toLowerCase();
  let inside = false;
  const lines = delta.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const heading = /^#{1,6}\s+(.*)$/.exec(lines[i]);
    if (heading) inside = /^###\s/.test(lines[i]) && norm(heading[1].replace(/^criterion:\s*/i, '')) === norm(name) && /^criterion:/i.test(heading[1]);
    else if (inside && /^\s*serves:/i.test(lines[i])) return i + 1;
  }
  return undefined;
}

function merged(issues: Issue[], suffix: string): Issue[] {
  return issues.map(({ line: _line, ...issue }) => ({ ...issue, message: issue.message + suffix }));
}

function formatHuman(reports: FileReport[], errors: number, warnings: number): string {
  const lines: string[] = [];
  for (const report of reports) {
    for (const issue of report.issues) {
      const where = issue.line === undefined ? report.path : `${report.path}:${issue.line}`;
      lines.push(`${where} ${issue.level} ${issue.code} ${issue.message}`);
      if (issue.hint) lines.push(`  ${issue.hint}`);
    }
  }
  lines.push(`${reports.length} file(s), ${errors} error(s), ${warnings} warning(s)`);
  return lines.join('\n');
}

/**
 * Validate the given intent and delta files (absolute paths) of the project at
 * `root`. A `delta.md` counts only inside a change's `intents/` folder; anywhere
 * else it is skipped. `risk` overrides every risk the project declares.
 */
export function validateFiles(
  root: string,
  files: string[],
  risk?: Risk,
): { reports: FileReport[]; errors: number; warnings: number } {
  const defaultRisk = projectDefaultRisk(root);
  const policy = riskPolicy(root);
  // Only a policy that requires more than today's rules can soften an issue for a settled intent.
  const stricter = (['low', 'standard', 'high'] as const).some((r) =>
    policy[r].sections.some((name) => !DEFAULT_POLICY[r].sections.some((d) => sectionKey(d) === sectionKey(name))),
  );
  const parse = (text: string) => parseIntentFile(text, policy);
  const check = (settled: boolean) => ({ policy, settled });

  const riskFor = (relativePath: string): Risk => {
    if (risk) return risk;
    // A canonical capability keeps the risk it was archived with.
    if (/^ivk\/(?:intents|rules|contexts\/[^/]+\/(?:intents|rules))\//.test(relativePath)) {
      const label = relativePath.replace(/(intent|spec)\.md$/, 'capability.yaml');
      const file = join(root, label);
      if (existsSync(file)) {
        const stored = readYaml(file, label).risk;
        if (stored !== undefined) return asRisk(stored, label);
      }
    }
    return defaultRisk;
  };

  const changes = new Map<string, { change: Change; capabilities: Map<string, MergedCapability> }>();
  const loaded = (id: string) => {
    if (!changes.has(id)) {
      const change = loadChange(root, id);
      const capabilities = new Map(mergedCapabilities(change).map((m) => [m.capability, m]));
      changes.set(id, { change, capabilities });
    }
    return changes.get(id)!;
  };

  /** The changes whose files cannot be judged, each with the one issue that says so. */
  const refused = new Map<string, Issue>();
  /** Whether the change is an intent-driven one; a change that is not gets its one issue, once. */
  const usable = (id: string): boolean => {
    if (refused.has(id)) return false;
    if (changes.has(id)) return true;
    if (!existsSync(join(root, 'ivk', 'changes', id, CHANGE_FILE))) {
      refused.set(id, { level: 'error', code: 'no-change-yaml', message: `ivk/changes/${id} has no change.yaml, so its files belong to no change` });
      return false;
    }
    try {
      loaded(id);
      return true;
    } catch (cause) {
      if (!(cause instanceof EarlierChangeError)) throw cause;
      refused.set(id, { level: 'error', code: 'earlier-workflow', message: cause.reason, hint: cause.hint });
      return false;
    }
  };

  const read = (file: string, path: string): string => {
    const text = readIfExists(file);
    // A discovered file that is not a readable regular file (a link to nothing,
    // a link to a folder) is a broken project file, not an empty intent.
    if (text === null) throw new UsageError(`Cannot read ${path}: ${whyNotAFile(file)}`, fileHint(path, 'make it a readable regular file'));
    return text;
  };

  // The zones are read once, and only when a draft is validated.
  let zonePatterns: string[] | undefined;
  const zones = () => (zonePatterns ??= zonesIn(root).patterns);

  const reports: FileReport[] = [];
  const seen = new Set<string>();
  /** Changes whose change.yaml is among `files`. */
  const manifests = new Set<string>();
  /** Changes with an intent file among `files`. */
  const drafts = new Set<string>();
  for (const file of files) {
    const path = relative(root, file).split(sep).join('/');
    if (seen.has(path)) continue;
    seen.add(path);
    const place = placeOf(path);
    const name = basename(file);
    const change = place?.change ?? /^ivk\/changes\/([^/]+)\/change\.yaml$/.exec(path)?.[1] ?? null;
    if (change !== null && change !== 'archive' && !usable(change)) continue;

    // change.yaml is not validated itself; the capabilities of its change are.
    if (name === CHANGE_FILE) {
      if (change !== null && change !== 'archive') {
        loaded(change);
        manifests.add(change);
      }
      continue;
    }

    // A file of a change.
    if (place?.change) {
      if (name !== INTENT_FILE && name !== DELTA_FILE && name !== SPEC_FILE) continue;
      if (place.folder === 'intents' && name === SPEC_FILE) continue;
      if (place.folder === 'specs' && name === INTENT_FILE) continue;
      if (place.folder === 'intents') drafts.add(place.change);
      const text = read(file, path);
      const report = changeFileReport(loaded(place.change), place, path, text, risk, policy, stricter);
      if (place.folder === 'intents') report.issues.push(...draftFindings(loaded(place.change).change, name, text, risk, policy, zones()));
      reports.push(report);
      continue;
    }

    // A canonical file, or one that belongs to neither: a delta there is none of ours.
    if (name === DELTA_FILE) continue;
    if (name === SPEC_FILE) {
      if (place) reports.push(canonicalSpecReport(root, place.capability, path, read(file, path), risk ?? riskFor(path)));
      continue;
    }
    const fileRisk = riskFor(path);
    const text = read(file, path);
    if (isOldFormat(text)) {
      // Nobody may edit such a file: it is named, not judged.
      reports.push({ path, risk: fileRisk, issues: [{ level: 'warning', code: 'old-format', message: OLD_FORMAT_MESSAGE, line: 1 }] });
      continue;
    }
    const language = place !== null && hasContextLanguage(root, place.capability);
    const ruleSet = place?.ruleSet === true;
    // A canonical item nobody filled in is named, not failed: the file may no longer be edited.
    const emptyItems = place !== null ? 'warning' : 'error';
    // A canonical intent's lists of a security promise are named too, not failed (security-promise-lists).
    const securityLists = place !== null ? 'warning' : 'error';
    reports.push({ path, risk: fileRisk, issues: validateIntentFile(parse(text), fileRisk, { ...check(place !== null), contextLanguage: language, ruleSet, emptyItems, securityLists }) });
  }
  for (const [id, issue] of refused) reports.push({ path: `ivk/changes/${id}/${CHANGE_FILE}`, risk: null, issues: [issue] });
  // A capability a change lists under `capabilities:` with no file of its own:
  // its intent's issues (no intent anywhere, or an old-format one) go to change.yaml.
  const inChange = (file: MergedCapability['intent']) => file.source === 'file' || file.source === 'delta';
  // The canonical intent and spec it keeps are checked at the risk the capability
  // will be stored with. Only for a change.yaml among `files`.
  for (const id of new Set([...manifests, ...drafts])) {
    const { change, capabilities } = changes.get(id)!;
    const tooLong = tooLongIssue(change);
    const manifestIssues = (): Issue[] => [
      // A change that changes nothing would otherwise look ready for approval (first-run).
      ...(isEmptyChange(change) ? [{ level: 'error' as const, code: 'change-empty', message: emptyReason(id), line: 1 }] : []),
      ...riskStatementIssues(root, change.riskStatementsValue),
      ...policyRecordIssues(change),
      ...approverRecordIssues(change),
      ...requestIssues(root, change),
      ...(change.red !== null && change.red !== RED_REQUIRED
        ? [
            {
              level: 'error' as const,
              code: 'red-unknown',
              message: `red: "${change.red}" is not a value Intent Verification Kit knows: write "red: required", or leave the key out.`,
            },
          ]
        : []),
      ...change.capabilities.flatMap((capability) => reservedIssue(capability) ?? []),
      ...change.capabilities.filter(notARuleSet).flatMap((capability) => reservedRuleIssue(capability) ?? []),
      ...placeRuleSetIssues(change),
      ...[...capabilities.values()]
        .filter((m) => !inChange(m.intent) && !inChange(m.spec))
        .flatMap((m) => {
          const capabilityRisk = risk ?? storedRisk(change, m.capability, m.exists);
          return [...m.intent.issues, ...inheritedIssues(m, capabilityRisk, true, policy, hasContextLanguage(root, m.capability, change))];
        }),
    ];
    // The length is the change's, so it is reported whichever of its intent files is validated.
    const issues = [...(manifests.has(id) ? manifestIssues() : []), ...(tooLong ? [tooLong] : [])];
    if (issues.length > 0) {
      const path = `ivk/changes/${id}/change.yaml`;
      reports.push({ path, risk: risk ?? effectiveRisk(change), issues });
    }
  }
  reports.forEach((report) => report.issues.push(...ruleIssues(root, report.path, changes)));
  // A capability named like a file of a capability folder: an error on each of its files.
  for (const report of reports) {
    const place = placeOf(report.path);
    const reserved = place && reservedIssue(place.capability);
    if (reserved) report.issues.unshift(reserved);
  }
  reports.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  for (const report of reports) report.issues = report.issues.map((issue) => (issue.hint === undefined ? hintIssue(root, report.path, issue) : issue));

  const count = (level: Issue['level']) =>
    reports.reduce((n, r) => n + r.issues.filter((i) => i.level === level).length, 0);
  return { reports, errors: count('error'), warnings: count('warning') };
}

/**
 * What `validate` reports about rules on one file (inherited-rules): of a rule set, its
 * spec's sections, a rule name used twice, the every-context line in the project rule
 * set and a context nobody has; of a capability, a name reserved for rule sets and a
 * constraint that has an inherited rule's name and other text.
 */
function ruleIssues(root: string, path: string, changes: Map<string, { change: Change; capabilities: Map<string, MergedCapability> }>): Issue[] {
  const place = placeOf(path);
  if (place === null || (place.name !== INTENT_FILE && place.name !== SPEC_FILE && place.name !== DELTA_FILE)) return [];
  const { capability } = place;
  if (place.change === null) {
    const text = readIfExists(join(root, path));
    if (text === null) return [];
    if (place.ruleSet) {
      if (place.name === SPEC_FILE) return ruleSetSpecIssues(text);
      return place.name === INTENT_FILE ? ruleSetIntentIssues(capability, text, projectRuleSets(root)) : [];
    }
    const reserved = reservedRuleIssue(capability);
    if (reserved) return [reserved];
    if (place.name !== INTENT_FILE || isOldFormat(text)) return [];
    return inheritedDifferIssues(text, capabilityRules(root, capability));
  }
  const loaded = changes.get(place.change);
  const m = loaded?.capabilities.get(capability);
  if (loaded === undefined || m === undefined) return [];
  if (notARuleSet(capability)) return [reservedRuleIssue(capability)!];
  const { change } = loaded;
  // Each file of the merged rule set or intent once: on its complete file, or on its delta.
  if (place.folder === 'specs') {
    return isRuleSetName(capability) && m.spec.text !== null && path === (m.spec.file ?? path) ? ruleSetSpecIssues(m.spec.text) : [];
  }
  if (m.intent.text === null || path !== (m.intent.file ?? path)) return [];
  if (isRuleSetName(capability)) {
    const sets = changeRuleSets(change);
    return [...ruleSetIntentIssues(capability, m.intent.text, sets, change), ...governedDifferIssues(change, capability, m.intent.text, sets)];
  }
  if (isOldFormat(m.intent.text)) return [];
  return inheritedDifferIssues(m.intent.text, rulesFor([contextAfter(change, capability)], changeRuleSets(change)));
}

/** The issues of the lists of a security promise in a delta's merged intent, each list the delta replaces with its line in the delta. */
function deltaListIssues(delta: string, mergedText: string, policy: RiskPolicy): Issue[] {
  const schema = intentSchema(policy);
  const replaced = new Map<string, { line: number; endLine: number; body: string }>();
  for (const op of parseSectionDelta(delta, schema).operations) {
    // The first of a doubled operation: the second is delta-duplicate-operation, and the merge applies the first.
    if (op.kind === 'replace' && SECURITY_LISTS.some((name) => name === op.section) && !replaced.has(op.section.toLowerCase())) {
      replaced.set(op.section.toLowerCase(), { line: op.line, endLine: op.endLine, body: op.body });
    }
  }
  return deltaSecurityListIssues(parseSections(mergedText, schema), replaced, 'error', MERGED);
}

/** The ids of a capability's outcomes and constraints as they are now (`item-states`). */
const entryIds = (m: MergedCapability) =>
  new Map((m.entries ?? []).filter((e) => e.state === 'active' && (e.kind === 'outcome' || e.kind === 'constraint')).map((e) => [e.id, e.name]));

/**
 * A canonical intent the change keeps, checked at `risk`, and with `withSpec` the
 * canonical spec it keeps, against that intent. Nothing for an old-format intent,
 * whose issues `mergedCapabilities` already gives.
 */
function inheritedIssues(capability: MergedCapability, risk: Risk, withSpec: boolean, policy: RiskPolicy, contextLanguage = false): Issue[] {
  const { intent, spec } = capability;
  if (intent.source !== 'canonical' || intent.text === null || capability.oldFormat || hasErrors(intent.issues)) {
    return [];
  }
  const intentFile = withIds(parseIntentFile(intent.text, policy), entryIds(capability), capability.capability);
  // A canonical intent is settled: it may no longer be edited.
  const ruleSet = isRuleSetName(capability.capability);
  const issues = merged(validateIntentFile(intentFile, risk, { policy, settled: true, contextLanguage, ruleSet, emptyItems: 'off', securityLists: 'warning' }), MERGED);
  if (withSpec && !hasErrors(issues) && spec.source === 'canonical' && spec.text !== null) {
    issues.push(...merged(validateSpec(parseSpec(spec.text), intentFile, risk), MERGED_SPEC));
  }
  return issues;
}

/** A canonical `spec.md`: validated against the new-format `intent.md` beside it. */
function canonicalSpecReport(root: string, capability: string, path: string, text: string, risk: Risk): FileReport {
  const intent = readIfExists(join(root, dirname(path), INTENT_FILE));
  if (intent === null) {
    return {
      path,
      risk,
      issues: [
        {
          level: 'error',
          code: 'spec-without-intent',
          message: `"${capability}" has no intent: ivk/intents holds no intent.md for it.`,
        },
      ],
    };
  }
  if (isOldFormat(intent)) {
    return {
      path,
      risk,
      issues: [wrongFormat(`The intent of "${capability}" is in the old format: a spec needs an intent in the intent-driven format.`)],
    };
  }
  return { path, risk, issues: validateSpec(parseSpec(text), withIds(parseIntentFile(intent), canonicalIds(root, capability), capability), risk) };
}

/**
 * One file of a change: its intent or spec, complete or a delta, judged
 * merged at the risk the capability will be stored with. Issues of the merged
 * capability are reported against this file.
 */
function changeFileReport(
  { change, capabilities }: { change: Change; capabilities: Map<string, MergedCapability> },
  place: { folder: 'intents' | 'specs'; capability: string; name: string },
  path: string,
  text: string,
  override: Risk | undefined,
  policy: RiskPolicy,
  stricter: boolean,
): FileReport {
  const capability = capabilities.get(place.capability);
  const parse = (markdown: string) => parseIntentFile(markdown, policy);
  // An approved intent may no longer be edited: what the policy newly requires of it is a warning.
  const check = {
    policy,
    settled: stricter && intentApproved(change),
    contextLanguage: hasContextLanguage(change.root, place.capability, change),
    ruleSet: isRuleSetName(place.capability),
  };
  // A folder the change's capabilities do not include, such as a link to a folder.
  if (!capability) {
    throw new UsageError(
      `Cannot validate ${path}: "${place.capability}" is not a capability folder of change "${change.id}" (a link to a folder is not followed)`,
      place.folder === 'intents'
        ? ownerNext(`replace the link at ivk/changes/${change.id}/intents/${place.capability} with a folder, then ivk approve ${change.id}`)
        : agentNext(`replace the link at ivk/changes/${change.id}/specs/${place.capability} with a folder`),
    );
  }
  const fileRisk = override ?? storedRisk(change, place.capability, capability.exists);
  const issues: Issue[] = [];

  if (place.folder === 'intents') {
    const mergedFile = capability.intent;
    if (place.name === INTENT_FILE) {
      if (isOldFormat(text)) {
        issues.push(
          wrongFormat('This intent is in the old format; a change needs an intent in the intent-driven format.'),
        );
      } else {
        issues.push(...validateIntentFile(parse(text), fileRisk, check));
        // An old-format capability needs a complete spec.md as well.
        if (capability.oldFormat && mergedFile.file === path && capability.spec.source === 'none') {
          issues.push(...capability.spec.issues);
        }
      }
    } else {
      issues.push(...mergedFile.issues, ...emptyDeltaItemIssues(text, 'error'));
      if (mergedFile.text !== null && !hasErrors(mergedFile.issues)) {
        const mergedIssues = merged(validateIntentFile(parse(mergedFile.text), fileRisk, { ...check, emptyItems: 'off' }), MERGED);
        // The lists of a security promise the delta replaces are judged on the delta, with their lines (security-promise-lists).
        const ownLists = fileRisk === 'high' && !check.ruleSet;
        issues.push(
          ...mergedIssues.filter((issue) => !(ownLists && issue.code.startsWith('security-list-'))),
          ...(ownLists ? deltaListIssues(text, mergedFile.text, policy) : []),
        );
      }
    }
    // The change keeps the canonical spec: it must still hold for the changed intent.
    const spec = capability.spec;
    if (
      spec.source === 'canonical' &&
      spec.text !== null &&
      mergedFile.text !== null &&
      mergedFile.file === path &&
      !hasErrors(issues)
    ) {
      const found = validateSpec(parseSpec(spec.text), withIds(parseIntentFile(mergedFile.text), mergedIds(change, capability), capability.capability), fileRisk);
      issues.push(...merged(withoutChangedUnserved(change.root, capability, found), MERGED_SPEC));
    }
    return { path, risk: fileRisk, issues: place.name === DELTA_FILE ? withMovedItems(change.root, change.id, place.capability, 'intents', text, issues) : issues };
  }

  // The spec. The intent's issues are reported here when the change has no intent file.
  const intent = capability.intent;
  const intentInChange = intent.source === 'file' || intent.source === 'delta';
  if (!intentInChange) issues.push(...intent.issues, ...inheritedIssues(capability, fileRisk, false, policy, check.contextLanguage));
  const spec = capability.spec;
  const fileIssues = place.name === DELTA_FILE || spec.file === path ? spec.issues : [];
  issues.push(...fileIssues);
  const intentText = intent.text !== null && !hasErrors(intent.issues) && !isOldFormat(intent.text) ? intent.text : null;
  if (intentText !== null) {
    const intentFile = withIds(parseIntentFile(intentText), mergedIds(change, capability), capability.capability);
    if (place.name === SPEC_FILE) {
      issues.push(...validateSpec(parseSpec(text), intentFile, fileRisk));
    } else if (spec.text !== null && !hasErrors(fileIssues)) {
      const found = validateSpec(parseSpec(spec.text), intentFile, fileRisk);
      // Another capability's id is on a Serves line of the delta: reported there, with its line.
      const own = (issue: Issue) => issue.code === 'serves-other-capability' && deltaServesLine(text, issue.message) !== undefined;
      issues.push(...found.filter(own).map((issue) => ({ ...issue, line: deltaServesLine(text, issue.message)! })));
      issues.push(...merged(found.filter((issue) => !own(issue)), MERGED_SPEC));
    }
  }
  // The BASELINE lines need no intent: they are judged against the canonical spec.
  if (place.name === SPEC_FILE) {
    issues.push(...baselineIssues(parseSpec(text), canonicalSpecOf(capability)).map(plainIssue));
  } else if (spec.text !== null && !hasErrors(fileIssues)) {
    issues.push(...deltaBaselineIssues(capability, text, MERGED_SPEC));
  }
  return { path, risk: fileRisk, issues: place.name === DELTA_FILE ? withMovedItems(change.root, change.id, place.capability, 'specs', text, issues) : issues };
}

/**
 * Validate intent files. Returns what to print and the exit code instead of
 * printing or exiting, so it can be called directly in tests.
 */
export function runValidate(opts: ValidateOptions): CommandResult {
  return usageGuard(() => {
    if (opts.risk !== undefined) asRisk(opts.risk, '--risk');

    const root = requireProjectRoot(opts.cwd);

    let files: string[];
    if (opts.path === undefined) {
      files = projectIntentFiles(root);
    } else {
      const target = resolve(opts.cwd, opts.path);
      if (!existsSync(target)) {
        throw new UsageError(`File not found: ${opts.path}`, agentNext('name an intent file or folder that exists, or leave the path out to validate the project'));
      }
      files = statSync(target).isDirectory() ? intentFilesUnder(target) : [target];
    }

    const count = (reports: FileReport[], level: Issue['level']) =>
      reports.reduce((n, report) => n + report.issues.filter((issue) => issue.level === level).length, 0);

    const config = opts.path === undefined ? configReport(root) : { reports: [], invalid: [] };
    // Every intent file is checked at a risk that may fall back on default_risk, which
    // throws for a bad value: report the config alone and stop.
    if (config.invalid.includes('default_risk')) {
      const errors = count(config.reports, 'error');
      const warnings = count(config.reports, 'warning');
      return {
        exitCode: errors > 0 ? 1 : 0,
        stdout: opts.json
          ? JSON.stringify({ files: config.reports, errors, warnings, skipped: 'default_risk' }, null, 2)
          : `${formatHuman(config.reports, errors, warnings)}, intent files not checked: fix default_risk first`,
        stderr: '',
      };
    }

    const validated = validateFiles(root, files, opts.risk);
    const contexts =
      opts.path === undefined
        ? contextReports(root).map((r) => ({ path: r.path, risk: null, issues: r.issues.map((issue) => hintIssue(root, r.path, issue)) }))
        : [];
    const decisions =
      opts.path === undefined
        ? decisionReports(root).map((r) => ({ path: r.path, risk: null, issues: r.issues.map((issue) => hintIssue(root, r.path, issue)) }))
        : [];
    const extra = opts.path === undefined ? [...linkedFolderReports(root), ...contexts, ...decisions, ...config.reports, ...hookReports(root), ...guidanceReports(root), ...readmeReports(root)] : [];
    const reports = [...validated.reports, ...extra];
    const errors = validated.errors + count(extra, 'error');
    const warnings = validated.warnings + count(extra, 'warning');
    return {
      exitCode: errors > 0 ? 1 : 0,
      stdout: opts.json
        ? JSON.stringify({ files: reports, errors, warnings }, null, 2)
        : formatHuman(reports, errors, warnings),
      stderr: '',
    };
  });
}
