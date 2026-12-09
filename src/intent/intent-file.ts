import { fenceTracker } from './fence.js';
import { isEmptyBody, parseSections, section, type Schema, type SectionDoc, type SItem } from './sections.js';
import type { Issue, Risk } from './types.js';

/** The intent file of the intent-driven format: what a person asked for. */
export const INTENT_SCHEMA: Schema = {
  sections: [
    { name: 'Intent' },
    { name: 'Domain Context' },
    { name: 'Outcomes', item: { kind: 'Outcome' } },
    { name: 'Constraints', item: { kind: 'Constraint' } },
    { name: 'Out of Scope' },
    { name: 'Ethical Considerations' },
  ],
};

const REQUIRED: Record<Risk, readonly string[]> = {
  low: ['Intent'],
  standard: ['Intent', 'Domain Context'],
  high: INTENT_SCHEMA.sections.map((s) => s.name),
};

/**
 * The elements an intent must fill at a risk class: those `validateIntentFile` requires,
 * plus Outcomes where it asks for at least one outcome.
 */
export function requiredElements(risk: Risk): string[] {
  const required = new Set<string>([...REQUIRED[risk], ...(risk === 'low' ? [] : ['Outcomes'])]);
  return INTENT_SCHEMA.sections.map((s) => s.name).filter((name) => required.has(name));
}

/** A list line that starts GIVEN, WHEN or THEN in capitals. */
const SCENARIO_LINE = /^[ \t]*(?:[-*+]|\d+[.)])[ \t]+(GIVEN|WHEN|THEN)\b/;
const ITEM_PREFIX = /^(outcome|constraint):/i;
const SCENARIO_HEADING = /^scenario:/i;
const OLD_SECTIONS = ['success criteria', 'validation'];

export interface IntentFile {
  doc: SectionDoc;
  outcomes: SItem[];
  constraints: SItem[];
  /**
   * Line numbers of GIVEN/WHEN/THEN list lines outside a fence. Set by
   * `parseIntentFile`; a file built without it is treated as having none.
   */
  scenarioLines?: number[];
}

export function parseIntentFile(markdown: string): IntentFile {
  const doc = parseSections(markdown, INTENT_SCHEMA);
  const fenced = fenceTracker();
  const scenarioLines: number[] = [];
  markdown.split(/\r?\n/).forEach((raw, index) => {
    if (!fenced(raw) && SCENARIO_LINE.test(raw)) scenarioLines.push(index + 1);
  });
  return {
    doc,
    outcomes: section(doc, 'Outcomes')?.items ?? [],
    constraints: section(doc, 'Constraints')?.items ?? [],
    scenarioLines,
  };
}

/** True for an intent in the old format: a `## Success Criteria` or `## Validation` heading outside a fence. */
export function isOldFormat(markdown: string): boolean {
  return parseSections(markdown, { sections: [] }).otherHeadings.some(
    (h) => h.level === 2 && OLD_SECTIONS.includes(h.text.replace(/\s+/g, ' ').toLowerCase()),
  );
}

function duplicateNames(items: SItem[]): SItem[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = item.name.toLowerCase();
    if (seen.has(key)) return true;
    seen.add(key);
    return false;
  });
}

/** Report what is missing or malformed in an intent file of the intent-driven format for a risk class. */
export function validateIntentFile(file: IntentFile, risk: Risk): Issue[] {
  const { doc } = file;
  const issues: Issue[] = [];
  const add = (level: Issue['level'], code: string, message: string, line?: number) =>
    issues.push({ level, code, message, ...(line === undefined ? {} : { line }) });
  const error = (code: string, message: string, line?: number) => add('error', code, message, line);

  if (doc.title === null) {
    error('missing-title', 'The file has no "# <Capability>" title.');
  }

  for (const name of REQUIRED[risk]) {
    const found = section(doc, name);
    if (!found) {
      error('missing-element', `"## ${name}" is required at risk "${risk}" and is missing.`);
    } else if (isEmptyBody(found.body)) {
      error('empty-element', `"## ${name}" is required at risk "${risk}" and is empty.`, found.line);
    }
  }

  for (const name of doc.duplicates) {
    error('duplicate-element', `"## ${name}" appears more than once.`, section(doc, name)?.line);
  }

  for (const item of duplicateNames(file.outcomes)) {
    error('duplicate-item', `Outcome "${item.name}" is defined more than once.`, item.line);
  }
  for (const item of duplicateNames(file.constraints)) {
    error('duplicate-item', `Constraint "${item.name}" is defined more than once.`, item.line);
  }

  if (risk === 'low') {
    if (file.outcomes.length === 0 && file.constraints.length === 0) {
      error(
        'no-outcome-or-constraint',
        'At risk "low" the intent needs at least one "### Outcome: <name>" or "### Constraint: <name>".',
      );
    }
  } else if (file.outcomes.length === 0) {
    error(
      'no-outcome',
      `At risk "${risk}" the intent needs at least one "### Outcome: <name>" under "## Outcomes".`,
      section(doc, 'Outcomes')?.line,
    );
  }

  const scenario = (line: number, what: string) =>
    error('scenario-in-intent', `${what} Scenarios belong in the spec.`, line);
  for (const line of file.scenarioLines ?? []) {
    scenario(line, 'A GIVEN, WHEN or THEN line is a scenario step.');
  }

  for (const heading of doc.otherHeadings) {
    const shown = `"${'#'.repeat(heading.level)} ${heading.text}"`;
    if (heading.level === 4 && SCENARIO_HEADING.test(heading.text)) {
      scenario(heading.line, `${shown} is a scenario.`);
    } else if (ITEM_PREFIX.test(heading.text)) {
      error(
        'mislevelled-heading',
        `${shown} is misplaced or unnamed: use "### Outcome: <name>" under Outcomes and "### Constraint: <name>" under Constraints.`,
        heading.line,
      );
    } else if (heading.level === 2) {
      add(
        'warning',
        'unknown-heading',
        `"## ${heading.text}" is not one of the six elements and is ignored.`,
        heading.line,
      );
    }
  }

  return issues.sort((a, b) => (a.line ?? 0) - (b.line ?? 0) || a.code.localeCompare(b.code));
}
