# Design: guided-intent

## Approach

One new module, `src/guide.ts`, holds the guided dialogue as data: for each element
of the intent template, in the template's order, its question and its fixed
follow-ups. Three things read that one table, so they cannot drift apart:

- the terminal dialogue, which asks it;
- the file writer, which places the answers;
- the elicit guide, which prints it for an agent.

`openintend new` keeps its synchronous `runNew`, which is unchanged and still used
without a terminal. A new `runNewGuided` takes an injected `Terminal` (as `approve`
does). It runs every check of `runNew` first, asks the questions, and writes all the
files at the end. So an interrupted dialogue writes nothing.

## Modules and files

| File | What changes |
|---|---|
| `src/guide.ts` | New. `GUIDE` (the questions), `shouldGuide`, `askIntent` (the dialogue), `guidedIntent` (answers to file text), `stillEmpty`, `interruptOnSigint`, `elicitSteps` |
| `src/commands/new.ts` | `prepareNew` takes the checks and the file plan out of `runNew`; new `runNewGuided` |
| `src/intent/intent-file.ts` | Exports `requiredElements(risk)` |
| `src/cli.ts` | `new --no-guide`; picks `runNewGuided` when `shouldGuide` says so; wires SIGINT |
| `src/templates.ts` | Artefact `elicit`, built from `GUIDE`; one rule in `intent` pointing to it |
| `src/commands/instructions.ts` | The heading of the list for a topic without a template |
| `README.md` | `new` (the dialogue, `--no-guide`) and `instructions elicit` |

## Decisions

- **When the dialogue runs.** `shouldGuide({ guide, stdinTTY, stdoutTTY })` is true
  only when `--no-guide` is absent and both streams are a terminal. `Terminal.isTTY`
  looks at input only, so the CLI passes both streams' `isTTY` to `shouldGuide`.
- **What is asked.** The dialogue runs once for each capability that gets an
  `intent.md`. A capability that gets a `delta.md` is not asked about. With no
  `--capability`, the first question asks for a name. The same checks as
  `--capability` apply to it: an invalid name is explained and asked again, at most
  three times, as `askValid` does. A name that turns out to take a delta gets the
  delta template and no questions.
- **Answers.** An answer is read line by line. It ends at an empty line, and an empty
  first line means no answer. Each line is kept as typed. Leading and trailing blank
  lines and whitespace are trimmed, nothing else.
- **Outcomes and constraints** are asked in a loop: a name (one line; empty ends the
  loop), then the text, then the follow-ups. An item whose name is given keeps its
  heading even if its text is empty. A duplicate name is written as given, and
  `validate` reports it.
- **Placing answers.** An element's body is its answer, then each follow-up's answer,
  separated by blank lines. An element with no answer keeps the template's own text
  (its comment, and for Outcomes the `### Outcome: <name>` placeholder). The file is
  built by replacing element bodies in `intentTemplate(capability)`, so headings and
  untouched elements are exactly the template's.
- **Still empty.** `src/intent/intent-file.ts` exports `requiredElements(risk)`: its
  existing `REQUIRED` list, plus Outcomes at `standard` and `high`, where the
  validator asks for at least one outcome. Validating the written file cannot tell
  this: the template's placeholder `### Outcome: <name>` counts as an outcome. After
  writing, the command lists, on stdout after the file paths, the required elements
  that got no answer. Each element question says "(required at risk <risk>)" from the
  same list.
- **Interrupting.** `Terminal.ask` resolves `null` when input ends (Ctrl+D). For
  Ctrl+C the CLI installs a SIGINT handler (`interruptOnSigint`) that closes the
  terminal, so the pending question resolves `null` as well. Either way
  `runNewGuided` returns exit `1` with "Interrupted: nothing was written" and writes
  nothing.
- **Elicit guide.** `instructions elicit` has no template; its list is the dialogue's
  steps, rendered from `GUIDE`. Its human heading is "The questions, in order:".
  `loop` keeps "Each round:". `--json` gains the artefact as it is: the `contains`
  list holds the same lines.

## Out of scope

As in the intent. Also: changing `Terminal` beyond what the dialogue needs, and any
use of raw mode or arrow keys.
