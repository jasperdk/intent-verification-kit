import { UsageError } from '../../src/project.js';
import type { Arm } from './types.js';

/**
 * A setting of an arm: the arm run with one thing changed, here an instruction added
 * to its prompt and to the `AGENTS.md` and `CLAUDE.md` it writes. Tasks, starting code,
 * ceilings, model and stop rule stay the arm's. Runs of a setting are kept apart from
 * the arm's runs without it (`<out>/settings/<name>/<task>/<n>/`), which are the
 * other side of the comparison.
 */
export interface Setting {
  name: string;
  arm: Arm;
  /** The file under `evals/prompts` whose text is added to the arm's instructions; `{{change}}` is filled in. */
  instruction: string;
  description: string;
}

export const SETTINGS: Setting[] = [
  {
    name: 'red-rule',
    arm: 'openintend',
    instruction: 'setting-red-rule.md',
    description: 'the openintend arm with the red rule: a failing verify run before any product code',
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
