import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { inZone } from '../../src/guard/zones.js';
import type { AffectedRule } from '../../src/verify/affected.js';
import { selectedTests } from '../../scripts/ci-scope.mjs';

// The reach of a test file, for this repository's affected rules (verify-affected): what a
// change can alter of its outcome. It extends the rule of ci-skips-unchanged-code
// (`selectedTests`), which names the tests that read the repository: those cannot be bounded.

/** What running the built program, or loading the package, reaches: everything the package ships. */
export const PRODUCT = ['src/**', 'adapters/**', 'bin/**', 'schemas/**', 'package.json'];

const SOURCE = /\.(ts|mts|cts|js|mjs|cjs)$/;

/** The file a relative import names: `.js` may stand for `.ts`. */
function target(root: string, from: string, spec: string): string {
  const path = relative(root, resolve(dirname(join(root, from)), spec)).split(sep).join('/');
  const found = [path, path.replace(/\.js$/, '.ts'), path.replace(/\.mjs$/, '.mts'), `${path}.ts`].find(
    (c) => existsSync(join(root, c)) && statSync(join(root, c)).isFile(),
  );
  return found ?? path;
}

/** Every file under a folder, as project-relative paths. */
function filesUnder(root: string, dir: string): string[] {
  const at = join(root, dir);
  if (!existsSync(at)) return [dir];
  if (!statSync(at).isDirectory()) return [dir];
  return readdirSync(at, { withFileTypes: true }).flatMap((e) =>
    e.name === 'node_modules' || e.name === '.git' ? [] : e.isDirectory() ? filesUnder(root, `${dir}/${e.name}`) : [`${dir}/${e.name}`],
  );
}

export interface Reach {
  /** The paths a change to which can alter the test's outcome; the product's patterns stand for the product. */
  paths: Set<string>;
  /** Why the reach cannot be bounded; empty when it can. */
  unbounded: string[];
}

/**
 * The reach of a test file that does not read the repository: every file it imports, followed
 * through imports (statically, or by `import()` of a literal); every file under what a
 * `new URL('<literal>', import.meta.url)` inside tests/ names; and, for a URL that names the
 * built program (`bin/`, `dist/`) or a module of the package, the product. A URL leaving tests/
 * elsewhere is one `selectedTests` judges: a test it does not select uses no such name.
 */
export function reachOf(root: string, file: string): Reach {
  const paths = new Set<string>();
  const unbounded: string[] = [];
  const queue = [file];
  const seen = new Set<string>();
  while (queue.length > 0) {
    const f = queue.shift()!;
    if (seen.has(f)) continue;
    seen.add(f);
    paths.add(f);
    if (/^(src|adapters|bin|schemas)\//.test(f)) {
      for (const p of PRODUCT) paths.add(p);
      continue;
    }
    if (!SOURCE.test(f) || !existsSync(join(root, f))) continue;
    const text = readFileSync(join(root, f), 'utf8');
    const specs = [
      ...[...text.matchAll(/(?:import|export)\s+(?:type\s+)?[^'"`;]*?\s+from\s+(['"])(\.{1,2}\/[^'"]+)\1/g)].map((m) => m[2]!),
      ...[...text.matchAll(/import\s+(['"])(\.{1,2}\/[^'"]+)\1/g)].map((m) => m[2]!),
      ...[...text.matchAll(/import\(\s*(['"])(\.{1,2}\/[^'"]+)\1\s*\)/g)].map((m) => m[2]!),
    ];
    for (const spec of specs) queue.push(target(root, f, spec));
    for (const m of text.matchAll(/\bimport\(\s*(?!['"][^'"`]*['"]\s*\))([^)]*)\)/g)) unbounded.push(`${f} imports a computed path (${m[1]!.trim()})`);
    for (const m of text.matchAll(/new URL\(\s*(['"`])([^'"`]+)\1\s*,\s*import\.meta\.url\s*\)/g)) {
      // A template with a `${...}` part names something in the folder its fixed part ends in.
      const literal = m[2]!.includes('${') ? m[2]!.slice(0, m[2]!.indexOf('${')).replace(/[^/]*$/, '') || '.' : m[2]!;
      const to = relative(root, resolve(dirname(join(root, f)), literal)).split(sep).join('/');
      if (/^(bin|dist)(\/|$)/.test(to)) for (const p of PRODUCT) paths.add(p);
      else if (to === 'tests' || to.startsWith('tests/')) for (const p of filesUnder(root, to)) paths.add(p);
    }
  }
  return { paths, unbounded };
}

/** The test files a rule names: tracked `*.test.ts` files under tests/ that match one of its `tests` patterns. */
export function namedBy(rule: AffectedRule, testFiles: readonly string[]): string[] {
  return testFiles.filter((f) => inZone(rule.tests, f) !== undefined);
}

/**
 * Every problem of the rules: a named test that reads the repository (`selectedTests`), a reach
 * that cannot be bounded, or a path of a reach (the test file itself aside) outside the rule's paths.
 */
export function ruleProblems(root: string, rules: readonly AffectedRule[], testFiles: readonly string[]): string[] {
  const reading = new Set<string>(selectedTests(root));
  const problems: string[] = [];
  rules.forEach((rule, i) => {
    for (const test of namedBy(rule, testFiles)) {
      const at = `rule ${i + 1}: ${test}`;
      if (reading.has(test)) {
        problems.push(`${at} reads the repository, so no rule may name it`);
        continue;
      }
      const reach = reachOf(root, test);
      for (const why of reach.unbounded) problems.push(`${at}: its reach cannot be bounded: ${why}`);
      for (const path of [...reach.paths].sort()) {
        if (path === test) continue;
        if (inZone(rule.paths, path) === undefined && !rule.paths.includes(path)) problems.push(`${at} reaches ${path}, outside the rule's paths`);
      }
    }
  });
  return problems;
}
