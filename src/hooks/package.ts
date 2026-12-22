import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/** A package.json as an object, or null when it is missing or not one. */
export function packageOf(path: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(readFileSync(path, 'utf8'));
    return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Whether the project folder's package.json lists ivk among its packages (machine-hooks). */
export function listsIvk(root: string): boolean {
  const pkg = packageOf(join(root, 'package.json'));
  return ['dependencies', 'devDependencies', 'optionalDependencies'].some((key) => {
    const deps = pkg?.[key];
    return typeof deps === 'object' && deps !== null && Object.hasOwn(deps, 'ivk');
  });
}
