import { ARTEFACTS, instructionsFor } from './templates.js';

/**
 * What an agent in an OpenIntend project is told: the process rules, the owner's
 * commands and the agent's commands. `openintend init` writes it into AGENTS.md as the
 * instructions block. The working rules come from `instructionsFor('loop')`, the text
 * `openintend instructions loop` prints, so the block and that command cannot drift
 * apart. The rules keep the numbers the hooks cite in their refusals ("Rule 1", ...).
 */

/** The commands that record an owner's decision; an agent never runs them. */
export const OWNER_COMMANDS = ['approve', 'accept', 'verdict', 'fidelity --review'] as const;

/** The commands an agent runs on a change, with what each is for. */
export const AGENT_COMMANDS: readonly { command: string; usage: string; what: string }[] = [
  { command: 'gate', usage: 'openintend gate <change> intent', what: 'is the intent approved? Exit 0 means you may build.' },
  { command: 'status', usage: 'openintend status <change>', what: 'where the change stands and whose step is next.' },
  { command: 'validate', usage: 'openintend validate', what: 'checks intents, specs and deltas; must exit 0.' },
  { command: 'verify', usage: 'openintend verify <change>', what: "runs the checks of the change's spec and writes fidelity.md." },
  { command: 'loop', usage: 'openintend loop <change>', what: 'may you stop? Exit 0 stop, exit 1 keep working.' },
  { command: 'block', usage: 'openintend block <change> --reason "<text>"', what: 'hands the change back to the owner, and you stop.' },
  { command: 'archive', usage: 'openintend archive <change>', what: 'publishes a verified change, when nobody must accept it first.' },
];

/** The process rules, numbered as the hooks cite them. */
export const PROCESS_RULES: readonly string[] = [
  '**Never record an approval, an acceptance, a review or a verdict.** ' +
    OWNER_COMMANDS.map((c) => `\`openintend ${c}\``).join(', ').replace(/, ([^,]*)$/, ' and $1') +
    ' belong to the owner and need an interactive terminal. Do not run them, script them or pipe ' +
    'answers into them, and do not write `approvals:` or `reviews:` into a `change.yaml`. When a step ' +
    'needs the owner, stop and say which command they need to run.',
  '**Never edit the approved files of an open change.** In `openintend/changes/<id>/` these are ' +
    '`change.yaml` and everything under `intents/` (for a change without `flow: 2`, also `design.md` ' +
    'and `tasks.md`). They are approved by hash: an edit closes the gates. If one looks wrong, stop and ' +
    'say so instead of fixing it. One exception: when another archive moved an item the change names and ' +
    'so closed its `intent` gate (`canonical changed`), correct its `intents/` to fit; a person approves again.',
  '**Check the gate before implementing.** `openintend gate <change> intent` must exit 0 (`tasks` in ' +
    'place of `intent` for a change without `flow: 2`). If it does not, stop.',
  '**Never edit by hand** `openintend/ledger.jsonl`, `openintend/intents/**`, ' +
    "`openintend/changes/archive/**` or a change's `loop.yaml`. The CLI writes them.",
];

export const BLOCK_BEGIN =
  '<!-- openintend:begin (written by "openintend init", which replaces the text between these markers: edit outside them) -->';
export const BLOCK_END = '<!-- openintend:end -->';

/** The instructions block, markers included, without a trailing newline. */
export function instructionsBlock(): string {
  const loop = instructionsFor('loop');
  return [
    BLOCK_BEGIN,
    '## OpenIntend',
    '',
    'This project uses OpenIntend: work is built from an intent the owner approved, and the',
    '`openintend` CLI checks that it was. These instructions bind only an agent that cooperates',
    'with them. What checks the rules is the hooks and the CI guard, where the project has',
    'installed them.',
    '',
    '### Rules that are never broken',
    '',
    ...PROCESS_RULES.map((rule, i) => `${i + 1}. ${rule}`),
    '',
    '### Working on a change',
    '',
    'A change lives in `openintend/changes/<id>/`. Read its intents before writing code. Write',
    'its spec in `specs/<capability>/spec.md`: criteria, scenarios and checks that show the',
    'intent holds.',
    '',
    ...AGENT_COMMANDS.map((c) => `- \`${c.usage}\`: ${c.what}`),
    '',
    'Run `openintend verify <change>` until it passes, then `openintend status <change>`. When it',
    'names a step of the owner, stop and say so; otherwise run `openintend archive <change>`.',
    '',
    '### Working in a loop',
    '',
    loop.purpose,
    '',
    ...loop.rules.map((rule) => `- ${rule}`),
    '',
    '`openintend instructions <artefact>` prints how to write each file, with its template:',
    `${ARTEFACTS.map((a) => `\`${a}\``).join(', ')}.`,
    BLOCK_END,
  ].join('\n');
}
