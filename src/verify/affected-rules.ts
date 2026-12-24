/**
 * The affected rules under `verify:` in `ivk/config.yaml` (verify-affected). Function
 * declarations only: `project.ts` names them in its list of keys and is imported here.
 */
import { patternProblem } from '../guard/zones.js';
import { agentNext } from '../hints.js';
import { asText, UsageError } from '../project.js';

/** A rule: a change to one of `paths` can affect only the checks whose test files `tests` match. */
export interface AffectedRule {
  paths: string[];
  tests: string[];
}

const RULE_KEYS = ['paths', 'tests'];

function invalid(what: string): UsageError {
  return new UsageError(
    `Invalid verify.affected in ivk/config.yaml: ${what}`,
    agentNext('set verify.affected in ivk/config.yaml to a list of rules, each a map with paths (path patterns) and tests (path patterns of test files)'),
  );
}

/** `verify.affected` of a parsed config: its rules, `[]` when none are declared. Throws the UsageError of a rule that cannot be read. */
export function affectedRulesOf(config: Record<string, unknown>): AffectedRule[] {
  const verify = config.verify;
  if (verify === null || typeof verify !== 'object' || Array.isArray(verify)) return [];
  const value = (verify as Record<string, unknown>).affected;
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) throw invalid(`it must be a list of rules, not "${asText(value)}"`);
  return value.map((entry: unknown, index): AffectedRule => {
    const at = `rule ${index + 1}`;
    if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) throw invalid(`${at} must be a map with paths and tests`);
    const e = entry as Record<string, unknown>;
    const unknown = Object.keys(e).filter((k) => !RULE_KEYS.includes(k));
    if (unknown.length > 0) throw invalid(`${at} has an unknown key ${unknown.join(', ')}: use paths and tests`);
    const patterns = (key: 'paths' | 'tests'): string[] => {
      const list = e[key];
      if (list === undefined || list === null) throw invalid(`${at} has no ${key}`);
      if (!Array.isArray(list)) throw invalid(`${at}: ${key} must be a list of path patterns`);
      for (const p of list as unknown[]) {
        const problem = patternProblem(p);
        if (problem !== null) throw invalid(`${at}: ${key}: ${problem}`);
      }
      return list as string[];
    };
    const paths = patterns('paths');
    if (paths.length === 0) throw invalid(`${at} has no paths`);
    return { paths, tests: patterns('tests') };
  });
}
