# Design: hook-expansion-words

Written to be read beside the draft intent before it is approved, as the owner asked on
#768. It names categories and places only; no command lines (the issue keeps inputs
private, and where private details go is still an open question there).

## Owner's answers this design follows

Passed on by the orchestrator on 2026-12-22 ("Do as recommended"):

- `hook-program-spellings` (#766) is approved, built and archived first. This delta then
  gains two MODIFIED items: that change's outcome naming expansions as a limit, and its
  constraint that keeps a program given by an expansion passing.
- A program's name given by a word that cannot be judged is refused.
- In the other places the rules read, an unknown word is refused, with no exceptions in
  this change.
- Values come from the command line only, never from the hook's environment.
- The loop gets 20 rounds.

Still open: which other everyday categories must keep passing (question 5), and where
private details go. The four categories of the draft constraint stand as a draft.

## Approach

Today the tokenizer (`simpleCommands` in `src/hooks/shell.ts`) keeps an expansion as
literal text in the word, and each rule compares that text with the names it protects. A
word given by an expansion therefore matches nothing and passes. The change adds one step
between reading a command and judging it: every word is **resolved** to the values the
shell could pass on, or marked **unknown**. The rules then judge each value, and a rule
that meets an unknown word in a place it reads refuses it as unjudgeable.

The step is three-valued on purpose. A rule never sees an unknown word as text it can
compare, so no rule can let one through by failing to match it.

### 1. Words keep their parts

The tokenizer records, for each word, its parts: literal text (after quoting is removed,
as #766 reads it) and expansions. An expansion is one of:

- a variable, in its plain and braced forms;
- a command substitution, in both its forms, quoted or not;
- any other form the shells accept (parameter operators, arithmetic, indirection, and
  the like).

Single quotes and quoted here-document bodies give no expansions, as today. The text of
a command substitution is still judged as a command, as today (`textsRun`); this change
only adds that its *result*, as a word, is unknown.

`Words` keeps its shape (an array of strings, with `heredocs` and `substitutions`) so
that callers that only want text keep working; the parts travel beside it.

### 2. Values the line gives

A new module, `src/hooks/expand.ts`, walks a command line in order and keeps a table of
variables with the values the line gives them:

- an assignment to a literal value, standing alone, before a command, or after
  `export`/`declare`/`local`/`readonly`;
- a loop variable over literal words, which takes each of those words in turn.

Anything else that sets a variable (an assignment from an expansion, `read`, `unset`, a
loop over something not literal, a function, `source`) makes it unknown from there on.
Where the line branches (`&&`, `||`, `if`, `case`, a subshell, a pipeline), a variable
takes the union of the values it could hold, and a word built from it is judged once per
value: the command is refused when any value is. Only the variable parts named above are
read; every other form is unknown, even when its variable is known.

The hook's environment is never read here. The machine's-entry rule keeps its own reading
of the hook's environment (`namesMachineFile`), which only refuses more.

### 3. Where an unknown word is refused

A **judged place** is a word whose value could change the rules' answer:

- the program's name, after the keywords, assignments and wrappers `commandWords`
  removes, also a wrapper's own name and its valued options;
- every word of a command a rule reads: the CLI and its package runners, the owner-step
  label commands, the writers, copiers, in-place editors and git subcommands of
  `writesTo` and `writesInto`, the hook-file rule, the shells, `eval`, `su`, `script` and
  `watch` whose text is run, and Claude Code's plugin command;
- every redirection target, on any command.

An unknown word in a judged place is refused. An unknown word anywhere else (an argument of
a program no rule reads) passes. That is the whole rule for unknown words: no rule decides
for itself whether an unknown target "looks safe", so there is one place to review.

### 4. The refusal

One new refusal, beside `HOOKS_REFUSAL` and the others in `src/hooks/rules.ts`. It names
the word as written, says that its value cannot be told from the command, and says to
write the value out in the command. It names no broken rule, since none is broken, and
ends with the same "what to do next" line the other refusals carry.

### 5. Where it runs

`checkCommand` and `commandsRun` resolve words before any rule reads them, so the
plugin-command check of `adapters/claude-code/index.mjs` and the held-state reading
(`restoresOrReads`, which already refuses any expansion) see the same values. Each
adapter (`claude-code`, `codex`, `opencode`, `pi`) calls the shared rules and changes only
where it reads words itself. The fixture case of `fixture-config` keeps refusing a
variable, as its documentation says. Before a build, the wrapper
`scripts/claude-hook.mjs` lets through only its fixed recovery commands, which hold no
expansion; it needs no change.

### 6. Budget

Resolving spends from the call's one budget (`spend('expand')`). The number of values a
word can take is the product of its parts' values, so it is capped. A call that would
pass the cap or the budget is refused as out of time, never allowed.

## Files

| Path | What changes |
|---|---|
| `src/hooks/shell.ts` | Words keep their parts. |
| `src/hooks/expand.ts` | New: the table of values a line gives, and resolving a word. |
| `src/hooks/rules.ts` | Rules judge resolved values; the judged places; the new refusal. |
| `adapters/*/index.mjs` | Only where an adapter reads words itself. |
| `docs/hooks.md`, `README.md` | What passes, what is refused and how to write it; the limit from #766 goes. |
| `tests/hooks/hook-expansion-words.test.ts` | The scenarios of the spec. |
| `tests/hooks/corpus/` | The forms of expansion, in each judged place; the everyday set with expansions. |

## The corpus

The generator of `hook-shell-spellings` gains, for each command it already makes and each
word of it in a judged place, that word given by each form of expansion: once with a value
the line gives (expected: judged as the plain form) and once without (expected: refused
as unjudgeable). Its counts are reported in the closing pull request. The test also judges
the corpus by the shell rules of the commit the change starts from, for the constraint
that nothing refused there passes.

## Sequence

1. #766 is approved, built and archived.
2. This branch merges `main`; the delta gains the two MODIFIED items, and this design is
   brought in line with what #766 built.
3. Question 5 is answered; the everyday constraint's categories are set.
4. The owner approves the intent (`ivk approve hook-expansion-words`).
5. Red first: the spec and its tests are committed before the code.

## Out of scope

- Pathname patterns and brace lists: #766 and `hook-shell-spellings` read those.
- What a program the command starts does: the guard in CI binds there, as today.
- Exceptions to question 3's answer: each would be a place an agent could aim at. A later
  change may name some, with the owner.
- Reading values from the hook's environment, or from earlier tool calls of the session.
