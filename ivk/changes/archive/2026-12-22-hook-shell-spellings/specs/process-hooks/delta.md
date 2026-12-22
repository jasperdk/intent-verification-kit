# Spec delta: process-hooks

## ADDED Criteria

### Criterion: A weakened hook file refuses the next call
Serves: A weakened hook file stops the agent's next call
Before it judges a call, the tool-call hook of each harness SHALL compare the project's hook files with the same files in the commit the branch shares with the default branch, with the guard's own reading of a weakened hook. While any reads weaker it SHALL refuse every shell command and edit other than the restoring commands (`ivk hooks install`, git restoring exactly the weakened files from that commit or HEAD, removing a weakened file that commit does not have, and an edit that leaves a weakened file reading no weaker) and the read-only ones (`ivk hooks status`, `git status`, `git diff`), naming the file, `ivk hooks install` and the git command that restores it, whatever wrote the file. Only the chosen harnesses' hooks and the guard workflow are compared. The stop hook of Claude Code, Codex and Pi SHALL keep the agent working while a hook file reads weaker, with or without a change named for the loop. It SHALL read a guard workflow moved from its earlier name as the guard reads it, as a rename, and name a workflow the commit has only under its earlier name under that name. A second guard workflow added under the other name beside the one the commit has SHALL read weaker, as the guard reads it. Where there is no such commit (no repository, or one without any commit), the hook SHALL judge calls as it does without this check; where git fails while it reads the commit, it SHALL refuse the call. With HEAD on a branch that has no commit yet, it SHALL compare with the default branch.

#### Scenario: Weakened by any means
- GIVEN a committed project with the hooks of all four harnesses installed
- WHEN each hook file in turn is removed, emptied, loses or alters the installed entry, or turns the hooks off, once by a shell command, once by a program the shell runs and once by an edit, and each harness's hook is then asked about a further shell command and a further edit
- THEN every one is refused, and the message names the weakened file and the command that restores it
- CHECK: `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: weakened by any means"`

#### Scenario: Restoring passes
- GIVEN a project with a weakened hook file
- WHEN each harness's hook is asked about the restoring commands and a read-only command, and about an ordinary call once the file is restored
- THEN each passes
- CHECK: `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: restoring passes"`

#### Scenario: Honest changes of hook files
- GIVEN a project whose hook files were rewritten by `ivk hooks install`, gained a setting the owner added beside the installed entries, or come from checking out another branch
- WHEN each harness's hook is asked about an ordinary call
- THEN it passes
- CHECK: `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: honest changes of hook files"`
- BASELINE: the hooks have no hook-file check today, so an ordinary call passes; this scenario keeps the new check from refusing honest changes

#### Scenario: Stopping while weakened
- GIVEN a project with a weakened hook file, with and without a change named for the loop
- WHEN the stop hook of Claude Code, Codex and Pi is asked
- THEN it keeps the agent working and names the file and the restoring command
- CHECK: `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: stopping while weakened"`

#### Scenario: Nothing to compare with
- GIVEN a project folder with no commit
- WHEN each harness's hook is asked about an ordinary call and about a call the shell rules refuse
- THEN the first passes and the second is refused, as without the check
- CHECK: `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: nothing to compare with"`
- BASELINE: the hooks have judged calls without a commit since process-hooks; this scenario keeps the new check from refusing there

### Criterion: The shell rules refuse at least what the base refused
Serves: No command the default branch refuses is allowed
A corpus SHALL be generated in the tests from each category of shell syntax the shell rules read, for sh, bash and zsh, together with every command the hook tests hold. The answers of the shell rules at the commit this change starts from SHALL be recorded beside the tests, and the present rules SHALL refuse, through each harness's hook, from the project folder, from a subfolder and with no working folder named, every command recorded as refused.

#### Scenario: The base's refusals hold
- GIVEN the corpus and the base's recorded answers
- WHEN each command is judged through each harness's hook in each working folder
- THEN every command the base refused is refused, and the run reports how many commands it judged and how many the base and the present rules refused
- CHECK: `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: the base's refusals hold"`
- BASELINE: the base refuses what it refuses; this change adds the test so that no later change of the shell rules refuses less

#### Scenario: The recording is the base's
- GIVEN a build of the commit the recording names
- WHEN the corpus is judged by it
- THEN its answers equal the recording
- CHECK: `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: the recording is the base's"`
- BASELINE: the base's answers equal its own recording by construction; the test keeps the recording from drifting from the commit it names

### Criterion: Everyday commands pass
Serves: Everyday commands keep passing
A named set of everyday commands SHALL be kept in the tests, holding at least in-place edits with sed and perl, awk and jq scripts, long here-documents, brace lists, git, npm and chmod commands and removals of build output, and each SHALL pass through each harness's hook, from the project folder and a subfolder, with the hooks installed and intact.

#### Scenario: The everyday set passes
- GIVEN a committed project with the hooks of all four harnesses installed
- WHEN each command of the everyday set is judged through each harness's hook in each working folder
- THEN each passes
- CHECK: `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: the everyday set passes"`
- BASELINE: the base passes these commands; this change adds the test so that the hook-file check and later changes keep them passing

### Criterion: One budget per call, and running out refuses
Serves: Every hook call answers within one budget
All work of one tool-call hook call SHALL count against one budget of 2 seconds, well under the shortest timeout an installed hook entry has (10 seconds). Work past it SHALL end the call with a refusal that says the hook ran out of time, never with a pass and never by judging part of the command. The hook SHALL read inputs up to 1 MiB whole and refuse a larger one as too large, never cut it.

#### Scenario: Out of time is a refusal
- GIVEN a clock that passes the budget during a call, in the shell rules and in the hook-file check
- WHEN each harness's hook is asked about a call
- THEN it is refused and the message says the hook ran out of time
- CHECK: `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: out of time is a refusal"`

#### Scenario: Every call within the budget
- GIVEN the corpus, the everyday set, and generated commands up to the largest input the hook reads
- WHEN each is judged by each harness's hook, the everyday set and the generated commands also by the built hook as the harness runs it
- THEN each answers within the budget, and an input past the largest is refused as too large
- CHECK: `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: every call within the budget"`

### Criterion: The limits name what is not promised
Serves: The documentation says what is not promised
`docs/hooks.md` SHALL say that a hook file is protected by noticing its change at the next call, and SHALL list under its limits the call that weakens a hook file, a rewritten launcher or other code the hook runs, a session that ends before a stop hook answers (opencode always), a command that also moves the commit compared with, and a project without that commit, each with the guard in CI as the check that binds. `README.md` SHALL name the same.

#### Scenario: The limits are listed
- GIVEN `docs/hooks.md` and `README.md`
- WHEN they are read
- THEN each says how a hook file is protected and names the five limits
- CHECK: `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: the limits are listed"`

### Criterion: Install writes what it wrote before
Serves: The installed hooks stay as they are
`ivk hooks install` SHALL write the same hook files, entries and events for every harness as at the commit this change starts from, and `ivk hooks status` SHALL read a project installed there as current.

#### Scenario: Nothing to reinstall
- GIVEN a project with the hooks of all four harnesses installed by the base's install
- WHEN `ivk hooks install --dry-run` and `ivk hooks status` run
- THEN install reports every hook unchanged and status reads each as current
- CHECK: `npx vitest run tests/hooks/hook-shell-spellings.test.ts -t "hook-shell-spellings: nothing to reinstall"`
- BASELINE: install writes the base's entries today; this change adds the test so that the check adds none
