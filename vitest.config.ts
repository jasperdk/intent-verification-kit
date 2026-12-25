import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// In CI, IVK_TEST_RESULTS names a folder: every vitest run, the suite's and the
// one inside the invariant-tests check, writes a JSON report there, from which
// `ivk verify --results` answers the canonical checks. Unset (locally), nothing
// is added.
const results = process.env.IVK_TEST_RESULTS;

// No background maintenance in any git repository a test makes: tests/helpers/gitconfig
// says why. The file also reaches the repository a push goes to, which the variables do
// not; the variables also reach a fixture that takes no config file.
const git = {
  GIT_CONFIG_SYSTEM: fileURLToPath(new URL('tests/helpers/gitconfig', import.meta.url)),
  GIT_CONFIG_COUNT: '1',
  GIT_CONFIG_KEY_0: 'maintenance.auto',
  GIT_CONFIG_VALUE_0: 'false',
};

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    // temp-root first: every temporary folder of the run, also of the processes tests
    // start, is made in one folder that is removed when the run ends (tests/helpers/temp-root.ts).
    // longest-files last, so that it ends first: when the run ends it names the ten test files that
    // took longest in the run's summary, where the run names one (in CI, never locally).
    globalSetup: ['tests/helpers/temp-root.ts', 'tests/helpers/build.ts', 'tests/helpers/longest-files.ts'],
    env: git,
    // Most tests start processes: on a busy machine they take longer than the default 5 s.
    // A test that hangs still fails, only later.
    testTimeout: 60_000,
    hookTimeout: 60_000,
    ...(results === undefined || results === ''
      ? {}
      : {
          reporters: ['default', 'json'],
          outputFile: { json: join(results, `vitest-${process.pid}-${Date.now()}.json`) },
        }),
  },
});
