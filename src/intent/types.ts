export const ELEMENTS = [
  'Intent',
  'Domain Context',
  'Success Criteria',
  'Validation',
  'Constraints',
  'Ethical Considerations',
] as const;

export type ElementName = (typeof ELEMENTS)[number];

export type Risk = 'low' | 'standard' | 'high';

export interface Scenario {
  name: string;
  body: string;
  line: number;
}

export interface Criterion {
  name: string;
  body: string;
  scenarios: Scenario[];
  line: number;
}

export interface Constraint {
  name: string;
  body: string;
  line: number;
}

export interface Heading {
  level: number;
  text: string;
  line: number;
}

export interface IntentDoc {
  title: string | null;
  elements: Partial<Record<ElementName, { body: string; line: number }>>;
  criteria: Criterion[];
  constraints: Constraint[];
  duplicateElements: ElementName[];
  /** Every heading that is not the title, an element, or a correctly placed item. */
  otherHeadings: Heading[];
}

export interface Issue {
  level: 'error' | 'warning';
  code: string;
  message: string;
  line?: number;
}
