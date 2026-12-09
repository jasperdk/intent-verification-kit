// Prepares a copy of the handover example for running a loop recipe of docs/loops.md by
// hand: the change is opened, its intent approved, its first spec written, and the
// code is the first attempt that fails a check. It runs only when RECIPE_DIR names
// a folder that does not exist yet:
//
//   RECIPE_DIR=/tmp/handover-loop npx vitest run tests/recipes/prepare.test.ts
//
// The approval is the labelled test reviewer's, as in every test. A recipe is then run
// in that folder with a real harness, and printed in docs/loops.md with the version it
// was run on.
import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { REPO } from '../helpers/build.js';
import { approveIntentAs, cli } from '../helpers/cli.js';

const dir = process.env.RECIPE_DIR;
const ID = 'shift-handover';

test.skipIf(!dir)('a copy of the handover example, approved and ready to loop', () => {
  const root = dir as string;
  expect(existsSync(root), `${root} exists already`).toBe(false);
  cpSync(join(REPO, 'examples/handover'), root, { recursive: true });
  const change = join(root, 'openintend/changes', ID);

  expect(cli(root, ['new', ID, '--capability', ID, '--implementer', 'agent:example', '--max-rounds', '6']).exitCode).toBe(0);
  cpSync(join(root, 'drafts/intent.md'), join(change, 'intents', ID, 'intent.md'));
  approveIntentAs(root, ID);
  mkdirSync(join(change, 'specs', ID), { recursive: true });
  cpSync(join(root, 'drafts/spec-first.md'), join(change, 'specs', ID, 'spec.md'));

  expect(cli(root, ['validate']).exitCode).toBe(0);
  expect(cli(root, ['gate', ID, 'intent']).exitCode).toBe(0);
  // There is work left: the first attempt fails a check, and the loop says continue.
  expect(cli(root, ['verify', ID]).exitCode).toBe(1);
  expect(cli(root, ['status', ID]).stdout).toContain(`Next (implementer): openintend verify ${ID}`);
  // Six starts of the built binary and the example's own tests.
}, 60_000);
