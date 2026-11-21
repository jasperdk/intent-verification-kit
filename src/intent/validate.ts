import { ELEMENTS, type ElementName, type IntentDoc, type Issue, type Risk } from './types.js';

const REQUIRED: Record<Risk, readonly ElementName[]> = {
  low: ['Intent', 'Constraints'],
  standard: ['Intent', 'Domain Context', 'Success Criteria', 'Validation', 'Constraints'],
  high: ELEMENTS,
};

const ITEM_PREFIX = /^(criterion|scenario|constraint):/i;

export function requiredElements(risk: Risk): ElementName[] {
  return [...REQUIRED[risk]];
}

function isEmpty(body: string): boolean {
  return body.replace(/<!--[\s\S]*?-->/g, '').trim() === '';
}

function duplicateNames<T extends { name: string; line: number }>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = item.name.toLowerCase();
    if (seen.has(key)) return true;
    seen.add(key);
    return false;
  });
}

/** Report what is missing or malformed in an intent file for a risk class. */
export function validateIntent(doc: IntentDoc, risk: Risk): Issue[] {
  const issues: Issue[] = [];
  const error = (code: string, message: string, line?: number) =>
    issues.push({ level: 'error', code, message, ...(line === undefined ? {} : { line }) });
  const warning = (code: string, message: string, line?: number) =>
    issues.push({ level: 'warning', code, message, ...(line === undefined ? {} : { line }) });

  const required = REQUIRED[risk];
  const checksScenarios = risk !== 'low';

  if (doc.title === null) {
    error('missing-title', 'The file has no "# <Capability>" title.');
  }

  for (const name of required) {
    const element = doc.elements[name];
    if (!element) {
      error('missing-element', `"## ${name}" is required at risk "${risk}" and is missing.`);
    } else if (isEmpty(element.body)) {
      error('empty-element', `"## ${name}" is required at risk "${risk}" and is empty.`, element.line);
    }
  }

  for (const name of doc.duplicateElements) {
    error('duplicate-element', `"## ${name}" appears more than once.`, doc.elements[name]?.line);
  }

  for (const item of duplicateNames(doc.criteria)) {
    error('duplicate-item', `Criterion "${item.name}" is defined more than once.`, item.line);
  }
  for (const item of duplicateNames(doc.constraints)) {
    error('duplicate-item', `Constraint "${item.name}" is defined more than once.`, item.line);
  }

  const constraints = doc.elements.Constraints;
  if (
    required.includes('Constraints') &&
    constraints &&
    !isEmpty(constraints.body) &&
    doc.constraints.length === 0
  ) {
    error(
      'no-constraint-items',
      '"## Constraints" has no "### Constraint: <name>" items.',
      constraints.line,
    );
  }

  const criteria = doc.elements['Success Criteria'];
  if (
    required.includes('Success Criteria') &&
    criteria &&
    !isEmpty(criteria.body) &&
    doc.criteria.length === 0
  ) {
    error(
      'no-criterion-items',
      '"## Success Criteria" has no "### Criterion: <name>" items.',
      criteria.line,
    );
  }

  for (const criterion of doc.criteria) {
    if (!/\b(SHALL|MUST)\b/.test(criterion.body)) {
      warning(
        'criterion-not-normative',
        `Criterion "${criterion.name}" does not say SHALL or MUST.`,
        criterion.line,
      );
    }
    if (!checksScenarios) continue;
    if (criterion.scenarios.length === 0) {
      error(
        'criterion-without-scenario',
        `Criterion "${criterion.name}" has no "#### Scenario: <name>".`,
        criterion.line,
      );
    }
    for (const scenario of criterion.scenarios) {
      if (!/\bwhen\b/i.test(scenario.body) || !/\bthen\b/i.test(scenario.body)) {
        error(
          'scenario-not-testable',
          `Scenario "${scenario.name}" needs both WHEN and THEN.`,
          scenario.line,
        );
      }
    }
  }

  for (const heading of doc.otherHeadings) {
    if (ITEM_PREFIX.test(heading.text)) {
      error(
        'mislevelled-heading',
        `"${'#'.repeat(heading.level)} ${heading.text}" is misplaced or unnamed: use "### Criterion: <name>" under Success Criteria, "#### Scenario: <name>" under a criterion, and "### Constraint: <name>" under Constraints.`,
        heading.line,
      );
    } else if (heading.level === 2) {
      warning(
        'unknown-heading',
        `"## ${heading.text}" is not one of the six elements and is ignored.`,
        heading.line,
      );
    }
  }

  return issues.sort(
    (a, b) => (a.line ?? 0) - (b.line ?? 0) || a.code.localeCompare(b.code),
  );
}
