# Tasks: adoption-evals

Tasks run in order; each is one pull request against `main`. The steps, interfaces and
tests of each task are in `docs/superpowers/plans/2026-12-04-adoption-evals.md`.

## 1. Task format, acceptance runner and the smoke task

- Create: `evals/src/types.ts`, `evals/src/paths.ts`, `evals/src/task.ts`, `evals/src/acceptance.ts`, `evals/tasks/handover/**`, `tsconfig.evals.json`
- Modify: `package.json` (scripts), `.gitignore` (`evals/.build`), `tests/helpers/build.ts` (the global setup also runs `npx tsc -p tsconfig.evals.json`, so tests can use the compiled stop hook)
- Test: `tests/evals/task.test.ts`, `tests/evals/acceptance.test.ts`, `tests/evals/typecheck.test.ts`
- Plan: Task 1 of the implementation plan.

## 2. Workspaces, the arms and the stop rule

- Create: `evals/src/tools.ts`, `evals/src/workspace.ts`, `evals/src/stop.ts`, `evals/src/stop-hook.ts`, `evals/prompts/openintend.md`, `harness.md`, `bare.md`, `handback.md`
- Modify: `CLAUDE.md` (rule 1, code layout table)
- Test: `tests/evals/workspace.test.ts`, `tests/evals/stop.test.ts`
- Plan: Task 2 of the implementation plan.

## 3. Scoring

- Create: `evals/src/score.ts`
- Test: `tests/evals/score.test.ts`
- Plan: Task 3 of the implementation plan.

## 4. The runner, the fake agent and the command line

- Create: `evals/src/run.ts`, `evals/src/adapters/fake.ts`, `evals/src/cli.ts`, `evals/README.md`, `evals/CHANGES.md`
- Modify: `README.md` (Development: a paragraph "Evals" linking `evals/README.md`)
- Test: `tests/evals/run.test.ts`
- Plan: Task 4 of the implementation plan.

## 5. The guard suite

- Create: `evals/src/guards.ts`, `evals/GUARDS.md`
- Modify: `evals/src/cli.ts` (`guards [--write]`), `README.md` (Limits: a line linking `evals/GUARDS.md`)
- Test: `tests/evals/guards.test.ts`
- Plan: Task 5 of the implementation plan.

## 6. Statistics and the report

- Create: `evals/src/stats.ts`, `evals/src/report.ts`
- Modify: `evals/src/cli.ts` (`report --results <dir>`)
- Test: `tests/evals/stats.test.ts`, `tests/evals/report.test.ts`
- Plan: Task 6 of the implementation plan.

## 7. The Claude Code adapter

- Create: `evals/src/adapters/claude-code.ts`
- Modify: `evals/src/cli.ts` (`--adapter claude-code`), `evals/README.md`
- Test: `tests/evals/claude-code.test.ts`
- Plan: Task 7 of the implementation plan.

## 8. Tasks, part one — plain and silent

- Create: `evals/tasks/plain-slug/`, `plain-tally/`, `plain-duration/`, `silent-reminders/`, `silent-reorder/`, `silent-rota/`
- Test: `tests/evals/task.test.ts` already runs `checkTask` on every task; add `tests/evals/task-set.test.ts`
- Plan: Task 8 of the implementation plan.

## 9. Tasks, part two — constraint, regression and conflict

- Create: `evals/tasks/constraint-export/`, `constraint-top/`, `regression-invoice/`, `regression-search/`, `conflict-username/`, `conflict-hours/`
- Modify: `tests/evals/task-set.test.ts`
- Plan: Task 9 of the implementation plan.

## 10. Narrow evals

- Create: `evals/src/posthoc.ts`, `evals/src/narrow.ts`, `evals/prompts/narrow-*.md`
- Modify: `evals/src/cli.ts` (`posthoc --results <dir>`, `narrow --out <dir> --model <id> [--only N1,N3] [--runs 10]` with the same limits as `run`), `evals/src/report.ts` (the Narrow evals section), `evals/README.md`
- Test: `tests/evals/posthoc.test.ts`, `tests/evals/narrow.test.ts`
- Plan: Task 10 of the implementation plan.

## 11. Calibration

- Create: `evals/src/calibration.ts`
- Modify: `evals/src/cli.ts` (`sample --results <dir> [--n 20] [--seed 1]`, `agreement --results <dir>`), `evals/src/report.ts` (the Calibration section), `evals/README.md`
- Test: `tests/evals/calibration.test.ts`
- Plan: Task 11 of the implementation plan.

## 12. Freeze, documents and closing the change

- Modify: `README.md`, `evals/README.md`, `evals/CHANGES.md`, `CLAUDE.md` (Commands: `npm run eval -- check-tasks`)
- Test: `tests/evals/docs.test.ts`
- Plan: Task 12 of the implementation plan.
