import { join } from 'node:path';
import { defineConfig } from 'vitest/config';

// In CI, IVK_TEST_RESULTS names a folder: every vitest run, the suite's and the
// one inside the invariant-tests check, writes a JSON report there, from which
// `ivk verify --results` answers the canonical checks. Unset (locally), nothing
// is added.
// The earlier name is still read.
const results = process.env.IVK_TEST_RESULTS ?? process.env.OPENINTEND_TEST_RESULTS;

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    globalSetup: ['tests/helpers/build.ts'],
    ...(results === undefined || results === ''
      ? {}
      : {
          reporters: ['default', 'json'],
          outputFile: { json: join(results, `vitest-${process.pid}-${Date.now()}.json`) },
        }),
  },
});
