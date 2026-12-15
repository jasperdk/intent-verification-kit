// opencode-adapter: the spec skill where opencode reads project skills.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { skillFile as claudeSkill } from '../../adapters/claude-code/index.mjs';
import { cli } from '../helpers/cli.js';
import { fresh, oc } from './helpers.js';

vi.setConfig({ testTimeout: 30_000 });

const SKILL = '.agents/skills/ivk-spec/SKILL.md';

test('skills install writes the opencode skill and status reports it', () => {
  const root = fresh({}, '[opencode]');
  const before = cli(root, ['skills', 'status']);
  expect(before.exitCode).toBe(1);
  expect(before.stdout).toMatch(/opencode.*missing|missing.*\.agents\/skills\/ivk-spec/);
  const install = cli(root, ['skills', 'install']);
  expect(install.exitCode, install.stderr).toBe(0);
  expect(install.stdout).toContain(SKILL);
  expect(readFileSync(join(root, SKILL), 'utf8')).toMatch(/^---\nname: ivk-spec\ndescription: /);
  const after = cli(root, ['skills', 'status']);
  expect(after.exitCode, after.stdout).toBe(0);
  expect(after.stdout).toMatch(/current/);
});

test("the opencode skill is Claude Code's text at the agents path", async () => {
  const { skillFile } = await oc();
  const skill = {
    name: 'ivk-spec',
    description: 'Write a spec: "quoted"',
    body: '# Body\n',
  };
  const mine = skillFile(skill, 'mark');
  const theirs = claudeSkill(skill, 'mark');
  expect(mine.path).toBe(SKILL);
  expect(theirs.path).not.toBe(SKILL);
  expect(mine.text).toBe(theirs.text);
});
