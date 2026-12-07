import type { CommandResult } from '../project.js';
import { preToolUse, stop } from './claude-code.js';

/**
 * The harness adapters `openintend hook <harness> <event>` can run, by name. Together
 * with `claude-code.ts` and `installed.ts`, this is one of the named files allowed to be
 * specific to a harness (the loops constraint "No harness code in the product"). A new
 * harness is a new adapter file and a line here; the rules in `rules.ts` do not change.
 */
export type HookHandler = (input: string, env: NodeJS.ProcessEnv, cwd: string) => CommandResult;

export const ADAPTERS: Record<string, Record<string, HookHandler>> = {
  'claude-code': { 'pre-tool-use': preToolUse, stop },
};
