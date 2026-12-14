# Design: untrusted-pull-requests

Written on `main` at 1f479893, before `full-rename` is built. The change is built **after** both pull requests of `full-rename` are merged: the project folder is then `ivk/`, the guard workflow has its new name and text, and the guard and hook know both folder names. Every path below is written for that state. `guard-gaps` comes after this change (its design says so).

## Two build pull requests

Step 1 is built: `nextWorkflowText` in `src/hooks/installed.ts`, with its test in `tests/guard/judge.test.ts`.

The base branch's guard accepts a changed guard workflow only when the text is one it knows, and a test requires this repository's workflow to be what `hooks install` writes. One pull request cannot do both (as #401 and #410 showed, and as `guard-gaps` and `full-rename` plan too).

1. **The guard learns the workflow text.** One function in `src/hooks/installed.ts` gives the new text: today's text after `full-rename`, with `edited` added to `types`. `weakened` accepts it beside the present one, with the same command. Nothing writes it yet. Its own test in `tests/guard/judge.test.ts`; no spec item and no red run. The pull request also adds a line to this change's `design.md`, so that the change covers the zones it edits.
2. **The rest**, in this order and in commits of their own:
   1. the spec's tests, then `ivk verify untrusted-pull-requests --red`, and its record committed;
   2. the workflow: the template writes the new text, `hooks install` in this repository, and the function of step 1 goes;
   3. the guard (below), then the prompts, then the hook;
   4. the documentation;
   5. `ivk verify`, then `ivk archive`. At `high` risk with every row checked, nobody is asked to accept.

## The guard

`runGuard` (`src/commands/guard.ts`) checks out a second worktree when the tip of `<base>` is not the merge base, and passes both to `guard()` as `base` (the start) and `tip`. `guard()` gains `tip?: string` and `tracked?: { base: Entry[]; head: Entry[] }` (path, mode, object from `git ls-files -s`). Called without them, as the existing tests do, it judges as today.

| Finding of the check | Where | What changes |
|---|---|---|
| 1. An old starting point switches rules off | `guard.ts`, `risk-policy.ts`, `events.ts`, `publish.ts` | Zones: the union of start, tip and head, as today with the tip added. Owner-event commands and the publish command: the files they name on the tip count as well. Hooks: `weakened(tip, head)` is asked beside `weakened(start, head)`, only for hook files the pull request changed. Rule H and the weaker defaults: asked only when the head's setting differs from the start's, and then against the stricter of start and tip (`weakerPolicy` already orders them). A branch that is only behind keeps the start's `config.yaml` and is never compared with the tip. Rule K, which judges what the pull request archives, uses the stricter of start and tip for whether an acceptance is asked. |
| 2. Links out of the pull request | new `src/guard/unseen.ts` | For every protected path (the project folder, every path under it, the hook files, each zone's literal prefix and matched files, the files owner commands and the publish command name), every folder from the repository root down is checked with `lstat`. A link whose target `leadsTo` cannot place inside the project fails, unless the same link was on the start. The guard workflow and its folders fail on any link. Reported before everything else, and the label does not cover them. |
| 3. Submodules | `unseen.ts`, `zones.ts` | Entries of mode `160000` from `tracked`: under the project folder, or the folder itself, a finding the label does not cover. In a zone, an entry whose object differs from the start's is a changed zone path. |
| 4. The approval prompt | `src/prompt.ts`, `src/summary.ts` | `createTerminal` passes everything it writes through one function, `visible()` in a new `src/visible.ts`: C0 and C1 controls but line feed and tab (carriage return included), DEL, U+00AD, U+200B, U+200E, U+200F, U+2028 to U+202E, U+2060 to U+2069 and U+FEFF become `‹U+202E›`. The joiners U+200C and U+200D stay: emoji and some scripts need them, and a test holds that. All four prompts write through it. `intentSummary` adds `(it holds a comment that is not shown)` under an item or section of a new capability whose text holds one, as `approval-changes.ts` already does for one that exists. The prompt compared before recording is the text before `visible()`, so nothing about when a decision is refused changes. |
| 5. The guard's log | `src/commands/guard.ts` | Each finding passes through `visible()`, and for `::error::` and `::notice::` lines `%`, carriage return and line feed become `%25`, `%0D` and `%0A`, as GitHub specifies. A line break inside a finding becomes a mark at a terminal. |
| 6. The notice | `guard.ts`, rule B | For a list that only grew, the finding names each new entry's `by` and `at`, and the approved files of the change (`change.yaml`, `intents/**`) that differ from the start. |
| 7. Package folders in a zone | `zones.ts` | `matchingFiles` keeps skipping `node_modules` while walking, and adds the paths `tracked` lists under it. |
| 8. Weaker defaults | `risk-policy.ts` or a new `src/guard/defaults.ts` | `default_risk` lowered (absent counts as `standard`), and a replay requirement ended: `replay_required` true with test paths on the start, and not both on the head. Owner-step findings, like H. |
| Changed target | `installed.ts` | `edited` in `types`. Every edit runs the guard: a job skipped by an `if:` reports its check as passed (assumption in the spec). |

## The hook (finding 9)

- **Capitals** (`src/hooks/rules.ts`): `checkProjectPath`, `hookTarget` and `namesConfig` compare the protected prefixes and names with both sides lower-cased. That can only refuse more.
- **Programs** (`src/hooks/shell.ts`): `commandWords` also takes off `timeout` (with its duration), `nice`, `ionice`, `stdbuf`, `setsid`, `doas` and `watch`, each with its options. `script` and `env -S` give their text to `checkCommand`, like `bash -c`, and so does `eval`, whose arguments are joined.
- **Quoted text** (`simpleCommands`): a `$(…)` or backtick span inside double quotes is checked as a command too, and so is a here-string (`<<<`) given to a shell.
- **The label** (`addsOwnerStepLabel`): `gh` options before the command (`-R`, `--repo`) are skipped, `pr new` counts as `create`, a field value attached to `-f` or `-F` is read, and `gh api … --input` on an issue's labels counts.
- **Git's hooks folder**: `--config-env=core.hooksPath=…`, and `GIT_CONFIG_KEY_<n>=core.hooksPath` among a command's assignments.
- **Correction:** the security check also listed `git push -n`. That is `--dry-run`, so it stays allowed.

`guard-gaps` covers package addresses, a runner's options and `-c` text. Neither change touches the other's lines, apart from `cliCall` and `commandWords` both being in `shell.ts`.

## Test plan

Each test builds a temporary project with `tests/helpers/project.ts`; approvals go through `approveIntentAs`. Tests of the CI layout clone a `main` into a folder and the pull request into a folder inside it, as the guard workflow does, and run `runGuard` there with `GITHUB_ACTIONS=true`. No test calls GitHub.

| Finding | Test file | It rebuilds |
|---|---|---|
| 1 | `tests/untrusted/today-rules.test.ts` | a branch from before a zone, a publish command and the hooks, edited and merged without conflict |
| 2 | `tests/untrusted/unseen.test.ts` | a link to the judge's copy at each level; the two-step case with a clone of the repository's name; the workflow as a link |
| 3, 7 | `tests/untrusted/unseen.test.ts` | a submodule under the canonical intents, in place of the project folder and in a zone; a committed package file in a zone |
| Changed target | `tests/untrusted/retarget.test.ts`, `forks.test.ts` | the same commit judged against a branch that holds it and against `main` |
| 4 | `tests/untrusted/prompt-marks.test.ts` | codes that hide text and clear the screen, text turned around, a false prompt line, a comment; also in `accept` and `verdict` through `fakeTerminal` |
| 5 | `tests/untrusted/guard-output.test.ts` | a command and a file name holding line breaks, `::stop-commands::`, the guard's last line and codes |
| 6 | `tests/untrusted/label-notice.test.ts` | a push after the label that edits another intent and adds an approval |
| 8 | `tests/untrusted/weaker-defaults.test.ts` | each setting lowered or turned off, and raised |
| 9 | `tests/untrusted/hook-disguises.test.ts` | each form, through `checkCommand` and the adapter's `check`, as text: none is run |
| History | `tests/untrusted/history.test.ts` | every first-parent merge, judged by the new rules from git objects alone. At 1f479893: 259 merges, 155 of them behind, 1,552 file versions: no finding |

The tests that need a link use `symlinkSync`, as `tests/guard/linked-files.test.ts` does today.

## Documentation

`docs/commands/guard.md` (the new findings, the label, the tip), `docs/commands/hook.md` (what it reads, and only that), `docs/hooks.md` (the required check, "Require branches to be up to date", the workflows folder as a zone, and the update in two steps for another project), `docs/ci.md` (the trigger), `docs/workflow.md` (zones: submodules and package folders), `docs/commands/approve.md` (the marks and the note), and the README's table of limits.

## Limits

- What the label covers is still decided when the guard runs: a push after the label is covered. The notice names it; the owner reads it.
- Look-alike letters are not marked.
- A second workflow with a job named `guard` is not found. The documentation says to make `.github/workflows/**` a zone.
- The hook follows no script, alias, variable, function, pipe into a shell, or setting such as `env` in the harness's settings.
- A link out of the project that the base already had stays compared by where it points.
- Git's own handling of large files and of `.gitattributes` filters on GitHub's machines was not checked; the guard's job runs no filter of its own.

## After an independent security check of #446

- **Links are judged by their text** (`insideTarget` in `src/guard/unseen.ts`): each link on the way to a protected path is joined to its folder as a path inside the project, chained links too, and nothing is followed on the disk. In CI the pull request lies in `.ivk-pr` inside the judge's folder, where a target that leaves the project can land back inside it. Checking the pull request out outside the judge's folder would change the workflow text and need another two-step; it is left to `guard-gaps`, which changes that text anyway.
- **Marked characters** are every control and format character (`\p{Cc}`, `\p{Cf}`), tag characters, variation selectors but U+FE0F, U+034F, U+180E and the line separators; U+200C and U+200D stay.
- **A change the tip approved** keeps the approved files the tip has: a branch from an old start that changes them, other than to the tip's text, fails.
- **The hook** reads `watch '<command>'`, `su -c`, `env -iS`, `script -qc'…'`, `ksh`, `mksh`, `csh`, `tcsh` and `fish`, the label in any capitals, `--field=`/`--raw-field=`, `--input` to an issue, `git push --no-veri` and `GIT_CONFIG_PARAMETERS`.
- **The verdict notice** names the verdict and its date: a verdict line names no person.
- **A folder in place of a hook file** is read as no file: the guard reports the hook as removed instead of failing on it.
- **Left out:** `verify.test_paths` that match nothing still count as requiring replays; telling whether a pattern matches a test needs the test files and is a later change.
