import { expect, test } from 'vitest';
import { buildProgram } from '../src/cli.js';

test('program is named ivk and has a version', () => {
  const p = buildProgram();
  expect(p.name()).toBe('ivk');
  expect(p.version()).toMatch(/^\d+\.\d+\.\d+/);
});
