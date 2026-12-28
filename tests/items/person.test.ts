// item-states (#494): nothing new for a person to do: no command or option is added for ids and states.
import { expect, test } from 'vitest';
import type { Command } from 'commander';
import { buildProgram } from '../../src/cli.js';

/** Every command with its options, as the program registers them before this change. */
const BEFORE = [
  "init --dry-run --json --risk",
  "validate --json --risk",
  "new --capability --corrects --implementer --max-rounds --no-guide --risk",
  "gate --json",
  "status --json",
  "instructions --json",
  // owner-prompts-json adds --prompt to show (its approved intent asks for it).
  "show --json --prompt",
  "approve --all --no-pr",
  "verify --affected --json --list --red --replay --results --since",
  "accept --no-pr",
  "verdict --all --no-pr",
  "loop --json",
  "block --item --lift --reason",
  "ledger --check --json",
  "decisions --all --change --context --json",
  // archive-after-merge adds --queue, --results and --no-run to archive (its approved intent and design ask for them).
  "archive --fresh --json --no-run --queue --results --undo",
  "guard --head",
  "hook",
  "hooks",
  "hooks install --base --ci-command --command --dry-run --pre-push",
  "hooks status --json",
  "skills",
  "skills install --dry-run",
  "skills status",
  "override --from --no-pr"
];

const walk = (cmd: Command, prefix: string): string[] =>
  cmd.commands.flatMap((c) => {
    const name = `${prefix}${c.name()}`;
    const options = c.options.map((o) => o.long ?? o.short ?? '').sort().join(' ');
    return [`${name} ${options}`.trim(), ...walk(c, `${name} `)];
  });

test('no command or option is added', () => {
  expect(walk(buildProgram(), '')).toEqual(BEFORE);
});
