# Design: verifier-evals

## Settings

`Setting = 'baseline' | 'self-review' | 'verifier'`, of the `openintend` arm only.

- `baseline` is the arm as it runs today. Its runs are the arm's runs under
  `runs/<task>/openintend/<n>/`: the `run` command and the new `settings` command make the
  same folder, so a results folder that already holds the arm's runs has its baseline.
- `self-review` and `verifier` runs go to `<out>/settings/<setting>/<task>/<n>/`, with the
  entries of a normal run. `runs/` is untouched, so the grid, the hypotheses H1 to H3, the
  calibration and N2/N6 of the main grid never see them.
- Both share the manifest, the spending limits and the resume rules of `--out`, so a
  folder cannot mix models, ceilings or runner commits.

## Prompts

`evals/prompts/openintend.md` gets one placeholder line, `{{review}}`. It is empty for
`baseline` (the fill removes the line, so the prompt is byte-identical to today's), and for
the other two it is `self-review.md` or `verifier.md` with `{{instruction}}` filled from
`review.md`. The two paragraphs differ only in who carries out the review; the
instruction and what follows it ("then add every missing scenario...") are the same.

The second agent is defined by the adapter for the `verifier` setting only, with
`--agents '{"reviewer": {description, prompt: reviewer.md, tools: [Read, Grep, Glob]}}'`:
it has no tool that writes, nothing is written into the workspace, and nothing under
`src/` changes. It is the harness's Agent tool, so it starts with a fresh context; the
prompt tells the main agent to give it only the intent, the spec, the diff and the
instruction. It can read the workspace (a limit, stated in the README).

## Records

- `AgentResult.secondAgents`: `tool_use` blocks named `Agent` or `Task` in the main
  agent's messages (events without `parent_tool_use_id`). The fake agent starts none.
- `RunRecord.setting` (only on `openintend` runs) and `RunRecord.secondAgents`.
- The flag `not a result of its setting` when `verifier` started none, or `baseline` or
  `self-review` started one or more. A flagged run is counted and left out of its
  setting's figures.
- Rounds are not recorded: the report reads `round` events of `loop.yaml` in the saved
  workspace (the open change folder or its archive folder).

## Report

A section "Verifier settings" after "Cost": per kind, one row per setting (tasks, runs,
false done, acceptance share, met, live and strong from `posthoc.json`'s `settings` key and
its `n2` rows of the `openintend` arm, rounds, tokens, cost, wall s, person steps, second
agents per run, left out), then two comparisons: `self-review` minus `baseline` and
`verifier` minus `self-review`, per kind, for false done, acceptance share and met, each a
mean with a 95% bootstrap interval (seed 1), and the token ratio of each pair. Then the
hypotheses V1 to V3 and the note on task size.

V1 to V3 as `evals/README.md` states them, decided in `evals/src/settings.ts`:

- V1 helps: `verifier` minus `self-review` false done over the tasks of the four trap kinds
  has its interval wholly below 0, and the token multiple of `verifier` over `baseline` is
  at most 1.5.
- V2 does not help: that interval contains 0 or lies above 0.
- V3 costs more than it gives: the token multiple of `verifier` over `baseline` is above
  1.5 and V1 does not hold.

`posthoc` also measures N2 for every run under `settings/` and writes them under
`settings` in `posthoc.json`.
