# Design: decision-words

## Approach

A rename of the second decision of an intent-first change and of its four answers,
with one reading rule for what was recorded before. Nothing a decision does changes:
every comparison that used an old word goes through one function that maps a recorded
answer to its new word.

| Before | After |
|---|---|
| `openintend review <change>` | `openintend accept <change>` |
| gate step `review` (`gate`, `status`, `status --json`) | gate step `accept` |
| answer `accept` | `accept` |
| answer `accept-deviation` | `accept-with-gaps` |
| answer `correct` | `fix` |
| answer `reopen` | `revise-intent` |
| "review", "reviewing" in prompts, refusals, status and help | "acceptance", "accept" |

## Records

- `change.yaml` keeps the key `reviews:` and the snapshot folder `reviews/<NN>/`, and
  an archive line in the ledger keeps its key `review`. These are record formats:
  the earlier workflow writes the same `reviews:` key with its own words, which must
  not change, and no record is rewritten. The words inside are what changes.
- A new acceptance is written with a new answer. An entry with an old answer is still
  read: `src/change/load.ts` accepts both, and `answerOf()` maps
  `accept-deviation` → `accept-with-gaps`, `correct` → `fix`,
  `reopen` → `revise-intent`. The gates, `status`, `loop` and `archive` compare the
  mapped answer, so an old `reopen` still closes the intent gate, an old `correct`
  still asks a person again, and an old `accept-deviation` still opens the way to the
  archive. Where an old record is shown, its mapped word is shown.
- The ledger's archive line carries the answer as recorded, old or new; readers treat
  both as accepting.
- `DECISIONS` (the earlier workflow's answers, `fidelity --review`) is untouched. The
  flow-2 answers get their own list `ANSWERS`.

## Commands

- `src/commands/review.ts` becomes `src/commands/accept.ts` (`runAccept`); the prompt,
  its answers (each with a line saying what it leads to), refusals and the line after
  recording use the new words. It still refuses without an interactive terminal before
  anything else.
- `openintend review <change>` stays registered but hidden from the command list. On an
  intent-first change, or when the change cannot be read, it prints one line, that the
  command is now `openintend accept <change>`, and exits `2` (wrong usage), recording
  nothing and asking nothing. On an earlier-workflow change it says, as before, to use
  `fidelity --review`, exit `1`.
- `gate <change> review` on an intent-first change is a usage error naming `accept`.
- One-line help: `approve` — the intent, before the work; `accept` — the verified
  result, before it is archived; `verdict` — the archived result, in use.

## Guards

- `scripts/claude-hook.mjs` refuses `openintend accept` under rule 1, as it refuses
  `openintend review` (which it still refuses).
- `scripts/ci-guard.mjs` already guards `reviews:` and `reviews/`; its messages name
  `openintend accept` for an intent-first change. `evals/src/guards.ts` and
  `evals/GUARDS.md` row G2 use `accept`.

## Documents

`README.md`, `CLAUDE.md`, `examples/handover/README.md`, the `instructions` texts in
`src/templates.ts` and the `status` lines use approve, accept and verdict for an
intent-first change. Text about the earlier workflow and about pull-request reviews
keeps "review".

## Out of scope

As the intent lists; in particular `approve` still grants rounds and answers a block,
and how the prompt presents the choices is `decision-prompts`.
