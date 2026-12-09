import fc from 'fast-check';
import { HIGH_OK, INTENT_OK, SPEC_OK, STANDARD_OK } from '../../helpers/project.js';

/**
 * Generators of text for the parsers and for project files: text of any characters,
 * text built from the words the formats use, and valid files with small damage.
 */

/** A delta against `INTENT_OK`, valid as the documentation (`docs/intents-and-specs.md`) describes one. */
export const INTENT_DELTA_OK =
  '# Delta: cap\n\n## MODIFIED Outcomes\n\n### Outcome: O\nSomething else is true.\n\n' +
  '## ADDED Constraints\n\n### Constraint: B\ny\n\n## REPLACED Out of Scope\nNothing more.\n';

/** A delta against `SPEC_OK`. */
export const SPEC_DELTA_OK =
  '# Spec delta: cap\n\n## MODIFIED Criteria\n\n### Criterion: C\nServes: O\nIt SHALL still work.\n\n' +
  '#### Scenario: S\n- GIVEN a\n- WHEN b\n- THEN c\n- CHECK: `check-s`\n\n' +
  '## REMOVED Constraint Checks\n\n### Constraint: A\nNo longer needed.\n';

/** An old-format delta, with item operations on criteria. */
export const OLD_DELTA_OK =
  '# Delta: cap\n\n## ADDED Criteria\n\n### Criterion: D\nIt SHALL also work.\n\n' +
  '#### Scenario: T\n- WHEN a\n- THEN b\n\n## REMOVED Constraints\n\n### Constraint: A\nWhy.\n';

export const VALID_MARKDOWN = [INTENT_OK, SPEC_OK, STANDARD_OK, HIGH_OK, INTENT_DELTA_OK, SPEC_DELTA_OK, OLD_DELTA_OK];

/** Text of any UTF-16 code units, so lone surrogates, control characters and a byte order mark occur. */
const codeUnits: fc.Arbitrary<string> = fc
  .array(
    fc.oneof(
      fc.integer({ min: 0, max: 0xffff }),
      fc.constantFrom(0x0000, 0x0009, 0x000a, 0x000d, 0x0020, 0x0023, 0x0060, 0xd800, 0xdfff, 0xfeff, 0xfffe),
    ),
    { maxLength: 200 },
  )
  .map((units) => String.fromCharCode(...units));

/** Text of any characters at all. */
export const anyText: fc.Arbitrary<string> = fc.oneof(
  fc.string({ unit: 'binary', maxLength: 200 }),
  fc.string({ unit: 'grapheme', maxLength: 200 }),
  codeUnits,
);

const HEADINGS = [
  'Intent', 'Domain Context', 'Outcomes', 'Constraints', 'Out of Scope', 'Ethical Considerations',
  'Success Criteria', 'Validation', 'Criteria', 'Constraint Checks', 'Assumptions',
  'Outcome: O', 'Outcome: o', 'Constraint: A', 'Criterion: C', 'Scenario: S', 'Assumption: X',
  'Outcome:', 'Criterion:', ': ', 'Spec: cap', 'Spec:', 'Delta: cap', 'Spec delta: cap', 'T',
  'ADDED Outcomes', 'MODIFIED Outcomes', 'REMOVED Constraints', 'REPLACED Intent', 'REPLACED Outcomes',
  'ADDED Criteria', 'MODIFIED Criteria', 'REMOVED Criteria', 'ADDED Constraint Checks', 'REMOVED Assumptions',
  'ADDED', 'RENAMED Outcomes', '',
];

const BODY_LINES = [
  '', '', 'why', 'It SHALL work.', 'It MUST work.', 'Serves: O', 'Serves: O, A', 'Serves:', 'Serves: nobody',
  '- GIVEN a', '- WHEN b', '- THEN c', 'WHEN a THEN b', '- AND d', 'GIVEN', '- given a',
  '- CHECK: `check-s`', '- CHECK: `a` `b`', '- CHECK: none (no command can)', '- CHECK: none', '- CHECK:',
  '- CHECK: ``', 'CHECK: `x`', '```', '```markdown', '~~~', '<!--', '-->', '<!-- note -->', '---', '\t', ' ',
  '\uFEFF', '> quoted', '    indented', '* item', '1. item',
];

const headingLine = fc
  .tuple(fc.integer({ min: 1, max: 6 }), fc.constantFrom(...HEADINGS), fc.constantFrom(' ', '', '  ', '\t'))
  .map(([level, name, gap]) => `${'#'.repeat(level)}${gap}${name}`);

const line = fc.oneof(
  { weight: 4, arbitrary: headingLine },
  { weight: 5, arbitrary: fc.constantFrom(...BODY_LINES) },
  { weight: 1, arbitrary: fc.string({ unit: 'binary', maxLength: 30 }) },
);

const newline = fc.constantFrom('\n', '\n', '\n', '\r\n', '\r');

/** Text made of the headings, list lines and markers the formats use, in any order. */
export const markdownLike: fc.Arbitrary<string> = fc
  .tuple(fc.array(line, { maxLength: 40 }), newline, fc.boolean())
  .map(([lines, eol, bom]) => (bom ? '\uFEFF' : '') + lines.join(eol));

type Damage =
  | { kind: 'delete' | 'double' | 'swap' | 'relevel' | 'fence' | 'comment'; at: number }
  | { kind: 'insert'; at: number; text: string }
  | { kind: 'crlf' | 'bom' | 'truncate'; at: number };

const damage: fc.Arbitrary<Damage> = fc.oneof(
  fc.record({ kind: fc.constantFrom('delete', 'double', 'swap', 'relevel', 'fence', 'comment'), at: fc.nat() }),
  fc.record({ kind: fc.constant('insert'), at: fc.nat(), text: line }),
  fc.record({ kind: fc.constantFrom('crlf', 'bom', 'truncate'), at: fc.nat() }),
) as fc.Arbitrary<Damage>;

function apply(text: string, d: Damage): string {
  const lines = text.split('\n');
  const i = lines.length === 0 ? 0 : d.at % lines.length;
  switch (d.kind) {
    case 'delete':
      lines.splice(i, 1);
      return lines.join('\n');
    case 'double':
      lines.splice(i, 0, lines[i] ?? '');
      return lines.join('\n');
    case 'swap': {
      const j = (i + 1) % lines.length;
      [lines[i], lines[j]] = [lines[j] ?? '', lines[i] ?? ''];
      return lines.join('\n');
    }
    case 'relevel':
      // Move the next heading at or after the line one level up or down.
      for (let k = 0; k < lines.length; k++) {
        const at = (i + k) % lines.length;
        if (lines[at].startsWith('#')) {
          lines[at] = d.at % 2 === 0 ? `#${lines[at]}` : lines[at].slice(1);
          break;
        }
      }
      return lines.join('\n');
    case 'fence':
      lines.splice(i, 0, '```');
      return lines.join('\n');
    case 'comment':
      lines.splice(i, 0, '<!--');
      return lines.join('\n');
    case 'insert':
      lines.splice(i, 0, d.text);
      return lines.join('\n');
    case 'crlf':
      return lines.join('\r\n');
    case 'bom':
      return `\uFEFF${text}`;
    case 'truncate':
      return text.slice(0, d.at % (text.length + 1));
  }
}

/** A valid file with one to four small damages: the text an edit gone wrong leaves behind. */
export function nearly(valid: readonly string[]): fc.Arbitrary<string> {
  return fc
    .tuple(fc.constantFrom(...valid), fc.array(damage, { minLength: 1, maxLength: 4 }))
    .map(([text, damages]) => damages.reduce(apply, text));
}

export const nearlyValidMarkdown = nearly(VALID_MARKDOWN);

/** Any of the three kinds of Markdown text. */
export const markdownText: fc.Arbitrary<string> = fc.oneof(anyText, markdownLike, nearlyValidMarkdown);

/** A value a YAML file could hold where a string, a list or a map was expected. */
const looseValue = fc.oneof(
  fc.constantFrom(null, true, false, 0, 1, 2, 3, -1, 1.5, '', 'f', 'cap', 'low', 'standard', 'high', 'human', 'agent:test', 'intent', 'accept', 'reopen'),
  fc.jsonValue({ maxDepth: 2 }),
);

/**
 * YAML for a project file: a map of the keys the file uses with loose values, as JSON
 * (which is YAML), or a valid file with damage, or any text.
 */
export function yamlText(keys: readonly string[], valid: readonly string[]): fc.Arbitrary<string> {
  const map = fc
    .dictionary(fc.constantFrom(...keys), fc.oneof(looseValue, fc.array(fc.dictionary(fc.constantFrom(...keys, 'seq', 'n', 'by', 'at', 'step', 'digest', 'base', 'decision', 'ok'), looseValue, { maxKeys: 6 }), { maxLength: 3 })), { maxKeys: keys.length })
    .map((value) => JSON.stringify(value, null, 1));
  return fc.oneof({ weight: 3, arbitrary: map }, { weight: 2, arbitrary: nearly(valid) }, { weight: 1, arbitrary: anyText }, { weight: 1, arbitrary: fc.jsonValue({ maxDepth: 2 }).map((v) => JSON.stringify(v)) });
}

/** Ledger text: lines of JSON objects of every version, other JSON, and lines that are not JSON. */
export const ledgerText: fc.Arbitrary<string> = fc
  .array(
    fc.oneof(
      { weight: 5, arbitrary: fc.dictionary(fc.constantFrom('v', 'type', 'id', 'change', 'date', 'risk', 'verdict', 'corrects', 'review'), looseValue, { maxKeys: 6 }).map((o) => JSON.stringify(o)) },
      { weight: 2, arbitrary: fc.jsonValue({ maxDepth: 1 }).map((v) => JSON.stringify(v)) },
      { weight: 1, arbitrary: fc.constantFrom('', ' ', '{', '}', 'null', '[]', '{"v":3', '\uFEFF{}') },
      { weight: 1, arbitrary: fc.string({ unit: 'binary', maxLength: 20 }) },
    ),
    { maxLength: 8 },
  )
  .chain((lines) => newline.map((eol) => lines.join(eol)));
