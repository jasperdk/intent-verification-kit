import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { INTENT_SCHEMA, parseIntentFile, validateIntentFile } from './intent/intent-file.js';
import { checkSectionDelta, parseSectionDelta } from './intent/section-delta.js';
import { parseSpec } from './intent/spec-file.js';
import type { Issue } from './intent/types.js';
import { type Artefact, ARTEFACTS } from './templates.js';

/*
 * A project's own guidance: templates that replace the built-in ones and instructions
 * added after the built-in rules, in two folders of Markdown under `openintend/`. The
 * built-in text stays in `templates.ts`; this module only reads the project's files.
 */

export const TEMPLATES_DIR = 'openintend/templates';
export const INSTRUCTIONS_DIR = 'openintend/instructions';

/** The artefacts a project template may replace. `fidelity` is written by the tool from verify runs. */
export const TEMPLATE_ARTEFACTS = ['intent', 'delta', 'spec', 'design', 'tasks'] as const;
export type TemplateArtefact = (typeof TEMPLATE_ARTEFACTS)[number];

export function isTemplateArtefact(artefact: string): artefact is TemplateArtefact {
  return (TEMPLATE_ARTEFACTS as readonly string[]).includes(artefact);
}

/** A project file: its path relative to the project root, with `/`, and its text. */
export interface ProjectText {
  path: string;
  text: string;
}

function isFile(file: string): boolean {
  try {
    return statSync(file).isFile();
  } catch {
    return false;
  }
}

function projectFile(root: string, dir: string, artefact: string): ProjectText | null {
  const path = `${dir}/${artefact}.md`;
  const file = join(root, ...path.split('/'));
  return isFile(file) ? { path, text: readFileSync(file, 'utf8') } : null;
}

/** `openintend/templates/<artefact>.md`, or `null` when the project has none for it. */
export function projectTemplate(root: string, artefact: Artefact): ProjectText | null {
  return isTemplateArtefact(artefact) ? projectFile(root, TEMPLATES_DIR, artefact) : null;
}

/** `openintend/instructions/<artefact>.md`, or `null` when the project has none for it. */
export function projectInstructions(root: string, artefact: Artefact): ProjectText | null {
  return projectFile(root, INSTRUCTIONS_DIR, artefact);
}

const unknownFile = (path: string, why: string): Issue => ({ level: 'error', code: 'guidance-unknown-file', message: `${path} ${why}` });

/** The issues of one entry in either folder; empty when it is fine. */
function entryIssues(root: string, dir: string, name: string): Issue[] {
  const path = `${dir}/${name}`;
  const accepted = (dir === TEMPLATES_DIR ? TEMPLATE_ARTEFACTS : ARTEFACTS) as readonly string[];
  const artefact = name.endsWith('.md') ? name.slice(0, -3) : null;
  if (artefact === null || !accepted.includes(artefact)) {
    return [unknownFile(path, `is not one of ${accepted.map((a) => `${a}.md`).join(', ')}: rename or remove it.`)];
  }
  const file = join(root, ...path.split('/'));
  if (!isFile(file)) return [unknownFile(path, 'is not a file: remove it.')];
  return dir === TEMPLATES_DIR ? templateIssues(artefact as TemplateArtefact, readFileSync(file, 'utf8')) : [];
}

/** Every entry of both folders with its issues, for a project-wide `validate`. */
export function guidanceIssues(root: string): Array<{ path: string; issues: Issue[] }> {
  const out: Array<{ path: string; issues: Issue[] }> = [];
  for (const dir of [INSTRUCTIONS_DIR, TEMPLATES_DIR]) {
    const folder = join(root, ...dir.split('/'));
    if (!existsSync(folder) || !statSync(folder).isDirectory()) continue;
    for (const name of readdirSync(folder).sort()) {
      const issues = entryIssues(root, dir, name);
      if (issues.length > 0) out.push({ path: `${dir}/${name}`, issues });
    }
  }
  return out;
}

/** Codes of the intent validator about the file's structure, not its content. */
const INTENT_STRUCTURE = new Set(['unknown-heading', 'mislevelled-heading', 'duplicate-element', 'duplicate-item', 'scenario-in-intent']);
/** Codes of the delta check about the file's structure, not its content or the canonical intent. */
const DELTA_STRUCTURE = new Set([
  'delta-unknown-operation',
  'mislevelled-heading',
  'delta-duplicate-operation',
  'delta-replace-not-allowed',
  'duplicate-item',
]);

const unreadable = (issue: Pick<Issue, 'message' | 'line'>): Issue => ({
  level: 'error',
  code: 'template-unreadable',
  message: issue.message,
  ...(issue.line === undefined ? {} : { line: issue.line }),
});

/**
 * What the parser for an artefact cannot read as one in a project template: a section
 * it does not know, or a heading it cannot place. Placeholder and empty content is not
 * judged; a template is unfilled by design. `design` and `tasks` have no parser.
 */
export function templateIssues(artefact: TemplateArtefact, text: string): Issue[] {
  switch (artefact) {
    case 'intent':
      return validateIntentFile(parseIntentFile(text), 'low')
        .filter((issue) => INTENT_STRUCTURE.has(issue.code))
        .map(unreadable);
    case 'delta':
      return checkSectionDelta(parseSectionDelta(text, INTENT_SCHEMA), null, INTENT_SCHEMA)
        .filter((issue) => DELTA_STRUCTURE.has(issue.code))
        .map(unreadable);
    case 'spec': {
      const { doc } = parseSpec(text);
      const issues: Issue[] = [
        ...doc.otherHeadings.map((h) =>
          unreadable({
            message: `"${'#'.repeat(h.level)} ${h.text}" is not a section or an item a spec has, or is misplaced.`,
            line: h.line,
          }),
        ),
        ...doc.duplicates.map((name) =>
          unreadable({
            message: `"## ${name}" appears more than once.`,
            line: doc.sections.find((s) => s.name === name)?.line,
          }),
        ),
      ];
      return issues.sort((a, b) => (a.line ?? 0) - (b.line ?? 0));
    }
    case 'design':
    case 'tasks':
      return [];
  }
}
