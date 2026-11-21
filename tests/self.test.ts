import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { runValidate } from '../src/commands/validate.js';

// OpenIntend is built with itself: its own intent files must always validate.
test("OpenIntend's own repository validates", () => {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const result = runValidate({ cwd: root, json: true });
  const out = JSON.parse(result.stdout);
  expect(out.errors).toBe(0);
  expect(out.files.length).toBeGreaterThan(0);
  expect(result.exitCode).toBe(0);
});
