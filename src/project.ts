import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { parse as parseYaml } from 'yaml';
import { agentNext, fileHint, usage } from './hints.js';
import type { Risk } from './intent/types.js';

export const CONFIG_PATH = join('openintend', 'config.yaml');
export const RISKS: readonly Risk[] = ['low', 'standard', 'high'];

/**
 * A problem with how a command was called or with the project's own files: exit 2.
 * `hint` says what to do next and whose step it is (see `src/hints.ts`); `message` is
 * the reason and the hint, one line each. Every `UsageError` under `src/` and `adapters/`
 * has a hint (tests/hints/complete.test.ts); the evals' own errors may leave it out.
 */
export class UsageError extends Error {
  readonly reason: string;
  readonly hint: string;
  constructor(reason: string, hint = '') {
    super(hint === '' ? reason : `${reason}\n${hint}`);
    this.reason = reason;
    this.hint = hint;
  }
}

export interface CommandResult {
  exitCode: 0 | 1 | 2;
  stdout: string;
  stderr: string;
  /** For a refusal or usage error: the message without the hint, and the hint. */
  message?: string;
  hint?: string;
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
  if (!root) throw new UsageError(
      'No OpenIntend project found (looked for openintend/config.yaml)',
      agentNext('run the command inside an OpenIntend project, or make this folder one with openintend init'),
    );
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
  throw new UsageError(
    `Invalid risk "${asText(value)}" in ${source}: use low, standard or high`,
    fileHint(source, 'use low, standard or high as the risk'),
  );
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
    throw new UsageError(`Cannot read ${label}: ${reason}`, fileHint(label, 'make it valid YAML'));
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
      agentNext('set verify.timeout_seconds in openintend/config.yaml to a positive number of seconds'),
    );
  }
  // spawnSync treats 0 as no limit.
  return Math.max(1, Math.round(seconds * 1000));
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
    agentNext('set loop.max_rounds in openintend/config.yaml to a whole number above zero'),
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
    agentNext('set loop.no_progress_rounds in openintend/config.yaml to a whole number above zero'),
  );
}

/** The result of a caught UsageError: exit 2, the reason and the hint. */
export function usageFailure(cause: UsageError): CommandResult {
  return usage(cause.reason, cause.hint);
}

/** Run a command body, turning a UsageError into exit code 2. */
export function usageGuard(body: () => CommandResult): CommandResult {
  try {
    return body();
  } catch (cause) {
    if (cause instanceof UsageError) return usageFailure(cause);
    throw cause;
  }
}
