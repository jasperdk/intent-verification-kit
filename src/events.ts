import { join } from 'node:path';
import {
  CONFIG_PATH,
  type EventName,
  eventCommandsOf,
  eventMapOf,
  readYaml,
  UsageError,
  verifyTimeoutMsOf,
} from './project.js';
import type { Risk } from './intent/types.js';
import { type CheckResult, shellRunner } from './verify/run.js';

/**
 * Event commands: the shell commands a project names per event under `on:` in
 * `openintend/config.yaml`. A step fires its event as its last act, after it has
 * written everything it records; each command reads the event as JSON on stdin, runs
 * from the project root with the time limit of a check, and can never change the
 * step: a failure is a warning, and the step's own output and exit code stand.
 */

/** Runs one event command with its payload on stdin; tests may pass their own. */
export type EventRunner = (command: string, cwd: string, timeoutMs: number, input: string) => CheckResult;

const runShell: EventRunner = (command, cwd, timeoutMs, input) => shellRunner(command, cwd, timeoutMs, undefined, input);

/** One event command that ran. `exitCode` is null when it was stopped or never started. */
export interface EventRun {
  event: EventName;
  command: string;
  exitCode: number | null;
  timedOut: boolean;
}

export interface Fired {
  /** Each command that ran, in order. */
  runs: EventRun[];
  /** One stderr text per failed command, or one when the `on:` map cannot be used. */
  warnings: string[];
  /** Whether config.yaml has an `on:` key: then `--json` output lists `events`. */
  configured: boolean;
}

/** What every payload holds before the fields of its event. */
export interface EventBase {
  change: string;
  risk: Risk;
  at: string;
}

const indent = (text: string) => text.split('\n').map((line) => `    ${line}`).join('\n');

/** Whether `config.yaml` at `root` has an `on:` key, usable or not; false when the config cannot be read. */
export function hasEventMap(root: string): boolean {
  try {
    const on = readYaml(join(root, CONFIG_PATH), 'openintend/config.yaml').on;
    return on !== undefined && on !== null;
  } catch {
    return false;
  }
}

/**
 * Run the commands of `event`, each with the payload on stdin. Never throws: a config
 * it cannot use runs nothing and gives one warning.
 */
export function fireEvent(
  root: string,
  event: EventName,
  base: EventBase,
  fields: Record<string, unknown>,
  runner: EventRunner = runShell,
): Fired {
  const configured = hasEventMap(root);
  if (!configured) return { runs: [], warnings: [], configured };
  let commands: string[];
  let timeoutMs: number;
  try {
    const config = readYaml(join(root, CONFIG_PATH), 'openintend/config.yaml');
    eventMapOf(config);
    commands = eventCommandsOf(config, event);
    timeoutMs = verifyTimeoutMsOf(config);
  } catch (cause) {
    if (!(cause instanceof UsageError)) throw cause;
    return { runs: [], warnings: [`event ${event}: no event command ran: ${cause.reason}`], configured };
  }

  const payload = `${JSON.stringify({ version: 1, event, change: base.change, risk: base.risk, at: base.at, ...fields })}\n`;
  const runs: EventRun[] = [];
  const warnings: string[] = [];
  for (const command of commands) {
    const result = runner(command, root, timeoutMs, payload);
    const timedOut = result.status === 'timed out';
    runs.push({ event, command, exitCode: result.exitCode, timedOut });
    if (result.exitCode === 0 && !timedOut) continue;
    const how = timedOut
      ? `timed out after ${timeoutMs / 1000}s`
      : result.exitCode === null
        ? 'could not start'
        : `exited ${result.exitCode}`;
    const head = `event ${event}: "${command}" ${how}`;
    warnings.push(result.tail === '' ? head : `${head}\n${indent(result.tail)}`);
  }
  return { runs, warnings, configured };
}

/** A step's stderr with the event warnings after it. */
export function withWarnings(stderr: string, fired: Fired | readonly Fired[]): string {
  const all = (Array.isArray(fired) ? fired : [fired]) as Fired[];
  return [stderr, ...all.flatMap((f) => f.warnings)].filter((text) => text !== '').join('\n');
}

/** The `events` key of a step's `--json` output: present only with an `on:` map. */
export function eventsKey(fired: Fired | null, root: string): { events?: EventRun[] } {
  if (fired !== null) return fired.configured ? { events: fired.runs } : {};
  return hasEventMap(root) ? { events: [] } : {};
}
