import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

describe('guided-intent', () => {
  test('the README describes the guided dialogue and the elicit guide', () => {
    const readme = read('docs/commands/new.md');
    expect(readme).toMatch(/guided dialogue/i);
    expect(readme).toContain('--no-guide');
    expect(readme).toContain('Ctrl+C');
    expect(readme).toMatch(/empty answer/i);
    expect(readme).toContain('instructions elicit');
  });

  test('no new runtime dependency and no network', () => {
    const pkg = JSON.parse(read('package.json')) as { dependencies: Record<string, string> };
    expect(Object.keys(pkg.dependencies).sort()).toEqual(['commander', 'yaml']);
    const guide = read('src/guide.ts');
    const imports = [...guide.matchAll(/from '([^']+)'/g)].map((m) => m[1]);
    expect(imports.every((i) => i.startsWith('node:') || i.startsWith('./'))).toBe(true);
    expect(imports.filter((i) => /^node:(https?|net|tls|dgram|child_process)$/.test(i))).toEqual([]);
    expect(guide).not.toMatch(/\bfetch\(/);
  });
});
