# Design: verify-affected

## Approach

`ivk verify --affected [--since <ref>]` is the project-wide `verify` with fewer checks. It
reads the same plan as the full run (every canonical spec, every rule set, every current
decision), decides which commands to run from the changed files and the project's affected
rules, runs those as the full run does, and prints a report that cannot be mistaken for the
full run's. It writes nothing and fires no event. One new module, `src/verify/affected.ts`,
holds the rules, the changed files and the selection; `verifyProject` gains an optional
selection; `src/commands/verify.ts` gains the option, its usage errors and the report.

## The rules: `verify.affected` in `ivk/config.yaml`

```yaml
verify:
  affected:
    - paths: ["docs/**", "README.md"]   # these paths can affect only the checks no rule names
      tests: []
    - paths: ["src/**", "tests/helpers/**"]
      tests: ["tests/change/gates.test.ts", "tests/commands/**"]
```

- A list of rules. Each is a map with exactly the keys `paths` (a list of one or more path
  patterns) and `tests` (a list of path patterns, possibly empty). Patterns are those of
  `force_high` (`patternProblem`, `inZone`).
- A rule says: a change to its `paths` can affect only the checks it names. It names a test
  selection (a check placed as `selection` by `placeWith`) with at least one file filter when
  every filter matches one of its `tests` patterns. Nothing else can be named: a plain
  command, an unplaceable command and a selection without filters run whenever anything
  changed.
- `verify.affected` is a key of `CONFIG_KEYS` (`affectedRulesOf`), so `validate` reports a
  rule it cannot read. The affected run does not stop at one: it selects every check and says
  why (Doubt runs more).

## The changed files

`changedFiles(root, ref)`:

1. `<ref>` is `--since` or, without it, `defaultBranch(root)` (`origin/HEAD`). No default
   branch, an unknown ref (`git rev-parse --verify <ref>^{commit}`), no git, or no merge base
   (`git merge-base <ref> HEAD`) is "the changed files cannot be read", with that reason.
2. The files: `git diff --name-only -z --no-renames --relative <merge base>` (the working
   tree against the merge base: committed, staged and unstaged, deletions included; a rename is
   both paths), and `git ls-files -z --others --exclude-standard` (untracked, not ignored).
   Paths are relative to the project root.

## The selection

`selectAffected(plan, changed, rules, runners)`, pure, in this order:

| Case | What runs | Reason printed |
|---|---|---|
| the changed files or a rule cannot be read | every check | the reason |
| no rule declared | every check | `the project declares no affected rule` |
| nothing changed | nothing; exit `0` | `Nothing changed against <base>` |
| a changed path is `ivk/config.yaml`, `package.json` or a lockfile | every check | `<path> changed` |
| a changed path no rule's `paths` match | every check | `<path> matches no affected rule` |
| otherwise | see below | per check |

Otherwise a command runs when (first reason wins):

1. no rule names it: `no rule names it`;
2. a changed path matches the `paths` of a rule that names it: `selected by <path>`;
3. it is a selection and a changed path holds one of its filters (as the runner reads a
   filter: the path contains it, case-insensitively): `its test file <path> changed`.

Lockfiles: `package-lock.json`, `npm-shrinkwrap.json`, `yarn.lock`, `pnpm-lock.yaml`,
`bun.lock`, `bun.lockb`.

### The test files no check names

Whenever something changed, the run also runs every file under `verify.test_paths` (tracked or
untracked, not ignored) that the built-in Vitest runner would take as a test file (a name with
`.test.` or `.spec.` before a JavaScript or TypeScript extension) and that no canonical check's
filter selects. Each runs as `npx vitest run <file>`, with the reason `no check names this test
file`. They count as selected checks. A project with `verify.test_runners` gets one line saying
that test files of those runners that no check names are not found (see Limits).

## Output

```text
Affected run, not a full run: compared with origin/main (merge base 3c6ccf8f); 2 changed files
Changed: docs/ci.md, src/verify/affected.ts
Ran 1151 checks:
  ci: `npx vitest run tests/ci.test.ts -t "..."` (no rule names it)
  ...
Not run, 839 checks:
  verify: `npx vitest run tests/verify/run.test.ts -t "..."`
  ...
ci: passed
verify: not run
1151 of 1151 selected checks passed; 839 not run
```

- The first line always starts `Affected run, not a full run:`. With every check selected it
  says why (`every check runs: <reason>`).
- A capability (or rule set, or decision) whose commands all are left out reads `not run`; one
  with a selected command reads `passed`, `failed` or `pending <change>` from its selected
  commands only, exactly as the full run decides it.
- The summary is `<passed> of <selected> selected checks passed; <n> not run`. The full run's
  `<passed> of <checks> checks passed` is never printed.
- `--json`: `affected: true`, `ok`, `base`, `merge_base`, `changed`, `every` (the reason when
  every check runs, else absent), `selected` (`{ capability, command, by }`), `not_run`
  (`{ capability, command }`), `checks` (selected), `capabilities`, `decisions`, `failures`.
- Exit `1` when a selected check fails, as the full run; `0` otherwise.

## Usage

`--affected` with a change, `--red`, `--replay`, `--list` or `--results` is exit `2`. `--since`
is allowed with `--affected` (and, as before, with `--replay`).

## Never a record

`projectResult` already writes nothing; the affected path calls no `appendRun`, `fireEvent`,
loop or ledger code. `archive` reuse reads `verify.yaml` only, which the affected run never
writes, so no later step can see one.

## When CI's full run fails

In a full project run (no change, no `--affected`) with a failed check, and with
`GITHUB_BASE_REF` set (a pull request's run in GitHub Actions), and the changed files against the
base readable, the run computes the affected
selection from `origin/$GITHUB_BASE_REF` and adds one line per failed command before the
summary:

- `` `<command>`: an affected run from origin/main would have left it out ``, or
- `` `<command>`: an affected run from origin/main would have run it (<reason>) ``.

Only the CLI passes its environment; `runVerify` called from code reads none. No workflow changes: the variable is GitHub's, and `fetch-depth: 0` gives the base. `--json`
adds `affected_from_base: { base, left_out: [...], would_run: [...] }`.

## This repository's rules and the test that checks them

`ivk/config.yaml` gets three rules:

1. **Product**: `paths` `src/**`, `adapters/**`, `bin/**`, `tests/helpers/**` and what the named
   tests otherwise reach; `tests` the test files whose reach is bounded inside those paths.
2. **Tests**: `paths` `tests/**/*.test.ts`, `tests: []`: a test file affects its own checks (rule
   3 of the selection) and the checks no rule names.
3. **Elsewhere**: `docs/**`, `README.md`, `CLAUDE.md`, `site/**`, `examples/**`, `evals/**`,
   `scripts/**`, `ivk/**`, `.github/**` and other non-product paths, `tests: []`.

`tests/verify-affected/rules.test.ts` reads this repository's rules and, for every test file a
rule names:

- it is not one that `selectedTests` of `scripts/ci-scope.mjs` selects (it reads the
  repository: its reach cannot be bounded), which reuses the rule of `ci-skips-unchanged-code`;
- its reach is every file it imports, statically or by `import()` of a literal, followed through
  imports (helpers, `src/`, modules beside `tests/`), and every file or folder a
  `new URL('<literal>', import.meta.url)` names; a name of the built program (`BIN`, `bin/`,
  `dist/`) reaches `src/**`, `adapters/**`, `bin/**` and `package.json`; an `import()` of
  anything but a literal is a reach that cannot be bounded;
- every path of its reach but the file itself matches the rule's `paths`.

It also fails when the rules name no test (the rules would save nothing) and when a rule cannot
be read. A second test fails when a workflow under `.github/workflows/` or the archive job
(`scripts/archive-job.mjs`) holds `--affected`.

## Limits

- Test files of a configured runner (`verify.test_runners`) that no check names are not found:
  the kit does not know such a runner's file names. The run says so in one line. Accepted by
  the owner on 22 Dec 2026 as a documented limit; a `test_files` patterns key per runner is a
  follow-up issue.
