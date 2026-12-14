// first-run: the README says what follows an approval.
import { expect, test } from 'vitest';
import { words } from '../helpers/cli.js';
import { section } from '../helpers/docs.js';
import { readme } from './setup.js';

test('the readme says what follows an approval', () => {
  const brief = words(section(readme(), 'The workflow in brief'));
  const first = brief.indexOf('ivk approve');
  expect(first).toBeGreaterThan(-1);
  // Where it first names the approval: the pull request, merge, pull, then the agent.
  expect(brief.slice(first, first + 400)).toMatch(/pull request[^.]*\.[^.]*[Mm]erge it and pull[^.]*then the agent can start/);
});
