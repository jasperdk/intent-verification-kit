# Spec delta: guard-hardening

## MODIFIED Criteria

### Criterion: The documentation says what binds
Serves: The README says what binds
The documentation (`docs/hooks.md` and `docs/commands/hook.md`, linked from `README.md`) and `CLAUDE.md` SHALL describe the guard as run from the base branch, the
label as waiving only owner-step findings, the hook as failing closed and covering
`PowerShell` and hand-written approvals, name the hook an early warning and the guard
the check that binds, and say that the guard check must be required on the hosting
service.

#### Scenario: The texts
- GIVEN `docs/hooks.md` with `docs/commands/hook.md`, and `CLAUDE.md`
- WHEN they are read
- THEN each names `pull_request_target` or the base branch for the guard, the owner-step findings, the hook failing closed, `PowerShell`, the early warning and the required check
- CHECK: `npx vitest run tests/guard/docs.test.ts`
