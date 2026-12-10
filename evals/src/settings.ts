import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { UsageError } from '../../src/project.js';
import { SPEC_SKILL } from '../../src/skills.js';
import { git, openintend } from './in-workspace.js';
import { repoRoot } from './paths.js';
import type { AgentDefinition, AgentResult, Arm, Workspace } from './types.js';

/**
 * A setting of an arm: the arm run with one thing changed: an instruction, if it has one, added after
 * the arm's own (in its prompt and in the `AGENTS.md` and `CLAUDE.md` it writes; without
 * a setting both are byte for byte the arm's), and what `workspace` adds for the adapter.
 * Another change registers its settings in `SETTINGS` and its comparisons in
 * `COMPARISONS` (`report.ts`). Tasks, starting code,
 * ceilings, model and stop rule stay the arm's. Runs of a setting are kept apart from
 * the arm's runs without it (`<out>/settings/<name>/<task>/<n>/`), which are the
 * other side of the comparison.
 */
export interface Setting {
  name: string;
  arm: Arm;
  /** The file under `evals/prompts` whose text is added to the arm's instructions; `{{change}}` is filled in. Absent when the setting adds no instruction. */
  instruction?: string;
  description: string;
  /** Adds what the setting needs to the prepared workspace, for the adapter to read (the instruction is already in). */
  workspace?: (ws: Workspace) => Workspace;
  /** Flags the setting adds to a run's record from the agent's result (for instance: a second agent expected but not started). */
  flags?: (agent: AgentResult) => string[];
}

/**
 * The flag of a run whose use of second agents does not fit what it was run as: a
 * `verifier` run that never started `reviewer`, or a `self-review` run, or a run of the
 * `openintend` arm without a setting, that started any second agent. The verifier
 * comparisons count such a run and leave it out (`Comparison.leaveOut`).
 */
export const NOT_OF_SETTING = 'not a result of its setting';

const secondAgents = (agent: AgentResult): number => agent.secondAgents ?? 0;
const startedOne = (agent: AgentResult): string[] => (secondAgents(agent) > 0 ? [NOT_OF_SETTING] : []);

/**
 * Flags a run of an arm without a setting (the arm as it is, the other side of a
 * comparison) gets from the agent's result, like a setting's `flags`.
 */
export const ARM_FLAGS: Partial<Record<Arm, (agent: AgentResult) => string[]>> = {
  openintend: startedOne,
};

/**
 * The `verifier` setting's second agent: `reviewer`, with its own prompt and no tool
 * that writes, passed to the harness for that run only (`claude --agents`).
 */
export function verifierAgents(): Record<string, AgentDefinition> {
  return {
    reviewer: {
      description: 'Reviews a change against its intent and returns the missing scenarios and weak checks. Cannot change files.',
      prompt: readFileSync(join(repoRoot(), 'evals', 'prompts', 'reviewer.md'), 'utf8').trim(),
      tools: ['Read', 'Grep', 'Glob'],
    },
  };
}

/** Where the spec skill must be before a run of `spec-skill` starts: what Claude Code, the one harness the evals run, reads. */
export const SKILL_FILE = `.claude/skills/${SPEC_SKILL.name}/SKILL.md`;

/**
 * The flag of a `spec-skill` run in which the agent never took the skill up. Such a run
 * stays in the comparison: a skill that is not taken up is part of how well it works.
 */
export const SKILL_NOT_USED = 'spec skill not taken up';

/**
 * The spec skill in the prepared workspace, as a project gets it, and in the commit that
 * holds the rest of the setup. The file is looked for, because the command exits `0`
 * when the tool has no adapter to install for, and a run without it would read as one
 * that did not take the skill up.
 */
function withSpecSkill(ws: Workspace): Workspace {
  openintend(ws.root, ws.env, ['skills', 'install']);
  if (!existsSync(join(ws.root, SKILL_FILE))) throw new Error(`openintend skills install left no ${SKILL_FILE} in the workspace; the run would be one without the skill`);
  git(ws.root, ['add', '-A']);
  git(ws.root, ['commit', '-q', '--amend', '--no-edit']);
  return { ...ws, skills: [SPEC_SKILL.name] };
}

export const SETTINGS: Setting[] = [
  {
    name: 'red-rule',
    arm: 'openintend',
    instruction: 'setting-red-rule.md',
    description: 'the openintend arm with the red rule: a failing verify run before any product code',
  },
  // The two verifier settings carry `review.md` word for word and differ only in who carries it out.
  {
    name: 'self-review',
    arm: 'openintend',
    instruction: 'setting-self-review.md',
    description: 'the openintend arm reviewing its own spec against the intent and the diff before it archives',
    flags: startedOne,
  },
  {
    name: 'verifier',
    arm: 'openintend',
    instruction: 'setting-verifier.md',
    description: 'the openintend arm with the same review done by a second agent with a fresh context that cannot write',
    workspace: (ws: Workspace): Workspace => ({ ...ws, agents: verifierAgents() }),
    // Only a start of `reviewer` is the review; a built-in agent (Explore, general-purpose) is not.
    flags: (agent: AgentResult): string[] => ((agent.reviewerStarts ?? 0) === 0 ? [NOT_OF_SETTING] : []),
  },
  {
    name: 'spec-skill',
    arm: 'openintend',
    description: 'the openintend arm with the spec skill installed by `openintend skills install`, and no other difference',
    workspace: withSpecSkill,
    flags: (agent: AgentResult): string[] => ((agent.skillUses ?? 0) === 0 ? [SKILL_NOT_USED] : []),
  },
];

/** The setting named `name`; an unknown name is wrong usage. */
export function settingFor(name: string): Setting {
  const setting = SETTINGS.find((s) => s.name === name);
  if (setting === undefined) throw new UsageError(`unknown setting "${name}"; the settings are ${SETTINGS.map((s) => s.name).join(', ')}`);
  return setting;
}

/** A setting is run only in its own arm. */
export function checkSettingArms(setting: Setting, arms: Arm[]): void {
  const other = arms.filter((arm) => arm !== setting.arm);
  if (other.length > 0) throw new UsageError(`${setting.name} is a setting of the ${setting.arm} arm; it cannot run in ${other.join(', ')}`);
}
