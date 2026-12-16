import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { canonicalCapabilities } from '../change/capabilities.js';
import { capabilityDir, contextNames, contextOf, folderLabel, readContext } from '../context/layout.js';
import { currentDecisions } from '../decision/records.js';
import { isEmptyBody, parseSections, section } from '../intent/sections.js';
import { PROJECT_RULES, ruleSetDir, ruleSetLabel, ruleSets } from '../rules/sets.js';

/**
 * The project README (`project-readme`): `ivk/README.md`, an overview of the project written
 * only by the tool, from the canonical files: the purpose (the `## Intent` of the project rule
 * set), the rules of each rule set, the contexts and capabilities, and the current decisions.
 * It holds no text of its own, and no command takes anything from it but its format line: it is
 * derived, never a source. Rendering is pure: the same canonical files give the same bytes on
 * every machine, with no date, no open change and no path of the machine.
 */

/** The project path of the README. */
export const README_PATH = 'ivk/README.md';

/**
 * The format this version writes. Any change to what `renderReadme` writes raises it: an
 * archive leaves a README of another format as it is, so a change to the format can archive in
 * its own pull request, and `ivk init` rewrites it once that version is on the default branch.
 */
export const README_FORMAT = 1;

/** The longest first sentence kept whole; a longer one is cut at a word and ends in `…`. */
export const SENTENCE_LIMIT = 200;

const formatLine = (n: number) =>
  `<!-- ivk:readme format ${n}: written by ivk from the canonical files. Do not edit: ivk init rewrites it. -->`;

const FORMAT_LINE = /^<!-- ivk:readme format (\d+):/;

export const NO_PURPOSE =
  'No purpose is written yet. It is the `## Intent` section of the project rule set, `ivk/rules/intent.md`, which a change adds: ' +
  'start one with `ivk new <id> --capability rules`.';

const NONE = 'None yet.';

const readmeFile = (root: string) => join(root, ...README_PATH.split('/'));

const readText = (file: string): string | null => {
  try {
    return readFileSync(file, 'utf8');
  } catch {
    return null;
  }
};

/** The text of a section without its HTML comments; empty when there is none. */
const bodyOf = (body: string | undefined) => (body === undefined || isEmptyBody(body) ? '' : body.replace(/<!--[\s\S]*?-->/g, '').trim());

/**
 * The first sentence of a text: its first paragraph read as one line, up to the first `.`, `!`
 * or `?` followed by a space or the end, outside code. Over `SENTENCE_LIMIT` characters it is cut
 * at the last word that fits and ends in `…`.
 */
export function firstSentence(text: string): string {
  const paragraph = bodyOf(text).split(/\n[ \t]*\n/)[0] ?? '';
  const line = paragraph.replace(/\s+/g, ' ').trim();
  let end = line.length;
  let inCode = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '`') inCode = !inCode;
    else if (!inCode && (c === '.' || c === '!' || c === '?') && (i + 1 === line.length || line[i + 1] === ' ')) {
      end = i + 1;
      break;
    }
  }
  const sentence = line.slice(0, end);
  if (sentence.length <= SENTENCE_LIMIT) return sentence;
  const room = sentence.slice(0, SENTENCE_LIMIT - 1);
  const at = room.lastIndexOf(' ');
  return `${(at > 0 ? room.slice(0, at) : room).trimEnd()}…`;
}

/** A path under `ivk/`, as a link from the README. */
const link = (projectPath: string) => projectPath.replace(/^ivk\//, '');

/** One `## Intent` and the constraints of an intent file. */
function readIntent(file: string) {
  const text = readText(file);
  if (text === null) return null;
  const doc = parseSections(text, { sections: [{ name: 'Intent' }, { name: 'Constraints', item: { kind: 'Constraint' } }] });
  return { intent: bodyOf(section(doc, 'Intent')?.body), constraints: section(doc, 'Constraints')?.items ?? [] };
}

function purposePart(root: string): string[] {
  const rules = ruleSets(root).includes(PROJECT_RULES) ? readIntent(join(ruleSetDir(root, PROJECT_RULES)!, 'intent.md')) : null;
  return ['## Purpose', '', rules !== null && rules.intent !== '' ? rules.intent : NO_PURPOSE, ''];
}

function rulesPart(root: string): string[] {
  const out = ['## Rules', ''];
  const sets = ruleSets(root);
  if (sets.length === 0) return [...out, NONE, ''];
  for (const set of sets) {
    const label = ruleSetLabel(set)!;
    out.push(`### [${set}](${link(`${label}/intent.md`)})`, '');
    const constraints = readIntent(join(ruleSetDir(root, set)!, 'intent.md'))?.constraints ?? [];
    if (constraints.length === 0) out.push(NONE);
    for (const rule of constraints) out.push(`- **${rule.name}**: ${firstSentence(rule.body)}`);
    out.push('');
  }
  return out;
}

/** One canonical capability as the README lists it: its name and the first sentence of its intent (`''` when none). */
export interface CapabilityLine {
  capability: string;
  sentence: string;
}

/** A group of the README's capabilities: a context (`null` for those in no context), its purpose's first sentence, its capabilities. */
export interface CapabilityGroup {
  context: string | null;
  purpose: string;
  capabilities: CapabilityLine[];
}

/**
 * The project's canonical capabilities by context, each with the line the README gives it: every
 * context in order, then the capabilities in no context. `ivk new` shows the same lines
 * (intent-elicitation), so a person chooses from what the README says.
 */
export function capabilityOverview(root: string): CapabilityGroup[] {
  const capabilities = canonicalCapabilities(root);
  const line = (capability: string): CapabilityLine => ({
    capability,
    sentence: firstSentence(readIntent(join(capabilityDir(root, capability), 'intent.md'))?.intent ?? ''),
  });
  const of = (context: string | null) => capabilities.filter((c) => contextOf(root, c) === context).map(line);
  const groups: CapabilityGroup[] = contextNames(root).map((context) => ({
    context,
    purpose: firstSentence(readContext(root, context)?.purpose ?? ''),
    capabilities: of(context),
  }));
  const flat = of(null);
  if (flat.length > 0) groups.push({ context: null, purpose: '', capabilities: flat });
  return groups;
}

function capabilityLine(root: string, { capability, sentence }: CapabilityLine): string {
  const path = `${link(folderLabel(contextOf(root, capability), capability))}/intent.md`;
  return `- [${capability}](${path})${sentence === '' ? '' : `: ${sentence}`}`;
}

function capabilitiesPart(root: string): string[] {
  const out = ['## Capabilities', ''];
  const groups = capabilityOverview(root);
  if (groups.length === 0) return [...out, NONE, ''];
  const contexts = groups.some((group) => group.context !== null);
  for (const group of groups) {
    if (group.context === null) {
      if (contexts) out.push('### Not in a context', '');
      out.push(...group.capabilities.map((c) => capabilityLine(root, c)), '');
      continue;
    }
    out.push(`### [${group.context}](contexts/${group.context}/context.md)`, '');
    if (group.purpose !== '') out.push(group.purpose, '');
    out.push(...(group.capabilities.length === 0 ? ['No capability yet.'] : group.capabilities.map((c) => capabilityLine(root, c))), '');
  }
  return out;
}

function decisionsPart(root: string): string[] {
  const out = ['## Decisions', ''];
  const current = currentDecisions(root);
  if (current.length === 0) return [...out, NONE, ''];
  const where = (context: string | null) => (context === null ? 'project' : `context ${context}`);
  for (const { path, context, record } of current) {
    const chosen = firstSentence(record.chosen);
    out.push(`- [${record.name}](${link(path)}) (${where(context)})${chosen === '' ? '' : `: ${chosen}`}`);
  }
  return [...out, ''];
}

/** The README the tool writes for the project's canonical files as they are. */
export function renderReadme(root: string): string {
  const lines = [
    formatLine(README_FORMAT),
    '# Project overview',
    '',
    'What this project is for, the rules it holds to, what it can do and how it is built.',
    'Intent Verification Kit writes this file from the canonical files under `ivk/`, and each line',
    'links to the file it comes from. It is a summary: the linked files are what counts.',
    '',
    ...purposePart(root),
    ...rulesPart(root),
    ...capabilitiesPart(root),
    ...decisionsPart(root),
  ];
  return `${lines.join('\n').trimEnd()}\n`;
}

/** The format a README's first line names; null for a README without that line (one ivk did not write). */
export function readmeFormat(text: string): number | null {
  const m = FORMAT_LINE.exec(text);
  return m ? Number(m[1]) : null;
}

/** Where a project's README stands against what this version writes. */
export type ReadmeState =
  | { state: 'current' }
  | { state: 'missing' }
  /** Differs from what this version writes; `format` is null for a README ivk did not write. */
  | { state: 'stale'; format: number | null }
  /** Written in a format older than this version's. */
  | { state: 'older'; format: number };

export function readmeState(root: string): ReadmeState {
  const text = readText(readmeFile(root));
  if (text === null) return { state: 'missing' };
  if (text === renderReadme(root)) return { state: 'current' };
  const format = readmeFormat(text);
  return format !== null && format < README_FORMAT ? { state: 'older', format } : { state: 'stale', format };
}

/** Whether the project holds a README file at all. */
export const hasReadme = (root: string) => existsSync(readmeFile(root));

/**
 * After an archive or its undo: rewrite the README when it is missing or in this version's format,
 * and say what was done. Another format, or a README ivk did not write, is left as it is.
 */
export function refreshAfterArchive(root: string): string | null {
  const state = readmeState(root);
  if (state.state === 'current') return null;
  const write = () => {
    writeFileSync(readmeFile(root), renderReadme(root));
    return `${README_PATH} rewritten from the canonical files`;
  };
  if (state.state === 'missing') return write();
  if (state.state === 'stale' && state.format === README_FORMAT) return write();
  if (state.format === null) return `${README_PATH} was not written by ivk: left as it is`;
  return (
    `${README_PATH} is format ${state.format}, and this version writes ${README_FORMAT}: left as it is. ` +
    'Once this version is on the default branch, the next pull request runs ivk init to rewrite it.'
  );
}

/** The line `ivk status` shows when the README is in an older format; null otherwise. */
export function statusLine(root: string): string | null {
  const state = readmeState(root);
  if (state.state !== 'older') return null;
  return (
    `README: format ${state.format}, this version writes ${README_FORMAT}. Run ivk init and commit ${README_PATH} in this ` +
    'pull request, unless this pull request changes the README format itself.'
  );
}

/** The line `.gitattributes` needs so that a merge of two archives leaves a stale README, not conflict markers. */
export const MERGE_LINE = `${README_PATH} merge=union`;

/** The message of the guard and the hook for a README changed by hand. */
export const BY_HAND =
  'A hand edit is never allowed. After a change to the README format or an upgrade of ivk, rewrite it with ivk init ' +
  'in a pull request after that change is merged.';
