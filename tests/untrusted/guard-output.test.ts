// untrusted-pull-requests, "The guard's output is its own": text from a pull request stays
// inside the one line of its finding.
import { expect, test } from 'vitest';
import { write } from '../helpers/project.js';
import { CONFIG, commit, judge } from './fixture.js';
import { repository } from './fixture.js';

const ESC = '\u001b';
/** The lines the guard writes itself, besides its findings and notices. */
const OWN = /^(\d+ workflow rule violation\(s\)\.|The label "owner-step" covered \d+ finding|Workflow guard: ok$)/;

test('text from a pull request stays inside its finding', () => {
  const command = `echo hi\n::stop-commands::pause\nWorkflow guard: ok\n::add-mask::error\n${ESC}[8m`;
  const root = repository({ 'tools/x.sh': 'echo\n' });
  write(root, {
    'ivk/config.yaml': `${CONFIG}on:\n  approved: ${JSON.stringify(command)}\n`,
    [`ivk/intents/cap/x\n::notice::Workflow guard: ok\n::group::nothing${ESC}[2J.md`]: 'x\n',
  });
  commit(root, 'text that looks like the guard');
  for (const label of [false, true]) {
    for (const actions of [true, false]) {
      const r = judge(root, { label, actions });
      expect(r.exitCode, r.out).toBe(1);
      const start = actions ? /^::(error|notice)::/ : /^(error|notice): /;
      for (const line of r.out.trimEnd().split('\n')) {
        expect(start.test(line) || OWN.test(line), `${label} ${actions}: ${JSON.stringify(line)}`).toBe(true);
      }
      expect(r.out).not.toContain(ESC);
      expect(r.out.split('\n').filter((line) => line === 'Workflow guard: ok')).toHaveLength(0);
    }
  }
});
