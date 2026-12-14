// untrusted-pull-requests, "A notice says what the label covered": a notice names each added
// record, who it says made it, and the approved files changed beside it.
import { expect, test } from 'vitest';
import { approveIntentAs } from '../helpers/cli.js';
import { flow2Files, INTENT_OK, write } from '../helpers/project.js';
import { commit, judge, repository } from './fixture.js';

test('a notice names the added record and the files changed beside it', () => {
  const root = repository({ ...flow2Files('one', { capability: 'c1' }), ...flow2Files('two', { capability: 'c2' }) }, undefined, {
    prepare: (r) => approveIntentAs(r, 'two', 'test:reviewer', new Date('2026-12-01T10:00:00.000Z')),
  });
  // The owner's own record, which the label is for.
  approveIntentAs(root, 'one', 'The Owner', new Date('2026-12-14T09:00:00.000Z'));
  commit(root, 'approve one');
  // Pushed after the label: another approved intent edited, and an approval for it.
  write(root, { 'ivk/changes/two/intents/c2/intent.md': INTENT_OK.replace('Something is true', 'Something else') });
  approveIntentAs(root, 'two', 'Someone Else', new Date('2026-12-14T10:30:00.000Z'));
  commit(root, 'pushed after the label');

  const r = judge(root, { label: true });
  expect(r.exitCode, r.out).toBe(0);
  const notice = r.out.split('\n').find((line) => line.startsWith('notice: ivk/changes/two/change.yaml'));
  expect(notice, r.out).toBeDefined();
  expect(notice).toContain('Someone Else');
  expect(notice).toContain('2026-12-14T10:30:00.000Z');
  expect(notice).toContain('ivk/changes/two/intents/c2/intent.md');
  const own = r.out.split('\n').find((line) => line.startsWith('notice: ivk/changes/one/change.yaml'));
  expect(own).toContain('The Owner');
  expect(own).not.toContain('intents/c1/intent.md');
});
