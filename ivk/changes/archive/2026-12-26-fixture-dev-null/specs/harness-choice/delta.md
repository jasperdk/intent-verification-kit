# Spec delta: harness-choice

## MODIFIED Criteria

### Criterion: Only a shell write inside the temporary folder passes
Serves: A shell write inside the temporary folder passes
In every harness that shares the rules, a shell command of a writer the rules know SHALL pass the `config.yaml` rule only when every place named `config.yaml`, in any case, that it writes, edits, removes or checks out, every move's or copy's source and every link's original, a folder destination joined with each source's file name, and every other word of the command that names a `config.yaml`, is given by an absolute path inside the system temporary folder the hook's process reports, real path resolved, and is not the same file as the project's `config.yaml` by identity. Every other place such a command writes, removes or checks out SHALL meet the same test and hold no folder with the project's `config.yaml` in it, and an option the rule cannot place (a target folder, a script file) SHALL leave the command refused. The case SHALL hold only on a command line whose other commands make no link, move or copy and run no program the rule cannot read, and whose commands set no `PATH`. A place whose identity cannot be told SHALL count as the same. Every other such write SHALL get today's refusal, with an added line naming this case.
A redirect of the command to or from `/dev/null`, spelled exactly so, SHALL count as no place when that path is the null device: a character device, not a link, and not the project's `config.yaml`. Named as any other word of the command, under another spelling, or as another device file, it SHALL be a place like any other, and an input redirect from any other file SHALL leave the command as today. For this case the rule SHALL read a redirect that holds an `&` as one redirect, also where the shell reader splits it there: one that duplicates or closes a descriptor (`2>&1`, `>&2`, `2>&-`) names no place, and `&>` and `&>>` send both outputs to their target, which is a place. It SHALL read an `&` so only after an unquoted, unescaped `<` or `>` with a descriptor number or `-` after it, or as `&>` after words of the command with nothing but its target after it; a quoted or escaped word SHALL never count as a redirect, and every other `&` SHALL separate commands, as today, so no command hides behind a redirect from the rule that a line makes no link, move or copy beside the write.

#### Scenario: Writes inside the temporary folder
- GIVEN a project and a fixture in the system temporary folder
- WHEN an agent's shell command writes, edits in place, copies within the temporary folder, moves within it and removes the fixture's `config.yaml` by its absolute path, in each harness and each shell tool
- THEN each passes
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "a shell write to a config.yaml inside the temporary folder passes"`

#### Scenario: Writes outside it keep today's refusal
- GIVEN a project, a committed fixture inside it and another checkout of the same repository
- WHEN an agent's shell command writes the committed fixture's or the other checkout's `config.yaml` by its absolute path, a fixture's by a relative path, or through `~`, `$HOME`, a variable or a pattern
- THEN each is refused with today's reason and the added line
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "a shell write to a config.yaml outside the temporary folder keeps today's refusal"`

#### Scenario: The project's file reached from inside the temporary folder
- GIVEN a project inside the system temporary folder, and a fixture there
- WHEN an agent's shell command writes the project's `config.yaml` by its absolute path, writes a hard link to it or a path through a symlinked folder, links or moves it into the fixture, or copies, moves or links into the fixture a `config.yaml` from outside the temporary folder
- THEN each is refused with today's reason
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "the project's config.yaml reached from inside the temporary folder is refused"`

#### Scenario: A link or move earlier on the same command line
- GIVEN a project, outside the system temporary folder or inside it, and a fixture in that folder
- WHEN one command line makes a link, moves or copies with a writer the hook knows, or runs a program, an interpreter's code or an archive the rule cannot read, and also writes a fixture's `config.yaml` in the temporary folder
- THEN the line is refused with today's reason and the added line, as the default branch refuses it
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "a link or move earlier on the same command line keeps the fixture case refused"`

#### Scenario: The null device beside a fixture write
- GIVEN a project and a fixture in the system temporary folder
- WHEN an agent's shell command writes, edits in place or removes the fixture's `config.yaml` and sends its output to `/dev/null` (`2>/dev/null`, `>/dev/null 2>&1`, `&>/dev/null`, through `tee`) or reads its input from `/dev/null`, in each harness and each shell tool; and when another command names `/dev/null` as a word (a copy's source, a second file of `tee`), spells it otherwise, redirects to another device file or to `&>` outside the temporary folder, or reads its input from another file
- THEN each of the first passes, and each of the others is refused with today's reason and the added line
- CHECK: `npx vitest run tests/hooks/harness-choice.test.ts -t "a redirect to or from /dev/null beside a fixture write passes"`

### Criterion: The documentation says what a test may do
Serves: The documentation says what a test may do
`docs/hooks.md` and the README SHALL say how a test builds a fixture with other settings, the one shell case that passes, and the limits the hook does not see: programs, links made or swapped by programs or between calls, writes of a whole folder that holds the project's `config.yaml`, and a file edit of another checkout's or clone's `config.yaml`. `docs/hooks.md` SHALL also say that a redirect to or from `/dev/null` may stand beside the write, and that no other device file may.

#### Scenario: The pages say it
- GIVEN the hooks page and the README
- WHEN a reader looks for what a test may write
- THEN both say how a test builds a fixture, name the temporary-folder case and list the four limits, and the hooks page says that only `/dev/null` may stand beside the write as a redirect
- CHECK: `npx vitest run tests/docs.test.ts -t "the hooks page and the README say what a test may write in a fixture's config.yaml"`
