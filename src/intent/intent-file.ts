import { fenceTracker } from './fence.js';
import { isEmptyBody, parseSections, section, type Schema, type SectionDoc, type SItem } from './sections.js';
import type { Issue, Risk } from './types.js';
import { emptyItemIssues } from './empty-items.js';
import { NOT_PROTECTED, PROTECTED, securityListIssues } from './security-lists.js';
import { DEFAULT_POLICY, projectSections, type RiskPolicy, sectionKey } from '../risk-policy.js';

/** The intent file of the intent-driven format: what a person asked for. */
export const INTENT_SCHEMA: Schema = {
  sections: [
    { name: 'Intent' },
    { name: 'Domain Context' },
    { name: 'Outcomes', item: { kind: 'Outcome' } },
    { name: 'Constraints', item: { kind: 'Constraint' } },
    // The two optional lists of a security promise (security-promise-lists): no items, so a delta writes one with REPLACED.
    { name: PROTECTED },
    { name: NOT_PROTECTED },
    { name: 'Out of Scope' },
    { name: 'Ethical Considerations' },
  ],
};

/**
 * The most words a draft should ask the owner to read in `approve` (intent-budget): the
 * one number `validate` and `instructions` share.
 */
export const INTENT_WORD_LIMIT = 800;

/**
 * The intent schema under a risk policy: the built-in sections, then each project
 * section the policy names, as a section with no items.
 */
export function intentSchema(policy: RiskPolicy = DEFAULT_POLICY): Schema {
  const extra = projectSections(policy);
  return extra.length === 0 ? INTENT_SCHEMA : { sections: [...INTENT_SCHEMA.sections, ...extra.map((name) => ({ name }))] };
}

/**
 * The elements an intent must fill at a risk class: those `validateIntentFile` requires
 * under the policy, plus Outcomes where it asks for at least one outcome. Built-in
 * sections first, in the schema's order, then the project sections.
 */
export function requiredElements(risk: Risk, policy: RiskPolicy = DEFAULT_POLICY): string[] {
  const required = new Set<string>([...policy[risk].sections, ...(risk === 'low' ? [] : ['Outcomes'])].map(sectionKey));
  return intentSchema(policy)
    .sections.map((s) => s.name)
    .filter((name) => required.has(sectionKey(name)));
}

/**
 * The project sections an intent holds under a policy, in the policy's order, each with
 * its text: what `show` and the approval summary print beside the outcomes and constraints.
 */
export function projectSectionsOf(markdown: string, policy: RiskPolicy): Array<{ name: string; text: string }> {
  const doc = parseSections(markdown, intentSchema(policy));
  return projectSections(policy).flatMap((name) => {
    const found = section(doc, name);
    return found ? [{ name, text: found.body.replace(/<!--[\s\S]*?-->/g, '').trim() }] : [];
  });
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
  /**
   * The ids of its outcomes and constraints, each to its name (`item-states`), for reading
   * `Serves:` lines that name an item by its id. Absent where they are not known.
   */
  ids?: ReadonlyMap<string, string>;
  /** The capability the ids belong to: a `Serves:` part `<capability>#O2` names `O2` only with this capability. */
  idScope?: string;
}

/** Parse an intent; under a policy with project sections, those are read as sections too. */
export function parseIntentFile(markdown: string, policy: RiskPolicy = DEFAULT_POLICY): IntentFile {
  const doc = parseSections(markdown, intentSchema(policy));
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

export interface IntentCheck {
  /** The risk policy; today's rules when omitted. Parse the file under the same policy. */
  policy?: RiskPolicy;
  /**
   * The intent is approved (its change's `intent` gate is open) or canonical: a section
   * the policy requires beyond today's rules is a warning, not an error, because the
   * file may no longer be edited.
   */
  settled?: boolean;
  /**
   * The capability lives, or is placed, in a context whose file has a language
   * (`contexts`): that language meets the requirement for Domain Context.
   */
  contextLanguage?: boolean;
  /**
   * The file is a rule set's intent (inherited-rules): a title, `## Intent` and at
   * least one constraint, and no other section; the risk policy asks nothing more.
   */
  ruleSet?: boolean;
  /**
   * An outcome or constraint with no text or a placeholder name (newcomer-fixes): an
   * `error` (the default), a `warning` for a canonical file, or `off` for a merged view
   * whose own items are judged on the delta.
   */
  emptyItems?: Issue['level'] | 'off';
  /**
   * The level of an issue in the two lists of a security promise (security-promise-lists),
   * judged only at risk `high`: an `error` (the default), a `warning` for a canonical file.
   */
  securityLists?: Issue['level'];
}

/** The sections a rule set's intent may hold. */
const RULE_SET_SECTIONS = ['Intent', 'Constraints'];

/** Report what is missing or malformed in an intent file of the intent-driven format for a risk class. */
export function validateIntentFile(file: IntentFile, risk: Risk, check: IntentCheck = {}): Issue[] {
  const { policy = DEFAULT_POLICY, settled = false, contextLanguage = false, ruleSet = false, emptyItems = 'error', securityLists = 'error' } = check;
  const { doc } = file;
  const issues: Issue[] = emptyItems === 'off' ? [] : emptyItemIssues(file, emptyItems);
  const add = (level: Issue['level'], code: string, message: string, line?: number) =>
    issues.push({ level, code, message, ...(line === undefined ? {} : { line }) });
  const error = (code: string, message: string, line?: number) => add('error', code, message, line);

  if (doc.title === null) {
    error('missing-title', 'The file has no "# <Capability>" title.');
  }

  if (ruleSet) {
    const intent = section(doc, 'Intent');
    if (!intent) error('missing-element', '"## Intent" is required in a rule set and is missing.');
    else if (isEmptyBody(intent.body)) error('empty-element', '"## Intent" is required in a rule set and is empty.', intent.line);
    for (const found of doc.sections) {
      if (!RULE_SET_SECTIONS.some((name) => sectionKey(name) === sectionKey(found.name))) {
        error('rule-set-section', `"## ${found.name}" does not belong in a rule set, which holds rules only: "## Intent" and "## Constraints".`, found.line);
      }
    }
    for (const heading of doc.otherHeadings) {
      if (heading.level === 2) {
        error('rule-set-section', `"## ${heading.text}" does not belong in a rule set, which holds rules only: "## Intent" and "## Constraints".`, heading.line);
      }
    }
    if (file.constraints.length === 0) {
      error('rule-set-empty', 'A rule set needs at least one rule: a "### Constraint: <name>" under "## Constraints".', section(doc, 'Constraints')?.line);
    }
    for (const item of duplicateNames(file.constraints)) {
      error('duplicate-item', `Constraint "${item.name}" is defined more than once.`, item.line);
    }
    return issues.sort((a, b) => (a.line ?? 0) - (b.line ?? 0) || a.code.localeCompare(b.code));
  }

  const today = new Set(DEFAULT_POLICY[risk].sections.map(sectionKey));
  for (const name of policy[risk].sections) {
    if (contextLanguage && sectionKey(name) === sectionKey('Domain Context')) continue;
    const level = settled && !today.has(sectionKey(name)) ? 'warning' : 'error';
    const found = section(doc, name);
    if (!found) {
      add(level, 'missing-element', `"## ${name}" is required at risk "${risk}" and is missing.`);
    } else if (isEmptyBody(found.body)) {
      add(level, 'empty-element', `"## ${name}" is required at risk "${risk}" and is empty.`, found.line);
    }
  }

  // A security promise: at high both lists or neither, and their form. Below high they are accepted and not checked.
  if (risk === 'high') issues.push(...securityListIssues(doc, securityLists));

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
        `"## ${heading.text}" is not an element of an intent and is ignored.`,
        heading.line,
      );
    }
  }

  return issues.sort((a, b) => (a.line ?? 0) - (b.line ?? 0) || a.code.localeCompare(b.code));
}
