import { isMap, isScalar, LineCounter, type Node, parseDocument, type YAMLMap } from 'yaml';
import type { Issue } from './intent/types.js';
import { asText, CLOSED_MAPS, type ConfigKey, UsageError } from './project.js';

export type { ConfigKey } from './project.js';

/** The Levenshtein distance between two keys. */
function distance(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    previous = current;
  }
  return previous[b.length];
}

/** The known name at the same level nearest to `name`, within edit distance 2. */
function nearest(name: string, candidates: string[]): string | undefined {
  let best: { name: string; distance: number } | undefined;
  for (const candidate of candidates) {
    const d = distance(name, candidate);
    if (d <= 2 && (best === undefined || d < best.distance)) best = { name: candidate, distance: d };
  }
  return best?.name;
}

/**
 * Check the text of `openintend/config.yaml` against the known keys: unknown keys,
 * not-read keys that are set, a `version` other than `1`, and each read key whose
 * reader refuses the value, with the message that reader gives. Every issue carries
 * the line of its key. `invalid` lists the read keys whose value is refused. A config
 * that does not parse, or is not a map, gives nothing: the commands report it.
 */
export function checkConfig(text: string, keys: readonly ConfigKey[]): { issues: Issue[]; invalid: string[] } {
  const lineCounter = new LineCounter();
  const doc = parseDocument(text, { lineCounter });
  if (doc.errors.length > 0 || !isMap(doc.contents)) return { issues: [], invalid: [] };
  const config = doc.toJS() as Record<string, unknown>;

  const byPath = new Map(keys.map((key) => [key.path, key]));
  const maps = new Set(keys.filter((k) => k.path.includes('.')).map((k) => k.path.split('.')[0]));
  const namesAt = (prefix: string): string[] => {
    const names = keys
      .map((k) => k.path)
      .filter((path) => (prefix === '' ? !path.includes('.') : path.startsWith(`${prefix}.`)))
      .map((path) => path.slice(prefix === '' ? 0 : prefix.length + 1));
    return prefix === '' ? [...names, ...maps] : names;
  };

  const issues: Issue[] = [];
  /** The key node of each path present in the config. */
  const nodes = new Map<string, Node>();
  const lineOf = (node: Node | undefined): number | undefined =>
    node?.range ? lineCounter.linePos(node.range[0]).line : undefined;

  const walk = (map: YAMLMap, prefix: string) => {
    for (const pair of map.items) {
      const keyNode = pair.key as Node | null;
      const name = isScalar(keyNode) ? asText(keyNode.value) : asText(keyNode?.toJSON());
      const path = prefix === '' ? name : `${prefix}.${name}`;
      if (keyNode) nodes.set(path, keyNode);
      const line = lineOf(keyNode ?? undefined);
      const known = byPath.get(path);
      if (known) {
        if (known.kind === 'not-read') {
          issues.push({
            level: 'warning',
            code: 'config-not-read',
            message: `"${path}" is not read by this version of Intent Verification Kit`,
            line,
          });
        }
      } else if (prefix === '' && maps.has(name)) {
        if (isMap(pair.value)) walk(pair.value, name);
      } else {
        const suggestion = nearest(name, namesAt(prefix));
        issues.push({
          // A key under `on:` would be a command nobody runs: an error (event-commands).
          level: CLOSED_MAPS.includes(prefix) ? 'error' : 'warning',
          code: 'config-unknown-key',
          message: `unknown key "${path}"${suggestion ? `: did you mean "${suggestion}"?` : ''}`,
          line,
        });
      }
    }
  };
  walk(doc.contents, '');

  if (nodes.has('version') && byPath.has('version') && config.version !== 1) {
    issues.push({
      level: 'warning',
      code: 'config-unknown-version',
      message: `version "${asText(config.version)}" is not one this version of Intent Verification Kit knows: use 1`,
      line: lineOf(nodes.get('version')),
    });
  }

  const invalid: string[] = [];
  for (const key of keys) {
    if (key.kind !== 'read' || !key.check) continue;
    try {
      key.check(config);
    } catch (cause) {
      if (!(cause instanceof UsageError)) throw cause;
      // The line of the deepest part of the key's path the config has: `loop: 5` is
      // refused on `loop`.
      const segments = key.path.split('.');
      let node: Node | undefined;
      for (let n = segments.length; n > 0 && node === undefined; n--) node = nodes.get(segments.slice(0, n).join('.'));
      invalid.push(key.path);
      issues.push({ level: 'error', code: 'config-invalid-value', message: cause.reason, line: lineOf(node) });
    }
  }

  issues.sort((a, b) => (a.line ?? 0) - (b.line ?? 0));
  return { issues, invalid };
}

/** The issues of a config text; see `checkConfig`. */
export function configIssues(text: string, keys: readonly ConfigKey[]): Issue[] {
  return checkConfig(text, keys).issues;
}
