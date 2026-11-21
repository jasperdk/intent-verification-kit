import { expect, test } from 'vitest';
import { buildProgram } from '../src/cli.js';

test('program is named openintend and has a version', () => {
  const p = buildProgram();
  expect(p.name()).toBe('openintend');
  expect(p.version()).toMatch(/^\d+\.\d+\.\d+/);
});
