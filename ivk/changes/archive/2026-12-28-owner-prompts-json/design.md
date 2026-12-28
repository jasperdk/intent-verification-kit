# Design: owner-prompts-json

## Approach

Each of the three owner prompts becomes a value built once, by one function per step,
beside the step's command, with what they share in a new module `src/owner-prompts.ts`
(the answer type, the choices the terminal offers, the text form):

- `approvalPrompt(change, regrant, width)` in `src/commands/approve.ts`,
- `acceptancePrompt(change, width)` in `src/commands/accept.ts`,
- `verdictPrompt(root, row, width)` in `src/commands/verdict.ts`, the verdict picked.

Each command file also has a `read…Prompt(root, id, width)` that loads the change and
refuses as the step does; `show` calls those. `src/owner-prompts.ts` imports no command,
so there is no import cycle.

The value holds `lines` (every line the terminal prints before the first question, in
order and as printed), the facts those lines are stated from (structured, for a page),
`name` (whether a name is asked) and `answers`: each answer with its label, what it leads
to and the reasons offered when it is picked. The commands stop building the text and the
choices themselves: `approve`, `accept` and `verdict` write `lines`, ask with `answers`,
and compare `lines` again before recording, as they compare the text now. So the terminal
and the JSON cannot drift: there is one source.

`ivk show <change> --prompt approve|accept|verdict [--json]` builds the same value and
prints it: with `--json` the value, without it the lines followed by the answers and
their reasons in the numbered form the terminal offers them. It reads only.

## Interfaces

- `ivk show <name> --prompt <step> [--json]`: `<step>` is `approve`, `accept` or
  `verdict`; anything else is a usage error (exit `2`). `--prompt` with a name that is
  not an open change (approve, accept) or not an archived change in the ledger (verdict)
  is handled as the command would: a name of nothing is exit `2` for approve and accept
  (`loadChange`) and exit `1` for verdict (`ivk verdict` refuses it with exit `1`).
- Where the command would refuse because of the change, `show --prompt` prints the same
  reason on stderr and exits `1`; with `--json` the error object of every `--json`
  command. Those are: approve, a change that changes nothing, and a change whose intent
  is approved and whose loop is not stopped ("nothing to approve": approve prints it and
  exits `0` because it asks nothing; there is no prompt to show, so `show` exits `1`);
  accept, every refusal of `reviewBlocker`; verdict, a change not in the ledger.
- Not asked: an interactive terminal, and whether a pull request of an owner step is
  still open (a way to publish). The line `approve` prints after the prompt about how the
  approval is published (`After you approve, a pull request opens…`) depends on the
  computer's publishing route, not on the change, and is left out of `lines`.
- Width: the lines are wrapped to 80 columns, what a terminal of 80 or more columns, or
  output that is not a terminal, gets.
- Schemas: `schemas/json/show-prompt-approve.schema.json`,
  `schemas/json/show-prompt-accept.schema.json`, `schemas/json/show-prompt-verdict.schema.json`.

### The approval shows its digest

The intent asks the approval JSON for the digest. The terminal prompt did not show it, and
the JSON may not hold what the terminal does not show, so the approval prompt gains one
line after the files it covers: `Digest: <approval digest>` (the `approval` hash the
approval records as `digest`). It is computed from the same files as the hashes, so
comparing the prompt before recording still catches an edit and nothing else.

## Shapes

Common keys: `prompt` (`approve`, `accept`, `verdict`), `change`, `lines`, `name`
(boolean) and `answers`: `[{ value, label, leads_to, reasons }]`, where `reasons` is
`null` when no reason is asked, else `{ offered: [string], own: true }` (the person picks
one or more of `offered`, or writes their own; with `offered` empty they write one).

- approve: `risk`, `effective_risk`, `digest`, `capabilities`: per capability the change
  holds an intent for, `{ capability, state: "new" | "changes", items }`, each item
  `{ kind, name, mark, text }`; `text` is the statement where the prompt shows it whole
  and `null` where it shows only what differs.
- accept: `run { n, at, passed, checks }`, `files { state, line }` (`state`: `verified`,
  `changed`, `unknown`, `unrecorded`), `counts`, `unchecked [{ capability, kind, item,
  reason }]`, `assumptions [{ capability, name, statement }]`, `failures` (string or null).
- verdict: `archived { date, risk, implementer }`, `counts` (the line as shown),
  `verdict { current, note }` (`current` null when none), `corrected_by`, `outcomes
  [{ name, statement }]`, `folder`.

## Modules and files

- `src/owner-prompts.ts` (new): the shared types, `choicesOf` and `promptText`.
- `src/commands/approve.ts`, `accept.ts`, `verdict.ts`: the builders; the commands print
  their lines and ask with their answers. `intentPrompt` and `acceptPrompt` stay exported
  as thin wrappers (tests use them). `src/summary.ts` exports `changedIntents`.
- `src/commands/show.ts`, `src/cli.ts`: `--prompt`.
- `schemas/json/`, `README.md`, `docs/commands/show.md`, `docs/library.md`,
  `docs/commands/approve.md`, `accept.md`, `verdict.md`, `docs/hooks.md`.
- Tests: `tests/commands/show-prompt.test.ts`; `tests/public-interfaces.test.ts` lists the
  new schemas.

## Out of scope

- `approve --all`, `approve <a> <b>` and `verdict --all`: their per-change prompts reuse
  the same lines, but `--prompt` shows one change's prompt, as the intent names.
- A verdict named on the command line (`ivk verdict <change> met`), whose first line and
  confirmation differ: the page picks the verdict from the answers.

### Decision: Owner prompts are built once
Applies to: project
Chosen: what `approve`, `accept` and `verdict` print and offer is one value per step, built beside the step's command with the shared parts in `src/owner-prompts.ts`; the commands write its lines and ask with its answers, and `show --prompt` prints the same value.
Reason: a second copy of a prompt for pages would drift from the terminal, and a person would decide on text they were not shown.
Rejected: rebuilding the prompt for JSON from the same helpers beside the terminal code; parsing the terminal text into JSON.
- CHECK: `npx vitest run tests/commands/show-prompt.test.ts -t "the terminal shows and offers what the JSON holds"`
