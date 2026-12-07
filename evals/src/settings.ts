import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { repoRoot } from './paths.js';
import type { AgentDefinition, Setting } from './types.js';

/**
 * The settings of the `openintend` arm. `baseline` is the arm as it runs today;
 * `self-review` and `verifier` add one paragraph to its instructions, which carries the
 * same review instruction (`prompts/review.md`) word for word and differs only in who
 * carries it out. Nothing here is part of the product: it lives in the evals' prompts
 * and adapter only.
 */
export const SETTINGS: readonly Setting[] = ['baseline', 'self-review', 'verifier'];

/** The flag of a run whose use of second agents does not match its setting; such a run is counted and left out of its setting. */
export const NOT_OF_SETTING = 'not a result of its setting';

const prompt = (name: string): string => readFileSync(join(repoRoot(), 'evals', 'prompts', name), 'utf8').trim();

/** The paragraph a setting adds to the `openintend` arm's instructions; empty for `baseline`. */
export function settingParagraph(setting: Setting): string {
  if (setting === 'baseline') return '';
  return prompt(`${setting}.md`).split('{{instruction}}').join(prompt('review.md'));
}

/**
 * The second agents a setting offers the harness: in `verifier` only, `reviewer`, with a
 * prompt of its own and no tool that writes. It is started by the harness's Agent tool,
 * so it begins with a fresh context.
 */
export function settingAgents(setting: Setting): Record<string, AgentDefinition> | undefined {
  if (setting !== 'verifier') return undefined;
  return {
    reviewer: {
      description: 'Reviews a change against its intent and returns the missing scenarios and weak checks. Cannot change files.',
      prompt: prompt('reviewer.md'),
      tools: ['Read', 'Grep', 'Glob'],
    },
  };
}

/** True when a run is not a result of its setting: a `verifier` run that started no second agent, or another setting's run that started one. */
export function notOfSetting(setting: Setting, secondAgents: number): boolean {
  return setting === 'verifier' ? secondAgents === 0 : secondAgents > 0;
}
