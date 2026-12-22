import { readFileSync } from 'node:fs';

/**
 * Which build a kit is: its version, stamp included, the commit it was built from and
 * whether that tree had changes. `commit` and `modified` are `null` when the kit carries no
 * identity it can show: a plain `npm pack`, a publish, a build outside git, a broken record.
 * The identity is a claim by whoever packed or built, not a proof, and only `--version`
 * reads it: no hook, gate or guard decision depends on it.
 */
export interface BuildIdentity {
  version: string;
  commit: string | null;
  modified: boolean | null;
}

/** Characters of the commit in a stamped version (scripts/build-identity.mjs stamps the same). */
const SHORT = 12;

/** A version without its build metadata: what every comparison of versions reads. */
export function plainVersion(version: string): string {
  return version.split('+')[0];
}

/** `{ commit, modified }` when `value` is a full commit and a boolean, else `null`. */
function identityOf(value: unknown): { commit: string; modified: boolean } | null {
  if (typeof value !== 'object' || value === null) return null;
  const { commit, modified } = value as { commit?: unknown; modified?: unknown };
  if (typeof commit !== 'string' || !/^[0-9a-f]{40}$/.test(commit) || typeof modified !== 'boolean') return null;
  return { commit, modified };
}

function readJson(url: URL): unknown {
  try {
    return JSON.parse(readFileSync(url, 'utf8'));
  } catch {
    return null;
  }
}

/**
 * The identity of this kit, read from its own files and never from git: the `buildIdentity`
 * of its package.json (a kit the pack command stamped), else `dist/build.json` (the record of
 * a clone's last `npm run build`), else none.
 */
export function readBuildIdentity(
  packageUrl: URL = new URL('../package.json', import.meta.url),
  recordUrl: URL = new URL('./build.json', import.meta.url),
): BuildIdentity {
  const pkg = readJson(packageUrl) as { version?: unknown; buildIdentity?: unknown } | null;
  const plain = plainVersion(typeof pkg?.version === 'string' ? pkg.version : '0.0.0');
  const identity = identityOf(pkg?.buildIdentity) ?? identityOf(readJson(recordUrl));
  if (identity === null) return { version: plain, commit: null, modified: null };
  const version = `${plain}+${identity.commit.slice(0, SHORT)}${identity.modified ? '.modified' : ''}`;
  return { version, ...identity };
}
