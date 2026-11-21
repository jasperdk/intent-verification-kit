# Fidelity: intent-format-and-validate

Implementer: agent:claude · Risk: standard · Suite: 52 tests passing (`npm test`)

Test files are abbreviated: P = `tests/intent/parse.test.ts`,
V = `tests/intent/validate.test.ts`, C = `tests/commands/validate.test.ts`,
S = `tests/self.test.ts`.

| Item | Kind | Status | Evidence |
|---|---|---|---|
| Six elements recognised | criterion | met | P "title and six elements" |
| – Windows line endings and lower-case heading | scenario | met | P "CRLF, case and trailing space are tolerated" |
| Itemised criteria and constraints | criterion | met | P "criteria carry their scenarios", "constraints are itemised" |
| – A criterion with two scenarios | scenario | met | P "criteria carry their scenarios" |
| Code blocks ignored | criterion | met | P "headings in code fences are ignored" (``` and ~~~) |
| – An example inside a fence | scenario | met | P "headings in code fences are ignored" |
| Requirements scale with risk | criterion | met | V "required elements by risk", "high risk requires Ethical Considerations" |
| – Two elements at low risk | scenario | met | V "low risk needs only Intent and Constraints" |
| – The same file at standard risk | scenario | met | V "low risk needs only Intent and Constraints" |
| Criteria are testable | criterion | met | V "scenario without WHEN and THEN", "scenario keywords are case-insensitive" |
| – A criterion without a scenario | scenario | met | V "criterion without scenario at standard" |
| Structural mistakes reported | criterion | met | V "duplicate element", "duplicate constraint names…", "duplicate criterion names", "missing title" |
| – A scenario with three hashes | scenario | met | V "three-hash scenario is an error, not silence" |
| – An unfilled template | scenario | met | V "comment-only element is empty" |
| Machine-readable results | criterion | met | C "json shape is stable and files are sorted" |
| – Run outside a project | scenario | met | C "outside a project exits 2"; also run by hand from `/tmp` |
| – Warnings only | scenario | met | C "warnings alone exit 0" |
| Self-validation | criterion | met | S; `node bin/openintend.js validate` → `2 file(s), 0 error(s), 0 warning(s)`, exit 0 |
| – The repository checks itself | scenario | met | S "OpenIntend's own repository validates" |
| Pure core | constraint | met | `src/intent/*.ts` import nothing from `node:` |
| No Markdown library | constraint | met | `package.json` runtime dependencies: `commander`, `yaml` |
| Full files only | constraint | met | no delta handling in `src/` |
| No false assurance in output | ethical | met | output reports counts of structural findings only; it makes no statement about the quality of the intent |

## Scores

- Completeness: 23 of 23 rows addressed — **100**
- Correctness: 11 of 11 scenarios have a passing automated test — **100**
- Consistency: **90** — note: none given by the owner
- Alignment: **90** — note: none given by the owner
- Overall (lowest of the four): **90**

Completeness and correctness were counted by hand by the implementer from the table
above; no command computes them yet. Consistency and alignment were chosen by the
owner in a chat dialog on 2026-11-21 and transcribed here by the implementer.

## Deviations

- `approve`, `gate`, `fidelity` and `archive` were done by hand: the commands do not
  exist yet.
- The three approvals in `change.yaml` have an empty `by:` field, because no git user
  name was configured when they were recorded.
- The owner gave the consistency and alignment scores without notes, although the
  design requires a note for each.
- The `fidelity` and `archive` approvals were written into `change.yaml` by the
  implementer, at the owner's explicit instruction in chat, rather than by the owner.
- No commits were made during implementation, for the same reason. The plan's
  per-task commits will be made afterwards, so their boundaries are coarser than
  planned.
- Work was done directly in the repository's main checkout rather than on a branch:
  the repository had no commits to branch from.
- `tests/self.test.ts` was added after the command already worked, so it was never
  seen failing. Every other test was written and seen to fail first.
- `tsconfig.json` needed `"types": ["node"]`, which the plan did not list.
- Additions beyond the plan's test list: validating a folder path, an unreadable
  `config.yaml`, and an invalid `risk` in `change.yaml` (both exit `2`).

## Findings for later changes

- **Ticking a task invalidates its approval.** `tasks.md` is approved by hash, so
  checking off a box changes the hash. The boxes were left unticked here. The change
  workflow capability needs either progress tracked outside the approved file or a
  hash that ignores checkbox state.
- **An empty approver passes unnoticed.** Nothing rejected `by: ""`. `approve` must
  require a non-empty name.
- **A non-required element with stray items is not checked for emptiness**, by
  design; worth revisiting if it confuses authors.
