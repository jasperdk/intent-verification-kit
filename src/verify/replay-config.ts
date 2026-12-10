/**
 * The settings of a replay under `verify:` in `openintend/config.yaml`. Function
 * declarations only: `project.ts` names them in its list of keys and is imported here.
 */
import { patternProblem } from '../guard/zones.js';
import { agentNext } from '../hints.js';
import { asText, readConfig, UsageError } from '../project.js';

type Config = Record<string, unknown>;

/** The value of `verify.<key>`; `undefined` without one, and under the short form `verify: <seconds>`. */
function setting(config: Config, key: string): unknown {
  const verify = config.verify;
  if (verify === null || typeof verify !== 'object' || Array.isArray(verify)) return undefined;
  return (verify as Config)[key] ?? undefined;
}

function invalid(key: string, what: string, use: string): UsageError {
  return new UsageError(`Invalid verify.${key} in openintend/config.yaml: ${what}`, agentNext(`set verify.${key} in openintend/config.yaml to ${use}`));
}

/** `verify.test_paths`: the globs of the files that are the test side; `[]` when none are named. */
export function testPathsOf(config: Config): string[] {
  const value = setting(config, 'test_paths');
  if (value === undefined) return [];
  const use = 'a list of path patterns, relative to the project root';
  if (!Array.isArray(value)) throw invalid('test_paths', `it must be a list of path patterns, not "${asText(value)}"`, use);
  for (const pattern of value as unknown[]) {
    const problem = patternProblem(pattern);
    if (problem !== null) throw invalid('test_paths', problem, use);
  }
  return value as string[];
}

/** `verify.replay_setup`: the command run in each temporary checkout before its checks, or `null`. */
export function replaySetupOf(config: Config): string | null {
  const value = setting(config, 'replay_setup');
  if (value === undefined) return null;
  if (typeof value !== 'string' || value.trim() === '') throw invalid('replay_setup', `"${asText(value)}" is not a command`, 'one shell command');
  return value;
}

/** `verify.replay_required`: whether `archive` asks for a passing replay; false when omitted. */
export function replayRequiredOf(config: Config): boolean {
  const value = setting(config, 'replay_required');
  if (value === undefined) return false;
  if (typeof value !== 'boolean') throw invalid('replay_required', `"${asText(value)}" is not true or false`, 'true or false');
  return value;
}

export interface ReplaySettings {
  testPaths: string[];
  setup: string | null;
  required: boolean;
}

export function replaySettings(root: string): ReplaySettings {
  const config = readConfig(root);
  return { testPaths: testPathsOf(config), setup: replaySetupOf(config), required: replayRequiredOf(config) };
}
