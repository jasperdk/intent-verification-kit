# Design: readable-approve

## Approach

One small module, `src/wrap.ts`, does all wrapping, and each decision prompt passes
its lines through it.

- `promptWidth(output)`: the output's `columns` kept between 40 and 80, or 80 when
  the output is not a terminal (`isTTY` not `true`, or no `columns`).
- `wrapLine(line, width)`: a line that fits is returned as it is. A longer line is
  broken at spaces. Continuation lines keep the line's indent, and when the text
  starts with a bullet (`- `) or a number (`1. `) they line up with the text after
  it. A word longer than the room stands alone on a line, unbroken. A code span in
  backticks is kept as one piece unless it does not fit on a line of its own; then it
  is split at its spaces like other text.
- `wrapLines(lines, width)`: every line wrapped; blank lines stay.

Wrapping only breaks at spaces between words, so joining the wrapped lines with
spaces gives back the line. Statements are already flattened to single spaces by
`flat()` in `src/summary.ts`, so the words and their order are unchanged.

`Terminal` gets `width()`, which reads `promptWidth` from the output stream each time
it is called. `src/cli.ts` already passes `process.stdout`.

## The layout

`intentSummary(change, width)` (for `approve`):

```
<capability> (new | changes the canonical intent)

  Purpose
    <first paragraph of Intent>

  Outcomes
    1. <name> [new|changed]
       <statement>

  Constraints
    1. <name>
       <statement>

  Removed: ...
  Full text: <path>
```

The statement's indent is the item's indent plus the width of its number, so it
lines up under the name. `intentBrief(change, width)` (for `approve --all`) uses the
same headings without blank lines, with only the numbered names. `(none)` stands under
an empty heading.

## Binding a decision to what was shown

Each prompt reads `terminal.width()` once, when it is shown, and keeps it.

- `approve` compares `intentPrompt(current, regrant, width)` with the prompt shown,
  using the kept width.
- `approve --all` compares `intentBrief(c, width)` with the end of the prompt shown,
  using the kept width.
- `verdict` compares `prompt(root, current, named, width)`, using the kept width.
- `accept` is bound by hashes, the verify run and `fidelity.md`, not by the text
  shown. The width plays no part in its comparison.

A resize changes what `terminal.width()` would return next, but none of these
comparisons call it again, so a resize alone never refuses. An edit still changes
the text, or the hashes, and is refused as before.

## What is not wrapped

- The numbered choices and the questions (`askChoice`, `askName`, `askReasons` in
  `src/prompt.ts`). They are written by the tool, not taken from the files, and are
  short except for one or two `accept` choice details.
- The `Failures:` part of `accept`. It is command output copied from `fidelity.md`,
  shown as written.
- `fidelity --review` and the earlier workflow's prompts, which are not decision
  prompts of an intent-first change.

## Tests

- `tests/summary.test.ts`: the widths, hanging indents, long words, code spans, and
  every canonical statement of this repository wrapped at 40, 60 and 80 columns
  giving back its words.
- `tests/commands/approve.test.ts`, `review.test.ts` and `verdict.test.ts`: the layout,
  no line wider than the width, a resize that does not refuse, and an edit that does.
  There is also a test that the README's `approve` and `approve --all` examples are
  the prompts as they are.
- `fakeTerminal` in `tests/helpers/cli.ts` takes an optional screen
  `{ columns, resizeTo }`: an output that is a terminal of that width, resized after
  the first question. Without a screen the output is not a terminal, so tests see 80
  columns. Older assertions on single long lines compare `words(...)`, the text with
  its whitespace collapsed, because those lines are now wrapped.
