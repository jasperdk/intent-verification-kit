import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { effectiveRisk, type MergedCapability, mergedCapabilities } from '../change/capabilities.js';
import { baselineIssues, canonicalSpecOf, deltaBaselineIssues, plainIssue } from '../change/classes.js';
import { type Change, loadChange, RED_REQUIRED, readIfExists, reservedSegment } from '../change/load.js';
import { mergedIntent, storedRisk } from '../change/merged.js';
import { intentApproved } from '../change/gates.js';
import { checkConfig } from '../config.js';
import { INTENT_WORD_LIMIT, isOldFormat, parseIntentFile, validateIntentFile } from '../intent/intent-file.js';
import { parseIntent } from '../intent/parse.js';
import { parseSections } from '../intent/sections.js';
import { parseSpec, validateSpec } from '../intent/spec-file.js';
import { matchingFiles, zonesIn } from '../guard/zones.js';
import { guidanceIssues } from '../guidance.js';
import { hookStates } from '../hooks/installed.js';
import type { Issue, Risk } from '../intent/types.js';
import { validateIntent } from '../intent/validate.js';
import { DEFAULT_POLICY, policyIssues, type RiskPolicy, riskPolicy, sectionKey } from '../risk-policy.js';
import {
  asRisk,
  CONFIG_KEYS,
  CONFIG_PATH,
  type CommandResult,
  defaultRisk as projectDefaultRisk,
  readYaml,
  requireProjectRoot,
  usageGuard,
  UsageError,
} from '../project.js';
import { agentNext, fileHint, ownerNext } from '../hints.js';
import { hintIssue } from '../issue-hints.js';
import { addedWords } from '../summary.js';

const INTENT_FILE = 'intent.md';
const DELTA_FILE = 'delta.md';
const SPEC_FILE = 'spec.md';
const CHANGE_FILE = 'change.yaml';
const MERGED = ' (in the merged intent)';
const MERGED_SPEC = ' (in the merged spec)';
const OLD_FORMAT_MESSAGE =
  'This intent is in the old format; the next change to it must supply a complete intent.md and spec.md.';
/** Element names only an intent in the intent-driven format has. */
const NEW_SECTIONS = ['outcomes', 'out of scope'];

export interface ValidateOptions {
  cwd: string;
  path?: string;
  risk?: Risk;
  json?: boolean;
}

export interface FileReport {
  path: string;
  /** The risk the file was validated at; null for a file that holds no intent (a hook file). */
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
  const hooks = hookStates(root);
  if (hooks.every((h) => h.state === 'missing')) return [];
  const byFile = new Map<string, Issue[]>();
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
 * The project's own templates and instructions (`openintend/templates/`,
 * `openintend/instructions/`): a file whose name the folder does not accept, and a
 * template its artefact's parser cannot read as one.
 */
export function guidanceReports(root: string): FileReport[] {
  return guidanceIssues(root).map(({ path, issues }) => ({
    path,
    risk: null,
    issues: issues.map((issue) => hintIssue(root, path, issue)),
  }));
}

/**
 * The zones under `force_high` in `openintend/config.yaml`: an error for a value that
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
  return found.length === 0 ? [] : [{ path: 'openintend/config.yaml', risk: null, issues: found }];
}

/**
 * `openintend/config.yaml` checked as a whole: unknown and not-read keys, the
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
  ];
  const path = 'openintend/config.yaml';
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

function projectIntentFiles(root: string): string[] {
  const files = intentFilesUnder(join(root, 'openintend', 'intents'));
  const changes = join(root, 'openintend', 'changes');
  if (existsSync(changes)) {
    for (const entry of readdirSync(changes, { withFileTypes: true })) {
      if (entry.isDirectory() && entry.name !== 'archive') {
        files.push(...intentFilesUnder(join(changes, entry.name, 'intents')));
        files.push(...intentFilesUnder(join(changes, entry.name, 'specs')));
        // For a `flow: 2` change whose `capabilities:` names a capability with no file.
        const changeYaml = join(changes, entry.name, CHANGE_FILE);
        if (existsSync(changeYaml)) files.push(changeYaml);
      }
    }
  }
  return files;
}

/** The open change a project-relative path belongs to, if any. */
function changeOf(relativePath: string): string | null {
  const parts = relativePath.split('/');
  if (parts[0] === 'openintend' && parts[1] === 'changes' && parts.length > 3 && parts[2] !== 'archive') {
    return parts[2];
  }
  return null;
}

/** For `openintend/changes/<id>/intents/<capability>/delta.md`: the change and capability. */
function deltaOf(relativePath: string): { change: string; capability: string } | null {
  const match = /^openintend\/changes\/([^/]+)\/intents\/(.+)\/delta\.md$/.exec(relativePath);
  if (!match || match[1] === 'archive') return null;
  return { change: match[1], capability: match[2] };
}

/**
 * Where a project-relative path sits: a canonical capability file, or a file of an
 * open change's `intents/` or `specs/` folder. `null` for anything else.
 */
function placeOf(
  relativePath: string,
): { change: string | null; folder: 'intents' | 'specs'; capability: string; name: string } | null {
  const canonical = /^openintend\/intents\/(.+)\/([^/]+)$/.exec(relativePath);
  if (canonical) return { change: null, folder: 'intents', capability: canonical[1], name: canonical[2] };
  const inChange = /^openintend\/changes\/([^/]+)\/(intents|specs)\/(.+)\/([^/]+)$/.exec(relativePath);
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

/** True for an intent with an element only the intent-driven format has. */
function isNewFormat(markdown: string): boolean {
  return parseSections(markdown, { sections: [] }).otherHeadings.some(
    (h) => h.level === 2 && NEW_SECTIONS.includes(h.text.replace(/\s+/g, ' ').trim().toLowerCase()),
  );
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

const hasErrors = (issues: Issue[]) => issues.some((issue) => issue.level === 'error');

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

  const changeRisks = new Map<string, Risk>();
  const changeRisk = (change: string): Risk => {
    if (!changeRisks.has(change)) {
      const label = `openintend/changes/${change}/change.yaml`;
      const file = join(root, label);
      const declared = existsSync(file) ? readYaml(file, label).risk : undefined;
      changeRisks.set(change, declared === undefined ? defaultRisk : asRisk(declared, label));
    }
    return changeRisks.get(change)!;
  };
  const riskFor = (relativePath: string): Risk => {
    if (risk) return risk;
    const change = changeOf(relativePath);
    if (change) return changeRisk(change);
    // A canonical capability keeps the risk it was archived with.
    if (relativePath.startsWith('openintend/intents/')) {
      const label = relativePath.replace(/(intent|spec)\.md$/, 'capability.yaml');
      const file = join(root, label);
      if (existsSync(file)) {
        const stored = readYaml(file, label).risk;
        if (stored !== undefined) return asRisk(stored, label);
      }
    }
    return defaultRisk;
  };

  const changeFlows = new Map<string, 1 | 2>();
  const changeFlow = (change: string): 1 | 2 => {
    if (!changeFlows.has(change)) {
      const label = `openintend/changes/${change}/change.yaml`;
      const file = join(root, label);
      const declared = existsSync(file) ? readYaml(file, label).flow : undefined;
      // Anything but a missing `flow` or `flow: 1` goes to loadChange, which accepts 2
      // and names the file for anything else.
      changeFlows.set(change, declared === undefined || declared === 1 ? 1 : loadChange(root, change).flow);
    }
    return changeFlows.get(change)!;
  };

  const flow2 = new Map<string, { change: Change; capabilities: Map<string, MergedCapability> }>();
  const flow2Change = (id: string) => {
    if (!flow2.has(id)) {
      const change = loadChange(root, id);
      const capabilities = new Map(mergedCapabilities(change).map((m) => [m.capability, m]));
      flow2.set(id, { change, capabilities });
    }
    return flow2.get(id)!;
  };

  const read = (file: string, path: string): string => {
    const text = readIfExists(file);
    // A discovered file that is not a readable regular file (a link to nothing,
    // a link to a folder) is a broken project file, not an empty intent.
    if (text === null) throw new UsageError(`Cannot read ${path}: ${whyNotAFile(file)}`, fileHint(path, 'make it a readable regular file'));
    return text;
  };

  const reports: FileReport[] = [];
  const seen = new Set<string>();
  /** Flow-2 changes whose change.yaml is among `files`. */
  const manifests = new Set<string>();
  /** Flow-2 changes with an intent file among `files`. */
  const drafts = new Set<string>();
  for (const file of files) {
    const path = relative(root, file).split(sep).join('/');
    if (seen.has(path)) continue;
    seen.add(path);
    const place = placeOf(path);
    const name = basename(file);
    const change = changeOf(path);

    // change.yaml is not validated itself; a `flow: 2` change's capabilities are.
    if (name === CHANGE_FILE) {
      const id = /^openintend\/changes\/([^/]+)\/change\.yaml$/.exec(path)?.[1];
      if (id && id !== 'archive' && changeFlow(id) === 2) {
        flow2Change(id);
        manifests.add(id);
      }
      continue;
    }

    // A file of a `flow: 2` change.
    if (place?.change && changeFlow(place.change) === 2) {
      if (name !== INTENT_FILE && name !== DELTA_FILE && name !== SPEC_FILE) continue;
      if (place.folder === 'intents' && name === SPEC_FILE) continue;
      if (place.folder === 'specs' && name === INTENT_FILE) continue;
      if (place.folder === 'intents') drafts.add(place.change);
      reports.push(flow2Report(flow2Change(place.change), place, path, read(file, path), risk, policy, stricter));
      continue;
    }

    // A spec outside a flow-2 change.
    if (name === SPEC_FILE) {
      if (!place || (place.change === null && place.folder !== 'intents')) continue;
      const text = read(file, path);
      if (place.change !== null) {
        if (place.folder !== 'specs') continue;
        reports.push({
          path,
          risk: riskFor(path),
          issues: [wrongFormat('A spec belongs to a change with "flow: 2"; this change has no "flow: 2" in change.yaml.')],
        });
        continue;
      }
      reports.push(canonicalSpecReport(root, place.capability, path, text, risk ?? riskFor(path)));
      continue;
    }

    // An old-flow change's specs/ folder holds only specs.
    if (place?.change && place.folder === 'specs') {
      if (name !== DELTA_FILE) continue;
      read(file, path);
      reports.push({
        path,
        risk: riskFor(path),
        issues: [wrongFormat('A spec delta belongs to a change with "flow: 2"; this change has no "flow: 2" in change.yaml.')],
      });
      continue;
    }

    if (basename(file) !== DELTA_FILE) {
      const fileRisk = riskFor(path);
      const text = read(file, path);
      if (change && isNewFormat(text)) {
        reports.push({
          path,
          risk: fileRisk,
          issues: [
            wrongFormat(
              'This intent is in the intent-driven format, which belongs to a change with "flow: 2"; this change has no "flow: 2" in change.yaml.',
            ),
          ],
        });
        continue;
      }
      // A canonical intent with neither format's own elements fits both: it is
      // validated as before, unless a spec beside it makes it intent-driven.
      if (
        !change &&
        path.startsWith('openintend/intents/') &&
        !isOldFormat(text) &&
        (isNewFormat(text) || readIfExists(join(dirname(file), SPEC_FILE)) !== null)
      ) {
        reports.push({ path, risk: fileRisk, issues: validateIntentFile(parse(text), fileRisk, check(true)) });
        continue;
      }
      const issues = validateIntent(parseIntent(text), fileRisk);
      if (!change && path.startsWith('openintend/intents/') && isOldFormat(text)) {
        issues.unshift({ level: 'warning', code: 'old-format', message: OLD_FORMAT_MESSAGE, line: 1 });
      }
      reports.push({ path, risk: fileRisk, issues });
      continue;
    }
    const where = deltaOf(path);
    if (!where) continue;
    const merged = mergedIntent(root, join(root, 'openintend', 'changes', where.change), where.capability);
    const deltaRisk = risk ?? storedRisk({ root, risk: changeRisk(where.change) }, where.capability, merged.exists);
    const issues = [...merged.issues];
    if (merged.source === 'delta' && !issues.some((issue) => issue.level === 'error')) {
      for (const { line: _line, ...issue } of validateIntent(parseIntent(merged.text), deltaRisk)) {
        issues.push({ ...issue, message: issue.message + MERGED });
      }
    }
    reports.push({ path, risk: deltaRisk, issues });
  }
  // A capability a flow-2 change lists under `capabilities:` with no file of its own:
  // its intent's issues (no intent anywhere, or an old-format one) go to change.yaml.
  const inChange = (file: MergedCapability['intent']) => file.source === 'file' || file.source === 'delta';
  // The canonical intent and spec it keeps are checked at the risk the capability
  // will be stored with. Only for a change.yaml among `files`.
  for (const id of new Set([...manifests, ...drafts])) {
    const { change, capabilities } = flow2.get(id)!;
    const tooLong = tooLongIssue(change);
    const manifestIssues = (): Issue[] => [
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
      ...[...capabilities.values()]
        .filter((m) => !inChange(m.intent) && !inChange(m.spec))
        .flatMap((m) => {
          const capabilityRisk = risk ?? storedRisk(change, m.capability, m.exists);
          return [...m.intent.issues, ...inheritedIssues(m, capabilityRisk, true, policy)];
        }),
    ];
    // The length is the change's, so it is reported whichever of its intent files is validated.
    const issues = [...(manifests.has(id) ? manifestIssues() : []), ...(tooLong ? [tooLong] : [])];
    if (issues.length > 0) {
      const path = `openintend/changes/${id}/change.yaml`;
      reports.push({ path, risk: risk ?? effectiveRisk(change), issues });
    }
  }
  // A capability named like a file of a capability folder: an error on each of its files.
  for (const report of reports) {
    const place = placeOf(report.path);
    const reserved = place && reservedIssue(place.capability);
    if (reserved) report.issues.unshift(reserved);
  }
  reports.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  for (const report of reports) report.issues = report.issues.map((issue) => hintIssue(root, report.path, issue));

  const count = (level: Issue['level']) =>
    reports.reduce((n, r) => n + r.issues.filter((i) => i.level === level).length, 0);
  return { reports, errors: count('error'), warnings: count('warning') };
}

/**
 * A canonical intent the change keeps, checked at `risk`, and with `withSpec` the
 * canonical spec it keeps, against that intent. Nothing for an old-format intent,
 * whose issues `mergedCapabilities` already gives.
 */
function inheritedIssues(capability: MergedCapability, risk: Risk, withSpec: boolean, policy: RiskPolicy): Issue[] {
  const { intent, spec } = capability;
  if (intent.source !== 'canonical' || intent.text === null || capability.oldFormat || hasErrors(intent.issues)) {
    return [];
  }
  const intentFile = parseIntentFile(intent.text, policy);
  // A canonical intent is settled: it may no longer be edited.
  const issues = merged(validateIntentFile(intentFile, risk, { policy, settled: true }), MERGED);
  if (withSpec && !hasErrors(issues) && spec.source === 'canonical' && spec.text !== null) {
    issues.push(...merged(validateSpec(parseSpec(spec.text), intentFile, risk), MERGED_SPEC));
  }
  return issues;
}

/** A canonical `spec.md`: validated against the new-format `intent.md` beside it. */
function canonicalSpecReport(root: string, capability: string, path: string, text: string, risk: Risk): FileReport {
  const intent = readIfExists(join(root, 'openintend', 'intents', ...capability.split('/'), INTENT_FILE));
  if (intent === null) {
    return {
      path,
      risk,
      issues: [
        {
          level: 'error',
          code: 'spec-without-intent',
          message: `"${capability}" has no intent: openintend/intents holds no intent.md for it.`,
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
  return { path, risk, issues: validateSpec(parseSpec(text), parseIntentFile(intent), risk) };
}

/**
 * One file of a `flow: 2` change: its intent or spec, complete or a delta, judged
 * merged at the risk the capability will be stored with. Issues of the merged
 * capability are reported against this file.
 */
function flow2Report(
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
  const check = { policy, settled: stricter && intentApproved(change) };
  // A folder the change's capabilities do not include, such as a link to a folder.
  if (!capability) {
    throw new UsageError(
      `Cannot validate ${path}: "${place.capability}" is not a capability folder of change "${change.id}" (a link to a folder is not followed)`,
      place.folder === 'intents'
        ? ownerNext(`replace the link at openintend/changes/${change.id}/intents/${place.capability} with a folder, then ivk approve ${change.id}`)
        : agentNext(`replace the link at openintend/changes/${change.id}/specs/${place.capability} with a folder`),
    );
  }
  const fileRisk = override ?? storedRisk(change, place.capability, capability.exists);
  const issues: Issue[] = [];

  if (place.folder === 'intents') {
    const mergedFile = capability.intent;
    if (place.name === INTENT_FILE) {
      if (isOldFormat(text)) {
        issues.push(
          wrongFormat('This intent is in the old format; a change with "flow: 2" needs an intent in the intent-driven format.'),
        );
      } else {
        issues.push(...validateIntentFile(parse(text), fileRisk, check));
        // An old-format capability needs a complete spec.md as well.
        if (capability.oldFormat && mergedFile.file === path && capability.spec.source === 'none') {
          issues.push(...capability.spec.issues);
        }
      }
    } else {
      issues.push(...mergedFile.issues);
      if (mergedFile.text !== null && !hasErrors(mergedFile.issues)) {
        issues.push(...merged(validateIntentFile(parse(mergedFile.text), fileRisk, check), MERGED));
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
      issues.push(
        ...merged(validateSpec(parseSpec(spec.text), parseIntentFile(mergedFile.text), fileRisk), MERGED_SPEC),
      );
    }
    return { path, risk: fileRisk, issues };
  }

  // The spec. The intent's issues are reported here when the change has no intent file.
  const intent = capability.intent;
  const intentInChange = intent.source === 'file' || intent.source === 'delta';
  if (!intentInChange) issues.push(...intent.issues, ...inheritedIssues(capability, fileRisk, false, policy));
  const spec = capability.spec;
  const fileIssues = place.name === DELTA_FILE || spec.file === path ? spec.issues : [];
  issues.push(...fileIssues);
  const intentText = intent.text !== null && !hasErrors(intent.issues) && !isOldFormat(intent.text) ? intent.text : null;
  if (intentText !== null) {
    const intentFile = parseIntentFile(intentText);
    if (place.name === SPEC_FILE) {
      issues.push(...validateSpec(parseSpec(text), intentFile, fileRisk));
    } else if (spec.text !== null && !hasErrors(fileIssues)) {
      issues.push(...merged(validateSpec(parseSpec(spec.text), intentFile, fileRisk), MERGED_SPEC));
    }
  }
  // The BASELINE lines need no intent: they are judged against the canonical spec.
  if (place.name === SPEC_FILE) {
    issues.push(...baselineIssues(parseSpec(text), canonicalSpecOf(capability)).map(plainIssue));
  } else if (spec.text !== null && !hasErrors(fileIssues)) {
    issues.push(...deltaBaselineIssues(capability, text, MERGED_SPEC));
  }
  return { path, risk: fileRisk, issues };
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
    const extra = opts.path === undefined ? [...config.reports, ...hookReports(root), ...guidanceReports(root)] : [];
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
