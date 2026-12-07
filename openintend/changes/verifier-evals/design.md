# Design: verifier-evals

Built on the settings and comparisons registries of `atdd-evals` (`evals/src/settings.ts`,
`COMPARISONS` in `evals/src/report.ts`): two settings and two comparisons are
registered there, and the registries get three small extensions this change needs.

## Settings

- `baseline` is the `openintend` arm without a setting: its runs of the main grid,
  `runs/<task>/openintend/<n>/`.
- `self-review` and `verifier` are settings of the `openintend` arm, run with
  `run --setting <name>`, their runs under `settings/<name>/<task>/<n>/`.
- Their instruction files, `prompts/setting-self-review.md` and
  `prompts/setting-verifier.md`, each hold `prompts/review.md` byte for byte and the same
  sentence after it; they differ only in who carries out the review. The setting
  mechanism adds them after the arm's own instructions (prompt, `CLAUDE.md`,
  `AGENTS.md`), so the arm without a setting is unchanged. A test keeps the copies equal
  to `review.md`, because a setting's instruction is one file with no placeholder for
  another.
- `verifier`'s `workspace` hook adds `Workspace.agents`: `reviewer`, with
  `prompts/reviewer.md` as its prompt and tools `Read`, `Grep` and `Glob`. The
  claude-code adapter passes `agents` as `claude --agents <json>`; nothing is written
  into the workspace and nothing under `src/` changes.

## Second agents and the mark

- The adapter counts `tool_use` blocks named `Agent` or `Task` in the main agent's
  messages (events without `parent_tool_use_id`) as `AgentResult.secondAgents`; the
  runner copies it to `RunRecord.secondAgents`. The fake agent leaves it absent.
- `NOT_OF_SETTING` (`not a result of its setting`) is added by `verifier`'s `flags` when
  none was started, by `self-review`'s when one was, and, for a run of the `openintend`
  arm without a setting, by the new `ARM_FLAGS` registry (extension 1): the framework
  gave flags only to runs of a setting, and the baseline must be marked too.

## Report

- Extension 2: a comparison's sides leave out the runs flagged `NOT_OF_SETTING`, and the
  section says how many on each side when any are.
- Extension 3: a column's `cell` also gets its `Side` (the setting, the results folder,
  the counted runs and the left-out ones), so a column can read what a `TaskRow` does
  not hold: N2 from `posthoc.json`, second agents, the left-out count. A comparison's
  `hypotheses` also gets `rowsOf`, the rows of any side, because V1 and V3 need the
  `baseline` tokens inside the `verifier` against `self-review` comparison.
- `evals/src/verifier.ts` registers "Self-review against baseline" and "Verifier against
  self-review": columns acceptance share, met, live, strong, wall s, person steps,
  second agents per run and left out; paired differences for false done, acceptance
  share, met, rounds and tokens; V1 to V3 on the second. Rounds are the framework's (the
  stop rule's refusals); the note on task size is in each intro.
- `posthoc` measures N2 for every setting's runs and writes them under `settings` in
  `posthoc.json`.

V1 to V3 (`TOKEN_MULTIPLE` = 1.5):

- V1 helps: `verifier` minus `self-review` false done over the tasks of the four trap
  kinds has its interval wholly below 0, and the token multiple of `verifier` over
  `baseline` is at most 1.5.
- V2 does not help: that interval contains 0 or lies above 0.
- V3 costs more than it gives: the token multiple is above 1.5 and V1 does not hold.
