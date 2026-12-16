# Design: intent-coverage

The coverage rule (`require_intent`, `intent_exempt`) for the guard, `validate` and the
Claude Code hook. The approved intent and spec decide; this file says where the code goes
and settles the details they leave open.

## Approach

One reader of the two keys, shared by the three places that judge them, and each rule in a
module of its own, called from one line in the file that runs the other rules. Two other
pieces of work change the same files (`src/hooks/rules.ts` by the hook hardening, and
`src/guard/guard.ts` and the hook's `config.yaml` handling by configurable-gates), so the
edits there stay a few lines long.

## Modules

| File | What it does |
|---|---|
| `src/intent-rule.ts` (new) | `intentRuleOf(config)` and `intentRuleIn(root)`: `{ on, exempt, issues }`. Reads `require_intent` (`true` on; `false` or absent off; anything else, `null` included, is an issue and reads as off) and `intent_exempt` (absent, `null` or `[]` is none; a list of patterns checked with `patternProblem` from `src/guard/zones.ts`; a value that is not a list, or an entry that is not a valid pattern, is an issue and the entry is left out). `weakerRule(before, after)`: the ways `after` is weaker (the rule was on and is not; an exempt pattern of `after` that no exempt pattern of `before` covers, decided with `covers` from `zones.ts`). |
| `src/guard/intent-coverage.ts` (new) | `coverageFindings(...)`: the coverage findings and the weakening findings, as text. Called once from `guard()`, which passes what it already has (base, head, tip, tracked, the open changes of the head, the archived changes, `worksOn` and the gate). Each finding goes through `byOwner`, so only the owner's label turns it into a notice. |
| `src/hooks/intent-rule.ts` (new) | `checkIntentRule(root, path, after)`: the refusal for an edit of `ivk/config.yaml` that `weakerRule` finds weaker than the file as it is. Called from `checkWrite` in `src/hooks/rules.ts`, next to the harness check. A shell command that writes `config.yaml` is already refused there. |
| `src/commands/validate.ts` | `intentRuleReports(root)` beside `zoneReports`: `require-intent-invalid` (error) for each issue, `intent-exempt-no-match` (warning) for a pattern that matches no file (`matchingFiles`). Both against `ivk/config.yaml`. |
| `src/project.ts` | `require_intent` and `intent_exempt` in `CONFIG_KEYS` (kind `read`, defaults `false` and `none`), so `validate` does not report them as unknown. |
| `README.md`, `docs/workflow.md`, `docs/file-formats.md`, `docs/commands/guard.md`, `docs/commands/validate.md`, `docs/hooks.md` | The keys, what covers, the findings, the codes and how to resolve them. `docs/hooks.md` loses the sentence that nothing checks the gate outside the zones. |

## The guard

- **Rule on:** `require_intent: true` on the base, the tip (when given) or the head.
- **Exempt path:** a path that an exempt pattern of the base, one of the tip (when given) and
  one of the head each match. A pattern only one side holds exempts nothing.
- **Covered path:** a file outside `ivk/` that is no exempt path and differs between base and
  head. The candidates are the paths git tracks on either side when the guard command passes
  them (`tracked`), so untracked build output such as `dist/` is never one; without them (the
  tests that call `guard()` directly) both folders are walked as rule M does (`pathsIn`). A
  path differs when its fingerprint does, or its tracked mode and object do (a submodule).
- **Covering change:** as for the zones without the risk: an open change on the head that the
  pull request works on (a file in its folder differs) whose `intent` gate is open on the
  head, or a change the pull request archives whose `intent` gate was open on the base. The
  gate is asked through `runGate`, so whatever opens it (an approval, or later the owner's
  policy) counts.
- **Finding P,** one per covered path when no covering change backs the pull request:
  `<path>: outside ivk/ and not exempt, and the coverage rule (require_intent in
  ivk/config.yaml) needs a change with an open intent gate behind this pull request, and none
  covers it.` with a hint to do the work in a change whose intent the owner approved.
- **Finding Q,** one per weakening: `require_intent` turned from `true` to anything else or
  removed, and each exempt pattern added or widened, compared with the base; and, when the
  pull request changed the keys, with the tip too (as rule H does). An exempt pattern added
  while the rule is off is a finding too.

## Decisions

### Decision: Coverage candidates are the paths git tracks
Applies to: project
Chosen: when the guard command passes git's tracked paths, the coverage rule judges only those; a direct call walks the folders.
Reason: a local run has untracked build output (`dist/`, caches) that is no part of the pull request; reporting it would make the rule unusable outside CI.
Rejected: walking the working tree always, which reports `dist/` on every local run; reading `.gitignore`, which needs a matcher of its own.
- CHECK: `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"`

## Out of scope

Switching the rule on in this repository. The configurable-gates work (the risk-policy
refusal in the hook and the policy record in the guard). The hook hardening of
`src/hooks/rules.ts`. Mapping files to changes.
