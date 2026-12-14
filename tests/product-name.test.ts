// The change product-name named the product Intent Verification Kit and the command `ivk`;
// full-rename took the earlier names out of current use. What stays of product-name here:
// no name the CLI has had lets an agent record an owner's decision, and the dated
// documents are as they were written. The rest is in tests/full-rename/.
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { checkCommand } from '../src/hooks/rules.js';
import { OWNER_COMMANDS } from '../src/process-rules.js';
import { REPO, repoFile } from './helpers/docs.js';

describe('every process rule holds under every name', () => {
  const NAMES = [
    'ivk', 'bin/ivk.js', './ivk', 'node bin/ivk.js', 'node ./bin/ivk.js', 'npx ivk', 'npx --yes ivk', 'npx --no-install ivk', 'npx -p ivk ivk', 'npm exec -- ivk',
    'npx intent-verification-kit', 'openintend', 'bin/openintend.js', 'node bin/openintend.js', 'node dist/cli.js', 'npx openintend', 'npx --no-install openintend',
  ];
  const OWNER_CALLS = [
    'approve demo', 'approve demo intent', 'approve --all', 'accept demo', 'review demo', 'verdict demo met', 'fidelity demo --review',
    'override demo intents/cap/intent.md --from /tmp/x',
  ];

  test.each(NAMES)('an owner-only command is refused: %s', (name) => {
    for (const command of OWNER_COMMANDS) expect(checkCommand(`${name} ${command} demo`), command).toMatch(/Rule 1/);
    for (const call of OWNER_CALLS) {
      expect(checkCommand(`${name} ${call}`), call).toMatch(/Rule 1/);
      expect(checkCommand(`cd x && sh -c "${name} ${call}"`), call).toMatch(/Rule 1/);
    }
    for (const call of ['verify demo', 'archive demo', 'loop demo', 'fidelity demo', 'hooks install']) expect(checkCommand(`${name} ${call}`), call).toBeNull();
  });
});

test('dated documents and the links to earlier CI runs are as they were', () => {
  const digests = JSON.parse(repoFile('tests/fixtures/dated-documents.json')) as Record<string, string>;
  expect(Object.keys(digests).length).toBeGreaterThan(150);
  const now = Object.fromEntries(
    Object.keys(digests).map((path) => [path, existsSync(join(REPO, path)) ? createHash('sha256').update(repoFile(path)).digest('hex').slice(0, 16) : 'gone']),
  );
  expect(now).toEqual(digests);
  for (const run of ['47805192197', '47814675559']) expect(repoFile('docs/ci.md')).toContain(`https://github.com/Simplicitdk/OpenIntend/actions/runs/${run}`);
});
