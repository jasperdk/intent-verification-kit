import { expect, test, vi } from 'vitest';
import { approveIntentAs, cli } from '../helpers/cli.js';
import { flow2Files, project, snapshot, write } from '../helpers/project.js';

// These tests start processes (git, the CLI, a stub): on a busy machine they take longer than the default 5 s.
vi.setConfig({ testTimeout: 30_000 });

const C = 'openintend/changes/c1';
/** A run that says it passed while one of its two checks failed. */
const CONTRADICTS =
  'runs:\n  - n: 1\n    at: 2026-12-01T10:00:00.000Z\n    by: verify\n    intent: i\n    spec: s\n' +
  '    checks: 2\n    passed: 1\n    failed: 1\n    unchecked: 0\n    ok: true\n';

test('every command that reads verify.yaml exits 2 on a run whose ok disagrees with its counts', () => {
  const root = project(flow2Files('c1'));
  approveIntentAs(root, 'c1');
  write(root, { [`${C}/verify.yaml`]: CONTRADICTS });
  const before = snapshot(root);
  for (const args of [['gate', 'c1', 'archive'], ['status', 'c1'], ['loop', 'c1'], ['verify', 'c1'], ['archive', 'c1']]) {
    const r = cli(root, args);
    expect(r.exitCode, args.join(' ')).toBe(2);
    expect(r.stderr, args.join(' ')).toContain(`${C}/verify.yaml: run 1: ok is true but 1 of 2 checks failed`);
  }
  expect(snapshot(root)).toEqual(before);
});
