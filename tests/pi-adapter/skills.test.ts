import { expect, test, vi } from 'vitest';
import { agentsSkill } from '../../adapters/agents-skill.mjs';
import { cli } from '../helpers/cli.js';
import { fresh, PI_ONLY, piAdapter, read, SKILL } from './helpers.js';

vi.setConfig({ testTimeout: 30_000 });

test('the spec skill is written where Pi reads it', async () => {
  const skill = { name: 'ivk-spec', description: 'Write a spec.', body: '# Body\n' };
  expect((await piAdapter()).skillFile(skill, 'mark')).toEqual(agentsSkill(skill, 'mark'));
  for (const config of [PI_ONLY, 'version: 1\ndefault_risk: standard\nharnesses:\n  - pi\n  - codex\n']) {
    const root = fresh({}, config);
    const missing = cli(root, ['skills', 'status']);
    expect(missing.exitCode, config).toBe(1);
    expect(missing.stdout).toContain(SKILL);
    const installed = cli(root, ['skills', 'install']);
    expect(installed.exitCode, config).toBe(0);
    expect(installed.stdout.split(SKILL).length - 1, installed.stdout).toBe(1);
    expect(read(root, SKILL)).toMatch(/^---\nname: ivk-spec\ndescription: "[^\n]+"\n---\n/);
    const status = cli(root, ['skills', 'status']);
    expect(status.exitCode, config).toBe(0);
    expect(status.stdout).toMatch(/current/);
    expect(status.stdout.split(SKILL).length - 1, status.stdout).toBe(1);
    if (config !== PI_ONLY) expect(status.stdout).toMatch(/pi, codex ivk-spec/);
  }
});
