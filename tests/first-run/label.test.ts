// first-run: a missing label does not stop an approval.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
// @ts-expect-error: a plain ES module without types
import { check } from '../../adapters/claude-code/index.mjs';
import { loadChange } from '../../src/change/load.js';
import { flow2Files, project } from '../helpers/project.js';
import { repo } from '../helpers/remote.js';
import { approve } from './setup.js';

vi.setConfig({ testTimeout: 30_000 });

test('a missing label is created by the owner step', async () => {
  const r = repo(flow2Files('c1'));
  writeFileSync(join(r.base, 'labels.json'), '[{"name":"bug"}]');
  const result = await approve(r);
  expect(result.exitCode).toBe(0);
  const calls = r.ghCalls();
  const create = calls.findIndex((c) => c.startsWith('label create owner-step'));
  const pr = calls.findIndex((c) => c.startsWith('pr create'));
  expect(create).toBeGreaterThan(-1);
  expect(pr).toBeGreaterThan(create);
  expect(calls[pr]).toMatch(/--label owner-step$/);
});

test('a label that cannot be created is printed', async () => {
  const r = repo(flow2Files('c1'));
  writeFileSync(join(r.base, 'labels.json'), '[]');
  const result = await approve({ ...r, env: { ...r.env, GH_LABEL_CREATE_EXIT: '1' } });
  expect(result.exitCode).toBe(0);
  expect(loadChange(r.root, 'c1').approvals).toHaveLength(1);
  const label = result.out.indexOf('gh label create owner-step');
  const pr = result.out.indexOf('gh pr create');
  expect(label).toBeGreaterThan(-1);
  expect(pr).toBeGreaterThan(label);
  expect(r.ghCalls().some((c) => c.startsWith('pr create'))).toBe(false);
});

test('an existing label is left alone', async () => {
  const r = repo(flow2Files('c1'));
  const result = await approve(r);
  expect(result.exitCode).toBe(0);
  expect(r.ghCalls().some((c) => c.startsWith('label create'))).toBe(false);
  expect(r.ghCalls().some((c) => c.startsWith('pr create'))).toBe(true);
});

test('the hook refuses an agent that creates the label', () => {
  const root = project();
  const bash = (command: string): string | null => check({ tool_name: 'Bash', tool_input: { command } }, root);
  const refused = (command: string) => expect(bash(command) ?? 'let through', command).toMatch(/owner-step/);
  refused('gh label create owner-step');
  refused('gh label create owner-step --color 0E8A16 --description x');
  refused('gh api repos/o/r/labels -f name=owner-step');
  refused('gh api -X POST repos/o/r/labels -f name=owner-step -f color=0E8A16');
  expect(bash('gh label create bug')).toBeNull();
  expect(bash('gh label list')).toBeNull();
});
