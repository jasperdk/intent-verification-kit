# Design: serves-comma-names

## Approach

Stop splitting the `Serves:` line in the parser. `parseSpec` has no intent, so it
cannot know which commas belong to a name. It keeps the line's text; each reader that
holds the intent resolves the names with one shared, pure function.

```ts
// src/intent/serves.ts
/** The names a Serves line names, read against the intent's outcome and constraint names. */
export function servedNames(line: string, names: string[]): string[];
```

1. Split `line` at every comma into parts (untrimmed text kept for joining).
2. From the first part, try the longest run of consecutive parts first: join them with
   `,`, compare with each intent name by the usual key (case-insensitive, whitespace
   collapsed, and whitespace around each comma ignored). On a match, yield the
   intent's name and continue after the run.
3. If no run starting at this part matches, yield the part trimmed (it is reported as
   `unknown-serves` by `validate`, as today) and continue with the next part.
4. Drop empty parts, as today.

With no comma names in the intent every run longer than one part fails, so the result
is the old split: existing specs read the same.

## Modules

| File | Change |
|---|---|
| `src/intent/serves.ts` | New: `servedNames` |
| `src/intent/spec-file.ts` | `SpecCriterion` gains `servesText: string`; `serves` stays as the plain comma split, for readers without an intent. `validateSpec` uses `servedNames(servesText, outcomes + constraints)` |
| `src/change/coverage.ts` | Uses `servedNames` against the capability's intent names |
| `src/verify/report.ts` | `servedBy` uses `servedNames` |
| `src/outline.ts`, `src/commands/show.ts` | The outline resolves `serves` with the intent it already loads |
| Spec deltas | No change: a delta is merged into spec text before `parseSpec` reads it (`src/commands/validate.ts`, `src/change/coverage.ts`), so it gets the same field |
| `README.md` | One sentence under Specs: a `Serves:` name may contain a comma; it is matched against the intent's names before the line is split, the longest name first |

Keeping `serves` beside `servesText` means no reader that lacks an intent breaks; the
ones listed above switch to `servedNames`. If, once built, no reader still needs the
plain split, `serves` is removed in the same pull request.

## Not chosen

`validate` rejecting a comma in an outcome or constraint name (the issue's first
option). See the intent: it would make the canonical `evals` intent and the open
`decision-prompts` intent invalid.

## Out of scope

An `ambiguous-serves` issue for an intent whose comma name and its parts are all
names; the longest match wins (see the spec's assumption).
