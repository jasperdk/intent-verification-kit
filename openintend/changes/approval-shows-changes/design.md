# Design: approval-shows-changes

## Approach

`intentSummary` (`src/summary.ts`) keeps its form for a new capability, and for one whose
canonical intent is in the old format. For every other capability it hands over to a new
module, which compares the canonical intent with the one that results and prints the
differences. `src/commands/approve.ts` is not touched: it prints and compares whatever
`intentSummary` returns, so the binding to what was shown holds as it is.

## Modules

| File | What it does |
|---|---|
| `src/intent/compare.ts` (new, pure) | Splits two intents into parts (outcomes, constraints, sections, and every line outside them) and says what differs in each, sentence by sentence |
| `src/approval-changes.ts` (new) | Lays those differences out as the lines of the prompt |
| `src/summary.ts` | Calls it for an existing capability |

`intentBrief` (`approve --all`), `addedWords` (the length warning of `validate`),
`sinceApproval`, the hashes and the records are unchanged.

## Decisions

- **Parts cover every line.** A heading the format does not know, text under `## Outcomes`
  outside an item, and the title are parts too, so a change there is shown.
- **Sentences.** Text is split at blank lines, list items and sub-headings, then after `.`,
  `!` or `?` when the next word starts like a sentence, never inside a code span. A split
  that is missed only makes the piece shown longer.
- **Shown whole, before and after:** a part with a fenced block or a table. When an intent
  names a section or an item twice, both intents are shown whole.
- **Labels.** `Same:` is the unchanged sentence before a difference, `Was:` and `Now:` what
  it replaces and becomes, `New:` and `Gone:` a sentence only one side has.
- **Comments** are not shown, as today, and the prompt says where one differs. `<!--` inside
  a code span is text, not a comment.
- **A removed item** stands where it stood in the canonical intent, with `Reason:` when a
  delta gives one.
- **The unchanged count** names the canonical intent for a delta, because a delta does not
  hold the items it does not restate.

## Out of scope

`approve --all`, the prompt for a new capability, and what `validate` counts as reading.
