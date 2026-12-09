import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { parse as parseYaml } from 'yaml';
import type { Risk } from './intent/types.js';
import { shellWords, type TestRunner, VITEST } from './verify/selection.js';

export const CONFIG_PATH = join('openintend', 'config.yaml');
export const RISKS: readonly Risk[] = ['low', 'standard', 'high'];

/** A problem with how a command was called or with the project's own files: exit 2. */
export class UsageError extends Error {}

export interface CommandResult {
  exitCode: 0 | 1 | 2;
  stdout: string;
  stderr: string;
}

/** The nearest folder at or above `cwd` that contains `openintend/config.yaml`. */
export function findProjectRoot(cwd: string): string | null {
  let dir = resolve(cwd);
  for (;;) {
    if (existsSync(join(dir, CONFIG_PATH))) return dir;
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

export function requireProjectRoot(cwd: string): string {
  const root = findProjectRoot(cwd);
  if (!root) throw new UsageError('No OpenIntend project found (looked for openintend/config.yaml)');
  return root;
}

/**
 * A value read from a project file, as text for a message or a key. String() throws for
 * some values a YAML or JSON file can hold (a map with a `toString` key that is not a
 * function), so text stays as it is, simple values are named, and anything else is
 * shown as JSON.
 */
export function asText(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value === null || typeof value !== 'object') return `${value as number | boolean | bigint | null | undefined}`;
  try {
    return JSON.stringify(value) ?? 'a value';
  } catch {
    return 'a value';
  }
}

export function asRisk(value: unknown, source: string): Risk {
  if (typeof value === 'string' && (RISKS as readonly string[]).includes(value)) {
    return value as Risk;
  }
  throw new UsageError(`Invalid risk "${asText(value)}" in ${source}: use low, standard or high`);
}

export function higherRisk(a: Risk, b: Risk): Risk {
  return RISKS.indexOf(a) >= RISKS.indexOf(b) ? a : b;
}

export function readYaml(file: string, label: string): Record<string, unknown> {
  try {
    const data: unknown = parseYaml(readFileSync(file, 'utf8'));
    return data !== null && typeof data === 'object' ? (data as Record<string, unknown>) : {};
  } catch (cause) {
    const reason = cause instanceof Error ? cause.message.split('\n')[0] : String(cause);
    throw new UsageError(`Cannot read ${label}: ${reason}`);
  }
}

export function defaultRisk(root: string): Risk {
  const config = readYaml(join(root, CONFIG_PATH), 'openintend/config.yaml');
  return config.default_risk === undefined
    ? 'standard'
    : asRisk(config.default_risk, 'openintend/config.yaml');
}

/** The time limit per check command: `verify.timeout_seconds` in config.yaml, default 600. */
export function verifyTimeoutMs(root: string): number {
  const config = readYaml(join(root, CONFIG_PATH), 'openintend/config.yaml');
  const verify = config.verify;
  if (verify === undefined || verify === null) return 600_000;
  const seconds = typeof verify === 'object' ? (verify as Record<string, unknown>).timeout_seconds : verify;
  if (seconds === undefined && typeof verify === 'object') return 600_000;
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds <= 0) {
    throw new UsageError(
      `Invalid verify.timeout_seconds "${asText(seconds)}" in openintend/config.yaml: use a positive number of seconds`,
    );
  }
  // spawnSync treats 0 as no limit.
  return Math.max(1, Math.round(seconds * 1000));
}

const RUNNER_KEYS = ['name', 'prefix', 'name_option', 'name_match', 'report', 'report_format'];

/**
 * The test runners of the project: the built-in Vitest runner, then the entries of
 * `verify.test_runners` in config.yaml in order. A setting that cannot be used is a
 * broken project file, reported before any check runs.
 */
export function testRunners(root: string): TestRunner[] {
  const config = readYaml(join(root, CONFIG_PATH), 'openintend/config.yaml');
  const verify = config.verify;
  if (verify === null || typeof verify !== 'object' || Array.isArray(verify)) return [VITEST];
  const list = (verify as Record<string, unknown>).test_runners;
  if (list === undefined || list === null) return [VITEST];
  const broken = (what: string) => new UsageError(`Invalid verify.test_runners in openintend/config.yaml: ${what}`);
  if (!Array.isArray(list)) throw broken('it must be a list of runner settings');
  const runners: TestRunner[] = [VITEST];
  list.forEach((entry: unknown, index) => {
    const at = `entry ${index + 1}`;
    if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) throw broken(`${at} must be a map`);
    const e = entry as Record<string, unknown>;
    const label = typeof e.name === 'string' ? `${at} (${e.name})` : at;
    const unknown = Object.keys(e).filter((k) => !RUNNER_KEYS.includes(k));
    if (unknown.length > 0) throw broken(`${label} has an unknown key ${unknown.join(', ')}: use ${RUNNER_KEYS.join(', ')}`);
    for (const key of ['name', 'prefix', 'report', 'report_format']) {
      if (e[key] === undefined || e[key] === null) throw broken(`${label} has no ${key}`);
    }
    if (typeof e.name !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_.+]*(-[A-Za-z0-9_.+]+)*$/.test(e.name)) {
      throw broken(`${label}: name must be one word`);
    }
    const prefix = typeof e.prefix === 'string' ? shellWords(e.prefix) : { error: 'not text' };
    if ('error' in prefix || prefix.words.length === 0) {
      throw broken(`${label}: prefix must be words sh would not expand (${'error' in prefix ? prefix.error : 'it is empty'})`);
    }
    const words = (key: string, value: unknown): string[] => {
      if (!Array.isArray(value) || !value.every((w) => typeof w === 'string')) throw broken(`${label}: ${key} must be a list of words`);
      return value as string[];
    };
    const nameOption = e.name_option === undefined || e.name_option === null ? [] : words('name_option', e.name_option);
    if (!nameOption.every((o) => /^--?[A-Za-z0-9][-A-Za-z0-9_]*$/.test(o))) throw broken(`${label}: name_option must list options such as -k or --grep`);
    const nameMatch = e.name_match === undefined || e.name_match === null ? 'regex' : e.name_match;
    if (nameMatch !== 'regex' && nameMatch !== 'substring') throw broken(`${label}: name_match "${asText(nameMatch)}" is not regex or substring`);
    const report = words('report', e.report);
    if (!report.some((w) => w.includes('{file}'))) throw broken(`${label}: report must hold {file}, where the report is written`);
    if (e.report_format !== 'junit' && e.report_format !== 'json') {
      throw broken(`${label}: report_format "${asText(e.report_format)}" is not junit or json`);
    }
    const runner: TestRunner = { name: e.name, prefix: prefix.words, nameOption, nameMatch, report, reportFormat: e.report_format };
    const same = (a: string[], b: string[]) => a.length === b.length && a.every((w, i) => w === b[i]);
    if (same(runner.prefix, VITEST.prefix)) throw broken(`${label}: prefix "${runner.prefix.join(' ')}" is the built-in Vitest runner's`);
    const clash = runners.find((r) => r.name === runner.name);
    if (clash) throw broken(`${label} has the same name as ${clash === VITEST ? 'the built-in vitest runner' : `another entry, ${clash.name}`}`);
    const twin = runners.find((r) => same(r.prefix, runner.prefix));
    if (twin) throw broken(`${label} has the same prefix as ${twin.name}`);
    runners.push(runner);
  });
  return runners;
}

/** The round budget `new` gives a change: `loop.max_rounds` in config.yaml, default 20. */
export function loopMaxRounds(root: string): number {
  const config = readYaml(join(root, CONFIG_PATH), 'openintend/config.yaml');
  const loop = config.loop;
  if (loop === undefined || loop === null) return 20;
  const isMapping = typeof loop === 'object' && !Array.isArray(loop);
  if (isMapping && !('max_rounds' in loop)) return 20;
  const rounds = isMapping ? (loop as Record<string, unknown>).max_rounds : undefined;
  if (typeof rounds === 'number' && Number.isInteger(rounds) && rounds > 0) return rounds;
  throw new UsageError(
    isMapping
      ? `Invalid loop.max_rounds "${asText(rounds)}" in openintend/config.yaml: use a whole number above zero`
      : 'loop: in openintend/config.yaml must be a map with loop.max_rounds, a whole number above zero',
  );
}

/**
 * How many rounds in a row with the same failing checks stop a loop for no progress:
 * `loop.no_progress_rounds` in config.yaml, default 3. Read when the loop is asked.
 */
export function loopNoProgressRounds(root: string): number {
  const config = readYaml(join(root, CONFIG_PATH), 'openintend/config.yaml');
  const loop = config.loop;
  if (loop === undefined || loop === null) return 3;
  const isMapping = typeof loop === 'object' && !Array.isArray(loop);
  if (isMapping && !('no_progress_rounds' in loop)) return 3;
  const rounds = isMapping ? (loop as Record<string, unknown>).no_progress_rounds : undefined;
  if (typeof rounds === 'number' && Number.isInteger(rounds) && rounds > 0) return rounds;
  throw new UsageError(
    isMapping
      ? `Invalid loop.no_progress_rounds "${asText(rounds)}" in openintend/config.yaml: use a whole number above zero`
      : 'loop: in openintend/config.yaml must be a map with loop.no_progress_rounds, a whole number above zero',
  );
}

/** Run a command body, turning a UsageError into exit code 2. */
export function usageGuard(body: () => CommandResult): CommandResult {
  try {
    return body();
  } catch (cause) {
    if (cause instanceof UsageError) return { exitCode: 2, stdout: '', stderr: cause.message };
    throw cause;
  }
}
