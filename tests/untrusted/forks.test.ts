// untrusted-pull-requests, "Forks wait for this": a guard workflow that fetches a fork's files
// also judges a pull request again when its target changes, which this change adds.
import { expect, test } from 'vitest';
import { workflowText } from '../../src/hooks/installed.js';
import { PREFIX } from './fixture.js';

test("a workflow that fetches a fork's files also judges a new target", () => {
  const text = workflowText(PREFIX);
  const trigger = /^ {4}types: \[(.*)\]$/m.exec(text)?.[1].split(', ') ?? [];
  // Whether or not this version fetches a fork's files yet, the trigger is there first.
  expect(trigger).toContain('edited');
  if (text.includes('allow-unsafe-pr-checkout')) expect(trigger).toContain('edited');
});
