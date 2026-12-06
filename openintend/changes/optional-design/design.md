# Design: optional-design

## Approach

Nothing in `src/` reads `design.md` of a `flow: 2` change: gates, digests, verify and
archive already ignore it, and the review snapshot copies it only if it exists. So,
as with `optional-tasks`, the design is made optional by removing what presented it
as required, not by adding anything:

1. `new` stops writing `design.md`.
2. The explanations (`instructions design` and its template, the README, `CLAUDE.md`,
   the walkthrough) say a design is optional and what decides it: the size of the
   change and its risk.

## Files

| File | Change |
|---|---|
| `src/commands/new.ts` | The file list no longer has `design.md`. |
| `src/templates.ts` | The design template comment and the `design` instructions say it is optional, when to write one, that `new` does not, and that it wins over a task description. |
| `src/cli.ts` | The description of `new`. |
| `README.md`, `CLAUDE.md`, `examples/handover/README.md` | The design as a choice. |
| `tests/task-planning.test.ts` | A change without a design from `new` to `archive` at low, standard and high risk; a change with one; the documentation. |
| `tests/commands/{new,instructions}.test.ts` | The changed behaviour. |

No file under `src/change/`, `src/verify/`, `src/archive/` or `src/fidelity/` changes.

## Out of scope

- The untouched `design.md` templates of other open changes, and their intents that
  say `new` writes one.
- `evals/src/guards.ts` and the test helpers, which write a `design.md` into their
  own fixtures; they do not depend on `new`.
