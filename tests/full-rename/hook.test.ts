// full-rename: the tool-call hook protects the project folder under both names, so that
// neither name is unprotected before, during or after the move.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { installHooks } from '../../src/hooks/installed.js';
import { checkWrite } from '../../src/hooks/rules.js';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, INTENT_OK, project, write } from '../helpers/project.js';
import { asBefore, movedWorkflowText, NEW, NEW_WORKFLOW, OLD, OLD_WORKFLOW } from './fixture.js';

/** A project with a binding intent, an archived change and an approved open change; under the old names unless `moved`. */
function prepared(moved: boolean): string {
  const root = project({ [`${NEW}/intents/cap/intent.md`]: INTENT_OK, [`${NEW}/changes/archive/2026-01-01-x/design.md`]: 'd\n', ...flow2Files('demo') });
  approveIntentAs(root, 'demo');
  installHooks(root, {});
  if (!moved) asBefore(root);
  return root;
}

test('a protected file is refused under both folder names', () => {
  for (const moved of [false, true]) {
    const root = prepared(moved);
    for (const folder of [OLD, NEW]) {
      const where = `${moved ? 'moved' : 'not moved'}, ${folder}/`;
      expect(checkWrite(root, `${folder}/ledger.jsonl`, 'x'), where).toMatch(/Rule 4/);
      expect(checkWrite(root, `${folder}/intents/cap/intent.md`, 'x'), where).toMatch(/Rule 4/);
      expect(checkWrite(root, `${folder}/changes/archive/2026-01-01-x/design.md`, 'x'), where).toMatch(/Rule 4/);
      expect(checkWrite(root, `${folder}/changes/demo/loop.yaml`, 'x'), where).toMatch(/Rule 4/);
      expect(checkWrite(root, `${folder}/changes/demo/intents/cap/intent.md`, 'x'), where).toMatch(/Rule 2/);
      expect(checkWrite(root, `${folder}/changes/demo/design.md`, 'x'), where).toBeNull();
    }
  }
  // The guard workflow under its new name is a hook file like the old one.
  const root = prepared(true);
  expect(checkWrite(root, NEW_WORKFLOW, 'name: something else\n')).toMatch(/hook/i);
  // With both names there, each is compared with what it held: one cannot stand in for the other.
  write(root, { [OLD_WORKFLOW]: readFileSync(join(root, NEW_WORKFLOW), 'utf8').replaceAll('.ivk-pr', '.openintend-pr') });
  expect(checkWrite(root, NEW_WORKFLOW, 'name: something else\n')).toMatch(/hook/i);
  const old = prepared(false);
  write(old, { [NEW_WORKFLOW]: movedWorkflowText('npx --no-install ivk') });
  expect(checkWrite(old, OLD_WORKFLOW, 'name: something else\n')).toMatch(/hook/i);
});
