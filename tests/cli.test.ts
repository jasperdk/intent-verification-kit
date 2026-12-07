import { expect, test } from 'vitest';
import { buildProgram } from '../src/cli.js';

test('program is named openintend and has a version', () => {
  const p = buildProgram();
  expect(p.name()).toBe('openintend');
  expect(p.version()).toMatch(/^\d+\.\d+\.\d+/);
});

/** Every command as it was registered before `init` was added: arguments, then option flags. */
const BEFORE_INIT: Record<string, [string, string]> = {
  validate: ['[path]', '--risk <class> | --json'],
  new: ['<id>', '--risk <class> | --implementer <who> | --capability <path> | --corrects <change> | --max-rounds <n> | --no-guide'],
  gate: ['<change> <step>', '--json'],
  status: ['[change]', '--json'],
  instructions: ['<artefact>', '--json'],
  show: ['<name>', '--json'],
  approve: ['[change] [step]', '--all | --no-pr'],
  verify: ['[change]', '--json | --results <path>'],
  accept: ['<change>', '--no-pr'],
  review: ['<change>', ''],
  verdict: ['<change> [verdict]', '--no-pr'],
  loop: ['<change>', '--json'],
  block: ['<change>', '--reason <text> | --item <name> | --lift'],
  ledger: ['', '--json'],
  fidelity: ['<change>', '--review | --no-pr'],
  archive: ['<change>', '--json | --fresh'],
};

test('every command but init is registered with the arguments and options it had', () => {
  const registered: Record<string, [string, string]> = {};
  for (const command of buildProgram().commands) {
    registered[command.name()] = [
      command.registeredArguments.map((a) => (a.required ? `<${a.name()}>` : `[${a.name()}]`)).join(' '),
      command.options.map((o) => o.flags).join(' | '),
    ];
  }
  const { init, ...others } = registered;
  expect(others).toEqual(BEFORE_INIT);
  expect(init).toEqual(['', '--risk <class> | --dry-run | --json']);
});
