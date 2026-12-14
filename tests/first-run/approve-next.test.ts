// first-run: after approving, you know what comes next.
import { expect, test, vi } from 'vitest';
import { flow2Files } from '../helpers/project.js';
import { repo } from '../helpers/remote.js';
import { approve } from './setup.js';

vi.setConfig({ testTimeout: 30_000 });

test('approve says what comes next on github', async () => {
  const r = repo(flow2Files('c1'));
  const result = await approve(r);
  expect(result.exitCode).toBe(0);
  const before = 'After you approve, a pull request opens. Merge it and pull: then the agent can start.';
  expect(result.shown).toContain(before);
  expect(result.shown.indexOf(before)).toBeLessThan(result.shown.indexOf('Your name'));
  expect(result.out).toContain('Next: merge https://github.com/o/r/pull/7, then git pull. Then the agent can start.');
});

test('approve says what comes next on the other routes', async () => {
  const local = repo(flow2Files('c1'), { remote: false });
  const a = await approve(local);
  expect(a.exitCode).toBe(0);
  expect(a.shown).toContain('After you approve, the decision counts in this project folder.');

  const command = repo({ ...flow2Files('c1'), 'ivk/config.yaml': 'version: 1\ndefault_risk: standard\npublish:\n  via: command\n  command: "true"\n' });
  const b = await approve(command);
  expect(b.exitCode).toBe(0);
  expect(b.shown).toContain('After you approve, "true" publishes it.');
  expect(b.out).toContain('When what it published reaches your checkout, the agent can start.');
});
