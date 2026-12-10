// Tests of the old name `openintend review`, which records nothing and points to
// `openintend accept`. The tests of accept are in accept.test.ts.
import { expect, test, vi } from 'vitest';
import { runReview } from '../../src/commands/review.js';
import { cli } from '../helpers/cli.js';
import { changeFiles, flow2Files, INTENT_OK, project, snapshot, SPEC_UNCHECKED } from '../helpers/project.js';
import { makeVerified } from '../helpers/workflow.js';
import { withoutHint } from '../helpers/hints.js';

// These tests start processes (git, the CLI, a stub): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

const HIGH_INTENT = `${INTENT_OK}## Out of Scope\nNothing else.\n## Ethical Considerations\nNobody is harmed.\n`;

// The old name

const LINE = '"openintend review" is now "openintend accept": run "openintend accept c1"';

test('the old word on an intent-driven change: one line naming accept, exit 2, nothing recorded', () => {
  const root = project(flow2Files('c1', { risk: 'high', intent: HIGH_INTENT, spec: SPEC_UNCHECKED }));
  makeVerified(root, 'c1');
  const before = snapshot(root);
  const r = runReview({ cwd: root, change: 'c1' });
  expect({ ...r, stderr: withoutHint(r.stderr) }).toEqual({ exitCode: 2, stdout: '', stderr: LINE });
  expect(withoutHint(r.stderr).split('\n')).toHaveLength(1);
  expect(snapshot(root)).toEqual(before);
});

test('the old word through the CLI asks nothing, with or without a terminal, and records nothing', () => {
  const root = project(flow2Files('c1', { risk: 'high', intent: HIGH_INTENT, spec: SPEC_UNCHECKED }));
  const before = snapshot(root);
  const r = cli(root, ['review', 'c1'], 'Ada\n1\n1\n');
  expect(r.exitCode).toBe(2);
  expect(r.stdout).toBe('');
  expect(withoutHint(r.stderr).trim()).toBe(LINE);
  expect(snapshot(root)).toEqual(before);
});

test('the old word on an earlier-workflow change still points at fidelity --review', () => {
  const root = project(changeFiles('c1', { risk: 'high' }));
  const r = runReview({ cwd: root, change: 'c1' });
  expect(r.exitCode).toBe(1);
  expect(withoutHint(r.stderr)).toBe('"c1" is not an intent-driven change: use "openintend fidelity c1 --review"');
});

test('the old word is not in the list of commands', () => {
  const root = project({});
  const help = cli(root, ['--help']).stdout;
  expect(help).not.toMatch(/^ {2}review\b/m);
  expect(help).toMatch(/^\s+accept\b/m);
});
