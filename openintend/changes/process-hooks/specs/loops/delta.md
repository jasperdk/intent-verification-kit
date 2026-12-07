# Spec delta: loops

## MODIFIED Assumptions

### Assumption: What counts as harness code
"Nothing under `src/` is specific to a harness, except the named harness adapters of
the hooks" is checked as: no file under `src/` other than `src/hooks/adapters.ts`,
`src/hooks/claude-code.ts` and `src/hooks/installed.ts` names a harness (Claude Code,
Codex, Ralph, a `/goal`, a Stop hook) or reads a harness's environment, and each of
those three files exists. The harness-neutral rules (`src/hooks/rules.ts`) are not
among them. `implementer` values such as `agent:claude` are data of a project, not
code for a harness, and are not counted.
