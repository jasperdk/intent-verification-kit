# Design: ci-skips-unchanged-code

## Approach

The `verify` job of `.github/workflows/ci.yml` gains one step, `decide the class`, right after
`setup-node`. It takes the deciding script and the `ivk` that reads the gates from the base
branch, never from the pull request, and writes the class of the run. The steps after it read
the class; no job is skipped, so `verify`, `replay` and `guard` report a result on every pull
request as before.

| Class | What runs in `verify` | What is skipped |
|---|---|---|
| `owner record` | install, build, pending hook reinstall, the tests that read this repository, `validate`, `ledger --check` | the rest of the suite, `verify --results` (with the invariant-tests budget check) |
| `draft` | the same | the same |
| `code` | every step, as before this change | nothing |

`replay` and `guard` are unchanged and run in every class.

## The judge

The step extracts the base branch's tree into `$RUNNER_TEMP/ivk-judge` with `git archive`
(no second `actions/checkout`, no worktree registered in the pull request's checkout),
installs and builds it there, and runs `$RUNNER_TEMP/ivk-judge/scripts/ci-scope.mjs` in the
pull request's checkout. The judge is `origin/<base branch>` on a pull request and the commit
`main` pointed at before the push (`github.event.before`) on a push. When the judge cannot
be extracted, installed or built, or the script exits non-zero, the step prints a notice
that the class could not be decided, sets `skip=false` and an empty test selection, and every
step runs. The pull request that adds the script is decided this way: its base has no script,
so it runs everything.

## The deciding script: `scripts/ci-scope.mjs`

`node <judge>/scripts/ci-scope.mjs --event <pull_request|push> --base <rev>`, run in the
checkout to judge. It imports `runGate` from the judge's own `dist/` and `yaml` from the
judge's `node_modules`, both resolved next to the script.

1. **The base commit.** On a pull request, `git merge-base <rev> HEAD`. On a push, `<rev>`
   itself, refused when it is empty, all zeros, not a commit in the checkout, or not an
   ancestor of `HEAD`. Refused means code: "the paths could not be read".
2. **The changed paths.** `git diff --raw -z --no-renames <base> HEAD`: a rename is a
   removal and an addition, each judged.
3. **The two projects.** The `ivk/` folder of the base commit and of `HEAD` are written into
   temporary folders from their blobs as committed (`git ls-tree` and `git cat-file --batch`),
   so the class depends on commits only, not on the working tree, and no git attribute, filter
   or line-end conversion changes what is read (`git archive` would apply them). A link or a
   submodule in a change's folder makes its gate one that cannot be read; a `.gitattributes`
   file is code wherever it is. The folders are removed when the script ends.
4. **Owner record**, when every path is one of:
   - `ivk/ledger.jsonl`, a regular file on both sides, whose base content is a prefix of the
     head content and ends with a newline (lines appended only);
   - `ivk/changes/<id>/change.yaml` of a change open on the base (its folder is there and is
     not under `archive/`), a regular file on both sides, whose parsed documents are equal
     once `approvals:` and `reviews:` are set aside, and in which each of those two lists of
     the base is a prefix of the head's (entries added, none changed or removed). Acceptances
     are entries of `reviews:`.
5. **Draft**, when every path is in `ivk/changes/<id>/` with `<id>` other than `archive`, its
   name (at any depth) is none of `queued.yaml`, `refused.yaml`, `verify.yaml`, `fidelity.md`
   and `loop.yaml`, it is a regular file or absent on each side (no link, no submodule), and
   the change's intent gate is closed on the base and at the head.
6. **Code** otherwise, with the first path that made it code and why.

Owner record is tried first; a mix of the two kinds is code.

### Reading a gate

Each gate is read with the judge's `runGate` (`step: intent`, `json: true`), as the guard
reads it: `policyFrom` and `archives` are the base project, so the risk policy is the base
branch's. Open (exit `0`) and closed (exit `1`) are answers. A change whose folder is absent
on a side is closed there (a new draft on the base, a removed folder at the head). Any
other result, a `change.yaml` the build cannot load, a change of the earlier workflow or
output that does not parse, is "the gate could not be read" and makes the run code. So is an
intent approval with a `base` and without `bound` on a change whose intent is a delta: its gate
is read against git history, which the copies the script reads do not have. A record file name
(`verify.yaml` and the others, and `.gitattributes`) matches in any case.

### Output

| Where | What |
|---|---|
| stdout | `::notice title=CI class::<line>` |
| `$GITHUB_STEP_SUMMARY` | `### CI class: <class>` and the same line |
| `$GITHUB_ENV` | `IVK_CI_TESTS=<files>`, only for an owner record or a draft |
| `$GITHUB_OUTPUT` | `class=<owner-record\|draft\|code>`, then `skip=<true\|false>`, written last |

The line names the class; for code, the path and its reason; for the other two, the skipped
steps and that the base branch's answers stand. Without the variables (locally) only stdout
is written. Exit `0` whenever a class is decided, code included; non-zero only when the
script itself fails, which the step treats as code.

## The tests that read the repository

One rule, `selectedTests(root)` in the script, run on the judge's tree (equal to the pull
request's, as any change under `tests/` is code). A file under `tests/` reaches the root when
its text names it:

- the identifiers `REPO` or `ROOT`, or `process.cwd()`;
- a `new URL('<path>', import.meta.url)` whose path leaves `tests/`;
- an import, from a file that reaches the root, of any name but `BIN` (the built program is
  code, which an owner record or a draft does not change).

Imports are followed out of `tests/` into the modules beside it (`evals/`, `scripts/`, `site/`):
such a module reaches the root when it names its own location (`import.meta.url`,
`import.meta.dirname`, `__dirname`) or the working folder, as `repoRoot()` of the evals does. The
product (`src/`, `adapters/`) is not followed: it takes the project folder it works on as an
argument, and its own location names only its package.

The rule follows imports to a fixed point; the tests it selects are the `*.test.ts` files
that reach the root; the test step's `--exclude 'tests/invariants/**'` leaves out the invariant
tests in every class, as vitest applies it before the file filters.
`tests/ci-scope.test.ts` fails when any test file reaches the root by another form
(`import.meta.dirname`, `import.meta.filename`, `__dirname`, or a relative path given to a
`node:fs` call) without the rule selecting it. The selection is passed as file filters:
the test step's command is `npm test -- --exclude 'tests/invariants/**' $IVK_CI_TESTS`, which
in a run of code, where the variable is unset, is the command of today. Every selected path
matches `[A-Za-z0-9._/-]+`; any other path makes the run code.

## The workflow

- `decide the class` (id `scope`) after `setup-node`, before the pull request's `npm ci`.
- The test step keeps its name, env and single command (one test step per job, as the open
  change `archive-job-environment` compares); only `$IVK_CI_TESTS` is appended.
- `ivk verify, answered from the test results` gains `steps.scope.outputs.skip != 'true'` in
  its `if`. An empty or missing output runs it.
- No job gets an `if` from the class, and no workflow gets `paths` or `paths-ignore`.
- `scripts/ci-scope.mjs` is added to `force_high` in `ivk/config.yaml`.

## Consistency with archive-job-environment

That open change compares each test-running archive job with CI's `verify` job in a run of
code and leaves out the steps that only choose what runs for an owner record or a draft. This
design keeps it comparable without a change on either side: `verify` keeps one
`actions/checkout` (the judge is extracted with `git archive`) and one test step, whose
command and step env in a run of code are those of today; the class reaches the test step
only through `$GITHUB_ENV`, which is set only for an owner record or a draft. The archive job
(`.github/workflows/archive.yml`, `scripts/archive-job.mjs`) is not touched.

## Out of scope

- The `replay`, `guard` and `review` workflows and jobs.
- A narrower test selection by what a test reads: the rule selects every test that reaches the
  root, the built program aside, including tests that only read documentation.
- The durations "after" in `docs/ci.md` need real runs of an owner record and a draft with
  this script on `main`: task 2 of `tasks.md` adds them in a second pull request, which verifies
  and queues the archive. Until `progress.md` lists task 2, the page states them as pending and
  the test requires only the "before" figures.
