# Design: contexts

Written on `main` at 2bbca76d. One build pull request: spec and tests, red run, build, documentation, `ivk verify`, `ivk archive`. The base branch's guard judges it, and that guard knows only the flat layout: the pull request writes nothing under `ivk/contexts/` and archives `contexts` into the flat layout, so nothing in it needs the new guard.

## The layout

```
ivk/contexts/<context>/context.md
ivk/contexts/<context>/intents/<capability>/intent.md | spec.md | capability.yaml
```

- A context name is one segment, written like a change ID (`[A-Za-z0-9][A-Za-z0-9._-]*`). Contexts inside contexts are out of scope: `ivk/contexts/<context>/` holds `context.md` and `intents/`, nothing else counts.
- **Where a capability lives** (`src/context/layout.ts`): the first of `ivk/intents/<capability>/` and then `ivk/contexts/<context>/intents/<capability>/`, contexts in name order, whose folder holds one of `intent.md`, `spec.md`, `capability.yaml`. None: the flat layout, where a new capability goes unless its change places it. `canonicalDir(root, capability)` in `src/change/load.ts` asks this, so every reader of a canonical file (show, verify, approve, the hashes, the risk, the merge) follows the capability without knowing the layout. Without `ivk/contexts/` the answer is the flat folder after one `existsSync`, as today.
- `canonicalCapabilities` lists both trees. `canonicalLabel(root, capability)` gives the project path for messages, where code wrote `ivk/intents/${capability}` before.
- A capability that lives in two places is reported by `validate` (`capability-twice`) and by `ledger --check`; reads take the first, as above.

## The context file

```markdown
# Context: billing

## Purpose
What the area is for.

## Language
- **Invoice:** a request for payment for one order.

## Paths
- `src/billing/**`
```

`src/context/context-file.ts` parses it with `parseSections` (no throw): Purpose, Language and Paths are required and not empty; each Language line is `- **<term>:** <meaning>`; each Paths line is one pattern in backticks, in the syntax of the zones (`src/guard/zones.ts`, checked by `patternProblem`). The title is free. `validate` reports:

| Code | When |
|---|---|
| `context-file-unreadable` | a context folder without a readable `context.md`, or one whose name is not a valid context name |
| `context-file-invalid` | a missing or empty section, a Language line that is not a term, a Paths line that is not a pattern (one issue each, with its line) |
| `context-path-claimed` | two contexts list the same pattern, or a pattern of one covers one of the other (`covers` of the zones) |
| `capability-twice` | a capability name in two places (two contexts, or a context and the flat layout) |
| `place-unknown-context` | a change's `place:` names a context that neither the project nor the change has |
| `place-unknown-capability` | a change's `place:` names a capability that is neither canonical nor in the change's `intents/` |

The same checks run on the context files a change supplies, which are validated like any file of the change.

## How a change creates, alters and moves

Two additions to a change, both approved files:

- `ivk/changes/<id>/contexts/<context>/context.md`: a complete context file. `archive` writes it to `ivk/contexts/<context>/context.md`, creating the context or replacing its file. No delta.
- `place:` in `change.yaml`, a map from capability name to context name, or `null` for the flat layout:

  ```yaml
  place:
    invoices: billing
    old-report: null
  ```

  For a new capability it says where `archive` publishes it; for an existing one it moves it. A capability that `place:` names is touched by the change (`touchedCapabilities`), so a move runs that capability's checks, as any touch does.

**Approval.** `approvalHash` adds `['place', …]` and `['contexts', [[name, content], …]]` only when present, as it does for `red:` and the risk statements: every change without them hashes as before, so no recorded approval changes meaning. The hook's rule 2 and the guard treat `contexts/**` of a change like `intents/**` (approved by hash). The exception for a moved item opens `intents/**` only; `contexts/**` stays protected. `history.ts` reads the change's `contexts/` at a commit too, so an approval made earlier is still found. `ivk override` takes a file under `contexts/` (the intent gate).

**A move changes no text.** `archive` writes the canonical `intent.md` and `spec.md` at the new place, as bytes when the change supplies neither, and the stored risk as `archivedRisk` gives it (unchanged without a risk statement); then it removes the three files at the old place and the folders left empty, up to the `intents` folder. Because approvals and acceptances bind canonical texts by capability name (`base`, `bound`), and the name and text do not change, no decision of another open change ends.

## Archive

`src/archive/plan.ts` gives what an archive writes, worked out before anything is written: `{ writes: Map<path, bytes>, removes: string[], moves, contexts }`. `archiveVerified` applies it, and the guard's bench (rule K) applies the same plan, so the two cannot drift. Refusals before any check runs: a `place:` to an unknown context or of an unknown capability, a target capability folder that already holds the capability under another context, and `blockedTargets` at the target place (it takes the place's folder instead of `ivk/intents`).

`before.yaml` keeps, beside `capabilities:` as today, a `paths:` map of every project path the plan writes or removes with what it held (null when absent), written only when the archive moves a capability or writes a context file. `archive --undo` restores `paths:` when present, refusing as today when a file is the default branch's, and removes the folders it left empty; without `paths:` it works as today.

## The ledger line

Three optional keys, written only when not empty, so a line without contexts is byte for byte what it is today:

- `content.<capability>.context`: the context a published capability lives in; absent for the flat layout.
- `contexts`: `{ <context>: <sha256 of context.md> }` for each context file the archive wrote; placed before `content`.
- `moves`: `{ <capability>: { from, to } }`, each `null` for the flat layout; placed before `content`.

Rule N of the guard compares `contexts` and `moves` like the other facts, also when the line has them and the worked-out facts do not.

`ledger --check` checks each capability's files at the place its latest content line names (absent `context`: flat; earlier lines are read as before), reports a capability found at another place too, and checks each context's `context.md` against the latest `contexts` hash for it.

## Protection

| Layer | Flat layout today | Added for contexts |
|---|---|---|
| Hook, rule 4 (`src/hooks/rules.ts`) | refuses edits under `ivk/intents/` | refuses edits under `ivk/contexts/` |
| Hook, rule 2 | `change.yaml`, `intents/**` of an approved change | also `contexts/**` |
| Guard C (`guard.ts`) | a changed file under `ivk/intents` that no new archive folder supplies | both trees; `context.md` needs a new archive folder with `contexts/<context>/context.md`; a capability's files at its old or new place need a new archive folder whose `place:` names it |
| Guard K (`approved.ts`) | the bench copies `ivk/intents`, publishes, compares | the bench copies `ivk/contexts` too and publishes by the plan; every path of the plan is compared, and `writtenByNone` walks both trees |
| Guard A, B, tip | approved files `change.yaml`, `intents/` | also `contexts/` |
| Guard M | everything under `ivk/` | unchanged: covers `ivk/contexts/` |
| `moved.ts` | `ivk/intents/<capability>/` prefix | the capability of a canonical path in either tree |
| `ledger --check` | files at `ivk/intents/<capability>` | files at the recorded place, a second place, context files |

## Showing the context

- `ivk show <capability>` prints `Context: <name>` and the context's Language after the title, for a capability in a context; nothing for the flat layout.
- `ivk show <change>` and `ivk status <change>` print one line `Contexts: <capability> in <context>, …` (with `-> <context>` for a move), only when a touched capability is or will be in a context.
- The approval summary (`src/summary.ts`) lists each context file the change creates or alters, each move, and the Language of the context with each capability in one.

## Domain Context

`validateIntentFile` takes `contextLanguage: boolean`. When it is true, a missing or empty `## Domain Context` is no issue. It is true for a canonical intent in a context whose file has a Language, and for a change's intent of a capability that lives or is placed in such a context.

## Not built

- Removing a context: a context with no capability stays until a later change removes it.
- Partial overlap of two path patterns (`src/*.ts` and `src/a*`): only an equal or covering pattern is reported; deciding overlap of two globs in general needs a matcher this change does not add.

## Test plan

Temporary projects from `tests/helpers/project.ts`; approvals through `approveIntentAs`.

| File | Covers |
|---|---|
| `tests/contexts/layout.test.ts` | a capability in a context is read, verified and published like a flat one; a project without contexts writes the same bytes |
| `tests/contexts/validate.test.ts` | each `validate` code; Domain Context met by the context's language |
| `tests/contexts/archive.test.ts` | create a context, alter its file, place a new capability, move one in and back; the ledger keys; `--undo`; another change's approval survives a move |
| `tests/contexts/protect.test.ts` | hook rules 2 and 4, guard C, K and N, and `ledger --check`, each on a context path |
| `tests/contexts/show.test.ts` | `show`, `status` and the approval summary |
| `tests/contexts/docs.test.ts` | the README and the pages describe the layout, the context file, moving and the checks |
