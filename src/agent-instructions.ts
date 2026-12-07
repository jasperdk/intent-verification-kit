import { ARTEFACTS, instructionsFor } from './templates.js';

/*
 * The instructions block `openintend init` writes into AGENTS.md. It is built from
 * what the CLI itself uses, so that an agent is not told one thing and held to
 * another: the loop rules are the ones `openintend instructions loop` prints, the
 * artefacts are the ones `openintend instructions` accepts, and the owner's commands
 * and the paths never edited by hand are the lists below, which
 * tests/agent-instructions.test.ts gives to the hook one by one.
 */

/** The marker lines: `init` finds its own text between them and leaves the rest of the file alone. */
export const BLOCK_BEGIN = '<!-- BEGIN OPENINTEND: written by "openintend init"; text between these markers is replaced -->';
export const BLOCK_END = '<!-- END OPENINTEND -->';

/** The command that installs the hooks. `init` names it as a next step and never runs it. */
export const HOOKS_INSTALL = 'openintend hooks install';

/** The line that keeps a project's files the same bytes on every platform. */
export const GITATTRIBUTES_LINE = 'openintend/** text eol=lf';

/** Commands that record the owner's decision: an agent never runs them. */
export const OWNER_COMMANDS = [
  { command: 'approve', usage: 'openintend approve <change>', records: 'an approval' },
  { command: 'accept', usage: 'openintend accept <change>', records: 'an acceptance' },
  { command: 'verdict', usage: 'openintend verdict <change>', records: 'a verdict' },
] as const;

/** The approved files of an open change: approved by hash, so any edit closes the gate. */
export const APPROVED_FILES = ['openintend/changes/<id>/change.yaml', 'openintend/changes/<id>/intents/**'] as const;

/** Paths only the CLI writes. */
export const NEVER_EDITED = [
  { path: 'openintend/ledger.jsonl', why: 'the ledger; only `openintend archive` appends to it' },
  { path: 'openintend/intents/**', why: 'the canonical intents and specs; only `openintend archive` writes them' },
  { path: 'openintend/changes/archive/**', why: 'finished changes; only `openintend archive` writes them' },
  {
    path: 'openintend/changes/<id>/loop.yaml',
    why: 'the record of a change\'s loop; only `openintend loop` and `openintend block` write it',
  },
] as const;

/** The commands an agent runs on a change, in the order it meets them. */
export const AGENT_COMMANDS = [
  { command: 'status', usage: 'openintend status <change>', does: 'says where the change stands and what the next step is.' },
  {
    command: 'gate',
    usage: 'openintend gate <change> intent',
    does: 'says whether the intent is approved: exit `0` open, exit `1` closed.',
  },
  { command: 'validate', usage: 'openintend validate', does: 'checks the intents, specs and deltas you wrote.' },
  {
    command: 'verify',
    usage: 'openintend verify <change>',
    does: 'runs the checks of the spec and writes `fidelity.md`; exit `0` only when every check passed.',
  },
  {
    command: 'loop',
    usage: 'openintend loop <change>',
    does: 'says whether you may stop: exit `0` stop, exit `1` keep working, and the line it prints names the next step.',
  },
  {
    command: 'block',
    usage: 'openintend block <change> --reason "<text>"',
    does: 'hands the change back to the owner when you cannot go on; then stop.',
  },
  {
    command: 'archive',
    usage: 'openintend archive <change>',
    does: 'publishes a verified change, when `openintend status <change>` names it as the next step.',
  },
] as const;

const list = (items: readonly string[]) =>
  items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;
const code = (text: string) => `\`${text}\``;

/** The instructions block, from its begin marker to its end marker, without a final newline. */
export function instructionsBlock(): string {
  const owner = OWNER_COMMANDS.map((entry) => code(entry.usage));
  return [
    BLOCK_BEGIN,
    '## OpenIntend',
    '',
    'This section is written by `openintend init`. Run `openintend init` again to bring it up to date;',
    'do not edit it by hand. Text outside its two marker lines is not OpenIntend\'s and is left alone.',
    '',
    'This project uses OpenIntend. A change lives in `openintend/changes/<id>/`. A person writes and',
    'approves its intent (`intents/`); the agent derives the spec (`specs/`) with the checks that',
    'show the intent is met, builds the change, and runs the checks.',
    '',
    '### Rules that are never broken',
    '',
    `1. **Never record ${list(OWNER_COMMANDS.map((entry) => entry.records)).replace(' and ', ' or ')}.** ${list(owner)}`,
    '   are the owner\'s and need an interactive terminal. Do not run them, script them or pipe answers',
    '   into them, and do not write `approvals:` or `reviews:` entries into a `change.yaml` or a verdict',
    '   line into the ledger by hand. When a step needs the owner, stop and say which command they',
    '   need to run.',
    `2. **Never edit the approved files of an open change:** ${list(APPROVED_FILES.map(code))}.`,
    '   They are approved by hash, and any edit closes the gate. If one looks wrong, stop and say so',
    '   instead of fixing it. The spec, and a `design.md` or `tasks.md` if you write one, are yours.',
    '3. **Check the gate before implementing.** `openintend gate <change> intent` must exit `0`. If it',
    '   does not, stop.',
    '4. **Never edit by hand:**',
    ...NEVER_EDITED.map((entry) => `   - ${code(entry.path)}: ${entry.why}.`),
    '',
    '### Working on a change',
    '',
    'Read the intent of the change before you write code. Then:',
    '',
    ...AGENT_COMMANDS.map((entry) => `- ${code(entry.usage)} ${entry.does}`),
    '',
    `The owner's commands are ${list(owner)}. When one of them is the next step, stop and name it.`,
    '',
    '`openintend instructions <artefact>` prints how to write each file, its rules and its template.',
    `\`<artefact>\` is one of ${ARTEFACTS.map(code).join(', ')}.`,
    '',
    '### Working in a loop',
    '',
    'These are the rules `openintend instructions loop` prints:',
    '',
    ...instructionsFor('loop').rules.map((rule) => `- ${rule}`),
    '',
    '### What checks these rules',
    '',
    'These instructions bind only an agent that cooperates: they are text, and nothing in this file',
    'stops an agent that ignores it. What checks the rules is the hooks and the CI guard, in a project',
    'that has installed them.',
    BLOCK_END,
  ].join('\n');
}

/** The OpenIntend commands a text names: each word that follows `openintend`, once, in order. */
export function commandsNamed(text: string): string[] {
  const names = [...text.matchAll(/\bopenintend[ \t]+([a-z][a-z-]*)/g)].map((m) => m[1]);
  return [...new Set(names)];
}

export type BlockPlacement =
  | { text: string; change: 'add' | 'replace' | 'none' }
  | { damage: string };

/**
 * A file's text with the block in place. A file without markers gets the block at its
 * end; a file with one pair of markers gets the text between them replaced; anything
 * else (one marker without the other, a marker twice, the end before the begin) is
 * damage and is not touched. Text outside the markers is kept byte for byte.
 */
export function placeBlock(existing: string, block: string): BlockPlacement {
  const lines = existing.split('\n');
  // A marker line may end in a carriage return, in a file with CRLF line endings.
  const at = (marker: string) => lines.flatMap((line, i) => (line.replace(/\r$/, '') === marker ? [i] : []));
  const begins = at(BLOCK_BEGIN);
  const ends = at(BLOCK_END);
  if (begins.length === 0 && ends.length === 0) {
    const gap = existing === '' ? '' : existing.endsWith('\n\n') ? '' : existing.endsWith('\n') ? '\n' : '\n\n';
    return { text: `${existing}${gap}${block}\n`, change: 'add' };
  }
  if (begins.length > 1) return { damage: 'more than one begin marker' };
  if (ends.length > 1) return { damage: 'more than one end marker' };
  if (ends.length === 0) return { damage: 'a begin marker without an end marker' };
  if (begins.length === 0) return { damage: 'an end marker without a begin marker' };
  if (ends[0] < begins[0]) return { damage: 'the end marker before the begin marker' };
  const text = [...lines.slice(0, begins[0]), ...block.split('\n'), ...lines.slice(ends[0] + 1)].join('\n');
  return { text, change: text === existing ? 'none' : 'replace' };
}
