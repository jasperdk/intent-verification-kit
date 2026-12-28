# Decision: Owner prompts are built once

Change: owner-prompts-json
Date: 2026-12-28
Applies to: project

## Chosen
what `approve`, `accept` and `verdict` print and offer is one value per step, built beside the step's command with the shared parts in `src/owner-prompts.ts`; the commands write its lines and ask with its answers, and `show --prompt` prints the same value.

## Reason
a second copy of a prompt for pages would drift from the terminal, and a person would decide on text they were not shown.

## Rejected
rebuilding the prompt for JSON from the same helpers beside the terminal code; parsing the terminal text into JSON.

## Checks
- CHECK: `npx vitest run tests/commands/show-prompt.test.ts -t "the terminal shows and offers what the JSON holds"`
