import fc from 'fast-check';
import { test } from 'vitest';
import { parseDelta } from '../../src/intent/delta.js';
import { INTENT_SCHEMA, parseIntentFile } from '../../src/intent/intent-file.js';
import { parseIntent } from '../../src/intent/parse.js';
import { parseSectionDelta } from '../../src/intent/section-delta.js';
import { parseSections } from '../../src/intent/sections.js';
import { parseSpec, SPEC_SCHEMA } from '../../src/intent/spec-file.js';
import { readLedger } from '../../src/ledger.js';
import { UsageError } from '../../src/project.js';
import { checkInvariant } from './support/run.js';
import { anyText, ledgerText, markdownLike, nearlyValidMarkdown } from './support/text.js';

/** Every parser of a Markdown file: each must return a value for any text. */
function parseAll(text: string): void {
  parseIntentFile(text);
  parseIntent(text);
  parseSpec(text);
  parseDelta(text);
  for (const schema of [INTENT_SCHEMA, SPEC_SCHEMA]) {
    parseSections(text, schema);
    parseSectionDelta(text, schema);
  }
}

const show = ([text]: [string]) => JSON.stringify(text);

// parsers-total: a parser of an intent, a spec or a delta returns a value for any text.
test('parsers never throw on arbitrary text', () => {
  checkInvariant('parsers-total', fc.property(anyText, parseAll), { runs: 300, show });
});

test('parsers never throw on text made of the formats own words', () => {
  checkInvariant('parsers-total', fc.property(markdownLike, parseAll), { runs: 300, show });
});

test('parsers never throw on nearly valid files', () => {
  checkInvariant('parsers-total', fc.property(nearlyValidMarkdown, parseAll), { runs: 300, show });
});

// ledger-reader-total: the ledger reader returns its entries, or refuses the file as a
// broken project file (UsageError, exit 2). It never fails in another way.
test('the ledger reader returns entries or refuses the file as broken', () => {
  const reach = { read: 0, refused: 0 };
  checkInvariant(
    'ledger-reader-total',
    fc.property(fc.oneof(ledgerText, anyText), (text) => {
      try {
        readLedger(text);
        reach.read += 1;
      } catch (error) {
        if (!(error instanceof UsageError)) throw error;
        reach.refused += 1;
      }
    }),
    { runs: 300, reach, show },
  );
});
