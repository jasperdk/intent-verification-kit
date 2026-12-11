# Fidelity: product-name

Verified: run 3 at 2026-12-11T00:27:54.819Z, 667 of 667 checks passed
Removed: 4 item(s), in the rows marked removed

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| acceptance-binding | outcome | An acceptance records the state it was made on | An acceptance holds its accepted state | passed |  |  |  |
| acceptance-binding | outcome | Accept says whether the files are the verified ones | Accept says whether the files are the verified ones | passed |  |  |  |
| acceptance-binding | outcome | Archive says whether the accepted files are the published ones | Archive says whether the accepted files are published | passed |  |  |  |
| acceptance-binding | outcome | The changed files are named where that can be known | The fidelity report names the changed files | passed |  |  |  |
| acceptance-binding | outcome | The ledger counts what changed after an acceptance | The ledger counts and shows the changed files | passed |  |  |  |
| acceptance-binding | outcome | Status shows it before the archive | Status shows the accepted files before the archive | passed |  |  |  |
| acceptance-binding | outcome | The README states what an acceptance covers | The README states what an acceptance covers | passed |  |  |  |
| acceptance-binding | criterion | An acceptance holds its accepted state | The accepted state is recorded, A later acceptance keeps its own list | passed |  |  |  |
| acceptance-binding | scenario | The accepted state is recorded | `npx vitest run tests/acceptance-binding/record.test.ts -t "an acceptance records the accepted state and the hash of each file"` | passed |  | regression | regression |
| acceptance-binding | scenario | A later acceptance keeps its own list | `npx vitest run tests/acceptance-binding/record.test.ts -t "an acceptance of an earlier answer keeps its own list"` | passed |  | regression | regression |
| acceptance-binding | criterion | Accept says whether the files are the verified ones | The verified files, Files changed since the run, A run without a state | passed |  |  |  |
| acceptance-binding | scenario | The verified files | `npx vitest run tests/acceptance-binding/record.test.ts -t "accept says the files are those the verify run was made on and records it"` | passed |  | regression | regression |
| acceptance-binding | scenario | Files changed since the run | `npx vitest run tests/acceptance-binding/record.test.ts -t "accept says the files changed since the verify run, does not refuse, and records it"` | passed |  | regression | regression |
| acceptance-binding | scenario | A run without a state | `npx vitest run tests/acceptance-binding/record.test.ts -t "accept says when the verify run recorded no state"` | passed |  | regression | regression |
| acceptance-binding | criterion | Archive says whether the accepted files are published | Unchanged, Unchanged, as JSON, Changed, Changed, as JSON | passed |  |  |  |
| acceptance-binding | scenario | Unchanged | `npx vitest run tests/acceptance-binding/show.test.ts -t "archive says the files are those the acceptance was made on"` | passed |  | regression | regression |
| acceptance-binding | scenario | Unchanged, as JSON | `npx vitest run tests/acceptance-binding/show.test.ts -t "archive --json says the files are those the acceptance was made on"` | passed |  | regression | regression |
| acceptance-binding | scenario | Changed | `npx vitest run tests/acceptance-binding/show.test.ts -t "archive says files changed after the acceptance, and archives the change"` | passed |  | regression | regression |
| acceptance-binding | scenario | Changed, as JSON | `npx vitest run tests/acceptance-binding/show.test.ts -t "archive --json names the files changed after the acceptance"` | passed |  | regression | regression |
| acceptance-binding | criterion | The fidelity report names the changed files | Named, Cannot be named, A list that does not match | passed |  |  |  |
| acceptance-binding | scenario | Named | `npx vitest run tests/acceptance-binding/show.test.ts -t "the fidelity report names each file added, changed or removed after the acceptance"` | passed |  | regression | regression |
| acceptance-binding | scenario | Cannot be named | `npx vitest run tests/acceptance-binding/show.test.ts -t "where the files cannot be named the report says files changed and that they cannot be named"` | passed |  | regression | regression |
| acceptance-binding | scenario | A list that does not match | `npx vitest run tests/acceptance-binding/show.test.ts -t "a list that does not match the accepted state cannot name the files"` | passed |  | regression | regression |
| acceptance-binding | criterion | The ledger counts and shows the changed files | Counted, Nothing changed, The verdict summary | passed |  |  |  |
| acceptance-binding | scenario | Counted | `npx vitest run tests/acceptance-binding/show.test.ts -t "the archive line counts the files changed after the acceptance and ledger shows it"` | passed |  | regression | regression |
| acceptance-binding | scenario | Nothing changed | `npx vitest run tests/acceptance-binding/show.test.ts -t "the archive line of an unchanged acceptance says no file changed"` | passed |  | regression | regression |
| acceptance-binding | scenario | The verdict summary | `npx vitest run tests/acceptance-binding/show.test.ts -t "verdict shows the count in its summary"` | passed |  | regression | regression |
| acceptance-binding | criterion | Status shows the accepted files before the archive | Unchanged, Changed | passed |  |  |  |
| acceptance-binding | scenario | Unchanged | `npx vitest run tests/acceptance-binding/show.test.ts -t "status says the files now are the accepted ones"` | passed |  | regression | regression |
| acceptance-binding | scenario | Changed | `npx vitest run tests/acceptance-binding/show.test.ts -t "status says files changed after the acceptance, and which"` | passed |  | regression | regression |
| acceptance-binding | criterion | The README states what an acceptance covers | Accepted state and the Files line, Where it is shown, The limit | passed |  |  |  |
| acceptance-binding | scenario | Accepted state and the Files line | `npx vitest run tests/acceptance-binding/docs.test.ts -t "README documents the accepted state and what accept says about the verified files"` | passed |  | regression | regression |
| acceptance-binding | scenario | Where it is shown | `npx vitest run tests/acceptance-binding/docs.test.ts -t "README says where a change after an acceptance is shown"` | passed |  | regression | regression |
| acceptance-binding | scenario | The limit | `npx vitest run tests/acceptance-binding/docs.test.ts -t "README limit says a change after an acceptance is recorded and shown, not refused"` | passed |  | regression | regression |
| acceptance-binding | constraint | No new step for a person | `npx vitest run tests/acceptance-binding/constraints.test.ts -t "files changed after an acceptance leave the accept gate open and ask nobody again"` | passed |  | regression | regression |
| acceptance-binding | constraint | Accept and archive decide as before | `npx vitest run tests/acceptance-binding/constraints.test.ts -t "a change whose files changed after its acceptance is archived with exit 0 when its checks pass"`, `npx vitest run tests/acceptance-binding/record.test.ts -t "accept says the files changed since the verify run, does not refuse, and records it"`, `npx vitest run tests/commands/accept.test.ts`, `npx vitest run tests/commands/gate.test.ts` | passed |  | regression | regression |
| acceptance-binding | constraint | An unchanged project behaves as before | `npx vitest run tests/acceptance-binding/constraints.test.ts -t "an unchanged project prints what it printed, apart from the line that says the files are the accepted ones"` | passed |  | regression | regression |
| acceptance-binding | constraint | Existing records stay valid | `npx vitest run tests/acceptance-binding/constraints.test.ts -t "an acceptance recorded before this change opens the gate and is shown as having no accepted state"`, `npx vitest run tests/acceptance-binding/constraints.test.ts -t "a ledger line written before the count existed shows it as unknown, not as zero\|ledger shows an unknown count as"` | passed |  | regression | regression |
| acceptance-binding | constraint | The record holds no file content | `npx vitest run tests/acceptance-binding/record.test.ts -t "the record holds hashes and paths, never the content of a file"` | passed |  | regression | regression |
| acceptance-binding | constraint | Changes that ask no acceptance are unaffected | `npx vitest run tests/acceptance-binding/constraints.test.ts -t "a change below high risk is archived exactly as before\|a high change in which every row is checked asks no acceptance and is archived as before"`, `npx vitest run tests/archive/verified.test.ts` | passed |  | regression | regression |
| acceptance-binding | constraint | Nobody is named | `npx vitest run tests/acceptance-binding/constraints.test.ts -t "the new fields of the ledger hold counts and name nobody"` | passed |  | regression | regression |
| acceptance-binding | constraint | No new runtime dependency | `npx vitest run tests/acceptance-binding/constraints.test.ts -t "the runtime dependencies stay commander and yaml"` | passed |  | regression | regression |
| acceptance-binding | assumption | The acceptance compared is the one that opened the gate |  |  |  |  |  |
| acceptance-binding | assumption | The list of files is committed with the acceptance |  |  |  |  |  |
| agent-skills | outcome | One command installs the skill | One command writes the skill file | passed |  |  |  |
| agent-skills | outcome | The skill leads to the tool's own instructions | The skill sends the agent to the tool's own instructions | passed |  |  |  |
| agent-skills | outcome | The state of the skill is shown | The state of each skill file is listed | passed | yes |  |  |
| agent-skills | outcome | The evals can show whether the skill helps | The evals run the arm with the skill, Whether the skill was taken up is recorded and counted, What counts as the skill helping is written first | passed |  |  |  |
| agent-skills | outcome | The documentation says what the skill is | The documentation describes the skill and its limits | passed |  |  |  |
| agent-skills | criterion | One command writes the skill file | A project without the skill, Installed again, A file from another version, Line endings rewritten by a checkout, A dry run, Several harnesses, No harness has a place for skills, Outside a project, init and hooks install leave the skill alone | passed | yes |  |  |
| agent-skills | scenario | A project without the skill | `npx vitest run tests/skills.test.ts -t "install adds the skill file at the project root"` | passed | yes | new | run 2 |
| agent-skills | scenario | Installed again | `npx vitest run tests/skills.test.ts -t "install run again writes nothing"` | passed |  | regression | regression |
| agent-skills | scenario | A file from another version | `npx vitest run tests/skills.test.ts -t "install updates a file with the marker"` | passed | yes | new | run 2 |
| agent-skills | scenario | Line endings rewritten by a checkout | `npx vitest run tests/skills.test.ts -t "Windows line endings read as current"` | passed |  | regression | regression |
| agent-skills | scenario | A dry run | `npx vitest run tests/skills.test.ts -t "a dry run says what would be written and writes nothing"` | passed |  | regression | regression |
| agent-skills | scenario | Several harnesses | `npx vitest run tests/skills.test.ts -t "every harness with a place for skills gets its file"` | passed |  | regression | regression |
| agent-skills | scenario | No harness has a place for skills | `npx vitest run tests/skills.test.ts -t "no harness with a place for skills"` | passed |  | regression | regression |
| agent-skills | scenario | Outside a project | `npx vitest run tests/skills.test.ts -t "outside a project both commands are wrong usage"` | passed | yes | new | run 2 |
| agent-skills | scenario | init and hooks install leave the skill alone | `npx vitest run tests/skills.test.ts -t "init and hooks install neither write nor mention the skill"` | passed | yes | baseline | baseline |
| agent-skills | criterion | The skill sends the agent to the tool's own instructions | A harness can offer the skill, The instructions come from the project's tool, No owner's command, One skill | passed | yes |  |  |
| agent-skills | scenario | A harness can offer the skill | `npx vitest run tests/skills.test.ts -t "the skill file is one Claude Code can offer"` | passed | yes | new | run 2 |
| agent-skills | scenario | The instructions come from the project's tool | `npx vitest run tests/skills.test.ts -t "the skill points to the instructions and copies none of them"` | passed | yes | new | run 2 |
| agent-skills | scenario | No owner's command | `npx vitest run tests/skills.test.ts -t "the skill names no command of the owner"` | passed |  | regression | regression |
| agent-skills | scenario | One skill | `npx vitest run tests/skills.test.ts -t "the package holds one skill"` | passed |  | regression | regression |
| agent-skills | criterion | The state of each skill file is listed | The four states, One harness of two is not current, validate says nothing | passed | yes |  |  |
| agent-skills | scenario | The four states | `npx vitest run tests/skills.test.ts -t "status shows each state and exits 1 unless current"` | passed | yes | new | run 2 |
| agent-skills | scenario | One harness of two is not current | `npx vitest run tests/skills.test.ts -t "status exits 1 when one harness of two is not current"` | passed |  | regression | regression |
| agent-skills | scenario | validate says nothing | `npx vitest run tests/skills.test.ts -t "validate says nothing about skills"` | passed | yes | baseline | baseline |
| agent-skills | criterion | The evals run the arm with the skill | The prepared workspace, The skill did not arrive, The harness offers the skill, The setting runs from the command line, The adapter's code is part of what ran | passed |  |  |  |
| agent-skills | scenario | The prepared workspace | `npx vitest run tests/evals/workspace.test.ts -t "spec-skill setting: the workspace"` | passed |  | regression | regression |
| agent-skills | scenario | The skill did not arrive | `npx vitest run tests/evals/workspace.test.ts -t "spec-skill setting: no run without the skill file"` | passed |  | regression | regression |
| agent-skills | scenario | The harness offers the skill | `npx vitest run tests/evals/claude-code.test.ts -t "spec-skill setting: the harness offers the skill"` | passed |  | regression | regression |
| agent-skills | scenario | The setting runs from the command line | `npx vitest run tests/evals/run.test.ts -t "spec-skill setting: a run is kept under its setting"` | passed |  | regression | regression |
| agent-skills | scenario | The adapter's code is part of what ran | `npx vitest run tests/evals/run.test.ts -t "spec-skill setting: the package's adapters are pinned"` | passed |  | regression | regression |
| agent-skills | criterion | Whether the skill was taken up is recorded and counted | Uses in a transcript, The run's record, The comparison | passed |  |  |  |
| agent-skills | scenario | Uses in a transcript | `npx vitest run tests/evals/claude-code.test.ts -t "spec-skill setting: the uses of the skill are counted"` | passed |  | regression | regression |
| agent-skills | scenario | The run's record | `npx vitest run tests/evals/run.test.ts -t "spec-skill setting: the record says whether the skill was taken up"` | passed |  | regression | regression |
| agent-skills | scenario | The comparison | `npx vitest run tests/evals/report.test.ts -t "spec-skill setting"` | passed |  | regression | regression |
| agent-skills | criterion | What counts as the skill helping is written first | Helping, not helping and costing more, Written down | passed |  |  |  |
| agent-skills | scenario | Helping, not helping and costing more | `npx vitest run tests/evals/stats.test.ts -t "spec-skill setting"` | passed |  | regression | regression |
| agent-skills | scenario | Written down | `npx vitest run tests/evals/docs.test.ts -t "spec-skill setting"` | passed |  | regression | regression |
| agent-skills | criterion | The documentation describes the skill and its limits | The page and the list | passed |  |  |  |
| agent-skills | scenario | The page and the list | `npx vitest run tests/skills.test.ts -t "the documentation says what the skill is and what it is not"` | passed |  | regression | regression |
| agent-skills | criterion | Only Intent Verification Kit's own file is written | Nothing else changes, A file someone else wrote, Something that cannot be read | passed | yes |  |  |
| agent-skills | scenario | Nothing else changes | `npx vitest run tests/skills.test.ts -t "install changes no other file"` | passed | yes | baseline | baseline |
| agent-skills | scenario | A file someone else wrote | `npx vitest run tests/skills.test.ts -t "a file without the marker is named and left alone"` | passed | yes | new | run 2 |
| agent-skills | scenario | Something that cannot be read | `npx vitest run tests/skills.test.ts -t "a place that is not a readable file"` | passed | yes | baseline | baseline |
| agent-skills | constraint | One skill until it is measured | The skill sends the agent to the tool's own instructions | passed |  |  |  |
| agent-skills | constraint | Never an owner's command | The skill sends the agent to the tool's own instructions | passed |  |  |  |
| agent-skills | constraint | Only its own file | Only Intent Verification Kit's own file is written | passed | yes |  |  |
| agent-skills | constraint | A project without the skill loses nothing | `npx vitest run tests/skills.test.ts -t "no other command reads a skill file"` | passed |  | regression | regression |
| agent-skills | constraint | Harness parts stay in the adapter | `npx vitest run tests/loop/no-harness.test.ts -t "names a harness"` | passed |  | regression | regression |
| agent-skills | constraint | The arm without the skill is unchanged | `npx vitest run tests/evals/workspace.test.ts tests/evals/claude-code.test.ts -t "the arm without the skill is unchanged"` | passed |  | regression | regression |
| agent-skills | constraint | No new runtime dependency | `npx vitest run tests/skills.test.ts -t "the runtime dependencies are commander and yaml"` | passed |  | regression | regression |
| agent-skills | assumption | A dry run says "would add" |  |  |  |  |  |
| agent-skills | assumption | Nothing to install is not a failure |  |  |  |  |  |
| agent-skills | assumption | A file without the marker also fails the status |  |  | yes |  |  |
| agent-skills | assumption | The marker decides whose file it is |  |  | yes |  |  |
| agent-skills | assumption | The skill's use is the main agent's |  |  |  |  |  |
| agent-skills | assumption | Costing more than it gives is 1.2 times the tokens |  |  |  |  |  |
| check-evidence | outcome | A run records each check it ran | Each run records what every check did | passed |  |  |  |
| check-evidence | outcome | A run records how many tests a check ran, where that can be known | A test selection's count is recorded, and only a selection's | passed |  |  |  |
| check-evidence | outcome | A check that selects no test fails | A selection that ran no test fails | passed |  |  |  |
| check-evidence | outcome | The owner sees removed items where they read the result | Removed items are rows of the report | passed |  |  |  |
| check-evidence | outcome | The owner sees dropped and replaced checks | Dropped checks and lower counts are shown | passed |  |  |  |
| check-evidence | outcome | The ledger counts what a change removed | The ledger counts removed items | passed |  |  |  |
| check-evidence | outcome | Tools can read the same evidence | The JSON outputs carry the evidence | passed |  |  |  |
| check-evidence | criterion | Each run records what every check did | A run with a selection and another check | passed |  |  |  |
| check-evidence | scenario | A run with a selection and another check | `npx vitest run tests/verify/evidence.test.ts -t "verify records each check"` | passed |  | regression | regression |
| check-evidence | criterion | A test selection's count is recorded, and only a selection's | Counting a selection, No report, A vitest command that is no selection | passed | yes |  |  |
| check-evidence | scenario | Counting a selection | `npx vitest run tests/verify/evidence.test.ts -t "a selection is run with the json reporter writing outside the project"` | passed |  | regression | regression |
| check-evidence | scenario | No report | `npx vitest run tests/verify/evidence.test.ts -t "a selection without a readable report"` | passed |  | regression | regression |
| check-evidence | scenario | A vitest command that is no selection | `npx vitest run tests/verify/evidence.test.ts -t "a command that mentions vitest but is no selection"` | passed | yes | baseline | baseline |
| check-evidence | criterion | A selection that ran no test fails | Status no tests, Verify and archive refuse it | passed |  |  |  |
| check-evidence | scenario | Status no tests | `npx vitest run tests/verify/evidence.test.ts -t "a selection that ran no test has the status no tests"` | passed |  | regression | regression |
| check-evidence | scenario | Verify and archive refuse it | `npx vitest run tests/verify/evidence.test.ts -t "verify fails a selection that ran no test\|archive refuses a change whose selection ran no test"` | passed |  | regression | regression |
| check-evidence | criterion | Removed items are rows of the report | A removed criterion and scenario, A removed constraint check, Nothing removed | passed |  |  |  |
| check-evidence | scenario | A removed criterion and scenario | `npx vitest run tests/verify/evidence.test.ts -t "the report has a row for every removed item"` | passed |  | regression | regression |
| check-evidence | scenario | A removed constraint check | `npx vitest run tests/verify/evidence.test.ts -t "a removed constraint check is a removed item"` | passed |  | regression | regression |
| check-evidence | scenario | Nothing removed | `npx vitest run tests/verify/evidence.test.ts -t "a report in which nothing was removed says so"` | passed |  | regression | regression |
| check-evidence | criterion | Dropped checks and lower counts are shown | A replaced check, Fewer tests, Only runs with results count | passed |  |  |  |
| check-evidence | scenario | A replaced check | `npx vitest run tests/verify/evidence.test.ts -t "the report lists a check an earlier run ran"` | passed |  | regression | regression |
| check-evidence | scenario | Fewer tests | `npx vitest run tests/verify/evidence.test.ts -t "the report shows both numbers"` | passed |  | regression | regression |
| check-evidence | scenario | Only runs with results count | `npx vitest run tests/verify/evidence.test.ts -t "dropped and fewer are read only from runs that recorded results"` | passed |  | regression | regression |
| check-evidence | criterion | The ledger counts removed items | Archive and ledger, Key order | passed |  |  |  |
| check-evidence | scenario | Archive and ledger | `npx vitest run tests/verify/evidence.test.ts -t "the ledger shows the removed count"` | passed |  | regression | regression |
| check-evidence | scenario | Key order | `npx vitest run tests/verify/evidence.test.ts -t "an archive line with the removed key round-trips"` | passed |  | regression | regression |
| check-evidence | criterion | The JSON outputs carry the evidence | Status and verify JSON | passed |  |  |  |
| check-evidence | scenario | Status and verify JSON | `npx vitest run tests/verify/evidence.test.ts -t "status --json carries\|the report has a row for every removed item\|the report lists a check an earlier run ran"` | passed |  | regression | regression |
| check-evidence | constraint | No new step for a person | `npx vitest run tests/verify/evidence.test.ts -t "a removed item asks nobody for an acceptance\|a high change whose only change is a removal"` | passed |  | regression | regression |
| check-evidence | constraint | Only the no-tests rule changes what is accepted | A selection that ran no test fails | passed |  |  |  |
| check-evidence | constraint | A check that is not a test selection behaves as before | A test selection's count is recorded, and only a selection's | passed | yes |  |  |
| check-evidence | constraint | The record holds no output of a check | Each run records what every check did | passed |  |  |  |
| check-evidence | constraint | Existing records stay valid | `npx vitest run tests/verify/evidence.test.ts -t "a run recorded before check results existed\|the ledger shows the removed count\|an archive line with the removed key round-trips"`, `npx vitest run tests/verify/record.test.ts`, `npx vitest run tests/archive/reuse.test.ts -t "a run recorded without a checked state is read as before and never reused"` | passed |  | regression | regression |
| check-evidence | constraint | Changes without `flow: 2` are unaffected | `npx vitest run tests/archive/verified.test.ts -t "a change without flow: 2 archives as before"` | passed |  | regression | regression |
| check-evidence | constraint | No new runtime dependency | `npx vitest run tests/verify/evidence.test.ts -t "runtime dependencies stay commander and yaml"` | passed |  | regression | regression |
| check-evidence | assumption | How tests are counted |  |  | yes |  |  |
| check-evidence | assumption | A report that cannot be read |  |  |  |  |  |
| check-evidence | assumption | The run before |  |  |  |  |  |
| check-reuse | outcome | Archive reuses a passing run of the same checked state | Archive publishes on the latest passing run without running a check | passed |  |  |  |
| check-reuse | outcome | Archive runs the checks when the checked state differs | Archive runs the checks when the run is not of the files as they are | passed |  |  |  |
| check-reuse | outcome | The record says which run was published on | The record names the run a change was published on | passed |  |  |  |
| check-reuse | outcome | The owner can ask for a fresh run | An option runs the checks again | passed |  |  |  |
| check-reuse | criterion | Archive publishes on the latest passing run without running a check | Nothing changed since a passing verify, A run records its checked state | passed |  |  |  |
| check-reuse | scenario | Nothing changed since a passing verify | `npx vitest run tests/archive/reuse.test.ts -t "archive reuses a passing run when no file has changed"` | passed |  | regression | regression |
| check-reuse | scenario | A run records its checked state | `npx vitest run tests/archive/reuse.test.ts -t "a run records the checked state it was made of"`, `npx vitest run tests/verify/state.test.ts` | passed |  | regression | regression |
| check-reuse | criterion | Archive runs the checks when the run is not of the files as they are | A file changed, added or removed, The design or the spec of the change edited, A run that recorded no checked state, Any generated sequence of steps | passed |  |  |  |
| check-reuse | scenario | A file changed, added or removed | `npx vitest run tests/archive/reuse.test.ts -t "archive runs the checks when a file was"` | passed |  | regression | regression |
| check-reuse | scenario | The design or the spec of the change edited | `npx vitest run tests/archive/reuse.test.ts -t "archive runs the checks when the design of the change was edited\|archive runs the checks when the spec was edited"` | passed |  | regression | regression |
| check-reuse | scenario | A run that recorded no checked state | `npx vitest run tests/archive/reuse.test.ts -t "a run whose checks changed a file records no checked state"` | passed |  | regression | regression |
| check-reuse | scenario | Any generated sequence of steps | `npx vitest run tests/invariants/archive-sequences.test.ts` | passed |  | regression | regression |
| check-reuse | criterion | The record names the run a change was published on | A reused run and a run archive made, The ledger line keeps its key order, The walkthrough shows it | passed |  |  |  |
| check-reuse | scenario | A reused run and a run archive made | `npx vitest run tests/archive/reuse.test.ts -t "a reused run is the run the record names\|archive --json says whether the run was reused\|archive reuses a passing run when no file has changed"`, `npx vitest run tests/archive/verified.test.ts -t "a standard change archives"` | passed |  | regression | regression |
| check-reuse | scenario | The ledger line keeps its key order | `npx vitest run tests/ledger.test.ts -t "a line with the run keys and a line without round-trip"` | passed |  | regression | regression |
| check-reuse | scenario | The walkthrough shows it | `npx vitest run tests/walkthrough.test.ts` | passed |  | regression | regression |
| check-reuse | criterion | An option runs the checks again | Fresh although the run could be reused | passed |  |  |  |
| check-reuse | scenario | Fresh although the run could be reused | `npx vitest run tests/archive/reuse.test.ts -t "archive --fresh"` | passed |  | regression | regression |
| check-reuse | constraint | What is published is what was verified | `npx vitest run tests/archive/verified.test.ts -t "while the checks run"`, `npx vitest run tests/archive/reuse.test.ts -t "archive runs the checks when"`, `npx vitest run tests/invariants/archive-sequences.test.ts` | passed |  | regression | regression |
| check-reuse | constraint | A review still binds to its run | `npx vitest run tests/archive/reuse.test.ts -t "a high change is reused after its review\|a high change without a review is refused"`, `npx vitest run tests/invariants/gate-sequences.test.ts` | passed |  | regression | regression |
| check-reuse | constraint | Reuse never hides a failure | `npx vitest run tests/archive/reuse.test.ts -t "a failed latest run"` | passed |  | regression | regression |
| check-reuse | constraint | Existing records stay valid | `npx vitest run tests/archive/reuse.test.ts -t "a run recorded without a checked state is read as before and never reused"`, `npx vitest run tests/ledger.test.ts -t "a line with the run keys and a line without round-trip"`, `npx vitest run tests/verify/record.test.ts` | passed |  | regression | regression |
| check-reuse | constraint | Changes without `flow: 2` are unaffected | `npx vitest run tests/archive/reuse.test.ts -t "a change without flow: 2 archives as before"` | passed |  | regression | regression |
| check-reuse | assumption | What the checked state leaves out |  |  |  |  |  |
| check-reuse | assumption | A run of files that changed under it records no state |  |  |  |  |  |
| check-reuse | assumption | Only the latest run is looked at |  |  |  |  |  |
| check-reuse | assumption | The published run is written into verify.yaml |  |  |  |  |  |
| check-reuse | assumption | The option is named --fresh |  |  |  |  |  |
| check-reuse | assumption | The invariant tests change with the rule |  |  |  |  |  |
| ci | outcome | No test runs twice in one CI run | CI runs each test once, A selection selects what Vitest would | passed |  |  |  |
| ci | outcome | CI still fails when a canonical check would fail | A selection selects what Vitest would, A failing check fails the run and is named | passed |  |  |  |
| ci | outcome | A check that selects no test fails CI | A selection that matches no test fails | passed |  |  |  |
| ci | outcome | The time saved is visible | The documents say what CI runs | passed |  |  |  |
| ci | criterion | CI runs each test once | The workflow runs each test in one place, A selection is answered and not run, A test in two reports fails the run | passed |  |  |  |
| ci | scenario | The workflow runs each test in one place | `npx vitest run tests/ci.test.ts -t "each test runs once in CI"` | passed |  | regression | regression |
| ci | scenario | A selection is answered and not run | `npx vitest run tests/commands/verify.test.ts -t "results: a selection is answered from the reports and not run"` | passed |  | regression | regression |
| ci | scenario | A test in two reports fails the run | `npx vitest run tests/commands/verify.test.ts -t "results: a test in two reports fails the run"` | passed |  | regression | regression |
| ci | criterion | A selection selects what Vitest would | Commands are read as shell words, The selection agrees with Vitest | passed |  |  |  |
| ci | scenario | Commands are read as shell words | `npx vitest run tests/verify/selection.test.ts -t "placeCheck"` | passed |  | regression | regression |
| ci | scenario | The selection agrees with Vitest | `npx vitest run tests/verify/selection.test.ts -t "agrees with vitest"` | passed |  | regression | regression |
| ci | criterion | A failing check fails the run and is named | A selected test failed, A selected file failed to load, An other check fails or times out, A failed test no check selects, The verify step runs after a failed suite | passed |  |  |  |
| ci | scenario | A selected test failed | `npx vitest run tests/commands/verify.test.ts -t "results: a selected test that failed fails its capability and is named"` | passed |  | regression | regression |
| ci | scenario | A selected file failed to load | `npx vitest run tests/verify/results.test.ts -t "a file that failed to load fails"` | passed |  | regression | regression |
| ci | scenario | An other check fails or times out | `npx vitest run tests/commands/verify.test.ts -t "results: an other check that fails or times out fails the run"` | passed |  | regression | regression |
| ci | scenario | A failed test no check selects | `npx vitest run tests/commands/verify.test.ts -t "results: a failed test fails the run even when no check selects it"` | passed |  | regression | regression |
| ci | scenario | The verify step runs after a failed suite | `npx vitest run tests/ci.test.ts -t "the verify step runs when the tests failed"` | passed |  | regression | regression |
| ci | criterion | A selection that matches no test fails | A renamed test, Only skipped tests | passed |  |  |  |
| ci | scenario | A renamed test | `npx vitest run tests/commands/verify.test.ts -t "results: a selection that matches no test fails"` | passed |  | regression | regression |
| ci | scenario | Only skipped tests | `npx vitest run tests/verify/results.test.ts -t "only skipped tests select no test"` | passed |  | regression | regression |
| ci | criterion | A check that cannot be placed fails | Unreadable vitest commands, An unplaceable check fails the run | passed |  |  |  |
| ci | scenario | Unreadable vitest commands | `npx vitest run tests/verify/selection.test.ts -t "unplaceable"` | passed |  | regression | regression |
| ci | scenario | An unplaceable check fails the run | `npx vitest run tests/commands/verify.test.ts -t "results: a check that cannot be placed fails, even when pending"` | passed |  | regression | regression |
| ci | criterion | Pending capabilities stay pending | A pending selection | passed |  |  |  |
| ci | scenario | A pending selection | `npx vitest run tests/commands/verify.test.ts -t "results: a failing selection of a pending capability is pending"` | passed |  | regression | regression |
| ci | criterion | Without the option verify is unchanged | Project and change verify as before, The option only without a change | passed |  |  |  |
| ci | scenario | Project and change verify as before | `npx vitest run tests/commands/verify.test.ts -t "^(?!project: this repository verifies)(?!results: )"` | passed |  | regression | regression |
| ci | scenario | The option only without a change | `npx vitest run tests/commands/verify.test.ts -t "results: usage errors"` | passed |  | regression | regression |
| ci | criterion | The local rule holds | The local configuration | passed | yes |  |  |
| ci | scenario | The local configuration | `npx vitest run tests/ci.test.ts -t "the local rule"` | passed |  | regression | regression |
| ci | criterion | The documents say what CI runs | The documents, The time saved | passed |  |  |  |
| ci | scenario | The documents | `npx vitest run tests/ci.test.ts -t "the documents say what CI runs"` | passed |  | regression | regression |
| ci | scenario | The time saved | `npx vitest run tests/ci.test.ts -t "the README states CI's duration before and after"` | passed |  | regression | regression |
| ci | constraint | The CLI behaves as before for its users | Without the option verify is unchanged | passed |  |  |  |
| ci | constraint | Pending capabilities do not fail CI | Pending capabilities stay pending | passed |  |  |  |
| ci | constraint | No check is skipped unseen | A check that cannot be placed fails | passed |  |  |  |
| ci | constraint | The local rule is unchanged | The local rule holds | passed |  |  |  |
| ci | constraint | No new runtime dependency | `npx vitest run tests/invariants/dependencies.test.ts` | passed |  | regression | regression |
| ci | constraint | The documents say what CI does | The documents say what CI runs | passed |  |  |  |
| ci | assumption | The invariant tests are run by their budget check, not by the suite step |  |  |  |  |  |
| ci | assumption | The nested repository verify test is skipped in CI |  |  | yes |  |  |
| ci | assumption | Every failed test fails a run with --results |  |  |  |  |  |
| decision-prompts | outcome | A person is asked only when there is a real choice | The documentation states the rule and the prompts, An acceptance is asked only when a row is unchecked, Status and approve say whether an acceptance will be asked | passed |  |  |  |
| decision-prompts | outcome | The record shows whether a person decided | An archive nobody accepted is recorded as not accepted | passed |  |  |  |
| decision-prompts | outcome | The summary is in the prompt | Each prompt shows a summary of what is decided, The documentation states the rule and the prompts | passed |  |  |  |
| decision-prompts | outcome | A decision is picked from a few options | A decision is a numbered choice | passed |  |  |  |
| decision-prompts | outcome | A reason is picked, not composed | Reasons are offered from the files | passed |  |  |  |
| decision-prompts | outcome | The record still reads in words | The record holds words in the unchanged formats | passed |  |  |  |
| decision-prompts | outcome | No ratings | A decision is a numbered choice, The earlier-workflow review asks no scores | passed |  |  |  |
| decision-prompts | outcome | A plain accept asks for nothing more | The earlier-workflow review asks no scores | passed |  |  |  |
| decision-prompts | outcome | Known findings do not block an accept | Recorded findings let the person accept | passed |  |  |  |
| decision-prompts | outcome | Every pending approval in one sitting | Approve all asks about each change | passed |  |  |  |
| decision-prompts | outcome | An earlier-workflow change closes with one owner command | The earlier-workflow close is one owner command | passed |  |  |  |
| decision-prompts | outcome | An owner step opens its own pull request | An owner step opens its own pull request | passed |  |  |  |
| decision-prompts | outcome | The tests use the words of the decision | The tests of accept say accept | passed |  |  |  |
| decision-prompts | outcome | The approval summary reads as sections | The approval summary is set out in numbered sections | passed |  |  |  |
| decision-prompts | outcome | Long text is wrapped to the terminal | Prompt text is wrapped to a bounded width | passed |  |  |  |
| decision-prompts | outcome | Approving a change that is new to the default branch publishes it | A change new to the default branch is published with its approval | passed |  |  |  |
| decision-prompts | outcome | Printed commands commit only the files they name | Printed commands commit only the named files | passed |  |  |  |
| decision-prompts | outcome | The README describes the new case | The README describes publishing a new change | passed |  |  |  |
| decision-prompts | criterion | Each prompt shows a summary of what is decided | The approval summary, The acceptance summary, The verdict summary, What was shown changed | passed |  |  |  |
| decision-prompts | scenario | The approval summary | `npx vitest run tests/commands/approve.test.ts -t "the summary is in the prompt: purpose, outcomes and constraints in full\|a change to a canonical intent marks what is new and changed and names what is removed\|a delta is summarised as the intent it results in\|approve lists change.yaml and the intent files"` | passed |  | regression | regression |
| decision-prompts | scenario | The acceptance summary | `npx vitest run tests/commands/accept.test.ts -t "the summary is in the prompt: the run, what no check shows and why, the assumptions, and the path to every row"` | passed |  | regression | regression |
| decision-prompts | scenario | The verdict summary | `npx vitest run tests/commands/verdict.test.ts -t "the summary is in the prompt: the ledger facts, the outcomes of the archived change\|an archived change whose folder holds a delta\|a v 2 archived change can be given a verdict"` | passed |  | regression | regression |
| decision-prompts | scenario | What was shown changed | `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "edited during confirmation is not approved\|raised during confirmation is not approved\|while the person was asked: refused"` | passed |  | regression | regression |
| decision-prompts | criterion | A decision is a numbered choice | The choices of approve, The choices of accept, The choices of verdict, The helpers take only a number of the list | passed |  |  |  |
| decision-prompts | scenario | The choices of approve | `npx vitest run tests/commands/approve.test.ts -t "approve lists change.yaml and the intent files\|flow 2: choice 2 records nothing\|flow 2: nothing is preselected\|flow 2: an invalid choice is explained and asked again"` | passed |  | regression | regression |
| decision-prompts | scenario | The choices of accept | `npx vitest run tests/commands/accept.test.ts -t "the decision is three numbered choices, each saying what it leads to; no word is typed\|a decision typed as a word, an empty answer or a number outside the list records nothing\|an invalid choice is asked again and explained"` | passed |  | regression | regression |
| decision-prompts | scenario | The choices of verdict | `npx vitest run tests/commands/verdict.test.ts -t "the verdict is picked from three numbered choices\|no choice, a word, or a number outside the list: nothing is written\|a verdict named on the command line is confirmed with a numbered choice"` | passed |  | regression | regression |
| decision-prompts | scenario | The helpers take only a number of the list | `npx vitest run tests/prompt.test.ts -t "askChoice lists each choice with what it leads to and takes only a number of the list\|askReasons takes nothing by default"` | passed |  | regression | regression |
| decision-prompts | criterion | Reasons are offered from the files | Reasons of an acceptance, Reasons of a verdict, The wording is the tool's | passed |  |  |  |
| decision-prompts | scenario | Reasons of an acceptance | `npx vitest run tests/commands/accept.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot and records the decision and the picked reason in words\|reasons are offered from the spec and picked by number; several are joined\|writing a reason stays possible, alone or with picked ones\|revise-intent offers the outcomes and constraints of the intent as reasons\|no reason picked: nothing is recorded"` | passed |  | regression | regression |
| decision-prompts | scenario | Reasons of a verdict | `npx vitest run tests/commands/verdict.test.ts -t "partly and missed offer the outcomes as reasons; the picked text is the note\|the verdict is picked from three numbered choices\|without an archive folder the verdict can still be given"` | passed |  | regression | regression |
| decision-prompts | scenario | The wording is the tool's | `npx vitest run tests/commands/accept.test.ts tests/prompt.test.ts -t "the wording of an offered reason comes from the tool\|askReasons joins the picked reasons in list order, with a written one last"` | passed |  | regression | regression |
| decision-prompts | criterion | The record holds words in the unchanged formats | The acceptance entry, The verdict line, Earlier records | passed |  |  |  |
| decision-prompts | scenario | The acceptance entry | `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot and records the decision and the picked reason in words\|recordDecision stores the hashes and the run"` | passed |  | regression | regression |
| decision-prompts | scenario | The verdict line | `npx vitest run tests/commands/verdict.test.ts -t "the verdict is picked from three numbered choices\|partly and missed offer the outcomes as reasons; the picked text is the note\|the prompt shows the current verdict, and a later verdict is appended and wins"` | passed |  | regression | regression |
| decision-prompts | scenario | Earlier records | `npx vitest run tests/change/load.test.ts tests/ledger.test.ts tests/commands/ledger.test.ts tests/change/gates.test.ts tests/commands/accept.test.ts -t "the entries of reviews: are decisions\|accept: open after accept and after accept-with-gaps\|a decision stays current after another verify run\|ledger\|v 3\|v 2"` | passed |  | regression | regression |
| decision-prompts | criterion | Failed checks stop the archive whatever was answered | Checks fail when archive runs them, Accept after a failed run | passed |  |  |  |
| decision-prompts | scenario | Checks fail when archive runs them | `npx vitest run tests/archive/verified.test.ts -t "a high change whose checks fail is not archived, review or not"` | passed |  | regression | regression |
| decision-prompts | scenario | Accept after a failed run | `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "the latest run failed: refused, even after an earlier passing run, also when every row is checked\|archive: last verify run failed, judged by the latest run"` | passed |  | regression | regression |
| decision-prompts | criterion | The intent approval and the terminal check stay | No approval, no open gate, Without a terminal | passed |  |  |  |
| decision-prompts | scenario | No approval, no open gate | `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts tests/invariants/gate-order.test.ts -t "intent: no approval\|accept: intent closed\|without an approval is refused before anything runs\|gate"` | passed |  | regression | regression |
| decision-prompts | scenario | Without a terminal | `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "flow 2: without a terminal it exits 2 and writes nothing\|without a terminal: exit 2\|refuses input that is not a terminal\|piped input through the binary"` | passed |  | regression | regression |
| decision-prompts | criterion | The earlier workflow keeps its prompts | Approvals of a governed change | passed |  |  |  |
| decision-prompts | scenario | Approvals of a governed change | `npx vitest run tests/commands/approve.test.ts tests/change/load.test.ts tests/archive/verified.test.ts -t "no step:\|the archive of a high-risk change needs the change ID typed\|other approvals accept y\|a named step\|Enter accepts the git name\|the step digests of a change without flow: 2 are byte-identical to before\|a change without flow: 2 archives as before"` | passed |  | regression | regression |
| decision-prompts | criterion | The documentation states the rule and the prompts | The walkthrough and the invariant list follow the README | passed |  |  |  |
| decision-prompts | scenario | The walkthrough and the invariant list follow the README | `npx vitest run tests/walkthrough.test.ts tests/invariants/list.test.ts tests/invariants/harness.test.ts` | passed |  | regression | regression |
| decision-prompts | criterion | The earlier-workflow review asks no scores | A plain accept, A reason only when it is not a plain accept | passed |  |  |  |
| decision-prompts | scenario | A plain accept | `npx vitest run tests/commands/fidelity.test.ts -t "review: a plain accept asks no score and no reason"` | passed |  | regression | regression |
| decision-prompts | scenario | A reason only when it is not a plain accept | `npx vitest run tests/commands/fidelity.test.ts -t "review: accept-deviation offers the rows not met as reasons"` | passed |  | regression | regression |
| decision-prompts | criterion | Recorded findings let the person accept | Every row not met is a finding, A row no finding covers | passed |  |  |  |
| decision-prompts | scenario | Every row not met is a finding | `npx vitest run tests/commands/fidelity.test.ts tests/fidelity/review.test.ts -t "findings: accept on recorded findings is recorded as accept-deviation naming the rows"` | passed |  | regression | regression |
| decision-prompts | scenario | A row no finding covers | `npx vitest run tests/fidelity/review.test.ts -t "findings: a row not met without a finding still refuses accept"` | passed |  | regression | regression |
| decision-prompts | criterion | Approve all asks about each change | Two changes, one approved, An earlier-workflow change is left to approve, No default answer, A change edited while asked | passed |  |  |  |
| decision-prompts | scenario | Two changes, one approved | `npx vitest run tests/commands/approve.test.ts -t "approve --all: records only the changes answered 1"` | passed |  | regression | regression |
| decision-prompts | scenario | An earlier-workflow change is left to approve | `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change without flow 2 is skipped with its approve command"` | passed |  | regression | regression |
| decision-prompts | scenario | No default answer | `npx vitest run tests/commands/approve.test.ts -t "approve --all: three invalid answers record nothing"` | passed |  | regression | regression |
| decision-prompts | scenario | A change edited while asked | `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change edited during the prompt records nothing"` | passed |  | regression | regression |
| decision-prompts | criterion | The earlier-workflow close is one owner command | Accept then archive, Correct records no archive approval | passed |  |  |  |
| decision-prompts | scenario | Accept then archive | `npx vitest run tests/commands/fidelity.test.ts -t "close: an accept also approves the archive"` | passed |  | regression | regression |
| decision-prompts | scenario | Correct records no archive approval | `npx vitest run tests/commands/fidelity.test.ts -t "close: correct approves no archive"` | passed |  | regression | regression |
| decision-prompts | criterion | Only a person at a terminal decides | Piped input, The hook refuses it | passed |  |  |  |
| decision-prompts | scenario | Piped input | `npx vitest run tests/commands/approve.test.ts -t "approve --all: without a terminal it exits 2 and writes nothing"` | passed |  | regression | regression |
| decision-prompts | scenario | The hook refuses it | `npx vitest run tests/claude-hook.test.ts -t "approve --all is refused"` | passed |  | regression | regression |
| decision-prompts | criterion | An owner step opens its own pull request | An approval is published, A file edited before the restore is kept, Every owner step publishes, Approve all is one pull request, Unrelated changes stay put | passed |  |  |  |
| decision-prompts | scenario | An approval is published | `npx vitest run tests/commands/publish.test.ts -t "publish: an approval is committed on a new branch and opened as a labelled pull request"` | passed |  | regression | regression |
| decision-prompts | scenario | A file edited before the restore is kept | `npx vitest run tests/commands/publish.test.ts -t "publish: a written file changed since is not restored"` | passed |  | regression | regression |
| decision-prompts | scenario | Every owner step publishes | `npx vitest run tests/commands/publish.test.ts -t "publish: accept, verdict and fidelity --review each publish the files they wrote"` | passed |  | regression | regression |
| decision-prompts | scenario | Approve all is one pull request | `npx vitest run tests/commands/publish.test.ts -t "publish: approve --all publishes its approvals in one pull request"` | passed |  | regression | regression |
| decision-prompts | scenario | Unrelated changes stay put | `npx vitest run tests/commands/publish.test.ts -t "publish: unrelated edits, staged files and the current branch are untouched"` | passed |  | regression | regression |
| decision-prompts | criterion | The record is laid onto the default branch's files | A checkout that is behind, A second decision before the first is merged, The intent differs from the default branch | passed |  |  |  |
| decision-prompts | scenario | A checkout that is behind | `npx vitest run tests/commands/publish.test.ts -t "publish: the record is laid onto the default branch's version of the file"` | passed |  | regression | regression |
| decision-prompts | scenario | A second decision before the first is merged | `npx vitest run tests/commands/publish.test.ts -t "publish: an open owner-step pull request on the same files stops the next step before it asks"` | passed |  | regression | regression |
| decision-prompts | scenario | The intent differs from the default branch | `npx vitest run tests/commands/publish.test.ts -t "publish: a decision on files that differ from the default branch is not published"` | passed |  | regression | regression |
| decision-prompts | criterion | Without git, a remote or gh the commands are printed | Not a git repository, No remote, no gh, or --no-pr, The push is refused | passed |  |  |  |
| decision-prompts | scenario | Not a git repository | `npx vitest run tests/commands/publish.test.ts -t "publish: outside a git repository only the files are named"` | passed |  | regression | regression |
| decision-prompts | scenario | No remote, no gh, or --no-pr | `npx vitest run tests/commands/publish.test.ts -t "publish: without a remote, without gh, or with --no-pr the commands are printed"` | passed |  | regression | regression |
| decision-prompts | scenario | The push is refused | `npx vitest run tests/commands/publish.test.ts -t "publish: a failed push says what was done and prints the rest"` | passed |  | regression | regression |
| decision-prompts | criterion | Only the owner's run publishes and labels | Piped input publishes nothing, The hook refuses the label, A new change's pull request holds only what was approved | passed |  |  |  |
| decision-prompts | scenario | Piped input publishes nothing | `npx vitest run tests/commands/publish.test.ts -t "publish: without a terminal nothing is published"` | passed |  | regression | regression |
| decision-prompts | scenario | The hook refuses the label | `npx vitest run tests/claude-hook.test.ts -t "adding the owner-step label is refused"` | passed |  | regression | regression |
| decision-prompts | scenario | A new change's pull request holds only what was approved | `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: files the approval does not cover are left and named"` | passed |  | regression | regression |
| decision-prompts | criterion | The tests of accept say accept | Where the tests are | passed |  |  |  |
| decision-prompts | scenario | Where the tests are | `npx vitest run tests/decision-words-specs.test.ts -t "the accept tests are in accept.test.ts and use the new words"` | passed |  | regression | regression |
| decision-prompts | criterion | An acceptance is asked only when a row is unchecked | Every row checked at high risk, A row left unchecked at high risk, Accept refuses when nothing is asked, After a fix a person is asked again, A revise-intent is answered by the new approval, Generated sequences agree with the rule | passed |  |  |  |
| decision-prompts | scenario | Every row checked at high risk | `npx vitest run tests/change/gates.test.ts -t "accept: not asked at high risk when every row is checked\|archive: open at high risk without an acceptance when every row is checked"` | passed |  | regression | regression |
| decision-prompts | scenario | A row left unchecked at high risk | `npx vitest run tests/change/gates.test.ts -t "accept: no acceptance, when a row is unchecked\|accept: asked at high risk before there is a spec\|accept: a low change on a capability stored high asks for it when a row is unchecked"` | passed |  | regression | regression |
| decision-prompts | scenario | Accept refuses when nothing is asked | `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "at high risk with every row checked no acceptance is asked: nothing is shown or written\|recordDecision refuses a verified high change in which every row is checked"` | passed |  | regression | regression |
| decision-prompts | scenario | After a fix a person is asked again | `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "fix, then refused until a newer run; then an acceptance is asked although every row is checked, and accept works\|recordDecision: after a fix, an acceptance is asked again even when every row is checked\|accept: closed after fix, also when every row is checked"` | passed |  | regression | regression |
| decision-prompts | scenario | A revise-intent is answered by the new approval | `npx vitest run tests/change/gates.test.ts -t "accept: after a revise-intent and a new approval, asked only when a row is unchecked\|accept: an acceptance that went stale is not needed when every row is checked"` | passed |  | regression | regression |
| decision-prompts | scenario | Generated sequences agree with the rule | `npx vitest run tests/invariants/gate-sequences.test.ts tests/invariants/archive-sequences.test.ts tests/invariants/model.test.ts tests/invariants/list.test.ts` | passed |  | regression | regression |
| decision-prompts | criterion | Status and approve say whether an acceptance will be asked | Status at high risk, The approval prompt says what follows | passed |  |  |  |
| decision-prompts | scenario | Status at high risk | `npx vitest run tests/commands/status.test.ts -t "flow 2, high with every row checked: no acceptance is asked and status says so\|flow 2, high: status says whether an acceptance will be asked\|flow 2, high with an unchecked row: walked through accept, fix and revise-intent to archive"` | passed |  | regression | regression |
| decision-prompts | scenario | The approval prompt says what follows | `npx vitest run tests/commands/approve.test.ts -t "the prompt says what is asked next\|a low change on a high capability shows the effective risk and the high sentence"` | passed |  | regression | regression |
| decision-prompts | criterion | An archive nobody accepted is recorded as not accepted | Archived with nobody asked, Archived after an acceptance | passed |  |  |  |
| decision-prompts | scenario | Archived with nobody asked | `npx vitest run tests/archive/verified.test.ts -t "a high change with every row checked archives without a review and is recorded as not reviewed"` | passed |  | regression | regression |
| decision-prompts | scenario | Archived after an acceptance | `npx vitest run tests/archive/verified.test.ts -t "a high change with an unchecked row archives with its review\|a standard change on a capability stored high is a high change"` | passed |  | regression | regression |
| decision-prompts | criterion | The approval summary is set out in numbered sections | A new capability, A delta to a canonical intent, Nothing but layout is added, Approve all | passed |  |  |  |
| decision-prompts | scenario | A new capability | `npx vitest run tests/commands/approve.test.ts -t "readable-approve: a new capability is shown in numbered sections"` | passed |  | regression | regression |
| decision-prompts | scenario | A delta to a canonical intent | `npx vitest run tests/commands/approve.test.ts -t "readable-approve: marks and removed items are kept"` | passed |  | regression | regression |
| decision-prompts | scenario | Nothing but layout is added | `npx vitest run tests/summary.test.ts tests/commands/approve.test.ts -t "readable-approve: only the layout changes\|readable-approve: a new capability is shown in numbered sections"` | passed |  | regression | regression |
| decision-prompts | scenario | Approve all | `npx vitest run tests/commands/approve.test.ts -t "readable-approve: approve --all shows numbered names"` | passed |  | regression | regression |
| decision-prompts | criterion | Prompt text is wrapped to a bounded width | Widths, Long words and code spans, Every decision prompt wraps, The README shows the prompts as they are | passed |  |  |  |
| decision-prompts | scenario | Widths | `npx vitest run tests/summary.test.ts -t "readable-approve: wrapping widths\|readable-approve: a terminal reports its width"` | passed |  | regression | regression |
| decision-prompts | scenario | Long words and code spans | `npx vitest run tests/summary.test.ts -t "readable-approve: long words and code spans"` | passed |  | regression | regression |
| decision-prompts | scenario | Every decision prompt wraps | `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "readable-approve: no line wider than the width"` | passed |  | regression | regression |
| decision-prompts | scenario | The README shows the prompts as they are | `npx vitest run tests/commands/approve.test.ts -t "readable-approve: the README shows the approve prompts as they are"` | passed |  | regression | regression |
| decision-prompts | criterion | A resize is not an edit | The terminal is resized while the person answers, An edit is still refused | passed |  |  |  |
| decision-prompts | scenario | The terminal is resized while the person answers | `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "readable-approve: a resize does not refuse"` | passed |  | regression | regression |
| decision-prompts | scenario | An edit is still refused | `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "edited during confirmation is not approved\|while the person was asked: refused\|readable-approve: an edit is still refused"` | passed |  | regression | regression |
| decision-prompts | criterion | A change new to the default branch is published with its approval | A new change is approved, Other files of the folder stay behind, Files under intents/ the approval does not hash stay behind, The merge can be pulled, Approve all with a new change and a known one, Nothing new is asked | passed |  |  |  |
| decision-prompts | scenario | A new change is approved | `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: a change absent from the default branch is published with its approved files"` | passed |  | regression | regression |
| decision-prompts | scenario | Other files of the folder stay behind | `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: files the approval does not cover are left and named"` | passed |  | regression | regression |
| decision-prompts | scenario | Files under intents/ the approval does not hash stay behind | `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: only the files the approval hashes are published from intents/"` | passed |  | regression | regression |
| decision-prompts | scenario | The merge can be pulled | `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the checkout takes the merge of the pull request"` | passed |  | regression | regression |
| decision-prompts | scenario | Approve all with a new change and a known one | `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: approve --all publishes a new change beside a known one"` | passed |  | regression | regression |
| decision-prompts | scenario | Nothing new is asked | `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the prompt and the record are those of any approval"` | passed |  | regression | regression |
| decision-prompts | criterion | A change on the default branch is published as before | A change wholly on the default branch, A change partly on the default branch | passed |  |  |  |
| decision-prompts | scenario | A change wholly on the default branch | `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: a change on the default branch still commits only its record"` | passed |  | regression | regression |
| decision-prompts | scenario | A change partly on the default branch | `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: a change partly on the default branch is not published"` | passed |  | regression | regression |
| decision-prompts | criterion | Printed commands commit only the named files | Another file is staged, A new change without a pull request | passed |  |  |  |
| decision-prompts | scenario | Another file is staged | `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the printed commands leave other staged files out of the commit"` | passed |  | regression | regression |
| decision-prompts | scenario | A new change without a pull request | `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the printed commands name the approved files of a new change"` | passed |  | regression | regression |
| decision-prompts | criterion | The README describes publishing a new change | The README holds the printed commands | passed |  |  |  |
| decision-prompts | scenario | The README holds the printed commands | `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the README describes a new change and shows the printed commands"` | passed |  | regression | regression |
| decision-prompts | constraint | Failed checks are never a person's choice | Failed checks stop the archive whatever was answered | passed |  |  |  |
| decision-prompts | constraint | The intent is always approved by a person | The intent approval and the terminal check stay | passed |  |  |  |
| decision-prompts | constraint | A person's act still needs a terminal | The intent approval and the terminal check stay | passed |  |  |  |
| decision-prompts | constraint | Nothing is chosen for the person | A decision is a numbered choice | passed |  |  |  |
| decision-prompts | constraint | The decision is tied to what was shown | Each prompt shows a summary of what is decided | passed |  |  |  |
| decision-prompts | constraint | Offered reasons come from the files, not from an agent | Reasons are offered from the files | passed |  |  |  |
| decision-prompts | constraint | The formats of the records are unchanged | The record holds words in the unchanged formats, The earlier-workflow review asks no scores | passed |  |  |  |
| decision-prompts | constraint | The earlier workflow is unchanged | The earlier workflow keeps its prompts, The earlier-workflow close is one owner command | passed |  |  |  |
| decision-prompts | constraint | No new runtime dependency | `npx vitest run tests/invariants/dependencies.test.ts` | passed |  | regression | regression |
| decision-prompts | constraint | Agents still never record a decision | Only a person at a terminal decides, Only the owner's run publishes and labels | passed |  |  |  |
| decision-prompts | constraint | Only what the step wrote is committed | An owner step opens its own pull request, The record is laid onto the default branch's files | passed |  |  |  |
| decision-prompts | constraint | The checkout is left as it was once the pull request is open | An owner step opens its own pull request | passed |  |  |  |
| decision-prompts | constraint | Git and gh stay optional | Without git, a remote or gh the commands are printed | passed |  |  |  |
| decision-prompts | constraint | The owner-step label still means the owner did it | Only the owner's run publishes and labels | passed |  |  |  |
| decision-prompts | constraint | Each intent is still approved on its own | Approve all asks about each change | passed |  |  |  |
| decision-prompts | constraint | An accept that relied on findings says so | Recorded findings let the person accept | passed |  |  |  |
| decision-prompts | constraint | Every check still tests something | `npx vitest run tests/decision-words-specs.test.ts -t "every title selection of the three specs selects a test\|a title selection is read alternative by alternative\|a test made from a table is named by its title"` | passed |  | regression | regression |
| decision-prompts | constraint | Only the layout changes | The approval summary is set out in numbered sections, Prompt text is wrapped to a bounded width | passed |  |  |  |
| decision-prompts | constraint | A resize does not void a decision, an edit still does | A resize is not an edit | passed |  |  |  |
| decision-prompts | constraint | A change that is on the default branch is published as before | A change on the default branch is published as before | passed |  |  |  |
| decision-prompts | constraint | Nothing new is asked | A change new to the default branch is published with its approval | passed |  |  |  |
| decision-prompts | assumption | Unchecked means the row's status |  |  |  |  |  |
| decision-prompts | assumption | A named verdict is confirmed |  |  |  |  |  |
| decision-prompts | assumption | Met needs no note |  |  |  |  |  |
| decision-prompts | assumption | Statements are shown in full |  |  |  |  |  |
| decision-prompts | assumption | Status adds a line |  |  |  |  |  |
| decision-prompts | assumption | The verdict shows the archived intent |  |  |  |  |  |
| decision-prompts | assumption | Fix keeps a person in the loop |  |  |  |  |  |
| decision-prompts | assumption | A revise-intent is answered by the approval |  |  |  |  |  |
| decision-prompts | assumption | Fix offers the outcomes too |  |  |  |  |  |
| decision-words | outcome | Each decision has one word | The second decision is recorded with accept, Status, gate and the instructions name accept, The documents use the three words | passed |  |  |  |
| decision-words | outcome | The word says when and what | Each command's help says when and what | passed |  |  |  |
| decision-words | outcome | An answer says what happens next | The answers say what happens next | passed |  |  |  |
| decision-words | outcome | The old word leads to the new one | The old command names the new one | passed |  |  |  |
| decision-words | criterion | The second decision is recorded with accept | Accepting with an unchecked row, The refusals use the new word | passed |  |  |  |
| decision-words | scenario | Accepting with an unchecked row | `npx vitest run tests/commands/accept.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot"` | passed |  | regression | regression |
| decision-words | scenario | The refusals use the new word | `npx vitest run tests/commands/accept.test.ts -t "below high effective risk\|at high risk with every row checked\|a verify run made while the person was asked\|a decision typed as a word"` | passed |  | regression | regression |
| decision-words | criterion | Status, gate and the instructions name accept | A change waiting for the owner, The instructions, Status walks a change through every answer | passed |  |  |  |
| decision-words | scenario | A change waiting for the owner | `npx vitest run tests/decision-words.test.ts -t "status and gate use the word accept"` | passed |  | regression | regression |
| decision-words | scenario | The instructions | `npx vitest run tests/decision-words.test.ts -t "the instructions name accept"` | passed |  | regression | regression |
| decision-words | scenario | Status walks a change through every answer | `npx vitest run tests/commands/status.test.ts -t "walked through accept, fix and revise-intent to archive"` | passed |  | regression | regression |
| decision-words | criterion | The documents use the three words | The documents | passed |  |  |  |
| decision-words | scenario | The documents | `npx vitest run tests/decision-words.test.ts -t "the documents use accept for the second decision"`, `npx vitest run tests/walkthrough.test.ts` | passed |  | regression | regression |
| decision-words | criterion | Each command's help says when and what | The list of commands | passed |  |  |  |
| decision-words | scenario | The list of commands | `npx vitest run tests/decision-words.test.ts -t "the command list names approve, accept and verdict"`, `npx vitest run tests/commands/review.test.ts -t "the old word is not in the list of commands"` | passed |  | regression | regression |
| decision-words | criterion | The answers say what happens next | The prompt, Each answer leads where it says, The README table | passed |  |  |  |
| decision-words | scenario | The prompt | `npx vitest run tests/commands/accept.test.ts -t "the decision is three numbered choices, each saying what it leads to"` | passed |  | regression | regression |
| decision-words | scenario | Each answer leads where it says | `npx vitest run tests/commands/accept.test.ts -t "fix, then refused until a newer run\|revise-intent offers the outcomes and constraints"`, `npx vitest run tests/change/answers.test.ts -t "a new acceptance is written with the new answer\|the four answers"` | passed |  | regression | regression |
| decision-words | scenario | The README table | `npx vitest run tests/decision-words.test.ts -t "the README gives every answer with what it leads to"` | passed |  | regression | regression |
| decision-words | criterion | The old command names the new one | review on an intent-driven change | passed |  |  |  |
| decision-words | scenario | review on an intent-driven change | `npx vitest run tests/commands/review.test.ts -t "the old word on an intent-driven change\|the old word through the CLI"` | passed |  | regression | regression |
| decision-words | criterion | Earlier acceptances are read as before | The three earlier words, Records stay as written | passed |  |  |  |
| decision-words | scenario | The three earlier words | `npx vitest run tests/change/answers.test.ts -t "an earlier accept-deviation\|an earlier correct\|an earlier reopen"` | passed |  | regression | regression |
| decision-words | scenario | Records stay as written | `npx vitest run tests/change/answers.test.ts -t "an earlier record is never rewritten\|no word, old or new"`, `npx vitest run tests/invariants/pinned.test.ts tests/invariants/gate-order.test.ts` | passed |  | regression | regression |
| decision-words | criterion | The guards refuse accept | The hook, The CI guard, The guard table | passed |  |  |  |
| decision-words | scenario | The hook | `npx vitest run tests/claude-hook.test.ts -t "records an acceptance is refused\|the old name of accept is refused\|the hook blocks accept, review and verdict"` | passed |  | regression | regression |
| decision-words | scenario | The CI guard | `npx vitest run tests/ci-guard.test.ts -t "recording an acceptance on a flow 2 change is refused"` | passed |  | regression | regression |
| decision-words | scenario | The guard table | `npx vitest run tests/evals/guards.test.ts`, `npx vitest run tests/decision-words.test.ts -t "the guard table names accept"` | passed |  | regression | regression |
| decision-words | constraint | Decisions already recorded still count | Earlier acceptances are read as before | passed |  |  |  |
| decision-words | constraint | Only the words change | `npx vitest run tests/invariants/gate-sequences.test.ts tests/invariants/archive-sequences.test.ts tests/invariants/loop-sequences.test.ts`, `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts tests/status.test.ts` | passed |  | regression | regression |
| decision-words | constraint | A person's act still needs a terminal | `npx vitest run tests/commands/accept.test.ts -t "without a terminal: exit 2, nothing written\|refuses input that is not a terminal"` | passed |  | regression | regression |
| decision-words | constraint | The guards know the new word | The guards refuse accept | passed |  |  |  |
| decision-words | constraint | The earlier workflow is unchanged | `npx vitest run tests/decision-words.test.ts -t "the earlier workflow keeps its words"`, `npx vitest run tests/fidelity/review.test.ts tests/commands/accept.test.ts tests/commands/review.test.ts -t "fidelity\|accept-deviation without a reason\|reopen closes the intent gate\|old-flow change\|earlier-workflow change"` | passed |  | regression | regression |
| decision-words | constraint | The project's conventions | `npx vitest run tests/decision-words.test.ts -t "runtime dependencies stay commander and yaml"`, `npx vitest run tests/invariants/command-exits.test.ts` | passed |  | regression | regression |
| decision-words | assumption | The record keeps its keys |  |  |  |  |  |
| decision-words | assumption | Old records are shown in the new words |  |  |  |  |  |
| decision-words | assumption | The old gate step and command exit 2 |  |  |  |  |  |
| documentation | outcome | The README is an overview | The README is a short overview | passed | yes |  |  |
| documentation | outcome | Nothing documented is lost | Every documented detail is still documented | passed |  |  |  |
| documentation | outcome | Each detail has one home | The README summarises and links | passed |  |  |  |
| documentation | outcome | Every link resolves | Every link resolves | passed |  |  |  |
| documentation | outcome | The documentation can be browsed | The pages have an index | passed |  |  |  |
| documentation | outcome | Checks follow the text | The checks read the page the text moved to | passed |  |  |  |
| documentation | outcome | The documentation rule names the README and docs | The rule names the README and the pages | passed | yes |  |  |
| documentation | outcome | Canonical intents point at the documentation | The canonical intents point at the documentation | passed |  |  |  |
| documentation | criterion | The README is a short overview | The overview's sections and links, Exactly at the line limit and just over it, A row for every command, The limits stay on the first page | passed | yes |  |  |
| documentation | scenario | The overview's sections and links | `npx vitest run tests/docs.test.ts -t "the README keeps what it is, install, the workflow in brief, commands, limits and links"` | passed |  | regression | regression |
| documentation | scenario | Exactly at the line limit and just over it | `npx vitest run tests/docs.test.ts -t "the line limit holds 250 lines and refuses 251\|the README is no longer than 250 lines"` | passed |  | regression | regression |
| documentation | scenario | A row for every command | `npx vitest run tests/docs.test.ts -t "the README has a row for every command"` | passed | yes | baseline | baseline |
| documentation | scenario | The limits stay on the first page | `npx vitest run tests/docs.test.ts -t "the limits stay in the README"` | passed |  | regression | regression |
| documentation | criterion | Every documented detail is still documented | Every option is on its command's page, Output blocks keep their exact text | passed |  |  |  |
| documentation | scenario | Every option is on its command's page | `npx vitest run tests/docs.test.ts -t "every option is on that page"` | passed |  | regression | regression |
| documentation | scenario | Output blocks keep their exact text | `npx vitest run tests/commands/approve.test.ts -t "readable-approve: the README shows the approve prompts as they are"`, `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the README describes a new change and shows the printed commands"` | passed |  | regression | regression |
| documentation | criterion | The README summarises and links | The summaries link to the detail | passed |  |  |  |
| documentation | scenario | The summaries link to the detail | `npx vitest run tests/docs.test.ts -t "the README has a row for every command\|the README keeps what it is"` | passed |  | regression | regression |
| documentation | criterion | Every link resolves | Links and anchors | passed |  |  |  |
| documentation | scenario | Links and anchors | `npx vitest run tests/docs.test.ts -t "every relative link and anchor"` | passed |  | regression | regression |
| documentation | criterion | The pages have an index | The index, File names | passed |  |  |  |
| documentation | scenario | The index | `npx vitest run tests/docs.test.ts -t "docs/README.md links every documentation page"` | passed |  | regression | regression |
| documentation | scenario | File names | `npx vitest run tests/docs.test.ts -t "no file name under docs/ holds the product name"` | passed |  | regression | regression |
| documentation | criterion | The checks read the page the text moved to | The re-pointed checks pass on the pages, No canonical check selects nothing | passed |  |  |  |
| documentation | scenario | The re-pointed checks pass on the pages | `npx vitest run tests/acceptance-binding/docs.test.ts tests/ci.test.ts tests/close-in-one-pr/docs.test.ts tests/decision-words.test.ts tests/evals/docs.test.ts tests/guard/docs.test.ts tests/guided-intent.test.ts tests/invariants/list.test.ts tests/ledger-check.test.ts tests/loop/readme.test.ts tests/readme.test.ts tests/task-planning.test.ts`, `npx vitest run tests/commands/init.test.ts -t "readme documents init"`, `npx vitest run tests/commands/loop-progress.test.ts -t "the README states the rule"` | passed |  | regression | regression |
| documentation | scenario | No canonical check selects nothing | `npx vitest run tests/docs.test.ts -t "names in a re-pointed file is a test of that file"` | passed |  | regression | regression |
| documentation | criterion | The rule names the README and the pages | CLAUDE.md | passed | yes |  |  |
| documentation | scenario | CLAUDE.md | `npx vitest run tests/docs.test.ts -t "CLAUDE.md says OpenIntend is documented in the README and docs/"` | passed |  | regression | regression |
| documentation | criterion | The canonical intents point at the documentation | Each README statement is re-pointed or met | passed |  |  |  |
| documentation | scenario | Each README statement is re-pointed or met | `npx vitest run tests/docs.test.ts -t "re-pointed or met by the documentation"` | passed |  | regression | regression |
| documentation | constraint | History is unchanged | `npx vitest run tests/docs.test.ts -t "docs/superpowers/ keeps every dated file"`, `npx vitest run tests/docs.test.ts -t "ledger and canonical files pass ledger --check"` | passed |  | regression | regression |
| documentation | constraint | Documentation only | `npx vitest run tests/walkthrough.test.ts`, `npx vitest run tests/commands/init.test.ts -t "readme documents init"` | passed |  | regression | regression |
| documentation | constraint | Plain Markdown, no new dependency | Every link resolves | passed |  |  |  |
| documentation | constraint | Page names hold no product name | The pages have an index | passed |  |  |  |
| documentation | constraint | The limits stay in the README | The README is a short overview | passed | yes |  |  |
| documentation | assumption | "Archived after this one" counts from the day the intent was drafted |  |  |  |  |  |
| documentation | assumption | Zones belong to the workflow page |  |  |  |  |  |
| documentation | assumption | Nothing documented is lost is measured once, at build time |  |  |  |  |  |
| documentation | assumption | The fidelity command is in the table |  |  |  |  |  |
| fix-hints | outcome | Every issue code has a fix hint | Each issue is shown with its hint | passed |  |  |  |
| fix-hints | outcome | Every refusal and usage error says the next step | Each refusal and usage error ends with the next step | passed |  |  |  |
| fix-hints | outcome | No message tells the implementer to break a rule | No hint breaks a rule | passed |  |  |  |
| fix-hints | outcome | Tools can read the hint | JSON carries the hint as a field | passed |  |  |  |
| fix-hints | outcome | Hook and guard findings carry a hint too | Hook refusals and guard findings carry a hint | passed |  |  |  |
| fix-hints | outcome | A test keeps it complete | A test fails on a missing hint | passed |  |  |  |
| fix-hints | criterion | Each issue is shown with its hint | A spec with a scenario that has no check, An approved intent with an issue | passed |  |  |  |
| fix-hints | scenario | A spec with a scenario that has no check | `npx vitest run tests/hints/output.test.ts -t "validate shows the agent's hint under an issue in a spec"` | passed |  | regression | regression |
| fix-hints | scenario | An approved intent with an issue | `npx vitest run tests/hints/output.test.ts -t "an issue in an approved intent is the owner's"` | passed |  | regression | regression |
| fix-hints | criterion | Each refusal and usage error ends with the next step | A usage error, A closed intent gate, An owner command without a terminal, A refused archive | passed |  |  |  |
| fix-hints | scenario | A usage error | `npx vitest run tests/hints/output.test.ts -t "a usage error ends with the next step"` | passed |  | regression | regression |
| fix-hints | scenario | A closed intent gate | `npx vitest run tests/hints/output.test.ts -t "a closed intent gate names the owner's command"` | passed |  | regression | regression |
| fix-hints | scenario | An owner command without a terminal | `npx vitest run tests/hints/output.test.ts -t "an owner command without a terminal gives the step to the owner"` | passed |  | regression | regression |
| fix-hints | scenario | A refused archive | `npx vitest run tests/hints/output.test.ts -t "a refused archive ends with the next step"` | passed |  | regression | regression |
| fix-hints | criterion | No hint breaks a rule | The agent's hints in the sources, An unreadable change.yaml | passed |  |  |  |
| fix-hints | scenario | The agent's hints in the sources | `npx vitest run tests/hints/rules.test.ts -t "no agent hint names an owner command or a protected edit"` | passed |  | regression | regression |
| fix-hints | scenario | An unreadable change.yaml | `npx vitest run tests/hints/rules.test.ts -t "an unreadable change.yaml is the owner's to repair"` | passed |  | regression | regression |
| fix-hints | criterion | JSON carries the hint as a field | validate, gate and archive as JSON, A usage error as JSON | passed |  |  |  |
| fix-hints | scenario | validate, gate and archive as JSON | `npx vitest run tests/hints/output.test.ts -t "JSON carries the hint"` | passed |  | regression | regression |
| fix-hints | scenario | A usage error as JSON | `npx vitest run tests/hints/output.test.ts -t "a usage error with --json prints the error as JSON"` | passed |  | regression | regression |
| fix-hints | criterion | Hook refusals and guard findings carry a hint | The hook refuses, The guard finds a broken rule | passed |  |  |  |
| fix-hints | scenario | The hook refuses | `npx vitest run tests/hints/output.test.ts -t "each hook refusal carries a hint"` | passed |  | regression | regression |
| fix-hints | scenario | The guard finds a broken rule | `npx vitest run tests/hints/output.test.ts -t "each guard finding carries a hint"` | passed |  | regression | regression |
| fix-hints | criterion | A test fails on a missing hint | The sources and the README | passed |  |  |  |
| fix-hints | scenario | The sources and the README | `npx vitest run tests/hints/complete.test.ts` | passed |  | regression | regression |
| fix-hints | constraint | Exit codes and decisions are unchanged | `npx vitest run tests/invariants/command-exits.test.ts tests/invariants/gate-sequences.test.ts tests/invariants/archive-sequences.test.ts`, `npx vitest run tests/commands/gate.test.ts tests/commands/publish.test.ts tests/commands/validate.test.ts` | passed |  | regression | regression |
| fix-hints | constraint | Hints are fixed text | `npx vitest run tests/hints/rules.test.ts -t "the same state gives the same hint"` | passed |  | regression | regression |
| fix-hints | constraint | Existing JSON fields stay | `npx vitest run tests/hints/output.test.ts -t "existing JSON fields stay"` | passed |  | regression | regression |
| fix-hints | constraint | No new runtime dependency | `npx vitest run tests/hints/rules.test.ts -t "runtime dependencies stay commander and yaml"` | passed |  | regression | regression |
| guard-hardening | outcome | A pull request is judged by the base branch's judge | The guard workflow runs the base branch's judge | passed |  |  |  |
| guard-hardening | outcome | The owner's label waives only owner-step findings | The label waives only owner-step findings | passed |  |  |  |
| guard-hardening | outcome | A hook that cannot do its job refuses | The tool-call hook fails closed, A stale build lets only the build through | passed |  |  |  |
| guard-hardening | outcome | The hook covers every shell tool it has rules for | The matcher covers every shell tool | passed |  |  |  |
| guard-hardening | outcome | An unapproved change.yaml cannot be given an approval by hand | Approvals are never written into a change.yaml by hand | passed |  |  |  |
| guard-hardening | outcome | The README says what binds | The documentation says what binds | passed |  |  |  |
| guard-hardening | outcome | A stale build does not lock the agent out | A stale build lets only the build through | passed |  |  |  |
| guard-hardening | outcome | The refusal names the fix | The stale-build refusal names the fix | passed |  |  |  |
| guard-hardening | outcome | The README and CLAUDE.md describe the exception | The documentation describes the build exception | passed |  |  |  |
| guard-hardening | outcome | An approval is compared when its change is archived | The records of an archived change are compared with the base | passed |  |  |  |
| guard-hardening | outcome | A linked change folder hides nothing | A linked change folder is judged | passed |  |  |  |
| guard-hardening | criterion | The guard workflow runs the base branch's judge | The workflow text, A pull request that replaces its own judge, The head option | passed |  |  |  |
| guard-hardening | scenario | The workflow text | `npx vitest run tests/guard/judge.test.ts -t "workflow"` | passed |  | regression | regression |
| guard-hardening | scenario | A pull request that replaces its own judge | `npx vitest run tests/guard/judge.test.ts -t "judge"` | passed |  | regression | regression |
| guard-hardening | scenario | The head option | `npx vitest run tests/guard/judge.test.ts -t "head option"` | passed |  | regression | regression |
| guard-hardening | criterion | The label waives only owner-step findings | Owner steps pass with the label, Other findings fail with the label, The output names what the label covered | passed |  |  |  |
| guard-hardening | scenario | Owner steps pass with the label | `npx vitest run tests/guard/owner-step.test.ts -t "owner steps"` | passed |  | regression | regression |
| guard-hardening | scenario | Other findings fail with the label | `npx vitest run tests/guard/owner-step.test.ts -t "not owner steps"` | passed |  | regression | regression |
| guard-hardening | scenario | The output names what the label covered | `npx vitest run tests/guard/owner-step.test.ts -t "output"` | passed |  | regression | regression |
| guard-hardening | criterion | The tool-call hook fails closed | Input the hook cannot read, A hook that fails while deciding, Not built and unreadable | passed |  |  |  |
| guard-hardening | scenario | Input the hook cannot read | `npx vitest run tests/hooks/fail-closed.test.ts -t "cannot read"` | passed |  | regression | regression |
| guard-hardening | scenario | A hook that fails while deciding | `npx vitest run tests/hooks/fail-closed.test.ts -t "fails while"` | passed |  | regression | regression |
| guard-hardening | scenario | Not built and unreadable | `npx vitest run tests/hooks/fail-closed.test.ts -t "not built"` | passed |  | regression | regression |
| guard-hardening | criterion | The matcher covers every shell tool | PowerShell, The matcher and the checked tools agree | passed |  |  |  |
| guard-hardening | scenario | PowerShell | `npx vitest run tests/hooks/coverage.test.ts -t "PowerShell"` | passed |  | regression | regression |
| guard-hardening | scenario | The matcher and the checked tools agree | `npx vitest run tests/hooks/coverage.test.ts -t "matcher"` | passed |  | regression | regression |
| guard-hardening | criterion | Approvals are never written into a change.yaml by hand | An unapproved change | passed |  |  |  |
| guard-hardening | scenario | An unapproved change | `npx vitest run tests/hooks/coverage.test.ts -t "change.yaml"` | passed |  | regression | regression |
| guard-hardening | criterion | The documentation says what binds | The texts | passed |  |  |  |
| guard-hardening | scenario | The texts | `npx vitest run tests/guard/docs.test.ts` | passed |  | regression | regression |
| guard-hardening | criterion | A stale build lets only the build through | The fault of #323, Everything else is refused, A built CLI that throws on load, Unreadable input with a stale build, A hook that loads and then fails still refuses the build, Nothing widens the build commands | passed |  |  |  |
| guard-hardening | scenario | The fault of #323 | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: the build passes"` | passed |  | regression | regression |
| guard-hardening | scenario | Everything else is refused | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: everything else is refused"` | passed |  | regression | regression |
| guard-hardening | scenario | A built CLI that throws on load | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: a dist that throws on load"` | passed |  | regression | regression |
| guard-hardening | scenario | Unreadable input with a stale build | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: unreadable input"` | passed |  | regression | regression |
| guard-hardening | scenario | A hook that loads and then fails still refuses the build | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: a deciding failure refuses the build"` | passed |  | regression | regression |
| guard-hardening | scenario | Nothing widens the build commands | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: nothing widens"` | passed |  | regression | regression |
| guard-hardening | criterion | The stale-build refusal names the fix | The message, Stopping | passed |  |  |  |
| guard-hardening | scenario | The message | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: the message names the fix"` | passed |  | regression | regression |
| guard-hardening | scenario | Stopping | `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: stop"` | passed |  | regression | regression |
| guard-hardening | criterion | The documentation describes the build exception | The texts | passed |  |  |  |
| guard-hardening | scenario | The texts | `npx vitest run tests/guard/docs.test.ts -t "hook-stale-build"` | passed |  | regression | regression |
| guard-hardening | criterion | An archive and a moved item are the only exceptions | Every other closed gate is a finding, Every other approved file is protected | passed |  |  |  |
| guard-hardening | scenario | Every other closed gate is a finding | `npx vitest run tests/lasting-decisions/guard.test.ts -t "a changed file of the other change makes\|canonical text the archive did not write\|the label does not turn an edited change"` | passed |  | regression | regression |
| guard-hardening | scenario | Every other approved file is protected | `npx vitest run tests/lasting-decisions/hook.test.ts -t "a gate that is open, or closed for another reason\|change.yaml stays protected\|an agent cannot open the door"` | passed |  | regression | regression |
| guard-hardening | criterion | The records of an archived change are compared with the base | An approval, an acceptance or a review added on the way, A record altered or removed on the way, An approval added after an undone archive, A change the base does not have | passed |  |  |  |
| guard-hardening | scenario | An approval, an acceptance or a review added on the way | `npx vitest run tests/guard/archived-approvals.test.ts -t "added and archived"` | passed |  | regression | regression |
| guard-hardening | scenario | A record altered or removed on the way | `npx vitest run tests/guard/archived-approvals.test.ts -t "altered or removed"` | passed |  | regression | regression |
| guard-hardening | scenario | An approval added after an undone archive | `npx vitest run tests/guard/archived-approvals.test.ts -t "approval after an undo"` | passed |  | regression | regression |
| guard-hardening | scenario | A change the base does not have | `npx vitest run tests/guard/archived-approvals.test.ts -t "not on the base"` | passed |  | regression | regression |
| guard-hardening | criterion | A linked change folder is judged | An approval behind a link | passed |  |  |  |
| guard-hardening | scenario | An approval behind a link | `npx vitest run tests/guard/archived-approvals.test.ts -t "behind a link"` | passed |  | regression | regression |
| guard-hardening | constraint | No new step for a person | The label waives only owner-step findings | passed |  |  |  |
| guard-hardening | constraint | No finding is lost | The label waives only owner-step findings, Approvals are never written into a change.yaml by hand, A stale build lets only the build through, An archive and a moved item are the only exceptions | passed |  |  |  |
| guard-hardening | constraint | Never an agent-settable bypass | The guard workflow runs the base branch's judge, The label waives only owner-step findings, The tool-call hook fails closed, An archive and a moved item are the only exceptions | passed |  |  |  |
| guard-hardening | constraint | One source for the rules | The guard workflow runs the base branch's judge, The matcher covers every shell tool | passed |  |  |  |
| guard-hardening | constraint | No new runtime dependency | `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed |  | regression | regression |
| guard-hardening | constraint | The exception cannot be widened | A stale build lets only the build through | passed |  |  |  |
| guard-hardening | constraint | Archiving approved work needs no label | `npx vitest run tests/guard/archived-approvals.test.ts -t "needs no label"` | passed |  | regression | regression |
| guided-intent | outcome | A person at a terminal is asked | The dialogue follows the template, Outcomes and constraints one by one, The capability is asked for when none is given | passed |  |  |  |
| guided-intent | outcome | Answers are written as given | Answers are written as given | passed |  |  |  |
| guided-intent | outcome | An empty answer leaves the element to fill | An empty answer is skipped | passed |  |  |  |
| guided-intent | outcome | Ctrl+C writes nothing | An interrupted dialogue writes nothing | passed |  |  |  |
| guided-intent | outcome | Without a terminal nothing changes | Without a terminal nothing changes | passed |  |  |  |
| guided-intent | outcome | The dialogue can be skipped | Without a terminal nothing changes | passed |  |  |  |
| guided-intent | outcome | An agent runs the same dialogue | The elicit guide | passed |  |  |  |
| guided-intent | outcome | The README says how | The README describes it | passed |  |  |  |
| guided-intent | criterion | The dialogue follows the template | Every element in order, Required elements are marked, Socratic follow-ups | passed |  |  |  |
| guided-intent | scenario | Every element in order | `npx vitest run tests/guide.test.ts -t "asks every element in the template's order"` | passed |  | regression | regression |
| guided-intent | scenario | Required elements are marked | `npx vitest run tests/guide.test.ts -t "each question names the element and says when it is required"` | passed |  | regression | regression |
| guided-intent | scenario | Socratic follow-ups | `npx vitest run tests/guide.test.ts -t "follow-ups ask how an outcome is met, what must never happen and who is affected"` | passed |  | regression | regression |
| guided-intent | criterion | Outcomes and constraints one by one | Two outcomes, then none | passed |  |  |  |
| guided-intent | scenario | Two outcomes, then none | `npx vitest run tests/guide.test.ts -t "asks outcomes and constraints by name then text until no name"` | passed |  | regression | regression |
| guided-intent | criterion | The capability is asked for when none is given | A name is asked, An invalid name, No capability | passed |  |  |  |
| guided-intent | scenario | A name is asked | `npx vitest run tests/commands/new.test.ts -t "guided: asks for the capability name when none is given"` | passed |  | regression | regression |
| guided-intent | scenario | An invalid name | `npx vitest run tests/commands/new.test.ts -t "guided: an invalid capability name is asked again"` | passed |  | regression | regression |
| guided-intent | scenario | No capability | `npx vitest run tests/commands/new.test.ts -t "guided: an empty capability name means none"` | passed |  | regression | regression |
| guided-intent | criterion | Answers are written as given | Answers under their elements, Several lines, The whole change from the answers, No suggested answer | passed |  |  |  |
| guided-intent | scenario | Answers under their elements | `npx vitest run tests/guide.test.ts -t "answers are written as given under their element"` | passed |  | regression | regression |
| guided-intent | scenario | Several lines | `npx vitest run tests/guide.test.ts -t "a multi-line answer ends at an empty line and is trimmed"` | passed |  | regression | regression |
| guided-intent | scenario | The whole change from the answers | `npx vitest run tests/commands/new.test.ts -t "guided: writes the change from the answers"` | passed |  | regression | regression |
| guided-intent | scenario | No suggested answer | `npx vitest run tests/guide.test.ts -t "no question offers a default answer"` | passed |  | regression | regression |
| guided-intent | criterion | An empty answer is skipped | Nothing answered, Required and empty | passed |  |  |  |
| guided-intent | scenario | Nothing answered | `npx vitest run tests/guide.test.ts -t "an element with no answer keeps the template's text"` | passed |  | regression | regression |
| guided-intent | scenario | Required and empty | `npx vitest run tests/guide.test.ts -t "names the required elements still empty"`, `npx vitest run tests/commands/new.test.ts -t "guided: says which required elements are still empty"` | passed |  | regression | regression |
| guided-intent | criterion | An interrupted dialogue writes nothing | End of input, Ctrl+C, Refused before asking | passed |  |  |  |
| guided-intent | scenario | End of input | `npx vitest run tests/commands/new.test.ts -t "guided: end of input writes nothing and exits 1"` | passed |  | regression | regression |
| guided-intent | scenario | Ctrl+C | `npx vitest run tests/guide.test.ts -t "an interrupt closes the terminal"` | passed |  | regression | regression |
| guided-intent | scenario | Refused before asking | `npx vitest run tests/commands/new.test.ts -t "guided: a refusal comes before the first question"` | passed |  | regression | regression |
| guided-intent | criterion | Without a terminal nothing changes | When to guide, A script runs new, --no-guide, A delta | passed |  |  |  |
| guided-intent | scenario | When to guide | `npx vitest run tests/guide.test.ts -t "only stdin and stdout both a terminal, without --no-guide, guide"` | passed |  | regression | regression |
| guided-intent | scenario | A script runs new | `npx vitest run tests/commands/new.test.ts -t "without a terminal new writes today's template and asks nothing"` | passed |  | regression | regression |
| guided-intent | scenario | --no-guide | `npx vitest run tests/commands/new.test.ts -t "the --no-guide option writes today's template"` | passed |  | regression | regression |
| guided-intent | scenario | A delta | `npx vitest run tests/commands/new.test.ts -t "guided: a capability that takes a delta is not asked about"` | passed |  | regression | regression |
| guided-intent | criterion | The elicit guide | What the guide says, Same questions, JSON | passed |  |  |  |
| guided-intent | scenario | What the guide says | `npx vitest run tests/commands/instructions.test.ts -t "elicit tells the agent to ask one question at a time and use --no-guide"` | passed |  | regression | regression |
| guided-intent | scenario | Same questions | `npx vitest run tests/commands/instructions.test.ts -t "elicit uses the dialogue's questions"` | passed |  | regression | regression |
| guided-intent | scenario | JSON | `npx vitest run tests/commands/instructions.test.ts -t "elicit --json"` | passed |  | regression | regression |
| guided-intent | criterion | The README describes it | README | passed |  |  |  |
| guided-intent | scenario | README | `npx vitest run tests/guided-intent.test.ts -t "the README describes the guided dialogue and the elicit guide"` | passed |  | regression | regression |
| guided-intent | constraint | No model and no new dependency | `npx vitest run tests/guided-intent.test.ts -t "no new runtime dependency and no network"` | passed | yes | regression | regression |
| guided-intent | constraint | Nothing is decided for the person | Answers are written as given | passed |  |  |  |
| guided-intent | constraint | The template and the dialogue do not drift | The dialogue follows the template, The elicit guide | passed |  |  |  |
| guided-intent | assumption | Interrupted means exit 1 on stderr |  |  |  |  |  |
| guided-intent | assumption | Required-and-empty is told on stdout |  |  |  |  |  |
| guided-intent | assumption | A follow-up answer needs no label |  |  |  |  |  |
| ledger-binding | outcome | An archive line names the content it published | Archive lines carry the hashes of the canonical files | passed |  |  |  |
| ledger-binding | outcome | Each new line is chained to the one before | Every appended line is chained | passed |  |  |  |
| ledger-binding | outcome | One command checks the ledger | ledger --check reports every broken link and differing file | passed |  |  |  |
| ledger-binding | outcome | CI runs the check | CI runs the check | passed |  |  |  |
| ledger-binding | outcome | The owner sees corrections by risk class | ledger shows figures per risk class | passed |  |  |  |
| ledger-binding | outcome | The README states what the check proves | The README documents the keys, the check and its limit | passed |  |  |  |
| ledger-binding | criterion | Archive lines carry the hashes of the canonical files | A change is archived, The keys round-trip | passed |  |  |  |
| ledger-binding | scenario | A change is archived | `npx vitest run tests/ledger-chain.test.ts -t "archive writes content hashes of the canonical files it published, and prev"` | passed |  | regression | regression |
| ledger-binding | scenario | The keys round-trip | `npx vitest run tests/ledger-chain.test.ts -t "a line with prev and content round-trips byte for byte"` | passed |  | regression | regression |
| ledger-binding | criterion | Every appended line is chained | Lines appended in turn, A verdict, A verdict published onto a moved default branch | passed |  |  |  |
| ledger-binding | scenario | Lines appended in turn | `npx vitest run tests/ledger-chain.test.ts -t "lineHash is the SHA-256 of the line text\|appendLine chains a new line to the line before it"` | passed |  | regression | regression |
| ledger-binding | scenario | A verdict | `npx vitest run tests/ledger-chain.test.ts -t "a verdict line carries prev"` | passed |  | regression | regression |
| ledger-binding | scenario | A verdict published onto a moved default branch | `npx vitest run tests/commands/publish.test.ts -t "a verdict laid onto a moved ledger is chained"`, `npx vitest run tests/ledger-chain.test.ts -t "rechain sets prev of each added line against the base"` | passed |  | regression | regression |
| ledger-binding | criterion | ledger --check reports every broken link and differing file | An intact ledger, An edited, removed or unchained line, A canonical file edited, removed or added, After a real archive, and through the binary | passed |  |  |  |
| ledger-binding | scenario | An intact ledger | `npx vitest run tests/ledger-check.test.ts -t "an intact chain after earlier lines and matching canonical files\|an empty or missing ledger"` | passed |  | regression | regression |
| ledger-binding | scenario | An edited, removed or unchained line | `npx vitest run tests/ledger-check.test.ts -t "an edited earlier line breaks the chain\|a removed line and a null prev\|a line without prev after the chain started"` | passed |  | regression | regression |
| ledger-binding | scenario | A canonical file edited, removed or added | `npx vitest run tests/ledger-check.test.ts -t "a canonical file that differs\|a canonical intent recorded as null\|a capability key outside"` | passed |  | regression | regression |
| ledger-binding | scenario | After a real archive, and through the binary | `npx vitest run tests/ledger-check.test.ts -t "after a real archive the check passes\|through the binary: ledger --check"` | passed |  | regression | regression |
| ledger-binding | criterion | CI runs the check | The workflow file | passed |  |  |  |
| ledger-binding | scenario | The workflow file | `npx vitest run tests/ledger-check.test.ts -t "CI runs ledger --check on every pull request and on main"` | passed |  | regression | regression |
| ledger-binding | criterion | ledger shows figures per risk class | Two classes, one too small for a rate | passed |  |  |  |
| ledger-binding | scenario | Two classes, one too small for a rate | `npx vitest run tests/ledger-check.test.ts -t "summarise: figures per risk class\|ledger prints a line per risk class and names nobody"`, `npx vitest run tests/commands/ledger.test.ts` | passed |  | regression | regression |
| ledger-binding | criterion | The README documents the keys, the check and its limit | The README | passed |  |  |  |
| ledger-binding | scenario | The README | `npx vitest run tests/ledger-check.test.ts -t "the README documents the new keys"` | passed |  | regression | regression |
| ledger-binding | criterion | Earlier lines are read as before | A ledger from before the chain | passed |  |  |  |
| ledger-binding | scenario | A ledger from before the chain | `npx vitest run tests/ledger-check.test.ts -t "a ledger written before the chain"`, `npx vitest run tests/ledger-chain.test.ts -t "an earlier line stays as it was"` | passed |  | regression | regression |
| ledger-binding | criterion | Archive and verdict decide as before | A broken chain, A branch's own line is moved | passed |  |  |  |
| ledger-binding | scenario | A broken chain | `npx vitest run tests/ledger-chain.test.ts -t "archive and verdict decide as before when the chain is broken\|a verdict line carries prev"`, `npx vitest run tests/archive/verified.test.ts tests/commands/verdict.test.ts` | passed |  | regression | regression |
| ledger-binding | scenario | A branch's own line is moved | `npx vitest run tests/lasting-decisions/follow.test.ts -t "during the merge the ledger line follows the default branch"` | passed |  | regression | regression |
| ledger-binding | constraint | Earlier lines stay readable | Earlier lines are read as before | passed |  |  |  |
| ledger-binding | constraint | Only the CLI writes the ledger | Archive and verdict decide as before | passed |  |  |  |
| ledger-binding | constraint | Nobody is named | ledger shows figures per risk class | passed |  |  |  |
| ledger-binding | constraint | No signing and no new dependency | `npx vitest run tests/ledger-check.test.ts -t "hashing uses node:crypto only"` | passed |  | regression | regression |
| ledger-binding | constraint | Archive and verdict decide as before | Archive and verdict decide as before | passed |  |  |  |
| ledger-binding | assumption | The hash covers the line's text without its line ending |  |  |  |  |  |
| ledger-binding | assumption | Too few is fewer than five |  |  |  |  |  |
| ledger-binding | assumption | The latest line with content for a capability is the reference |  |  |  |  |  |
| ledger-binding | assumption | A line without prev after the chain started is a finding |  |  |  |  |  |
| loop-progress | outcome | A loop that makes no progress hands back to the owner | The same failing checks for the set number of rounds stop the loop, The owner is asked about a loop stopped for no progress | passed |  |  |  |
| loop-progress | outcome | The stop ends when the runs change or the owner approves again | A stop for no progress ends when the runs change or the owner approves, The owner is asked about a loop stopped for no progress | passed |  |  |  |
| loop-progress | outcome | A round records what was failing | A round records what was failing | passed |  |  |  |
| loop-progress | outcome | The owner sees a loop that stopped for no progress | Status and the ledger show stops for no progress | passed |  |  |  |
| loop-progress | outcome | The agent is told the rule | The agent is told the rule | passed |  |  |  |
| loop-progress | criterion | The same failing checks for the set number of rounds stop the loop | Three rounds with the same failing checks, Exactly at the limit and one short of it, A round without a run does not count, The number of rounds is a project setting | passed |  |  |  |
| loop-progress | scenario | Three rounds with the same failing checks | `npx vitest run tests/commands/loop-progress.test.ts -t "loop stops for no progress after three rounds and names the checks"` | passed |  | regression | regression |
| loop-progress | scenario | Exactly at the limit and one short of it | `npx vitest run tests/loop/progress.test.ts -t "three rounds failing the same checks are no progress\|two rounds failing the same checks are not yet"` | passed |  | regression | regression |
| loop-progress | scenario | A round without a run does not count | `npx vitest run tests/loop/progress.test.ts -t "a round without a run does not count"` | passed |  | regression | regression |
| loop-progress | scenario | The number of rounds is a project setting | `npx vitest run tests/commands/loop-progress.test.ts -t "loop.no_progress_rounds sets the number of rounds"` | passed |  | regression | regression |
| loop-progress | criterion | A stop for no progress ends when the runs change or the owner approves | Another set of failing checks, A passing run, The owner approves again, The same run asked again, The counting rule | passed |  |  |  |
| loop-progress | scenario | Another set of failing checks | `npx vitest run tests/commands/loop-progress.test.ts -t "a stop for no progress ends when a run fails other checks"` | passed |  | regression | regression |
| loop-progress | scenario | A passing run | `npx vitest run tests/commands/loop-progress.test.ts -t "a stop for no progress ends when a run passes"` | passed |  | regression | regression |
| loop-progress | scenario | The owner approves again | `npx vitest run tests/commands/loop-progress.test.ts -t "a stop for no progress ends when the owner approves again"` | passed |  | regression | regression |
| loop-progress | scenario | The same run asked again | `npx vitest run tests/commands/loop-progress.test.ts -t "the stop stands while the same checks fail"` | passed |  | regression | regression |
| loop-progress | scenario | The counting rule | `npx vitest run tests/loop/progress.test.ts -t "another set of failing checks starts the count afresh\|another spec starts the count afresh\|a passing run is never no progress\|rounds before the owner's latest record do not count\|the latest run must still fail the same checks"` | passed |  | regression | regression |
| loop-progress | criterion | A round records what was failing | A round holds the failing checks and the spec, Which checks failed, A file with failing and spec | passed |  |  |  |
| loop-progress | scenario | A round holds the failing checks and the spec | `npx vitest run tests/commands/loop-progress.test.ts -t "loop records the failing checks and the spec in each round"` | passed |  | regression | regression |
| loop-progress | scenario | Which checks failed | `npx vitest run tests/loop/progress.test.ts -t "failing checks are those that did not pass, once each"` | passed |  | regression | regression |
| loop-progress | scenario | A file with failing and spec | `npx vitest run tests/loop/record.test.ts -t "a round may hold failing and spec"` | passed |  | regression | regression |
| loop-progress | criterion | Status and the ledger show stops for no progress | Status and loop agree, The ledger counts the stops | passed |  |  |  |
| loop-progress | scenario | Status and loop agree | `npx vitest run tests/commands/loop-progress.test.ts -t "status shows a stop for no progress"` | passed |  | regression | regression |
| loop-progress | scenario | The ledger counts the stops | `npx vitest run tests/commands/loop-progress.test.ts -t "the archive line counts the stops for no progress"` | passed |  | regression | regression |
| loop-progress | criterion | The agent is told the rule | Instructions and README | passed |  |  |  |
| loop-progress | scenario | Instructions and README | `npx vitest run tests/commands/loop-progress.test.ts -t "instructions loop states the rule\|the README states the rule"` | passed |  | regression | regression |
| loop-progress | criterion | The owner is asked about a loop stopped for no progress | Approve answers the stop | passed |  |  |  |
| loop-progress | scenario | Approve answers the stop | `npx vitest run tests/commands/approve.test.ts -t "approve asks about a loop stopped for no progress"` | passed |  | regression | regression |
| loop-progress | constraint | The four exits stay | The same failing checks for the set number of rounds stop the loop, Status and the ledger show stops for no progress | passed |  |  |  |
| loop-progress | constraint | No progress is not a gate | `npx vitest run tests/commands/loop-progress.test.ts -t "gate, verify and archive do not read a stop for no progress"` | passed |  | regression | regression |
| loop-progress | constraint | No progress is judged from recorded runs only | `npx vitest run tests/loop/progress.test.ts -t "only the recorded rounds and the latest run decide"` | passed |  | regression | regression |
| loop-progress | constraint | The budget still holds | `npx vitest run tests/commands/loop-progress.test.ts -t "the budget still stops a loop whose failing checks change"` | passed |  | regression | regression |
| loop-progress | constraint | Earlier records stay readable | `npx vitest run tests/loop/progress.test.ts -t "rounds recorded before failing was recorded never count"`, `npx vitest run tests/commands/loop-progress.test.ts -t "an earlier loop.yaml is read as before\|a ledger line without the count shows it as unknown"` | passed |  | regression | regression |
| loop-progress | constraint | No new step for a person in a loop that moves | `npx vitest run tests/commands/loop-progress.test.ts -t "a loop whose failing checks change asks the owner nothing"` | passed |  | regression | regression |
| loop-progress | constraint | No new runtime dependency | `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml, and nothing else"` | passed |  | regression | regression |
| loop-progress | assumption | A changed spec is movement |  |  |  |  |  |
| loop-progress | assumption | A failed check is any status but passed |  |  |  |  |  |
| loop-progress | assumption | The setting is read when the loop is asked |  |  |  |  |  |
| loop-progress | assumption | The budget wins when both hold |  |  |  |  |  |
| loops | outcome | One command says whether the agent may stop | The loop command answers with an exit code, The answer follows from the state of the change | passed | yes |  |  |
| loops | outcome | A loop ends in one of four ways and each is recorded | The answer follows from the state of the change, Rounds and stops are recorded by the CLI, The loop file is written only by the CLI | passed |  |  |  |
| loops | outcome | The owner sets how many rounds a loop gets | The budget is read from the change and written by new, The owner approves the budget and grants rounds by approving again | passed |  |  |  |
| loops | outcome | An agent that is stuck can hand back to the owner | A block hands the change to the owner until it is answered | passed |  |  |  |
| loops | outcome | status and loop agree | status shows the loop and writes nothing, status and loop read one decision | passed |  |  |  |
| loops | outcome | The ledger shows what the loop cost | The archive line records what the loop cost | passed |  |  |  |
| loops | outcome | The agent is told the contract | instructions loop prints the contract | passed | yes |  |  |
| loops | outcome | Recipes that were run | The README holds recipes that were run and the limits | passed |  |  |  |
| loops | criterion | The loop command answers with an exit code | Continue while the checks have not passed, Stop before the approval, After a reopen both steps are printed, The answer as JSON, Through the built binary | passed | yes |  |  |
| loops | scenario | Continue while the checks have not passed | `npx vitest run tests/commands/loop.test.ts` | passed | yes | new | run 2 |
| loops | scenario | Stop before the approval | `npx vitest run tests/commands/loop.test.ts` | passed | yes | new | run 2 |
| loops | scenario | After a reopen both steps are printed | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | regression |
| loops | scenario | The answer as JSON | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | regression |
| loops | scenario | Through the built binary | `npx vitest run tests/commands/loop.test.ts` | passed | yes | new | run 2 |
| loops | criterion | The answer follows from the state of the change | Each state has its answer, An archived change | passed |  |  |  |
| loops | scenario | Each state has its answer | `npx vitest run tests/loop` | passed |  | regression | regression |
| loops | scenario | An archived change | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | regression |
| loops | criterion | Rounds and stops are recorded by the CLI | Events are numbered and kept in order, A round names the latest verify run, Asking again while waiting for the owner | passed |  |  |  |
| loops | scenario | Events are numbered and kept in order | `npx vitest run tests/loop` | passed |  | regression | regression |
| loops | scenario | A round names the latest verify run | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | regression |
| loops | scenario | Asking again while waiting for the owner | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | regression |
| loops | criterion | A broken loop file is never an answer | A file edited by hand or cut short, Wrong usage of the loop command | passed |  |  |  |
| loops | scenario | A file edited by hand or cut short | `npx vitest run tests/loop` | passed |  | regression | regression |
| loops | scenario | Wrong usage of the loop command | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | regression |
| loops | criterion | The budget is read from the change and written by new | Reading the key, A new change gets a budget | passed |  |  |  |
| loops | scenario | Reading the key | `npx vitest run tests/change/load.test.ts -t "loop max_rounds is read from change.yaml\|a loop max_rounds that is not a positive integer is a usage error"` | passed |  | regression | regression |
| loops | scenario | A new change gets a budget | `npx vitest run tests/commands/new.test.ts -t "new writes the budget from the config or the default\|new --max-rounds sets the budget\|a budget that is not a positive integer creates nothing"` | passed |  | regression | regression |
| loops | criterion | The owner approves the budget and grants rounds by approving again | Rounds count since the owner's latest record, The budget is spent at the limit, A spent budget is the owner's step, The prompt states the budget, Approving again grants rounds, Nothing to approve while the loop runs, A stopped loop is approved only by a person who confirms | passed |  |  |  |
| loops | scenario | Rounds count since the owner's latest record | `npx vitest run tests/loop` | passed |  | regression | regression |
| loops | scenario | The budget is spent at the limit | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | regression |
| loops | scenario | A spent budget is the owner's step | `npx vitest run tests/status.test.ts -t "a spent budget stops work\|a spent budget never stops a passing change\|a standing block is the owner step\|a block does not outrank a closed intent gate"` | passed |  | regression | regression |
| loops | scenario | The prompt states the budget | `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget\|approving again grants rounds\|nothing to approve while the loop runs\|a stopped loop is not approved without a confirmation\|a stopped loop still needs an interactive terminal\|a spent budget on a passing change is not a reason to approve\|approving again answers a block"` | passed |  | regression | regression |
| loops | scenario | Approving again grants rounds | `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget\|approving again grants rounds\|nothing to approve while the loop runs\|a stopped loop is not approved without a confirmation\|a stopped loop still needs an interactive terminal\|a spent budget on a passing change is not a reason to approve\|approving again answers a block"` | passed |  | regression | regression |
| loops | scenario | Nothing to approve while the loop runs | `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget\|approving again grants rounds\|nothing to approve while the loop runs\|a stopped loop is not approved without a confirmation\|a stopped loop still needs an interactive terminal\|a spent budget on a passing change is not a reason to approve\|approving again answers a block"` | passed |  | regression | regression |
| loops | scenario | A stopped loop is approved only by a person who confirms | `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget\|approving again grants rounds\|nothing to approve while the loop runs\|a stopped loop is not approved without a confirmation\|a stopped loop still needs an interactive terminal\|a spent budget on a passing change is not a reason to approve\|approving again answers a block"` | passed |  | regression | regression |
| loops | criterion | The budget is covered by the approval | A change without a budget hashes as before, The budget is part of the approval, An agent that raises the budget, This repository's recorded approvals | passed |  |  |  |
| loops | scenario | A change without a budget hashes as before | `npx vitest run tests/change/hashes.test.ts -t "a change without a budget hashes as before\|the budget is part of the approval"` | passed |  | regression | regression |
| loops | scenario | The budget is part of the approval | `npx vitest run tests/change/hashes.test.ts -t "a change without a budget hashes as before\|the budget is part of the approval"` | passed |  | regression | regression |
| loops | scenario | An agent that raises the budget | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | regression |
| loops | scenario | This repository's recorded approvals | `npx vitest run tests/self.test.ts` | passed |  | regression | regression |
| loops | criterion | A passing change is never stopped for the budget | The checks pass on the last round of the budget, A spent budget on a passing change, Not a reason to approve | passed |  |  |  |
| loops | scenario | The checks pass on the last round of the budget | `npx vitest run tests/commands/loop.test.ts` | passed |  | regression | regression |
| loops | scenario | A spent budget on a passing change | `npx vitest run tests/status.test.ts -t "a spent budget stops work\|a spent budget never stops a passing change\|a standing block is the owner step\|a block does not outrank a closed intent gate"` | passed |  | regression | regression |
| loops | scenario | Not a reason to approve | `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget\|approving again grants rounds\|nothing to approve while the loop runs\|a stopped loop is not approved without a confirmation\|a stopped loop still needs an interactive terminal\|a spent budget on a passing change is not a reason to approve\|approving again answers a block"` | passed |  | regression | regression |
| loops | criterion | A block hands the change to the owner until it is answered | A block is recorded and stops the loop, A lift ends it, An approval ends it, Answering a block by approving, A block answered and then a second block, Refused and wrong uses of block, A block is the owner's step | passed |  |  |  |
| loops | scenario | A block is recorded and stops the loop | `npx vitest run tests/commands/block.test.ts` | passed |  | regression | regression |
| loops | scenario | A lift ends it | `npx vitest run tests/commands/block.test.ts` | passed |  | regression | regression |
| loops | scenario | An approval ends it | `npx vitest run tests/commands/block.test.ts` | passed |  | regression | regression |
| loops | scenario | Answering a block by approving | `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget\|approving again grants rounds\|nothing to approve while the loop runs\|a stopped loop is not approved without a confirmation\|a stopped loop still needs an interactive terminal\|a spent budget on a passing change is not a reason to approve\|approving again answers a block"` | passed |  | regression | regression |
| loops | scenario | A block answered and then a second block | `npx vitest run tests/loop` | passed |  | regression | regression |
| loops | scenario | Refused and wrong uses of block | `npx vitest run tests/commands/block.test.ts` | passed |  | regression | regression |
| loops | scenario | A block is the owner's step | `npx vitest run tests/status.test.ts -t "a spent budget stops work\|a spent budget never stops a passing change\|a standing block is the owner step\|a block does not outrank a closed intent gate"` | passed |  | regression | regression |
| loops | criterion | status shows the loop and writes nothing | The loop line, A blocked change in the list, Status writes nothing | passed |  |  |  |
| loops | scenario | The loop line | `npx vitest run tests/commands/status.test.ts -t "status shows the loop line\|status --json has the loop state\|a change without flow 2 has no loop line\|the list shows a blocked change as the owner step\|status writes nothing while a block stands"` | passed |  | regression | regression |
| loops | scenario | A blocked change in the list | `npx vitest run tests/commands/status.test.ts -t "status shows the loop line\|status --json has the loop state\|a change without flow 2 has no loop line\|the list shows a blocked change as the owner step\|status writes nothing while a block stands"` | passed |  | regression | regression |
| loops | scenario | Status writes nothing | `npx vitest run tests/commands/status.test.ts -t "status shows the loop line\|status --json has the loop state\|a change without flow 2 has no loop line\|the list shows a blocked change as the owner step\|status writes nothing while a block stands"` | passed |  | regression | regression |
| loops | criterion | status and loop read one decision | Generated sequences with loop steps | passed |  |  |  |
| loops | scenario | Generated sequences with loop steps | `npx vitest run tests/invariants/loop-sequences.test.ts` | passed |  | regression | regression |
| loops | criterion | The archive line records what the loop cost | A change that looped, A change that never asked the loop, The rounds column | passed |  |  |  |
| loops | scenario | A change that looped | `npx vitest run tests/archive/verified.test.ts -t "the archive line records what the loop cost\|a change that never asked the loop has zero rounds and blocks"` | passed |  | regression | regression |
| loops | scenario | A change that never asked the loop | `npx vitest run tests/archive/verified.test.ts -t "the archive line records what the loop cost\|a change that never asked the loop has zero rounds and blocks"` | passed |  | regression | regression |
| loops | scenario | The rounds column | `npx vitest run tests/commands/ledger.test.ts -t "ledger shows a rounds column\|ledger --json rows carry rounds"` | passed |  | regression | regression |
| loops | criterion | Lines without the loop keys read as unknown | An earlier archive line, Shown as unknown | passed |  |  |  |
| loops | scenario | An earlier archive line | `npx vitest run tests/ledger.test.ts -t "an archive line without the loop keys still reads\|a line with the loop keys and a line without round-trip"` | passed |  | regression | regression |
| loops | scenario | Shown as unknown | `npx vitest run tests/commands/ledger.test.ts -t "ledger shows a rounds column\|ledger --json rows carry rounds"` | passed |  | regression | regression |
| loops | criterion | Blocks and the budget change no gate | A blocked change with a spent budget | passed |  |  |  |
| loops | scenario | A blocked change with a spent budget | `npx vitest run tests/loop` | passed |  | regression | regression |
| loops | criterion | instructions loop prints the contract | The loop instructions, The spec instructions | passed | yes |  |  |
| loops | scenario | The loop instructions | `npx vitest run tests/commands/instructions.test.ts -t "instructions loop prints the contract\|instructions spec says not to weaken a check"` | passed | yes | new | run 2 |
| loops | scenario | The spec instructions | `npx vitest run tests/commands/instructions.test.ts -t "instructions loop prints the contract\|instructions spec says not to weaken a check"` | passed |  | regression | regression |
| loops | criterion | The loop file is written only by the CLI | The hook, The guard | passed |  |  |  |
| loops | scenario | The hook | `npx vitest run tests/claude-hook.test.ts -t "loop.yaml is not edited by hand\|the loop and block commands are allowed"` | passed |  | regression | regression |
| loops | scenario | The guard | `npx vitest run tests/ci-guard.test.ts -t "removing or altering a loop event is a finding\|appending loop events is not a finding\|an archived loop.yaml is not a finding"` | passed |  | regression | regression |
| loops | criterion | The README holds recipes that were run and the limits | The section and its limits, The walkthrough loops | passed |  |  |  |
| loops | scenario | The section and its limits | `npx vitest run tests/loop` | passed |  | regression | regression |
| loops | scenario | The walkthrough loops | `npx vitest run tests/walkthrough.test.ts` | passed |  | regression | regression |
| loops | criterion | The narrowed checks of this spec name tests that exist | A check that names a test | passed |  |  |  |
| loops | scenario | A check that names a test | `npx vitest run tests/loop` | passed |  | regression | regression |
| loops | constraint | No harness code in the product | `npx vitest run tests/loop` | passed |  | regression | regression |
| loops | constraint | Existing approvals hold | The budget is covered by the approval | passed |  |  |  |
| loops | constraint | A passing loop asks the owner nothing new | A passing change is never stopped for the budget | passed |  |  |  |
| loops | constraint | An agent cannot give itself rounds | The budget is covered by the approval | passed |  |  |  |
| loops | constraint | A loop never ends only by passing | The owner approves the budget and grants rounds by approving again, A block hands the change to the owner until it is answered | passed |  |  |  |
| loops | constraint | Blocks and budgets are not gates | Blocks and the budget change no gate | passed |  |  |  |
| loops | constraint | Earlier ledger lines stay readable | Lines without the loop keys read as unknown | passed |  |  |  |
| loops | constraint | The project's conventions | A broken loop file is never an answer, The narrowed checks of this spec name tests that exist | passed |  |  |  |
| loops | assumption | Which checks run a whole file and which name tests |  |  |  |  |  |
| loops | assumption | Recipes are checked by what the README says, not by running a harness |  |  |  |  |  |
| loops | assumption | What counts as harness code |  |  |  |  |  |
| loops | assumption | A round at the same instant as an approval |  |  |  |  |  |
| loops | assumption | A block does not outrank a closed intent gate |  |  |  |  |  |
| loops | assumption | A review decision also answers a block |  |  |  |  |  |
| loops | assumption | Who may lift a block |  |  |  |  |  |
| loops | assumption | The loop of a change that is refused elsewhere |  |  |  |  |  |
| loops | assumption | spec_versions counts the archive's own run |  |  |  |  |  |
| loops | assumption | The reference model gets its own sequence test |  |  |  |  |  |
| naming | outcome | The practice has one name, written one way | Current text writes the practice one way, IDD is kept to the README, docs and one label | passed | yes |  |  |
| naming | outcome | The workflow is named after the method | The CLI says intent-driven, The old workflow name is gone from current text | passed |  |  |  |
| naming | outcome | The README says what the earlier name was | The README gives the earlier name once | passed |  |  |  |
| naming | outcome | The README says which IDD it means | The README says which IDD it means | passed | yes |  |  |
| naming | outcome | Canonical text uses the new name where a delta can reach it | Canonical text is reworded through deltas | passed |  |  |  |
| naming | outcome | A check keeps the old name from coming back | IDD is kept to the README, docs and one label, The old workflow name is gone from current text | passed |  |  |  |
| naming | outcome | The README maps the framework's terms to Intent Verification Kit's | The README maps the framework's terms | passed | yes |  |  |
| naming | criterion | Current text writes the practice one way | Every spelling in current text | passed |  |  |  |
| naming | scenario | Every spelling in current text | `npx vitest run tests/naming.test.ts -t "the practice is written one way"` | passed |  | regression | regression |
| naming | criterion | IDD is kept to the README, docs and one label | Current text passes, Where IDD is and is not allowed | passed |  |  |  |
| naming | scenario | Current text passes | `npx vitest run tests/naming.test.ts -t "current text uses neither the old workflow name nor IDD"` | passed |  | regression | regression |
| naming | scenario | Where IDD is and is not allowed | `npx vitest run tests/naming.test.ts -t "naming check: IDD only in the README, docs and the label"` | passed |  | regression | regression |
| naming | criterion | The CLI says intent-driven | The refusals of commands for flow 2, The help | passed |  |  |  |
| naming | scenario | The refusals of commands for flow 2 | `npx vitest run tests/commands/accept.test.ts tests/commands/verify.test.ts -t "an old-flow change: refused, pointing at fidelity --review\|an old-flow change is refused"`, `npx vitest run tests/commands/review.test.ts -t "the old word on an earlier-workflow change still points at fidelity --review"`, `npx vitest run tests/commands/loop.test.ts tests/commands/block.test.ts -t "exit 2: an unknown change, a change without flow 2 and a broken loop.yaml\|wrong usage is exit 2 and records nothing"`, `npx vitest run tests/verify/list.test.ts -t "verify --list: a change without checks, a change without flow 2, and wrong usage"`, `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change without flow 2 is skipped with its approve command"` | passed |  | regression | regression |
| naming | scenario | The help | `npx vitest run tests/help.test.ts` | passed |  | regression | regression |
| naming | criterion | The old workflow name is gone from current text | Current text passes, The shipped schemas use the new name, Any capitalisation outside the README fails, A second README line fails, Identifiers are not findings, History and canonical text are outside it | passed |  |  |  |
| naming | scenario | Current text passes | `npx vitest run tests/naming.test.ts -t "current text uses neither the old workflow name nor IDD"` | passed |  | regression | regression |
| naming | scenario | The shipped schemas use the new name | `npx vitest run tests/naming.test.ts -t "current text uses neither the old workflow name nor IDD\|naming check: canonical text and history are not read"`, `npx vitest run tests/public-interfaces.test.ts` | passed |  | regression | regression |
| naming | scenario | Any capitalisation outside the README fails | `npx vitest run tests/naming.test.ts -t "naming check: the old name outside the README fails in any capitalisation"` | passed |  | regression | regression |
| naming | scenario | A second README line fails | `npx vitest run tests/naming.test.ts -t "naming check: a second README line with the old name fails"` | passed |  | regression | regression |
| naming | scenario | Identifiers are not findings | `npx vitest run tests/naming.test.ts -t "naming check: identifiers keep the old name"` | passed |  | regression | regression |
| naming | scenario | History and canonical text are outside it | `npx vitest run tests/naming.test.ts -t "naming check: canonical text and history are not read"` | passed |  | regression | regression |
| naming | criterion | The README gives the earlier name once | The README's one line, Headings and links | passed |  |  |  |
| naming | scenario | The README's one line | `npx vitest run tests/naming.test.ts -t "the README gives the earlier name once"` | passed |  | regression | regression |
| naming | scenario | Headings and links | `npx vitest run tests/naming.test.ts -t "the documentation names the intent-driven workflow"`, `npx vitest run tests/docs.test.ts` | passed |  | regression | regression |
| naming | criterion | The README maps the framework's terms | Every row | passed | yes |  |  |
| naming | scenario | Every row | `npx vitest run tests/naming.test.ts -t "the README maps the framework's terms"` | passed |  | regression | regression |
| naming | criterion | The README says which IDD it means | The unrelated IDDs | passed | yes |  |  |
| naming | scenario | The unrelated IDDs | `npx vitest run tests/naming.test.ts -t "the README says which IDD it means"` | passed | yes | new | run 2 |
| naming | criterion | Terms for what is not built stay in the table | Current text outside the table | passed |  |  |  |
| naming | scenario | Current text outside the table | `npx vitest run tests/naming.test.ts -t "framework terms for what OpenIntend does not build appear only in the terminology section"` | passed |  | regression | regression |
| naming | criterion | Canonical text is reworded through deltas | The merged specs are valid and their selections match | passed |  |  |  |
| naming | scenario | The merged specs are valid and their selections match | `npx vitest run tests/self.test.ts -t "own repository validates"`, `npx vitest run tests/decision-words-specs.test.ts` | passed |  | regression | regression |
| naming | constraint | History stays as it was written | `npx vitest run tests/docs.test.ts -t "ledger and canonical files pass ledger --check"`, `npx vitest run tests/docs.test.ts -t "history is unchanged"` | passed |  | regression | regression |
| naming | constraint | Identifiers keep their exact text | `npx vitest run tests/naming.test.ts -t "the identifiers keep their exact text"` | passed |  | regression | regression |
| naming | constraint | Every approval still holds | `npx vitest run tests/change/hashes.test.ts tests/change/gates.test.ts tests/change/approvals.test.ts` | passed |  | regression | regression |
| naming | constraint | Every renamed check still selects a test | Canonical text is reworded through deltas | passed |  |  |  |
| naming | constraint | No term claims what the tool does not do | The README maps the framework's terms, Terms for what is not built stay in the table | passed | yes |  |  |
| naming | constraint | Behaviour does not change | The CLI says intent-driven | passed |  |  |  |
| naming | assumption | The README and the docs pages share the README's place |  |  |  |  |  |
| naming | assumption | The verdict rates page keeps the framework but not its dials |  |  | yes |  |  |
| naming | assumption | Intent Shaping has no row |  |  |  |  |  |
| naming | assumption | The shipped schemas are current text |  |  |  |  |  |
| process-hooks | outcome | The package checks the process itself | The tool-call hook refuses what the script refused, The guard reports what the script reported, The scripts are thin wrappers, The Stop hook answers with the loop, The Claude Code adapter ships outside src/ | passed |  |  |  |
| process-hooks | outcome | One command installs the hooks | Install writes the hooks and keeps what was there, The pre-push hook is opt-in | passed |  |  |  |
| process-hooks | outcome | Missing or stale hooks are reported | Status names each hook's state, Validate warns about hooks once they are installed | passed | yes |  |  |
| process-hooks | outcome | An agent cannot weaken the hooks unnoticed | Weakening a hook is refused by the hook, Weakening a hook is a guard finding | passed |  |  |  |
| process-hooks | outcome | The owner has a way through | The owner applies an edit at a terminal | passed |  |  |  |
| process-hooks | outcome | Harnesses are named honestly | The rules are harness-neutral, The Claude Code adapter ships outside src/, The README documents the hooks | passed |  |  |  |
| process-hooks | outcome | The README documents it | The README documents the hooks | passed |  |  |  |
| process-hooks | outcome | The override's pull request holds the edit | The override's pull request carries the owner's edit | passed |  |  |  |
| process-hooks | criterion | The tool-call hook refuses what the script refused | Owner commands and protected files, Through the built binary | passed |  |  |  |
| process-hooks | scenario | Owner commands and protected files | `npx vitest run tests/claude-hook.test.ts` | passed |  | regression | regression |
| process-hooks | scenario | Through the built binary | `npx vitest run tests/commands/hook.test.ts -t "pre-tool-use"` | passed |  | regression | regression |
| process-hooks | criterion | The guard reports what the script reported | Findings A to D, Through the built binary in a git repository | passed |  |  |  |
| process-hooks | scenario | Findings A to D | `npx vitest run tests/ci-guard.test.ts` | passed |  | regression | regression |
| process-hooks | scenario | Through the built binary in a git repository | `npx vitest run tests/commands/guard.test.ts` | passed |  | regression | regression |
| process-hooks | criterion | The scripts are thin wrappers | The wrappers run the CLI, Not built yet | passed |  |  |  |
| process-hooks | scenario | The wrappers run the CLI | `npx vitest run tests/scripts.test.ts -t "wrapper"` | passed |  | regression | regression |
| process-hooks | scenario | Not built yet | `npx vitest run tests/scripts.test.ts -t "not built"` | passed |  | regression | regression |
| process-hooks | criterion | The Stop hook answers with the loop | Continue and stop | passed | yes |  |  |
| process-hooks | scenario | Continue and stop | `npx vitest run tests/commands/hook.test.ts -t "stop"` | passed | yes | new | run 2 |
| process-hooks | criterion | Install writes the hooks and keeps what was there | Into existing settings, Run twice, Settings that do not parse, Dry run | passed | yes |  |  |
| process-hooks | scenario | Into existing settings | `npx vitest run tests/commands/hooks.test.ts -t "install"` | passed | yes | new | run 2 |
| process-hooks | scenario | Run twice | `npx vitest run tests/commands/hooks.test.ts -t "twice"` | passed |  | regression | regression |
| process-hooks | scenario | Settings that do not parse | `npx vitest run tests/commands/hooks.test.ts -t "parse"` | passed |  | regression | regression |
| process-hooks | scenario | Dry run | `npx vitest run tests/commands/hooks.test.ts -t "dry run"` | passed |  | regression | regression |
| process-hooks | criterion | The pre-push hook is opt-in | Asked for and not | passed |  |  |  |
| process-hooks | scenario | Asked for and not | `npx vitest run tests/commands/hooks.test.ts -t "pre-push"` | passed |  | regression | regression |
| process-hooks | criterion | Status names each hook's state | All current, Missing, stale and disabled | passed | yes |  |  |
| process-hooks | scenario | All current | `npx vitest run tests/commands/hooks.test.ts -t "status"` | passed |  | regression | regression |
| process-hooks | scenario | Missing, stale and disabled | `npx vitest run tests/hooks/installed.test.ts -t "state"` | passed |  | regression | regression |
| process-hooks | criterion | Validate warns about hooks once they are installed | A stale entry | passed |  |  |  |
| process-hooks | scenario | A stale entry | `npx vitest run tests/commands/validate.test.ts -t "hook"` | passed |  | regression | regression |
| process-hooks | criterion | Weakening a hook is refused by the hook | Edits of the settings, Shell commands | passed |  |  |  |
| process-hooks | scenario | Edits of the settings | `npx vitest run tests/hooks/claude-code.test.ts -t "settings"` | passed |  | regression | regression |
| process-hooks | scenario | Shell commands | `npx vitest run tests/hooks/claude-code.test.ts -t "shell"` | passed |  | regression | regression |
| process-hooks | criterion | Weakening a hook is a guard finding | Removed, altered and added | passed |  |  |  |
| process-hooks | scenario | Removed, altered and added | `npx vitest run tests/ci-guard.test.ts -t "hook"` | passed |  | regression | regression |
| process-hooks | criterion | The owner applies an edit at a terminal | No terminal, Confirmed and declined, Not an approved file, or an approval smuggled in, An agent cannot run it | passed |  |  |  |
| process-hooks | scenario | No terminal | `npx vitest run tests/commands/override.test.ts -t "terminal"` | passed |  | regression | regression |
| process-hooks | scenario | Confirmed and declined | `npx vitest run tests/commands/override.test.ts -t "confirm"` | passed |  | regression | regression |
| process-hooks | scenario | Not an approved file, or an approval smuggled in | `npx vitest run tests/commands/override.test.ts -t "refuse"` | passed |  | regression | regression |
| process-hooks | scenario | An agent cannot run it | `npx vitest run tests/hooks/claude-code.test.ts -t "override"` | passed |  | regression | regression |
| process-hooks | criterion | The rules are harness-neutral | Called without a harness, No harness code under src/ | passed |  |  |  |
| process-hooks | scenario | Called without a harness | `npx vitest run tests/hooks/rules.test.ts` | passed |  | regression | regression |
| process-hooks | scenario | No harness code under src/ | `npx vitest run tests/loop/no-harness.test.ts` | passed |  | regression | regression |
| process-hooks | criterion | The Claude Code adapter ships outside src/ | Packed and found | passed |  |  |  |
| process-hooks | scenario | Packed and found | `npx vitest run tests/hooks/harness.test.ts` | passed |  | regression | regression |
| process-hooks | criterion | The README documents the hooks | The sections exist | passed |  |  |  |
| process-hooks | scenario | The sections exist | `npx vitest run tests/readme.test.ts -t "hooks"` | passed |  | regression | regression |
| process-hooks | criterion | The override's pull request carries the owner's edit | A fact of change.yaml, A change.yaml edit that changes no fact, An intent file, The default branch moved on | passed |  |  |  |
| process-hooks | scenario | A fact of change.yaml | `npx vitest run tests/commands/publish.test.ts -t "override: a change.yaml edit is published"` | passed |  | regression | regression |
| process-hooks | scenario | A change.yaml edit that changes no fact | `npx vitest run tests/commands/publish.test.ts -t "override: a change.yaml edit of no fact is published"` | passed |  | regression | regression |
| process-hooks | scenario | An intent file | `npx vitest run tests/commands/publish.test.ts -t "override: an intent edit is published"` | passed |  | regression | regression |
| process-hooks | scenario | The default branch moved on | `npx vitest run tests/commands/publish.test.ts -t "override: a file changed on the default branch"` | passed |  | regression | regression |
| process-hooks | criterion | An owner step never opens an empty pull request | The record is already on the default branch | passed |  |  |  |
| process-hooks | scenario | The record is already on the default branch | `npx vitest run tests/commands/publish.test.ts -t "publish: a commit with no changes opens no pull request"` | passed |  | regression | regression |
| process-hooks | constraint | No new runtime dependency | `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed |  | regression | regression |
| process-hooks | constraint | Same rules, one source | The tool-call hook refuses what the script refused, The guard reports what the script reported | passed |  |  |  |
| process-hooks | constraint | Never an agent-settable bypass | The owner applies an edit at a terminal | passed |  |  |  |
| process-hooks | constraint | Existing settings are kept | Install writes the hooks and keeps what was there, The pre-push hook is opt-in | passed | yes |  |  |
| process-hooks | constraint | The CLI behaves as before | Validate warns about hooks once they are installed | passed |  |  |  |
| process-hooks | constraint | No owner step opens an empty pull request | An owner step never opens an empty pull request | passed |  |  |  |
| process-hooks | assumption | Deviation: the Claude Code hook logic is not under src/ |  |  |  |  |  |
| process-hooks | assumption | validate warns only once hooks are installed |  |  |  |  |  |
| process-hooks | assumption | The override performs the edit |  |  |  |  |  |
| process-hooks | assumption | The guard's owner-step switch stays an environment variable |  |  |  |  |  |
| process-hooks | assumption | The approvals of an overridden change.yaml are those of the default branch |  |  |  |  |  |
| product-name | outcome | Current text names the product Intent Verification Kit | Current text uses the new name | passed | yes |  |  |
| product-name | outcome | The README says what the product was called | The README gives the earlier name once | passed | yes |  |  |
| product-name | outcome | The command is ivk, and openintend still works | One program under two names, The package has the new name and both commands | passed | yes |  |  |
| product-name | outcome | The package is named ivk | The package has the new name and both commands | passed | yes |  |  |
| product-name | outcome | Environment variables have the new prefix, and the old names still work | The environment variables have the new prefix | passed | yes |  |  |
| product-name | outcome | Hooks and blocks written by OpenIntend are still the tool's own | What an earlier version wrote is recognised and updated | passed | yes |  |  |
| product-name | outcome | A check keeps the old name out of current text | Current text uses the new name | passed | yes |  |  |
| product-name | criterion | Current text uses the new name | Current text passes, The old name comes back, What is not the old name, What the check leaves out | passed | yes |  |  |
| product-name | scenario | Current text passes | `npx vitest run tests/product-name.test.ts -t "names the product and the command by the new names"` | passed | yes | new | run 2 |
| product-name | scenario | The old name comes back | `npx vitest run tests/product-name.test.ts -t "the old name is found with its file and line, also across a line break"` | passed | yes | baseline | baseline |
| product-name | scenario | What is not the old name | `npx vitest run tests/product-name.test.ts -t "identifiers, the alias and the old variables beside the new ones are not the old name"` | passed | yes | baseline | baseline |
| product-name | scenario | What the check leaves out | `npx vitest run tests/product-name.test.ts -t "canonical text, history and tests are not read"` | passed | yes | baseline | baseline |
| product-name | criterion | The README gives the earlier name once | A reader who knows the old name | passed | yes |  |  |
| product-name | scenario | A reader who knows the old name | `npx vitest run tests/product-name.test.ts -t "the README says once what the product was called"` | passed | yes | new | run 2 |
| product-name | criterion | One program under two names | The same answer under both names, Messages name ivk, The alias through the tests of the commands | passed | yes |  |  |
| product-name | scenario | The same answer under both names | `npx vitest run tests/product-name.test.ts -t "ivk and openintend give the same output and exit code"` | passed | yes | new | run 2 |
| product-name | scenario | Messages name ivk | `npx vitest run tests/product-name.test.ts -t "help and messages name commands as ivk, whichever name started it"` | passed | yes | new | run 2 |
| product-name | scenario | The alias through the tests of the commands | `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/block.test.ts tests/commands/fidelity.test.ts tests/commands/gate.test.ts tests/commands/hooks.test.ts tests/commands/init.test.ts tests/commands/instructions.test.ts tests/commands/loop.test.ts tests/commands/status.test.ts tests/commands/validate.test.ts` | passed | yes | new | run 2 |
| product-name | criterion | The package has the new name and both commands | The package file and the install instructions | passed | yes |  |  |
| product-name | scenario | The package file and the install instructions | `npx vitest run tests/product-name.test.ts -t "the package is named ivk, provides both commands and points to the repository"` | passed | yes | new | run 2 |
| product-name | criterion | The environment variables have the new prefix | The Stop hook, The folder of test reports, The starting checkout of a replay, CI sets the new name | passed | yes |  |  |
| product-name | scenario | The Stop hook | `npx vitest run tests/product-name.test.ts -t "IVK_CHANGE names the change of the Stop hook, OPENINTEND_CHANGE still does, and the new one wins"` | passed | yes | new | run 2 |
| product-name | scenario | The folder of test reports | `npx vitest run tests/product-name.test.ts -t "IVK_TEST_RESULTS names the report folder, OPENINTEND_TEST_RESULTS still does, and the new one wins"` | passed | yes | new | run 2 |
| product-name | scenario | The starting checkout of a replay | `npx vitest run tests/verify/replay.test.ts -t "the setup command gets the starting checkout under its new and its old name"` | passed | yes | new | run 2 |
| product-name | scenario | CI sets the new name | `npx vitest run tests/ci.test.ts -t "each test runs once in CI"` | passed | yes | new | run 2 |
| product-name | criterion | What an earlier version wrote is recognised and updated | The guard workflow and the pre-push hook, The instructions block, The skill file | passed | yes |  |  |
| product-name | scenario | The guard workflow and the pre-push hook | `npx vitest run tests/product-name.test.ts -t "the guard workflow and the pre-push hook are out of date, and one install updates them in place"` | passed | yes | new | run 2 |
| product-name | scenario | The instructions block | `npx vitest run tests/product-name.test.ts -t "init replaces the instructions block in place, once"` | passed | yes | new | run 2 |
| product-name | scenario | The skill file | `npx vitest run tests/product-name.test.ts -t "the skill file is out of date, not foreign, and skills install updates it"` | passed | yes | new | run 2 |
| product-name | criterion | The rules hold under every name | Every owner-only command under every name, The routes the hook covers | passed | yes |  |  |
| product-name | scenario | Every owner-only command under every name | `npx vitest run tests/product-name.test.ts -t "an owner-only command is refused"` | passed | yes | new | run 2 |
| product-name | scenario | The routes the hook covers | `npx vitest run tests/claude-hook.test.ts` | passed | yes | new | run 2 |
| product-name | constraint | Every process rule holds under every name | The rules hold under every name | passed | yes |  |  |
| product-name | constraint | The project folder and the other identifiers keep their exact text | `npx vitest run tests/product-name.test.ts -t "the folder, the markers and the other identifiers keep their exact text"` | passed | yes | baseline | baseline |
| product-name | constraint | Every approval still holds | `npx vitest run tests/change/hashes.test.ts` | passed | yes | baseline | baseline |
| product-name | constraint | History stays as it was written | `npx vitest run tests/product-name.test.ts -t "dated documents and the links to earlier CI runs are as they were"`, `npx vitest run tests/docs.test.ts -t "history is unchanged"` | passed | yes | baseline | baseline |
| product-name | constraint | Behaviour does not change | One program under two names | passed | yes |  |  |
| product-name | constraint | Every renamed check still selects a test | `npx vitest run tests/decision-words-specs.test.ts -t "every title selection"` | passed | yes | baseline | baseline |
| product-name | assumption | The eval log is history |  |  | yes |  |  |
| product-name | assumption | This repository's guard workflow keeps the old path of the CLI |  |  | yes |  |  |
| product-name | assumption | Old names in code are allowed beside the new one |  |  | yes |  |  |
| project-init | outcome | One command creates a project | init creates the project files | passed |  |  |  |
| project-init | outcome | Agents are told the rules | init writes the instructions block | passed |  |  |  |
| project-init | outcome | Running it again is safe | init is safe to run again | passed |  |  |  |
| project-init | outcome | It shows what it will do | init shows what it will do | passed |  |  |  |
| project-init | outcome | It names the next steps | init names the next steps | passed |  |  |  |
| project-init | outcome | The README documents it | The README documents init | passed |  |  |  |
| project-init | criterion | init creates the project files | A new project validates and takes a change, The risk option sets the default risk, Inside another project | passed |  |  |  |
| project-init | scenario | A new project validates and takes a change | `npx vitest run tests/commands/init.test.ts -t "a new project validates and takes a change"` | passed |  | regression | regression |
| project-init | scenario | The risk option sets the default risk | `npx vitest run tests/commands/init.test.ts -t "the risk option sets the default risk"` | passed |  | regression | regression |
| project-init | scenario | Inside another project | `npx vitest run tests/commands/init.test.ts -t "inside another project"` | passed |  | regression | regression |
| project-init | criterion | init writes the instructions block | The block states the rules and commands, The block names nobody, A CLAUDE.md that does not point to AGENTS.md, Instruction-file notes come from the shipped adapters | passed |  |  |  |
| project-init | scenario | The block states the rules and commands | `npx vitest run tests/commands/init.test.ts -t "the block states the rules and commands"` | passed |  | regression | regression |
| project-init | scenario | The block names nobody | `npx vitest run tests/commands/init.test.ts -t "the block names nobody"` | passed |  | regression | regression |
| project-init | scenario | A CLAUDE.md that does not point to AGENTS.md | `npx vitest run tests/commands/init.test.ts -t "a CLAUDE.md that does not point to AGENTS.md"` | passed |  | regression | regression |
| project-init | scenario | Instruction-file notes come from the shipped adapters | `npx vitest run tests/commands/init.test.ts -t "instruction-file notes come from the shipped adapters"`, `npx vitest run tests/loop/no-harness.test.ts` | passed |  | regression | regression |
| project-init | criterion | init is safe to run again | A second run does nothing, An existing project keeps its files, An outdated block is replaced and the rest is kept, An AGENTS.md without a block | passed |  |  |  |
| project-init | scenario | A second run does nothing | `npx vitest run tests/commands/init.test.ts -t "a second run does nothing"` | passed | yes | baseline | baseline |
| project-init | scenario | An existing project keeps its files | `npx vitest run tests/commands/init.test.ts -t "an existing project keeps its files"` | passed | yes | baseline | baseline |
| project-init | scenario | An outdated block is replaced and the rest is kept | `npx vitest run tests/commands/init.test.ts -t "an outdated block is replaced and the rest is kept"` | passed | yes | new | run 2 |
| project-init | scenario | An AGENTS.md without a block | `npx vitest run tests/commands/init.test.ts -t "an AGENTS.md without a block"` | passed | yes | new | run 2 |
| project-init | criterion | init shows what it will do | A dry run writes nothing, JSON lists the same files | passed |  |  |  |
| project-init | scenario | A dry run writes nothing | `npx vitest run tests/commands/init.test.ts -t "a dry run writes nothing"` | passed |  | regression | regression |
| project-init | scenario | JSON lists the same files | `npx vitest run tests/commands/init.test.ts -t "json lists the same files"` | passed |  | regression | regression |
| project-init | criterion | init names the next steps | Next steps after writing, The hook installer is named when the CLI has one, The line-ending line | passed |  |  |  |
| project-init | scenario | Next steps after writing | `npx vitest run tests/commands/init.test.ts -t "next steps after writing"` | passed |  | regression | regression |
| project-init | scenario | The hook installer is named when the CLI has one | `npx vitest run tests/commands/init.test.ts -t "the hook installer is named when the CLI has one"` | passed |  | regression | regression |
| project-init | scenario | The line-ending line | `npx vitest run tests/commands/init.test.ts -t "the line-ending line"` | passed |  | regression | regression |
| project-init | criterion | The README documents init | README sections | passed |  |  |  |
| project-init | scenario | README sections | `npx vitest run tests/commands/init.test.ts -t "readme documents init"` | passed |  | regression | regression |
| project-init | criterion | The block and the tool agree | The block names only commands the CLI has, The block carries the instructions text, The hook agrees with the block, The hook refuses the paths the block forbids | passed |  |  |  |
| project-init | scenario | The block names only commands the CLI has | `npx vitest run tests/commands/init.test.ts -t "the block names only commands the CLI has"` | passed |  | regression | regression |
| project-init | scenario | The block carries the instructions text | `npx vitest run tests/commands/init.test.ts -t "the block carries the instructions text"` | passed |  | regression | regression |
| project-init | scenario | The hook agrees with the block | `npx vitest run tests/commands/init.test.ts -t "the hook agrees with the block"` | passed |  | regression | regression |
| project-init | scenario | The hook refuses the paths the block forbids | `npx vitest run tests/commands/init.test.ts -t "the hook refuses an edit to every path the block says is never edited"` | passed |  | regression | regression |
| project-init | criterion | Damaged input is left alone | Damaged markers, An unreadable AGENTS.md | passed |  |  |  |
| project-init | scenario | Damaged markers | `npx vitest run tests/commands/init.test.ts -t "damaged markers"` | passed |  | regression | regression |
| project-init | scenario | An unreadable AGENTS.md | `npx vitest run tests/commands/init.test.ts -t "an unreadable AGENTS.md"` | passed |  | regression | regression |
| project-init | constraint | No new runtime dependency | `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml"` | passed |  | regression | regression |
| project-init | constraint | Nothing existing is lost | init is safe to run again, Damaged input is left alone | passed |  |  |  |
| project-init | constraint | The block and the tool agree | The block and the tool agree | passed |  |  |  |
| project-init | constraint | Existing commands behave as before | `npx vitest run tests/commands/init.test.ts -t "existing commands are unchanged"`, `npx vitest run tests/commands/instructions.test.ts` | passed |  | regression | regression |
| project-init | assumption | Empty folders are enough |  |  |  |  |  |
| project-init | assumption | What counts as the line-ending line |  |  |  |  |  |
| project-init | assumption | The pointer line for CLAUDE.md |  |  |  |  |  |
| project-init | assumption | Refusal inside another project is exit 1 |  |  |  |  |  |
| project-init | assumption | A run writes all or nothing |  |  |  |  |  |
| project-init | assumption | Harness text ships outside src/ |  |  |  |  |  |
| record-hardening | outcome | A verify record that is not whole is refused | A run that disagrees with itself is refused, A run with a missing or mistyped field is refused | passed |  |  |  |
| record-hardening | outcome | An interrupted write leaves the old record | Records are written atomically | passed |  |  |  |
| record-hardening | outcome | The checks of a change can be listed without running them | verify --list prints the check list | passed |  |  |  |
| record-hardening | outcome | Help text describes the commands as they are | Help names the steps the code knows | passed |  |  |  |
| record-hardening | criterion | A run that disagrees with itself is refused | ok is true while a check failed, Every command that reads the record exits 2 | passed |  |  |  |
| record-hardening | scenario | ok is true while a check failed | `npx vitest run tests/verify/record.test.ts -t "a run whose ok disagrees with its counts is refused"` | passed |  | regression | regression |
| record-hardening | scenario | Every command that reads the record exits 2 | `npx vitest run tests/verify/strict-commands.test.ts` | passed |  | regression | regression |
| record-hardening | criterion | A run with a missing or mistyped field is refused | A field is missing or has the wrong type, Results that disagree with the counts, published names no run | passed |  |  |  |
| record-hardening | scenario | A field is missing or has the wrong type | `npx vitest run tests/verify/record.test.ts -t "a run with a missing or mistyped field is refused"` | passed |  | regression | regression |
| record-hardening | scenario | Results that disagree with the counts | `npx vitest run tests/verify/record.test.ts -t "results must be whole and agree with the counts"` | passed |  | regression | regression |
| record-hardening | scenario | published names no run | `npx vitest run tests/verify/record.test.ts -t "published must name a recorded run"` | passed |  | regression | regression |
| record-hardening | criterion | Records are written atomically | A write that fails half way, A process killed while writing, Every record writer writes atomically | passed |  |  |  |
| record-hardening | scenario | A write that fails half way | `npx vitest run tests/atomic.test.ts -t "a write that fails half way leaves every record as it was"` | passed |  | regression | regression |
| record-hardening | scenario | A process killed while writing | `npx vitest run tests/atomic.test.ts -t "a process killed while writing leaves either the old record or the new one"` | passed |  | regression | regression |
| record-hardening | scenario | Every record writer writes atomically | `npx vitest run tests/atomic.test.ts -t "every record writer in src writes through writeAtomic\|writeAtomic replaces the whole file"` | passed |  | regression | regression |
| record-hardening | criterion | verify --list prints the check list | A check shared by two items, JSON, Nothing changes, No checks, the earlier workflow, wrong usage | passed |  |  |  |
| record-hardening | scenario | A check shared by two items | `npx vitest run tests/verify/list.test.ts -t "verify --list prints each distinct check"` | passed |  | regression | regression |
| record-hardening | scenario | JSON | `npx vitest run tests/verify/list.test.ts -t "verify --list --json gives the check list as JSON"` | passed |  | regression | regression |
| record-hardening | scenario | Nothing changes | `npx vitest run tests/verify/list.test.ts -t "verify --list writes no file, records no run and leaves the loop untouched"` | passed |  | regression | regression |
| record-hardening | scenario | No checks, the earlier workflow, wrong usage | `npx vitest run tests/verify/list.test.ts -t "a change without checks, a change without flow 2, and wrong usage"` | passed |  | regression | regression |
| record-hardening | criterion | Help names the steps the code knows | gate and approve, archive and the package | passed |  |  |  |
| record-hardening | scenario | gate and approve | `npx vitest run tests/help.test.ts -t "gate help names the steps\|approve help"` | passed |  | regression | regression |
| record-hardening | scenario | archive and the package | `npx vitest run tests/help.test.ts -t "archive help names what opens it\|the package description"` | passed |  | regression | regression |
| record-hardening | constraint | Valid records stay valid | `npx vitest run tests/verify/record.test.ts -t "strict reading accepts every verify.yaml OpenIntend wrote"`, `npx vitest run tests/loop`, `npx vitest run tests/archive/reuse.test.ts -t "a run recorded without a checked state is read as before and never reused"`, `npx vitest run tests/verify/evidence.test.ts -t "a run recorded before check results existed"` | passed | yes | regression | regression |
| record-hardening | constraint | Decisions and exit codes are unchanged | `npx vitest run tests/commands/gate.test.ts tests/commands/status.test.ts tests/commands/loop.test.ts tests/commands/block.test.ts`, `npx vitest run tests/archive/verified.test.ts tests/ledger.test.ts` | passed |  | regression | regression |
| record-hardening | constraint | Listing has no effect | verify --list prints the check list | passed |  |  |  |
| record-hardening | constraint | No new runtime dependency | `npx vitest run tests/atomic.test.ts -t "atomic writes use only Node"` | passed |  | regression | regression |
| record-hardening | assumption | What agreeing with itself means |  |  |  |  |  |
| record-hardening | assumption | What strict reading leaves alone |  |  | yes |  |  |
| record-hardening | assumption | Which writes are atomic |  |  |  |  |  |
| record-hardening | assumption | --list reads no run |  |  |  |  |  |
| replay | outcome | A red run names the commit it was made at | A red run records its commit and whether the tree was clean | passed |  |  |  |
| replay | outcome | The final checks are replayed against the code as it was at red | The present checks run against the code as it was at red | passed |  |  |  |
| replay | outcome | A red that cannot be replayed is named, not guessed | A red that cannot be replayed is named with its reason | passed |  |  |  |
| replay | outcome | The project says which files are the test side | The project names its test side and what to run first, The documents say how to replay and what a replay does not show | passed |  |  |  |
| replay | outcome | CI replays a pull request's red runs | CI replays what a pull request adds | passed |  |  |  |
| replay | outcome | The record shows it | A replay is recorded and shown per item | passed |  |  |  |
| replay | outcome | The guard table shows what replay catches | The guard table shows CI catching both | passed |  |  |  |
| replay | criterion | A red run records its commit and whether the tree was clean | A clean checkout, A changed or untracked file, Only the record of an earlier run is changed, Outside a git repository | passed |  |  |  |
| replay | scenario | A clean checkout | `npx vitest run tests/verify/replay.test.ts -t "a red run names its commit and a clean tree"` | passed |  | regression | regression |
| replay | scenario | A changed or untracked file | `npx vitest run tests/verify/replay.test.ts -t "a red run on a dirty tree says so"` | passed |  | regression | regression |
| replay | scenario | Only the record of an earlier run is changed | `npx vitest run tests/verify/replay.test.ts -t "the record of an earlier run does not make the tree dirty"` | passed |  | regression | regression |
| replay | scenario | Outside a git repository | `npx vitest run tests/verify/replay.test.ts -t "outside git a red run records neither"` | passed |  | regression | regression |
| replay | criterion | The present checks run against the code as it was at red | The checks still fail on the old code, A test weakened after red, A baseline that fails on the old code, An error is not red in a replay either, Two red runs at two commits, A test file removed since red, Nothing seen red, Wrong usage | passed |  |  |  |
| replay | scenario | The checks still fail on the old code | `npx vitest run tests/verify/replay.test.ts -t "replay passes when the new checks fail on the code at red"` | passed |  | regression | regression |
| replay | scenario | A test weakened after red | `npx vitest run tests/verify/replay.test.ts -t "a check that passes on the code at red is named"` | passed |  | regression | regression |
| replay | scenario | A baseline that fails on the old code | `npx vitest run tests/verify/replay.test.ts -t "a baseline that fails on the code at red is named"` | passed |  | regression | regression |
| replay | scenario | An error is not red in a replay either | `npx vitest run tests/verify/replay.test.ts -t "an error on the code at red is not red"` | passed |  | regression | regression |
| replay | scenario | Two red runs at two commits | `npx vitest run tests/verify/replay.test.ts -t "each item is replayed at its own red commit"` | passed |  | regression | regression |
| replay | scenario | A test file removed since red | `npx vitest run tests/verify/replay.test.ts -t "a test file removed since red is not replayed"` | passed |  | regression | regression |
| replay | scenario | Nothing seen red | `npx vitest run tests/verify/replay.test.ts -t "a replay without a red refuses and records nothing"` | passed |  | regression | regression |
| replay | scenario | Wrong usage | `npx vitest run tests/verify/replay.test.ts -t "replay wrong usage exits 2"` | passed |  | regression | regression |
| replay | criterion | A red that cannot be replayed is named with its reason | A dirty tree, no commit, an unknown commit, An item marked as not replayable, The mark needs a reason and a place, The mark leaves a red as it was | passed |  |  |  |
| replay | scenario | A dirty tree, no commit, an unknown commit | `npx vitest run tests/verify/replay.test.ts -t "a red that cannot be replayed is named with its reason"` | passed |  | regression | regression |
| replay | scenario | An item marked as not replayable | `npx vitest run tests/verify/replay.test.ts -t "an item marked REPLAY none is not replayed"` | passed |  | regression | regression |
| replay | scenario | The mark needs a reason and a place | `npx vitest run tests/verify/replay.test.ts -t "a REPLAY line needs a reason and an item"` | passed |  | regression | regression |
| replay | scenario | The mark leaves a red as it was | `npx vitest run tests/verify/replay.test.ts -t "a REPLAY line does not make a red stale"` | passed |  | regression | regression |
| replay | criterion | The project names its test side and what to run first | No test side named, A value that cannot be used, The setup command, A project in a folder of its repository | passed | yes |  |  |
| replay | scenario | No test side named | `npx vitest run tests/verify/replay.test.ts -t "replay without a test side or git exits 2"` | passed |  | regression | regression |
| replay | scenario | A value that cannot be used | `npx vitest run tests/verify/replay.test.ts -t "replay settings that cannot be used are errors"` | passed |  | regression | regression |
| replay | scenario | The setup command | `npx vitest run tests/verify/replay.test.ts -t "the setup command runs in the temporary checkout"` | passed |  | regression | regression |
| replay | scenario | A project in a folder of its repository | `npx vitest run tests/verify/replay.test.ts -t "a project below the root of its repository is replayed"` | passed |  | regression | regression |
| replay | criterion | CI replays what a pull request adds | An open change with a new red run, A change archived on the branch, A red run the base branch has, A red run written without a commit, An archive whose red was taken out, A base that cannot be read, This repository | passed |  |  |  |
| replay | scenario | An open change with a new red run | `npx vitest run tests/verify/replay.test.ts -t "since: a new red run of an open change is replayed"` | passed |  | regression | regression |
| replay | scenario | A change archived on the branch | `npx vitest run tests/verify/replay.test.ts -t "since: a change archived on the branch is replayed"` | passed |  | regression | regression |
| replay | scenario | A red run the base branch has | `npx vitest run tests/verify/replay.test.ts -t "since: a red run on the base branch is not replayed"` | passed |  | regression | regression |
| replay | scenario | A red run written without a commit | `npx vitest run tests/verify/replay.test.ts -t "since: a new red run without a commit fails"` | passed |  | regression | regression |
| replay | scenario | An archive whose red was taken out | `npx vitest run tests/verify/replay.test.ts -t "since: an archived change without its red fails"` | passed |  | regression | regression |
| replay | scenario | A base that cannot be read | `npx vitest run tests/verify/replay.test.ts -t "since: an unknown ref exits 2"` | passed |  | regression | regression |
| replay | scenario | This repository | `npx vitest run tests/verify/replay-repository.test.ts -t "this repository replays in CI"` | passed |  | regression | regression |
| replay | criterion | A replay is recorded and shown per item | The record, The fidelity report, A malformed record, As JSON | passed |  |  |  |
| replay | scenario | The record | `npx vitest run tests/verify/replay.test.ts -t "a replay is recorded per item"` | passed |  | regression | regression |
| replay | scenario | The fidelity report | `npx vitest run tests/verify/replay.test.ts -t "fidelity says whether a red was replayed"` | passed |  | regression | regression |
| replay | scenario | A malformed record | `npx vitest run tests/verify/replay.test.ts -t "a malformed replay or commit is refused"` | passed |  | regression | regression |
| replay | scenario | As JSON | `npx vitest run tests/verify/replay.test.ts -t "replay prints JSON"` | passed |  | regression | regression |
| replay | criterion | The guard table shows CI catching both | The replay column | passed |  |  |  |
| replay | scenario | The replay column | `npx vitest run tests/evals/guards.test.ts -t "replay: G15 and G17 are caught in CI"` | passed |  | regression | regression |
| replay | criterion | The documents say how to replay and what a replay does not show | The pages | passed |  |  |  |
| replay | scenario | The pages | `npx vitest run tests/verify/replay-repository.test.ts -t "the documents say how to replay and its limits"` | passed |  | regression | regression |
| replay | constraint | Replay leaves the checkout alone | `npx vitest run tests/verify/replay.test.ts -t "replay leaves the checkout alone"`, `npx vitest run tests/verify/replay.test.ts -t "an interrupted replay removes its checkout"` | passed |  | regression | regression |
| replay | constraint | A replay is never a passing run | `npx vitest run tests/verify/replay.test.ts -t "a replay is never the passing run"` | passed |  | regression | regression |
| replay | constraint | Without git or a test side, nothing changes | `npx vitest run tests/verify/replay.test.ts -t "without git or a test side a change goes from red to archive"` | passed |  | regression | regression |
| replay | constraint | Archive requires a replay only when the project says so | `npx vitest run tests/verify/replay.test.ts -t "archive requires a replay only when the project says so"` | passed |  | regression | regression |
| replay | constraint | Changes without flow 2 are unaffected | `npx vitest run tests/verify/replay.test.ts -t "a change without flow 2 is unaffected"` | passed |  | regression | regression |
| replay | constraint | Existing records stay valid | `npx vitest run tests/verify/replay.test.ts -t "records without a commit are read as before"` | passed |  | regression | regression |
| replay | constraint | No new runtime dependency | `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml"` | passed |  | regression | regression |
| replay | assumption | The latest red run counts |  |  |  |  |  |
| replay | assumption | A baseline is replayed where a red run held it |  |  |  |  |  |
| replay | assumption | A replay with nothing to replay is a refusal, in CI it is not |  |  |  |  |  |
| replay | assumption | A red run on the base branch without a commit is let through in CI |  |  |  |  |  |
| replay | assumption | An archived change bound to red needs its red on record |  |  |  |  |  |
| replay | assumption | A required replay needs a test side |  |  |  |  |  |
| replay | assumption | A required replay is of the tests as they are, not of the product code |  |  |  |  |  |
| risk-policy | outcome | The required sections per class are a setting | The policy is read per class with today's rules as defaults, validate requires the sections the policy lists | passed |  |  |  |
| risk-policy | outcome | A project can add its own section | A project section is read, required, written and shown like the others | passed |  |  |  |
| risk-policy | outcome | When an acceptance is asked is a setting per class | The policy is read per class with today's rules as defaults, The acceptance rule decides when a person is asked | passed |  |  |  |
| risk-policy | outcome | The policy is checked | validate reports a policy it cannot use | passed |  |  |  |
| risk-policy | outcome | A weaker policy needs the owner | A weaker policy is a finding only the owner's label waives | passed |  |  |  |
| risk-policy | outcome | The README documents the policy | The documentation describes the policy | passed |  |  |  |
| risk-policy | criterion | The policy is read per class with today's rules as defaults | No map, A partial map, Names | passed | yes |  |  |
| risk-policy | scenario | No map | `npx vitest run tests/risk-policy.test.ts -t "no risk map gives today's rules"` | passed |  | regression | regression |
| risk-policy | scenario | A partial map | `npx vitest run tests/risk-policy.test.ts -t "a class or a field left out keeps today's rule"`, `npx vitest run tests/risk-policy.test.ts -t "the project file"` | passed |  | regression | regression |
| risk-policy | scenario | Names | `npx vitest run tests/risk-policy.test.ts -t "names match case-insensitively"` | passed |  | regression | regression |
| risk-policy | criterion | validate requires the sections the policy lists | Without a map the issues are today's, A listed section, A shorter list and the outcome rule | passed |  |  |  |
| risk-policy | scenario | Without a map the issues are today's | `npx vitest run tests/commands/validate-risk-policy.test.ts -t "without a risk map the issues are today's"` | passed |  | regression | regression |
| risk-policy | scenario | A listed section | `npx vitest run tests/commands/validate-risk-policy.test.ts -t "a listed section is required at its class"` | passed |  | regression | regression |
| risk-policy | scenario | A shorter list and the outcome rule | `npx vitest run tests/commands/validate-risk-policy.test.ts -t "the outcome rule holds"` | passed |  | regression | regression |
| risk-policy | criterion | A project section is read, required, written and shown like the others | Read and required, A delta, new, show and approve | passed |  |  |  |
| risk-policy | scenario | Read and required | `npx vitest run tests/commands/validate-risk-policy.test.ts -t "project section: read like a built-in section"` | passed |  | regression | regression |
| risk-policy | scenario | A delta | `npx vitest run tests/commands/validate-risk-policy.test.ts -t "a delta replaces it"` | passed |  | regression | regression |
| risk-policy | scenario | new | `npx vitest run tests/project-sections.test.ts -t "new: the intent includes"`, `npx vitest run tests/project-sections.test.ts -t "new, guided"` | passed |  | regression | regression |
| risk-policy | scenario | show and approve | `npx vitest run tests/project-sections.test.ts -t "show: a project section"`, `npx vitest run tests/project-sections.test.ts -t "approve summary"` | passed |  | regression | regression |
| risk-policy | criterion | The acceptance rule decides when a person is asked | always, never, when-unchecked at another class, No map, What approve says | passed |  |  |  |
| risk-policy | scenario | always | `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance always"` | passed |  | regression | regression |
| risk-policy | scenario | never | `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance never"` | passed |  | regression | regression |
| risk-policy | scenario | when-unchecked at another class | `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance when-unchecked at standard"` | passed |  | regression | regression |
| risk-policy | scenario | No map | `npx vitest run tests/change/acceptance-rule.test.ts -t "without a risk map the rule is today's"` | passed |  | regression | regression |
| risk-policy | scenario | What approve says | `npx vitest run tests/change/acceptance-rule.test.ts -t "approve says what else"` | passed |  | regression | regression |
| risk-policy | criterion | validate reports a policy it cannot use | Each bad value with its line, Through validate | passed |  |  |  |
| risk-policy | scenario | Each bad value with its line | `npx vitest run tests/risk-policy.test.ts -t "policy issues: each value"`, `npx vitest run tests/risk-policy.test.ts -t "policy issues: a risk value that is not a map"` | passed |  | regression | regression |
| risk-policy | scenario | Through validate | `npx vitest run tests/commands/validate-risk-policy.test.ts -t "policy check"` | passed |  | regression | regression |
| risk-policy | criterion | A weaker policy is a finding only the owner's label waives | Weaker, Not weaker, The owner's label | passed |  |  |  |
| risk-policy | scenario | Weaker | `npx vitest run tests/guard/policy-findings.test.ts -t "a dropped section and a lower acceptance rule"`, `npx vitest run tests/guard/policy-findings.test.ts -t "removing the risk map"`, `npx vitest run tests/guard/policy-findings.test.ts -t "a value the head cannot use"` | passed |  | regression | regression |
| risk-policy | scenario | Not weaker | `npx vitest run tests/guard/policy-findings.test.ts -t "a stronger policy, or a rewrite"` | passed |  | regression | regression |
| risk-policy | scenario | The owner's label | `npx vitest run tests/guard/policy-findings.test.ts -t "only the owner label"` | passed |  | regression | regression |
| risk-policy | criterion | Approved and canonical intents stay valid under a stricter policy | Settled intents | passed |  |  |  |
| risk-policy | scenario | Settled intents | `npx vitest run tests/commands/validate-risk-policy.test.ts -t "settled intents"` | passed |  | regression | regression |
| risk-policy | criterion | The documentation describes the policy | The pages | passed |  |  |  |
| risk-policy | scenario | The pages | `npx vitest run tests/risk-policy.test.ts -t "docs: the risk policy is documented"` | passed |  | regression | regression |
| risk-policy | constraint | A project without a risk map behaves as before | The policy is read per class with today's rules as defaults, validate requires the sections the policy lists, The acceptance rule decides when a person is asked | passed |  |  |  |
| risk-policy | constraint | The three classes stay | validate reports a policy it cannot use | passed |  |  |  |
| risk-policy | constraint | Existing records stay valid | Approved and canonical intents stay valid under a stricter policy | passed |  |  |  |
| risk-policy | constraint | No new step for a person unless the project asks for one | The acceptance rule decides when a person is asked | passed |  |  |  |
| risk-policy | constraint | Never an agent-settable bypass | A weaker policy is a finding only the owner's label waives | passed |  |  |  |
| risk-policy | constraint | No new runtime dependency | `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed |  | regression | regression |
| risk-policy | assumption | The README's part is in docs/ |  |  |  |  |  |
| risk-policy | assumption | An unusable value is weaker if it lowers the bar |  |  |  |  |  |
| risk-policy | assumption | The ledger records an acceptance where the rule may ask for one |  |  |  |  |  |
| risk-zones | outcome | The zones of a project are read and checked | force_high is a list of path patterns, validate reports a broken or empty zone | passed | yes |  |  |
| risk-zones | outcome | A pull request that touches a zone needs a change at high risk | A zone path needs a covering change | passed | yes |  |  |
| risk-zones | outcome | The zones cannot be shrunk unnoticed | Shrinking the zones is a finding | passed |  |  |  |
| risk-zones | outcome | This repository's zones cover its enforcement | This repository's zones are its enforcement | passed |  |  |  |
| risk-zones | outcome | The README documents the zones | The README documents the zones as the Autonomy Boundary | passed |  |  |  |
| risk-zones | criterion | force_high is a list of path patterns | Reading the list, Matching paths | passed | yes |  |  |
| risk-zones | scenario | Reading the list | `npx vitest run tests/guard/zones.test.ts -t "reading force_high"` | passed |  | regression | regression |
| risk-zones | scenario | Matching paths | `npx vitest run tests/guard/zones.test.ts -t "matching"` | passed |  | regression | regression |
| risk-zones | criterion | validate reports a broken or empty zone | Not a list of patterns, A pattern that matches nothing | passed |  |  |  |
| risk-zones | scenario | Not a list of patterns | `npx vitest run tests/commands/validate.test.ts -t "force_high: not a list of patterns"` | passed |  | regression | regression |
| risk-zones | scenario | A pattern that matches nothing | `npx vitest run tests/commands/validate.test.ts -t "force_high: a pattern that matches no file"` | passed |  | regression | regression |
| risk-zones | criterion | A zone path needs a covering change | No change behind the pull request, A covering change, Changes that do not cover, A zone removed in the same pull request, Through the built binary | passed |  |  |  |
| risk-zones | scenario | No change behind the pull request | `npx vitest run tests/guard/zone-findings.test.ts -t "zone path without a covering change"` | passed |  | regression | regression |
| risk-zones | scenario | A covering change | `npx vitest run tests/guard/zone-findings.test.ts -t "covering change passes"` | passed |  | regression | regression |
| risk-zones | scenario | Changes that do not cover | `npx vitest run tests/guard/zone-findings.test.ts -t "does not cover"` | passed |  | regression | regression |
| risk-zones | scenario | A zone removed in the same pull request | `npx vitest run tests/guard/zone-findings.test.ts -t "removed zone still counts"` | passed |  | regression | regression |
| risk-zones | scenario | Through the built binary | `npx vitest run tests/commands/guard.test.ts -t "zone"` | passed | yes | baseline | baseline |
| risk-zones | criterion | Shrinking the zones is a finding | Removing, narrowing and dropping the key, Adding and widening, The owner's label and nothing else | passed |  |  |  |
| risk-zones | scenario | Removing, narrowing and dropping the key | `npx vitest run tests/guard/zone-findings.test.ts -t "shrinking"` | passed |  | regression | regression |
| risk-zones | scenario | Adding and widening | `npx vitest run tests/guard/zone-findings.test.ts -t "growing"`, `npx vitest run tests/guard/zones.test.ts -t "covers"` | passed |  | regression | regression |
| risk-zones | scenario | The owner's label and nothing else | `npx vitest run tests/guard/zone-findings.test.ts -t "only the owner label"` | passed |  | regression | regression |
| risk-zones | criterion | This repository's zones are its enforcement | The list | passed |  |  |  |
| risk-zones | scenario | The list | `npx vitest run tests/self.test.ts -t "zones"` | passed |  | regression | regression |
| risk-zones | criterion | The README documents the zones as the Autonomy Boundary | The section | passed | yes |  |  |
| risk-zones | scenario | The section | `npx vitest run tests/readme.test.ts -t "zones"` | passed |  | regression | regression |
| risk-zones | criterion | Without zones nothing changes | No zones, Outside the zones, Archived before the zones | passed |  |  |  |
| risk-zones | scenario | No zones | `npx vitest run tests/guard/zone-findings.test.ts -t "no zones"`, `npx vitest run tests/commands/validate.test.ts -t "force_high: no zones"` | passed |  | regression | regression |
| risk-zones | scenario | Outside the zones | `npx vitest run tests/guard/zone-findings.test.ts -t "outside the zones"` | passed |  | regression | regression |
| risk-zones | scenario | Archived before the zones | `npx vitest run tests/guard/zone-findings.test.ts -t "archived before the zones"` | passed |  | regression | regression |
| risk-zones | constraint | A project without zones behaves as before | Without zones nothing changes | passed |  |  |  |
| risk-zones | constraint | Nothing changes outside the zones | Without zones nothing changes | passed |  |  |  |
| risk-zones | constraint | Zones are decided by paths only | force_high is a list of path patterns, A zone path needs a covering change | passed |  |  |  |
| risk-zones | constraint | Never an agent-settable bypass | Shrinking the zones is a finding | passed |  |  |  |
| risk-zones | constraint | Existing records stay valid | Without zones nothing changes | passed |  |  |  |
| risk-zones | constraint | No new runtime dependency | force_high is a list of path patterns, `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed | yes | regression | regression |
| risk-zones | assumption | "Works on" means the pull request touches the change's folder |  |  |  |  |  |
| risk-zones | assumption | The risk is the change's declared risk |  |  |  |  |  |
| risk-zones | assumption | Narrowing is decided from the patterns |  |  |  |  |  |
| risk-zones | assumption | The zones are the union of base and head |  |  |  |  |  |
| risk-zones | assumption | The zones are Intent Verification Kit's Autonomy Boundary |  |  | yes |  |  |
| scenario-classes | outcome | Every item of a change has a class | Each item gets exactly one class | passed | yes |  |  |
| scenario-classes | outcome | A baseline is declared in the spec with a reason | A baseline is declared with a reason, on a changed item | passed |  |  |  |
| scenario-classes | outcome | The owner sees the class where they read the result | The fidelity report shows the classes and the reasons, show and status carry the classes | passed |  |  |  |
| scenario-classes | outcome | The ledger counts the baselines of a change | The ledger counts baselines | passed |  |  |  |
| scenario-classes | outcome | A capability archived for the first time can adopt existing tests | A first archive can adopt existing tests | passed |  |  |  |
| scenario-classes | criterion | Each item gets exactly one class | A capability without a canonical spec, An unchanged item is a regression, a changed check is not, A declared baseline, A published baseline line | passed |  |  |  |
| scenario-classes | scenario | A capability without a canonical spec | `npx vitest run tests/change/classes.test.ts -t "without a canonical spec every item is new"` | passed |  | regression | regression |
| scenario-classes | scenario | An unchanged item is a regression, a changed check is not | `npx vitest run tests/change/classes.test.ts -t "unchanged item is a regression\|changed CHECK line makes"` | passed |  | regression | regression |
| scenario-classes | scenario | A declared baseline | `npx vitest run tests/change/classes.test.ts -t "BASELINE line makes a changed item a baseline"` | passed |  | regression | regression |
| scenario-classes | scenario | A published baseline line | `npx vitest run tests/change/classes.test.ts -t "canonical BASELINE line keeps"` | passed |  | regression | regression |
| scenario-classes | criterion | A baseline is declared with a reason, on a changed item | Errors in a complete spec, A baseline on an unchanged item, in a delta, A valid baseline | passed |  |  |  |
| scenario-classes | scenario | Errors in a complete spec | `npx vitest run tests/commands/validate.test.ts -t "baseline without a reason\|misplaced and repeated baselines"` | passed |  | regression | regression |
| scenario-classes | scenario | A baseline on an unchanged item, in a delta | `npx vitest run tests/commands/validate.test.ts -t "baseline on an unchanged item"` | passed |  | regression | regression |
| scenario-classes | scenario | A valid baseline | `npx vitest run tests/commands/validate.test.ts -t "a baseline with a reason on a new item is valid"` | passed |  | regression | regression |
| scenario-classes | criterion | The fidelity report shows the classes and the reasons | Rows and baselines | passed |  |  |  |
| scenario-classes | scenario | Rows and baselines | `npx vitest run tests/verify/report.test.ts -t "fidelity shows the class\|fidelity lists each baseline"` | passed |  | regression | regression |
| scenario-classes | criterion | show and status carry the classes | show, status | passed |  |  |  |
| scenario-classes | scenario | show | `npx vitest run tests/commands/show.test.ts -t "show marks the class"` | passed |  | regression | regression |
| scenario-classes | scenario | status | `npx vitest run tests/commands/status.test.ts -t "status carries the classes"` | passed |  | regression | regression |
| scenario-classes | criterion | The ledger counts baselines | Archive and ledger | passed |  |  |  |
| scenario-classes | scenario | Archive and ledger | `npx vitest run tests/archive/verified.test.ts -t "archive line counts the baselines"`, `npx vitest run tests/commands/ledger.test.ts -t "ledger shows the baselines"` | passed |  | regression | regression |
| scenario-classes | criterion | A first archive can adopt existing tests | Adopting a passing test | passed |  |  |  |
| scenario-classes | scenario | Adopting a passing test | `npx vitest run tests/archive/verified.test.ts -t "a first archive adopts a passing test as a baseline"` | passed |  | regression | regression |
| scenario-classes | constraint | Classes change no gate | `npx vitest run tests/archive/verified.test.ts -t "any mix of classes verifies and archives"`, `npx vitest run tests/commands/status.test.ts -t "baselines add no owner step"` | passed |  | regression | regression |
| scenario-classes | constraint | A spec without a baseline behaves as before | `npx vitest run tests/archive/verified.test.ts tests/commands/validate.test.ts` | passed |  | regression | regression |
| scenario-classes | constraint | Existing records stay valid | `npx vitest run tests/commands/ledger.test.ts -t "a line without baselines shows -"`, `npx vitest run tests/ledger.test.ts` | passed |  | regression | regression |
| scenario-classes | constraint | Changes without `flow: 2` are unaffected | `npx vitest run tests/commands/validate.test.ts -t "a change without flow 2 ignores BASELINE lines"` | passed |  | regression | regression |
| scenario-classes | constraint | No new step for a person | `npx vitest run tests/commands/status.test.ts -t "baselines add no owner step"` | passed |  | regression | regression |
| scenario-classes | assumption | Baseline lines stay in the canonical spec |  |  |  |  |  |
| scenario-classes | assumption | A baseline is not a reason for a review |  |  |  |  |  |
| scenario-classes | assumption | Baseline errors stop verify and archive |  |  |  |  |  |
| spec-serves | outcome | A criterion can serve a comma name | A Serves line is read against the intent's names, Validate accepts a served comma name | passed |  |  |  |
| spec-serves | outcome | A comma name can be served together with other names | A Serves line is read against the intent's names | passed |  |  |  |
| spec-serves | outcome | Every command reads a Serves line the same way | Coverage, the report and show agree with validate | passed |  |  |  |
| spec-serves | outcome | A name the intent lacks is still reported | An unknown part is still reported | passed |  |  |  |
| spec-serves | criterion | A Serves line is read against the intent's names | A comma name alone, A comma name between other names, Case and whitespace, The longest name wins, No comma names, A quoted name | passed |  |  |  |
| spec-serves | scenario | A comma name alone | `npx vitest run tests/intent/serves.test.ts -t "a comma name alone"` | passed |  | regression | regression |
| spec-serves | scenario | A comma name between other names | `npx vitest run tests/intent/serves.test.ts -t "between other names"` | passed |  | regression | regression |
| spec-serves | scenario | Case and whitespace | `npx vitest run tests/intent/serves.test.ts -t "case and whitespace"` | passed |  | regression | regression |
| spec-serves | scenario | The longest name wins | `npx vitest run tests/intent/serves.test.ts -t "longest name wins"` | passed |  | regression | regression |
| spec-serves | scenario | No comma names | `npx vitest run tests/intent/serves.test.ts -t "no comma names"` | passed |  | regression | regression |
| spec-serves | scenario | A quoted name | `npx vitest run tests/intent/serves.test.ts -t "double quotes is one name"` | passed |  | regression | regression |
| spec-serves | criterion | Validate accepts a served comma name | The loop-contract outcome as first approved, A comma constraint served by a criterion, A comma name in the intent itself | passed |  |  |  |
| spec-serves | scenario | The loop-contract outcome as first approved | `npx vitest run tests/intent/spec-file.test.ts -t "serves a comma name"` | passed |  | regression | regression |
| spec-serves | scenario | A comma constraint served by a criterion | `npx vitest run tests/intent/spec-file.test.ts -t "serves a comma constraint"` | passed |  | regression | regression |
| spec-serves | scenario | A comma name in the intent itself | `npx vitest run tests/intent/intent-file.test.ts -t "comma in a name"` | passed |  | regression | regression |
| spec-serves | criterion | An unknown part is still reported | A misspelt comma name | passed |  |  |  |
| spec-serves | scenario | A misspelt comma name | `npx vitest run tests/intent/spec-file.test.ts -t "misspelt comma name"` | passed |  | regression | regression |
| spec-serves | criterion | Coverage, the report and show agree with validate | Coverage, The fidelity report, show | passed |  |  |  |
| spec-serves | scenario | Coverage | `npx vitest run tests/change/coverage.test.ts -t "comma name"` | passed |  | regression | regression |
| spec-serves | scenario | The fidelity report | `npx vitest run tests/verify/report.test.ts -t "comma name"` | passed |  | regression | regression |
| spec-serves | scenario | show | `npx vitest run tests/outline.test.ts -t "comma name"` | passed |  | regression | regression |
| spec-serves | constraint | Comma names stay valid | Validate accepts a served comma name | passed |  |  |  |
| spec-serves | constraint | Specs that are valid today read the same | `npx vitest run tests/intent/spec-file.test.ts tests/change/coverage.test.ts tests/verify/report.test.ts tests/outline.test.ts`, `npx vitest run tests/self.test.ts -t "own repository validates"` | passed |  | regression | regression |
| spec-serves | constraint | The project's conventions | `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml"`, none (that the parser and validator stay pure and that the documentation (README.md or the page under docs/ that covers it) describes the rule is read in review) | passed |  | regression | regression |
| spec-serves | assumption | The longest name wins |  |  |  |  |  |
| spec-serves | assumption | The matching lives outside the parser |  |  |  |  |  |
| test-runners | outcome | JUnit XML reports are read | JUnit XML reports are read as test reports | passed |  |  |  |
| test-runners | outcome | A project can declare its own test runners | A declared runner's checks are test selections | passed |  |  |  |
| test-runners | outcome | A change run counts the tests of a declared runner's checks | A change run counts a declared runner's tests | passed |  |  |  |
| test-runners | outcome | The rules that make reuse safe stay | The safety rules hold for every runner and format | passed |  |  |  |
| test-runners | outcome | The README documents the formats and the setting | The README documents the formats and the setting | passed |  |  |  |
| test-runners | criterion | JUnit XML reports are read as test reports | A pytest report names each test, its file and its status, Nested suites, errors and entities, A suite that failed to load, Text that is not a JUnit report, A folder of JSON and XML reports | passed |  |  |  |
| test-runners | scenario | A pytest report names each test, its file and its status | `npx vitest run tests/verify/junit.test.ts -t "a pytest report"` | passed |  | regression | regression |
| test-runners | scenario | Nested suites, errors and entities | `npx vitest run tests/verify/junit.test.ts -t "an error is a failed test\|the classname is never part of the name\|comments, processing instructions"` | passed |  | regression | regression |
| test-runners | scenario | A suite that failed to load | `npx vitest run tests/verify/junit.test.ts -t "a suite with an error or failure of its own"` | passed |  | regression | regression |
| test-runners | scenario | Text that is not a JUnit report | `npx vitest run tests/verify/junit.test.ts -t "is not a test report"`, `npx vitest run tests/verify/test-runners.test.ts -t "a single .xml file is read as JUnit"` | passed |  | regression | regression |
| test-runners | scenario | A folder of JSON and XML reports | `npx vitest run tests/verify/test-runners.test.ts -t "a folder: "` | passed |  | regression | regression |
| test-runners | criterion | A declared runner's checks are test selections | The setting is read after the built-in runner, Selections of a declared runner, Commands of a declared runner that cannot be read, A substring pattern and a test without a file, verify --results answers a pytest check from its JUnit report, Each selection is answered from its own runner's format | passed |  |  |  |
| test-runners | scenario | The setting is read after the built-in runner | `npx vitest run tests/verify/runners.test.ts -t "declared runners are read after the built-in one"` | passed |  | regression | regression |
| test-runners | scenario | Selections of a declared runner | `npx vitest run tests/verify/runners.test.ts -t "is a selection of a declared runner\|a declared name option is read\|a long name option may be written with ="` | passed |  | regression | regression |
| test-runners | scenario | Commands of a declared runner that cannot be read | `npx vitest run tests/verify/runners.test.ts -t "is unplaceable"` | passed |  | regression | regression |
| test-runners | scenario | A substring pattern and a test without a file | `npx vitest run tests/verify/runners.test.ts -t "a substring pattern matches the name\|a test without a file is selected only"` | passed |  | regression | regression |
| test-runners | scenario | verify --results answers a pytest check from its JUnit report | `npx vitest run tests/verify/test-runners.test.ts -t "verify --results answers a pytest selection\|verify --results with a pytest setting, through the built binary"` | passed |  | regression | regression |
| test-runners | scenario | Each selection is answered from its own runner's format | `npx vitest run tests/verify/test-runners.test.ts -t "a selection is answered only from reports in its"` | passed |  | regression | regression |
| test-runners | criterion | A change run counts a declared runner's tests | A pytest selection with its report added, A selection that ran no test, verify and archive fail it | passed |  |  |  |
| test-runners | scenario | A pytest selection with its report added | `npx vitest run tests/verify/test-runners.test.ts -t "a declared runner's selection runs with its report added"` | passed |  | regression | regression |
| test-runners | scenario | A selection that ran no test | `npx vitest run tests/verify/test-runners.test.ts -t "a declared runner's selection that ran no test"` | passed |  | regression | regression |
| test-runners | scenario | verify and archive fail it | `npx vitest run tests/verify/test-runners.test.ts -t "verify <change> and archive read the setting"` | passed |  | regression | regression |
| test-runners | criterion | The safety rules hold for every runner and format | Failures, skips, load errors and duplicates in JUnit reports, A file filter over tests without a file, An unplaceable pytest check and a failed test anywhere | passed |  |  |  |
| test-runners | scenario | Failures, skips, load errors and duplicates in JUnit reports | `npx vitest run tests/verify/test-runners.test.ts -t "the safety rules hold for JUnit reports"` | passed |  | regression | regression |
| test-runners | scenario | A file filter over tests without a file | `npx vitest run tests/verify/test-runners.test.ts -t "a selection with a file filter over JUnit tests that have no file"` | passed |  | regression | regression |
| test-runners | scenario | An unplaceable pytest check and a failed test anywhere | `npx vitest run tests/verify/test-runners.test.ts -t "verify --results fails a pytest command it cannot place"` | passed |  | regression | regression |
| test-runners | criterion | The README documents the formats and the setting | The documentation is read | passed |  |  |  |
| test-runners | scenario | The documentation is read | `npx vitest run tests/verify/test-runners.test.ts -t "the documentation describes the report formats"` | passed |  | regression | regression |
| test-runners | constraint | A Vitest project without a setting is unaffected | `npx vitest run tests/verify/runners.test.ts -t "a project without a setting has only the built-in Vitest runner\|the built-in runner is unchanged by declared ones\|report words are added"`, `npx vitest run tests/verify/test-runners.test.ts -t "a Vitest project without a setting reads no .xml file"`, `npx vitest run tests/verify/selection.test.ts tests/verify/results.test.ts`, `npx vitest run tests/verify/evidence.test.ts -t "a selection\|verify records each check\|archive refuses a change whose selection ran no test"`, `npx vitest run tests/commands/verify.test.ts -t "results: "` | passed |  | regression | regression |
| test-runners | constraint | No check is passed by default | The safety rules hold for every runner and format, `npx vitest run tests/verify/runners.test.ts -t "is unplaceable"`, `npx vitest run tests/verify/test-runners.test.ts -t "a selection with a file filter over JUnit tests that have no file\|verify --results fails a pytest command it cannot place"` | passed |  | regression | regression |
| test-runners | constraint | A wrong runner setting is a broken project file | `npx vitest run tests/verify/runners.test.ts -t "is a broken project file"`, `npx vitest run tests/verify/test-runners.test.ts -t "a broken runner setting is exit 2 before any check runs"`, `npx vitest run tests/verify/runners.test.ts -t "validate reports a broken runner setting"` | passed | yes | regression | regression |
| test-runners | constraint | Existing records stay valid | `npx vitest run tests/verify/record.test.ts`, `npx vitest run tests/verify/test-runners.test.ts -t "verify <change> and archive read the setting"` | passed |  | regression | regression |
| test-runners | constraint | No new runtime dependency | `npx vitest run tests/verify/evidence.test.ts -t "runtime dependencies stay commander and yaml"` | passed |  | regression | regression |
| test-runners | assumption | A selection is answered only from reports of its runner's format |  |  |  |  |  |
| test-runners | assumption | XML files are read only when a runner writes JUnit |  |  |  |  |  |
| test-runners | assumption | A test without a file makes a filtered selection fail |  |  |  |  |  |
| test-runners | assumption | Short options with = are read only for Vitest |  |  |  |  |  |
| test-runners | assumption | Substring patterns with parentheses cannot be placed |  |  |  |  |  |
| test-runners | assumption | An entry with an unknown key is a broken project file |  |  |  |  |  |
| test-runners | assumption | How the report words are quoted |  |  |  |  |  |
| verdict-evidence | outcome | Verdict figures per risk class | Figures per effective risk class | passed |  |  |  |
| verdict-evidence | outcome | Rates count only what a person judged | Shares are taken over what was judged | passed |  |  |  |
| verdict-evidence | outcome | The count stands beside every rate | Every share carries its counts | passed |  |  |  |
| verdict-evidence | outcome | Each class is placed against IDD's thresholds | Each class stands against IDD's thresholds | passed | yes |  |  |
| verdict-evidence | outcome | The same figures as JSON | The same figures as JSON | passed |  |  |  |
| verdict-evidence | outcome | The README explains the figures and their limits | The README explains the figures | passed |  |  |  |
| verdict-evidence | criterion | Figures per effective risk class | Three classes, An empty ledger | passed |  |  |  |
| verdict-evidence | scenario | Three classes | `npx vitest run tests/verdict-evidence.test.ts -t "figures per risk class"` | passed |  | regression | regression |
| verdict-evidence | scenario | An empty ledger | `npx vitest run tests/verdict-evidence.test.ts -t "empty ledger has no classes"` | passed |  | regression | regression |
| verdict-evidence | criterion | Shares are taken over what was judged | Unknown changes are left out of the share met, A corrected change keeps its verdict | passed |  |  |  |
| verdict-evidence | scenario | Unknown changes are left out of the share met | `npx vitest run tests/verdict-evidence.test.ts -t "unknown is left out of the share met"` | passed |  | regression | regression |
| verdict-evidence | scenario | A corrected change keeps its verdict | `npx vitest run tests/verdict-evidence.test.ts -t "corrected change keeps its verdict"` | passed |  | regression | regression |
| verdict-evidence | criterion | Every share carries its counts | At the minimum, Rounding never shows more than there is | passed |  |  |  |
| verdict-evidence | scenario | At the minimum | `npx vitest run tests/verdict-evidence.test.ts -t "minimum of five verdicts"` | passed |  | regression | regression |
| verdict-evidence | scenario | Rounding never shows more than there is | `npx vitest run tests/verdict-evidence.test.ts -t "rounded down"` | passed |  | regression | regression |
| verdict-evidence | criterion | Each class stands against IDD's thresholds | At and below 20 verdicts, At and below 85%, At and below 50 verdicts, at and below 95%, A corrected met does not count toward the standing, The thresholds are named as IDD's | passed | yes |  |  |
| verdict-evidence | scenario | At and below 20 verdicts | `npx vitest run tests/verdict-evidence.test.ts -t "standing at 20 verdicts"` | passed | yes | new | run 2 |
| verdict-evidence | scenario | At and below 85% | `npx vitest run tests/verdict-evidence.test.ts -t "standing below 85%"` | passed | yes | new | run 2 |
| verdict-evidence | scenario | At and below 50 verdicts, at and below 95% | `npx vitest run tests/verdict-evidence.test.ts -t "standing at 50 verdicts"` | passed | yes | new | run 2 |
| verdict-evidence | scenario | A corrected met does not count toward the standing | `npx vitest run tests/verdict-evidence.test.ts -t "corrected met does not count toward the standing"` | passed | yes | new | run 2 |
| verdict-evidence | scenario | The thresholds are named as IDD's | `npx vitest run tests/verdict-evidence.test.ts -t "named as IDD's thresholds"` | passed | yes | new | run 2 |
| verdict-evidence | criterion | The same figures as JSON | The JSON entry | passed |  |  |  |
| verdict-evidence | scenario | The JSON entry | `npx vitest run tests/verdict-evidence.test.ts -t "json carries the figures"` | passed |  | regression | regression |
| verdict-evidence | criterion | Earlier and unknown lines are counted | Mixed versions and a line without risk | passed |  |  |  |
| verdict-evidence | scenario | Mixed versions and a line without risk | `npx vitest run tests/verdict-evidence.test.ts -t "earlier lines are counted"` | passed |  | regression | regression |
| verdict-evidence | criterion | Nobody is named in the figures | Two implementers | passed |  |  |  |
| verdict-evidence | scenario | Two implementers | `npx vitest run tests/verdict-evidence.test.ts -t "nobody is named"` | passed |  | regression | regression |
| verdict-evidence | criterion | A report only | Figures above every threshold | passed |  |  |  |
| verdict-evidence | scenario | Figures above every threshold | `npx vitest run tests/verdict-evidence.test.ts -t "report only"` | passed |  | regression | regression |
| verdict-evidence | criterion | The README explains the figures | The README section | passed |  |  |  |
| verdict-evidence | scenario | The README section | `npx vitest run tests/readme.test.ts -t "verdict rates"` | passed |  | regression | regression |
| verdict-evidence | constraint | A report, never a decision | A report only | passed |  |  |  |
| verdict-evidence | constraint | Unknown is never met | Shares are taken over what was judged, Every share carries its counts | passed |  |  |  |
| verdict-evidence | constraint | Computed from the ledger as it is | Figures per effective risk class, Earlier and unknown lines are counted | passed |  |  |  |
| verdict-evidence | constraint | Earlier lines are counted, not refused | Earlier and unknown lines are counted | passed |  |  |  |
| verdict-evidence | constraint | Nobody is named | Nobody is named in the figures | passed |  |  |  |
| verdict-evidence | constraint | No new dependency | `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed |  | regression | regression |
| verdict-evidence | assumption | The minimum governs the whole class line |  |  |  |  |  |
| verdict-evidence | assumption | The share met is rounded down |  |  |  |  |  |
| verdict-evidence | assumption | The class line follows the totals |  |  |  |  |  |
| agent-skills | criterion | Only OpenIntend's own file is written | Nothing else changes, A file someone else wrote, Something that cannot be read | removed | yes |  |  |
| agent-skills | scenario | Nothing else changes | `npx vitest run tests/skills.test.ts -t "install changes no other file"` | removed | yes |  |  |
| agent-skills | scenario | A file someone else wrote | `npx vitest run tests/skills.test.ts -t "a file without the marker is named and left alone"` | removed | yes |  |  |
| agent-skills | scenario | Something that cannot be read | `npx vitest run tests/skills.test.ts -t "a place that is not a readable file"` | removed | yes |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Baselines

- agent-skills / scenario / init and hooks install leave the skill alone: neither command knows of skills before this change; the check keeps it so
- agent-skills / scenario / validate says nothing: validate knows nothing of skills before this change; the check keeps it so
- agent-skills / scenario / Nothing else changes: only the name in this text changes; the behaviour is the one from before the rename
- agent-skills / scenario / Something that cannot be read: only the name in this text changes; the behaviour is the one from before the rename
- check-evidence / scenario / A vitest command that is no selection: only the name in this text changes; the behaviour is the one from before the rename
- documentation / scenario / A row for every command: only the name in this text changes; the behaviour is the one from before the rename
- product-name / scenario / The old name comes back: the check is part of its own test file, so it finds the old name before the rename as it does after
- product-name / scenario / What is not the old name: the check is part of its own test file, so it allows the same before the rename as after
- product-name / scenario / What the check leaves out: the list of files is the same before the rename as after
- product-name / constraint / The project folder and the other identifiers keep their exact text: the folder, the markers, the workflow's path and the skill's name are not touched by the rename
- product-name / constraint / Every approval still holds: nothing that goes into a digest changes; the tests hold digests recorded before the rename
- product-name / constraint / History stays as it was written: the dated documents are not touched by the rename
- product-name / constraint / Every renamed check still selects a test: titles that a check selects are kept, so every selection finds its test before the rename and after
- project-init / scenario / A second run does nothing: only the name in this text changes; the behaviour is the one from before the rename
- project-init / scenario / An existing project keeps its files: only the name in this text changes; the behaviour is the one from before the rename
- risk-zones / scenario / Through the built binary: only the name in this text changes; the behaviour is the one from before the rename

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/acceptance-binding/record.test.ts -t "an acceptance records the accepted state and the hash of each file"` | passed | 0 | 866 ms | 1 |
| `npx vitest run tests/acceptance-binding/record.test.ts -t "an acceptance of an earlier answer keeps its own list"` | passed | 0 | 732 ms | 1 |
| `npx vitest run tests/acceptance-binding/record.test.ts -t "accept says the files are those the verify run was made on and records it"` | passed | 0 | 703 ms | 1 |
| `npx vitest run tests/acceptance-binding/record.test.ts -t "accept says the files changed since the verify run, does not refuse, and records it"` | passed | 0 | 679 ms | 1 |
| `npx vitest run tests/acceptance-binding/record.test.ts -t "accept says when the verify run recorded no state"` | passed | 0 | 689 ms | 1 |
| `npx vitest run tests/acceptance-binding/show.test.ts -t "archive says the files are those the acceptance was made on"` | passed | 0 | 736 ms | 1 |
| `npx vitest run tests/acceptance-binding/show.test.ts -t "archive --json says the files are those the acceptance was made on"` | passed | 0 | 749 ms | 1 |
| `npx vitest run tests/acceptance-binding/show.test.ts -t "archive says files changed after the acceptance, and archives the change"` | passed | 0 | 717 ms | 1 |
| `npx vitest run tests/acceptance-binding/show.test.ts -t "archive --json names the files changed after the acceptance"` | passed | 0 | 751 ms | 1 |
| `npx vitest run tests/acceptance-binding/show.test.ts -t "the fidelity report names each file added, changed or removed after the acceptance"` | passed | 0 | 698 ms | 1 |
| `npx vitest run tests/acceptance-binding/show.test.ts -t "where the files cannot be named the report says files changed and that they cannot be named"` | passed | 0 | 707 ms | 1 |
| `npx vitest run tests/acceptance-binding/show.test.ts -t "a list that does not match the accepted state cannot name the files"` | passed | 0 | 710 ms | 1 |
| `npx vitest run tests/acceptance-binding/show.test.ts -t "the archive line counts the files changed after the acceptance and ledger shows it"` | passed | 0 | 712 ms | 1 |
| `npx vitest run tests/acceptance-binding/show.test.ts -t "the archive line of an unchanged acceptance says no file changed"` | passed | 0 | 709 ms | 1 |
| `npx vitest run tests/acceptance-binding/show.test.ts -t "verdict shows the count in its summary"` | passed | 0 | 796 ms | 1 |
| `npx vitest run tests/acceptance-binding/show.test.ts -t "status says the files now are the accepted ones"` | passed | 0 | 727 ms | 1 |
| `npx vitest run tests/acceptance-binding/show.test.ts -t "status says files changed after the acceptance, and which"` | passed | 0 | 726 ms | 1 |
| `npx vitest run tests/acceptance-binding/docs.test.ts -t "README documents the accepted state and what accept says about the verified files"` | passed | 0 | 654 ms | 1 |
| `npx vitest run tests/acceptance-binding/docs.test.ts -t "README says where a change after an acceptance is shown"` | passed | 0 | 608 ms | 1 |
| `npx vitest run tests/acceptance-binding/docs.test.ts -t "README limit says a change after an acceptance is recorded and shown, not refused"` | passed | 0 | 612 ms | 1 |
| `npx vitest run tests/acceptance-binding/constraints.test.ts -t "files changed after an acceptance leave the accept gate open and ask nobody again"` | passed | 0 | 732 ms | 1 |
| `npx vitest run tests/acceptance-binding/constraints.test.ts -t "a change whose files changed after its acceptance is archived with exit 0 when its checks pass"` | passed | 0 | 766 ms | 1 |
| `npx vitest run tests/commands/accept.test.ts` | passed | 0 | 2280 ms | 32 |
| `npx vitest run tests/commands/gate.test.ts` | passed | 0 | 1127 ms | 16 |
| `npx vitest run tests/acceptance-binding/constraints.test.ts -t "an unchanged project prints what it printed, apart from the line that says the files are the accepted ones"` | passed | 0 | 770 ms | 1 |
| `npx vitest run tests/acceptance-binding/constraints.test.ts -t "an acceptance recorded before this change opens the gate and is shown as having no accepted state"` | passed | 0 | 779 ms | 1 |
| `npx vitest run tests/acceptance-binding/constraints.test.ts -t "a ledger line written before the count existed shows it as unknown, not as zero\|ledger shows an unknown count as"` | passed | 0 | 702 ms | 2 |
| `npx vitest run tests/acceptance-binding/record.test.ts -t "the record holds hashes and paths, never the content of a file"` | passed | 0 | 708 ms | 1 |
| `npx vitest run tests/acceptance-binding/constraints.test.ts -t "a change below high risk is archived exactly as before\|a high change in which every row is checked asks no acceptance and is archived as before"` | passed | 0 | 821 ms | 2 |
| `npx vitest run tests/archive/verified.test.ts` | passed | 0 | 2295 ms | 44 |
| `npx vitest run tests/acceptance-binding/constraints.test.ts -t "the new fields of the ledger hold counts and name nobody"` | passed | 0 | 719 ms | 1 |
| `npx vitest run tests/acceptance-binding/constraints.test.ts -t "the runtime dependencies stay commander and yaml"` | passed | 0 | 649 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "install adds the skill file at the project root"` | passed | 0 | 794 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "install run again writes nothing"` | passed | 0 | 873 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "install updates a file with the marker"` | passed | 0 | 862 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "Windows line endings read as current"` | passed | 0 | 980 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "a dry run says what would be written and writes nothing"` | passed | 0 | 1103 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "every harness with a place for skills gets its file"` | passed | 0 | 907 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "no harness with a place for skills"` | passed | 0 | 894 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "outside a project both commands are wrong usage"` | passed | 0 | 977 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "init and hooks install neither write nor mention the skill"` | passed | 0 | 871 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "the skill file is one Claude Code can offer"` | passed | 0 | 744 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "the skill points to the instructions and copies none of them"` | passed | 0 | 861 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "the skill names no command of the owner"` | passed | 0 | 738 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "the package holds one skill"` | passed | 0 | 743 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "status shows each state and exits 1 unless current"` | passed | 0 | 1224 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "status exits 1 when one harness of two is not current"` | passed | 0 | 900 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "validate says nothing about skills"` | passed | 0 | 1038 ms | 1 |
| `npx vitest run tests/evals/workspace.test.ts -t "spec-skill setting: the workspace"` | passed | 0 | 1959 ms | 1 |
| `npx vitest run tests/evals/workspace.test.ts -t "spec-skill setting: no run without the skill file"` | passed | 0 | 1434 ms | 1 |
| `npx vitest run tests/evals/claude-code.test.ts -t "spec-skill setting: the harness offers the skill"` | passed | 0 | 1038 ms | 1 |
| `npx vitest run tests/evals/run.test.ts -t "spec-skill setting: a run is kept under its setting"` | passed | 0 | 2915 ms | 1 |
| `npx vitest run tests/evals/run.test.ts -t "spec-skill setting: the package's adapters are pinned"` | passed | 0 | 1400 ms | 1 |
| `npx vitest run tests/evals/claude-code.test.ts -t "spec-skill setting: the uses of the skill are counted"` | passed | 0 | 2363 ms | 1 |
| `npx vitest run tests/evals/run.test.ts -t "spec-skill setting: the record says whether the skill was taken up"` | passed | 0 | 4766 ms | 1 |
| `npx vitest run tests/evals/report.test.ts -t "spec-skill setting"` | passed | 0 | 724 ms | 1 |
| `npx vitest run tests/evals/stats.test.ts -t "spec-skill setting"` | passed | 0 | 643 ms | 1 |
| `npx vitest run tests/evals/docs.test.ts -t "spec-skill setting"` | passed | 0 | 1847 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "the documentation says what the skill is and what it is not"` | passed | 0 | 787 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "install changes no other file"` | passed | 0 | 762 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "a file without the marker is named and left alone"` | passed | 0 | 870 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "a place that is not a readable file"` | passed | 0 | 1342 ms | 1 |
| `npx vitest run tests/skills.test.ts -t "no other command reads a skill file"` | passed | 0 | 5750 ms | 1 |
| `npx vitest run tests/loop/no-harness.test.ts -t "names a harness"` | passed | 0 | 634 ms | 1 |
| `npx vitest run tests/evals/workspace.test.ts tests/evals/claude-code.test.ts -t "the arm without the skill is unchanged"` | passed | 0 | 1433 ms | 2 |
| `npx vitest run tests/skills.test.ts -t "the runtime dependencies are commander and yaml"` | passed | 0 | 621 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "verify records each check"` | passed | 0 | 672 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "a selection is run with the json reporter writing outside the project"` | passed | 0 | 633 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "a selection without a readable report"` | passed | 0 | 629 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "a command that mentions vitest but is no selection"` | passed | 0 | 636 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "a selection that ran no test has the status no tests"` | passed | 0 | 641 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "verify fails a selection that ran no test\|archive refuses a change whose selection ran no test"` | passed | 0 | 720 ms | 2 |
| `npx vitest run tests/verify/evidence.test.ts -t "the report has a row for every removed item"` | passed | 0 | 693 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "a removed constraint check is a removed item"` | passed | 0 | 648 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "a report in which nothing was removed says so"` | passed | 0 | 690 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "the report lists a check an earlier run ran"` | passed | 0 | 702 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "the report shows both numbers"` | passed | 0 | 672 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "dropped and fewer are read only from runs that recorded results"` | passed | 0 | 643 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "the ledger shows the removed count"` | passed | 0 | 711 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "an archive line with the removed key round-trips"` | passed | 0 | 759 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "status --json carries\|the report has a row for every removed item\|the report lists a check an earlier run ran"` | passed | 0 | 808 ms | 3 |
| `npx vitest run tests/verify/evidence.test.ts -t "a removed item asks nobody for an acceptance\|a high change whose only change is a removal"` | passed | 0 | 1309 ms | 2 |
| `npx vitest run tests/verify/evidence.test.ts -t "a run recorded before check results existed\|the ledger shows the removed count\|an archive line with the removed key round-trips"` | passed | 0 | 1250 ms | 3 |
| `npx vitest run tests/verify/record.test.ts` | passed | 0 | 2873 ms | 8 |
| `npx vitest run tests/archive/reuse.test.ts -t "a run recorded without a checked state is read as before and never reused"` | passed | 0 | 2525 ms | 1 |
| `npx vitest run tests/archive/verified.test.ts -t "a change without flow: 2 archives as before"` | passed | 0 | 1174 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "runtime dependencies stay commander and yaml"` | passed | 0 | 808 ms | 1 |
| `npx vitest run tests/archive/reuse.test.ts -t "archive reuses a passing run when no file has changed"` | passed | 0 | 897 ms | 1 |
| `npx vitest run tests/archive/reuse.test.ts -t "a run records the checked state it was made of"` | passed | 0 | 768 ms | 1 |
| `npx vitest run tests/verify/state.test.ts` | passed | 0 | 1034 ms | 8 |
| `npx vitest run tests/archive/reuse.test.ts -t "archive runs the checks when a file was"` | passed | 0 | 1377 ms | 3 |
| `npx vitest run tests/archive/reuse.test.ts -t "archive runs the checks when the design of the change was edited\|archive runs the checks when the spec was edited"` | passed | 0 | 1038 ms | 2 |
| `npx vitest run tests/archive/reuse.test.ts -t "a run whose checks changed a file records no checked state"` | passed | 0 | 856 ms | 1 |
| `npx vitest run tests/invariants/archive-sequences.test.ts` | passed | 0 | 5901 ms | 1 |
| `npx vitest run tests/archive/reuse.test.ts -t "a reused run is the run the record names\|archive --json says whether the run was reused\|archive reuses a passing run when no file has changed"` | passed | 0 | 908 ms | 3 |
| `npx vitest run tests/archive/verified.test.ts -t "a standard change archives"` | passed | 0 | 861 ms | 1 |
| `npx vitest run tests/ledger.test.ts -t "a line with the run keys and a line without round-trip"` | passed | 0 | 729 ms | 1 |
| `npx vitest run tests/walkthrough.test.ts` | passed | 0 | 9523 ms | 4 |
| `npx vitest run tests/archive/reuse.test.ts -t "archive --fresh"` | passed | 0 | 875 ms | 2 |
| `npx vitest run tests/archive/verified.test.ts -t "while the checks run"` | passed | 0 | 870 ms | 3 |
| `npx vitest run tests/archive/reuse.test.ts -t "archive runs the checks when"` | passed | 0 | 937 ms | 5 |
| `npx vitest run tests/archive/reuse.test.ts -t "a high change is reused after its review\|a high change without a review is refused"` | passed | 0 | 833 ms | 2 |
| `npx vitest run tests/invariants/gate-sequences.test.ts` | passed | 0 | 3269 ms | 1 |
| `npx vitest run tests/archive/reuse.test.ts -t "a failed latest run"` | passed | 0 | 936 ms | 2 |
| `npx vitest run tests/archive/reuse.test.ts -t "a change without flow: 2 archives as before"` | passed | 0 | 813 ms | 1 |
| `npx vitest run tests/ci.test.ts -t "each test runs once in CI"` | passed | 0 | 782 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "results: a selection is answered from the reports and not run"` | passed | 0 | 820 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "results: a test in two reports fails the run"` | passed | 0 | 805 ms | 1 |
| `npx vitest run tests/verify/selection.test.ts -t "placeCheck"` | passed | 0 | 795 ms | 35 |
| `npx vitest run tests/verify/selection.test.ts -t "agrees with vitest"` | passed | 0 | 6040 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "results: a selected test that failed fails its capability and is named"` | passed | 0 | 958 ms | 1 |
| `npx vitest run tests/verify/results.test.ts -t "a file that failed to load fails"` | passed | 0 | 723 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "results: an other check that fails or times out fails the run"` | passed | 0 | 762 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "results: a failed test fails the run even when no check selects it"` | passed | 0 | 1033 ms | 1 |
| `npx vitest run tests/ci.test.ts -t "the verify step runs when the tests failed"` | passed | 0 | 1260 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "results: a selection that matches no test fails"` | passed | 0 | 786 ms | 1 |
| `npx vitest run tests/verify/results.test.ts -t "only skipped tests select no test"` | passed | 0 | 652 ms | 1 |
| `npx vitest run tests/verify/selection.test.ts -t "unplaceable"` | passed | 0 | 751 ms | 18 |
| `npx vitest run tests/commands/verify.test.ts -t "results: a check that cannot be placed fails, even when pending"` | passed | 0 | 872 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "results: a failing selection of a pending capability is pending"` | passed | 0 | 917 ms | 1 |
| `npx vitest run tests/commands/verify.test.ts -t "^(?!project: this repository verifies)(?!results: )"` | passed | 0 | 2280 ms | 27 |
| `npx vitest run tests/commands/verify.test.ts -t "results: usage errors"` | passed | 0 | 798 ms | 1 |
| `npx vitest run tests/ci.test.ts -t "the local rule"` | passed | 0 | 753 ms | 1 |
| `npx vitest run tests/ci.test.ts -t "the documents say what CI runs"` | passed | 0 | 757 ms | 1 |
| `npx vitest run tests/ci.test.ts -t "the README states CI's duration before and after"` | passed | 0 | 872 ms | 1 |
| `npx vitest run tests/invariants/dependencies.test.ts` | passed | 0 | 737 ms | 2 |
| `npx vitest run tests/commands/approve.test.ts -t "the summary is in the prompt: purpose, outcomes and constraints in full\|a change to a canonical intent marks what is new and changed and names what is removed\|a delta is summarised as the intent it results in\|approve lists change.yaml and the intent files"` | passed | 0 | 935 ms | 4 |
| `npx vitest run tests/commands/accept.test.ts -t "the summary is in the prompt: the run, what no check shows and why, the assumptions, and the path to every row"` | passed | 0 | 805 ms | 1 |
| `npx vitest run tests/commands/verdict.test.ts -t "the summary is in the prompt: the ledger facts, the outcomes of the archived change\|an archived change whose folder holds a delta\|a v 2 archived change can be given a verdict"` | passed | 0 | 736 ms | 3 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "edited during confirmation is not approved\|raised during confirmation is not approved\|while the person was asked: refused"` | passed | 0 | 836 ms | 8 |
| `npx vitest run tests/commands/approve.test.ts -t "approve lists change.yaml and the intent files\|flow 2: choice 2 records nothing\|flow 2: nothing is preselected\|flow 2: an invalid choice is explained and asked again"` | passed | 0 | 830 ms | 7 |
| `npx vitest run tests/commands/accept.test.ts -t "the decision is three numbered choices, each saying what it leads to; no word is typed\|a decision typed as a word, an empty answer or a number outside the list records nothing\|an invalid choice is asked again and explained"` | passed | 0 | 865 ms | 3 |
| `npx vitest run tests/commands/verdict.test.ts -t "the verdict is picked from three numbered choices\|no choice, a word, or a number outside the list: nothing is written\|a verdict named on the command line is confirmed with a numbered choice"` | passed | 0 | 783 ms | 3 |
| `npx vitest run tests/prompt.test.ts -t "askChoice lists each choice with what it leads to and takes only a number of the list\|askReasons takes nothing by default"` | passed | 0 | 653 ms | 2 |
| `npx vitest run tests/commands/accept.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot and records the decision and the picked reason in words\|reasons are offered from the spec and picked by number; several are joined\|writing a reason stays possible, alone or with picked ones\|revise-intent offers the outcomes and constraints of the intent as reasons\|no reason picked: nothing is recorded"` | passed | 0 | 996 ms | 5 |
| `npx vitest run tests/commands/verdict.test.ts -t "partly and missed offer the outcomes as reasons; the picked text is the note\|the verdict is picked from three numbered choices\|without an archive folder the verdict can still be given"` | passed | 0 | 737 ms | 3 |
| `npx vitest run tests/commands/accept.test.ts tests/prompt.test.ts -t "the wording of an offered reason comes from the tool\|askReasons joins the picked reasons in list order, with a written one last"` | passed | 0 | 764 ms | 2 |
| `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot and records the decision and the picked reason in words\|recordDecision stores the hashes and the run"` | passed | 0 | 849 ms | 2 |
| `npx vitest run tests/commands/verdict.test.ts -t "the verdict is picked from three numbered choices\|partly and missed offer the outcomes as reasons; the picked text is the note\|the prompt shows the current verdict, and a later verdict is appended and wins"` | passed | 0 | 730 ms | 3 |
| `npx vitest run tests/change/load.test.ts tests/ledger.test.ts tests/commands/ledger.test.ts tests/change/gates.test.ts tests/commands/accept.test.ts -t "the entries of reviews: are decisions\|accept: open after accept and after accept-with-gaps\|a decision stays current after another verify run\|ledger\|v 3\|v 2"` | passed | 0 | 785 ms | 14 |
| `npx vitest run tests/archive/verified.test.ts -t "a high change whose checks fail is not archived, review or not"` | passed | 0 | 831 ms | 1 |
| `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "the latest run failed: refused, even after an earlier passing run, also when every row is checked\|archive: last verify run failed, judged by the latest run"` | passed | 0 | 783 ms | 2 |
| `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts tests/invariants/gate-order.test.ts -t "intent: no approval\|accept: intent closed\|without an approval is refused before anything runs\|gate"` | passed | 0 | 995 ms | 6 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "flow 2: without a terminal it exits 2 and writes nothing\|without a terminal: exit 2\|refuses input that is not a terminal\|piped input through the binary"` | passed | 0 | 1122 ms | 5 |
| `npx vitest run tests/commands/approve.test.ts tests/change/load.test.ts tests/archive/verified.test.ts -t "no step:\|the archive of a high-risk change needs the change ID typed\|other approvals accept y\|a named step\|Enter accepts the git name\|the step digests of a change without flow: 2 are byte-identical to before\|a change without flow: 2 archives as before"` | passed | 0 | 1218 ms | 15 |
| `npx vitest run tests/walkthrough.test.ts tests/invariants/list.test.ts tests/invariants/harness.test.ts` | passed | 0 | 8930 ms | 30 |
| `npx vitest run tests/commands/fidelity.test.ts -t "review: a plain accept asks no score and no reason"` | passed | 0 | 830 ms | 1 |
| `npx vitest run tests/commands/fidelity.test.ts -t "review: accept-deviation offers the rows not met as reasons"` | passed | 0 | 775 ms | 1 |
| `npx vitest run tests/commands/fidelity.test.ts tests/fidelity/review.test.ts -t "findings: accept on recorded findings is recorded as accept-deviation naming the rows"` | passed | 0 | 799 ms | 2 |
| `npx vitest run tests/fidelity/review.test.ts -t "findings: a row not met without a finding still refuses accept"` | passed | 0 | 777 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: records only the changes answered 1"` | passed | 0 | 1847 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change without flow 2 is skipped with its approve command"` | passed | 0 | 1620 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: three invalid answers record nothing"` | passed | 0 | 1382 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: a change edited during the prompt records nothing"` | passed | 0 | 869 ms | 1 |
| `npx vitest run tests/commands/fidelity.test.ts -t "close: an accept also approves the archive"` | passed | 0 | 813 ms | 1 |
| `npx vitest run tests/commands/fidelity.test.ts -t "close: correct approves no archive"` | passed | 0 | 825 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "approve --all: without a terminal it exits 2 and writes nothing"` | passed | 0 | 908 ms | 1 |
| `npx vitest run tests/claude-hook.test.ts -t "approve --all is refused"` | passed | 0 | 889 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: an approval is committed on a new branch and opened as a labelled pull request"` | passed | 0 | 1309 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: a written file changed since is not restored"` | passed | 0 | 1543 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: accept, verdict and fidelity --review each publish the files they wrote"` | passed | 0 | 3237 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: approve --all publishes its approvals in one pull request"` | passed | 0 | 2001 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: unrelated edits, staged files and the current branch are untouched"` | passed | 0 | 1569 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: the record is laid onto the default branch's version of the file"` | passed | 0 | 1816 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: an open owner-step pull request on the same files stops the next step before it asks"` | passed | 0 | 2293 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: a decision on files that differ from the default branch is not published"` | passed | 0 | 5066 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: outside a git repository only the files are named"` | passed | 0 | 1193 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: without a remote, without gh, or with --no-pr the commands are printed"` | passed | 0 | 3129 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: a failed push says what was done and prints the rest"` | passed | 0 | 1484 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: without a terminal nothing is published"` | passed | 0 | 2166 ms | 1 |
| `npx vitest run tests/claude-hook.test.ts -t "adding the owner-step label is refused"` | passed | 0 | 851 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: files the approval does not cover are left and named"` | passed | 0 | 1277 ms | 1 |
| `npx vitest run tests/decision-words-specs.test.ts -t "the accept tests are in accept.test.ts and use the new words"` | passed | 0 | 662 ms | 1 |
| `npx vitest run tests/change/gates.test.ts -t "accept: not asked at high risk when every row is checked\|archive: open at high risk without an acceptance when every row is checked"` | passed | 0 | 718 ms | 2 |
| `npx vitest run tests/change/gates.test.ts -t "accept: no acceptance, when a row is unchecked\|accept: asked at high risk before there is a spec\|accept: a low change on a capability stored high asks for it when a row is unchecked"` | passed | 0 | 771 ms | 3 |
| `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "at high risk with every row checked no acceptance is asked: nothing is shown or written\|recordDecision refuses a verified high change in which every row is checked"` | passed | 0 | 769 ms | 2 |
| `npx vitest run tests/commands/accept.test.ts tests/change/gates.test.ts -t "fix, then refused until a newer run; then an acceptance is asked although every row is checked, and accept works\|recordDecision: after a fix, an acceptance is asked again even when every row is checked\|accept: closed after fix, also when every row is checked"` | passed | 0 | 853 ms | 3 |
| `npx vitest run tests/change/gates.test.ts -t "accept: after a revise-intent and a new approval, asked only when a row is unchecked\|accept: an acceptance that went stale is not needed when every row is checked"` | passed | 0 | 808 ms | 2 |
| `npx vitest run tests/invariants/gate-sequences.test.ts tests/invariants/archive-sequences.test.ts tests/invariants/model.test.ts tests/invariants/list.test.ts` | passed | 0 | 5439 ms | 31 |
| `npx vitest run tests/commands/status.test.ts -t "flow 2, high with every row checked: no acceptance is asked and status says so\|flow 2, high: status says whether an acceptance will be asked\|flow 2, high with an unchecked row: walked through accept, fix and revise-intent to archive"` | passed | 0 | 1008 ms | 3 |
| `npx vitest run tests/commands/approve.test.ts -t "the prompt says what is asked next\|a low change on a high capability shows the effective risk and the high sentence"` | passed | 0 | 802 ms | 4 |
| `npx vitest run tests/archive/verified.test.ts -t "a high change with every row checked archives without a review and is recorded as not reviewed"` | passed | 0 | 776 ms | 1 |
| `npx vitest run tests/archive/verified.test.ts -t "a high change with an unchecked row archives with its review\|a standard change on a capability stored high is a high change"` | passed | 0 | 814 ms | 2 |
| `npx vitest run tests/commands/approve.test.ts -t "readable-approve: a new capability is shown in numbered sections"` | passed | 0 | 699 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts -t "readable-approve: marks and removed items are kept"` | passed | 0 | 702 ms | 1 |
| `npx vitest run tests/summary.test.ts tests/commands/approve.test.ts -t "readable-approve: only the layout changes\|readable-approve: a new capability is shown in numbered sections"` | passed | 0 | 713 ms | 2 |
| `npx vitest run tests/commands/approve.test.ts -t "readable-approve: approve --all shows numbered names"` | passed | 0 | 706 ms | 1 |
| `npx vitest run tests/summary.test.ts -t "readable-approve: wrapping widths\|readable-approve: a terminal reports its width"` | passed | 0 | 631 ms | 2 |
| `npx vitest run tests/summary.test.ts -t "readable-approve: long words and code spans"` | passed | 0 | 622 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "readable-approve: no line wider than the width"` | passed | 0 | 810 ms | 3 |
| `npx vitest run tests/commands/approve.test.ts -t "readable-approve: the README shows the approve prompts as they are"` | passed | 0 | 737 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "readable-approve: a resize does not refuse"` | passed | 0 | 757 ms | 4 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/verdict.test.ts -t "edited during confirmation is not approved\|while the person was asked: refused\|readable-approve: an edit is still refused"` | passed | 0 | 821 ms | 9 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: a change absent from the default branch is published with its approved files"` | passed | 0 | 1348 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: only the files the approval hashes are published from intents/"` | passed | 0 | 1591 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the checkout takes the merge of the pull request"` | passed | 0 | 1764 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: approve --all publishes a new change beside a known one"` | passed | 0 | 1280 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the prompt and the record are those of any approval"` | passed | 0 | 1614 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: a change on the default branch still commits only its record"` | passed | 0 | 1193 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: a change partly on the default branch is not published"` | passed | 0 | 1110 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the printed commands leave other staged files out of the commit"` | passed | 0 | 962 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the printed commands name the approved files of a new change"` | passed | 0 | 948 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish-new-change: the README describes a new change and shows the printed commands"` | passed | 0 | 923 ms | 1 |
| `npx vitest run tests/decision-words-specs.test.ts -t "every title selection of the three specs selects a test\|a title selection is read alternative by alternative\|a test made from a table is named by its title"` | passed | 0 | 664 ms | 3 |
| `npx vitest run tests/commands/accept.test.ts -t "accept-with-gaps opens the accept gate, keeps a snapshot"` | passed | 0 | 727 ms | 1 |
| `npx vitest run tests/commands/accept.test.ts -t "below high effective risk\|at high risk with every row checked\|a verify run made while the person was asked\|a decision typed as a word"` | passed | 0 | 877 ms | 4 |
| `npx vitest run tests/decision-words.test.ts -t "status and gate use the word accept"` | passed | 0 | 706 ms | 1 |
| `npx vitest run tests/decision-words.test.ts -t "the instructions name accept"` | passed | 0 | 909 ms | 1 |
| `npx vitest run tests/commands/status.test.ts -t "walked through accept, fix and revise-intent to archive"` | passed | 0 | 919 ms | 1 |
| `npx vitest run tests/decision-words.test.ts -t "the documents use accept for the second decision"` | passed | 0 | 686 ms | 1 |
| `npx vitest run tests/decision-words.test.ts -t "the command list names approve, accept and verdict"` | passed | 0 | 873 ms | 1 |
| `npx vitest run tests/commands/review.test.ts -t "the old word is not in the list of commands"` | passed | 0 | 842 ms | 1 |
| `npx vitest run tests/commands/accept.test.ts -t "the decision is three numbered choices, each saying what it leads to"` | passed | 0 | 853 ms | 1 |
| `npx vitest run tests/commands/accept.test.ts -t "fix, then refused until a newer run\|revise-intent offers the outcomes and constraints"` | passed | 0 | 806 ms | 2 |
| `npx vitest run tests/change/answers.test.ts -t "a new acceptance is written with the new answer\|the four answers"` | passed | 0 | 756 ms | 2 |
| `npx vitest run tests/decision-words.test.ts -t "the README gives every answer with what it leads to"` | passed | 0 | 663 ms | 1 |
| `npx vitest run tests/commands/review.test.ts -t "the old word on an intent-driven change\|the old word through the CLI"` | passed | 0 | 840 ms | 2 |
| `npx vitest run tests/change/answers.test.ts -t "an earlier accept-deviation\|an earlier correct\|an earlier reopen"` | passed | 0 | 843 ms | 3 |
| `npx vitest run tests/change/answers.test.ts -t "an earlier record is never rewritten\|no word, old or new"` | passed | 0 | 946 ms | 2 |
| `npx vitest run tests/invariants/pinned.test.ts tests/invariants/gate-order.test.ts` | passed | 0 | 965 ms | 4 |
| `npx vitest run tests/claude-hook.test.ts -t "records an acceptance is refused\|the old name of accept is refused\|the hook blocks accept, review and verdict"` | passed | 0 | 1598 ms | 83 |
| `npx vitest run tests/ci-guard.test.ts -t "recording an acceptance on a flow 2 change is refused"` | passed | 0 | 1326 ms | 1 |
| `npx vitest run tests/evals/guards.test.ts` | passed | 0 | 37348 ms | 24 |
| `npx vitest run tests/decision-words.test.ts -t "the guard table names accept"` | passed | 0 | 1817 ms | 1 |
| `npx vitest run tests/invariants/gate-sequences.test.ts tests/invariants/archive-sequences.test.ts tests/invariants/loop-sequences.test.ts` | passed | 0 | 15451 ms | 4 |
| `npx vitest run tests/change/gates.test.ts tests/archive/verified.test.ts tests/status.test.ts` | passed | 0 | 5364 ms | 117 |
| `npx vitest run tests/commands/accept.test.ts -t "without a terminal: exit 2, nothing written\|refuses input that is not a terminal"` | passed | 0 | 2040 ms | 2 |
| `npx vitest run tests/decision-words.test.ts -t "the earlier workflow keeps its words"` | passed | 0 | 1525 ms | 1 |
| `npx vitest run tests/fidelity/review.test.ts tests/commands/accept.test.ts tests/commands/review.test.ts -t "fidelity\|accept-deviation without a reason\|reopen closes the intent gate\|old-flow change\|earlier-workflow change"` | passed | 0 | 1222 ms | 12 |
| `npx vitest run tests/decision-words.test.ts -t "runtime dependencies stay commander and yaml"` | passed | 0 | 713 ms | 1 |
| `npx vitest run tests/invariants/command-exits.test.ts` | passed | 0 | 9631 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "the README keeps what it is, install, the workflow in brief, commands, limits and links"` | passed | 0 | 711 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "the line limit holds 250 lines and refuses 251\|the README is no longer than 250 lines"` | passed | 0 | 682 ms | 2 |
| `npx vitest run tests/docs.test.ts -t "the README has a row for every command"` | passed | 0 | 6898 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "the limits stay in the README"` | passed | 0 | 669 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "every option is on that page"` | passed | 0 | 6736 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "the README has a row for every command\|the README keeps what it is"` | passed | 0 | 6547 ms | 2 |
| `npx vitest run tests/docs.test.ts -t "every relative link and anchor"` | passed | 0 | 679 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "docs/README.md links every documentation page"` | passed | 0 | 662 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "no file name under docs/ holds the product name"` | passed | 0 | 669 ms | 1 |
| `npx vitest run tests/acceptance-binding/docs.test.ts tests/ci.test.ts tests/close-in-one-pr/docs.test.ts tests/decision-words.test.ts tests/evals/docs.test.ts tests/guard/docs.test.ts tests/guided-intent.test.ts tests/invariants/list.test.ts tests/ledger-check.test.ts tests/loop/readme.test.ts tests/readme.test.ts tests/task-planning.test.ts` | passed | 0 | 3320 ms | 112 |
| `npx vitest run tests/commands/init.test.ts -t "readme documents init"` | passed | 0 | 794 ms | 1 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "the README states the rule"` | passed | 0 | 681 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "names in a re-pointed file is a test of that file"` | passed | 0 | 681 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "CLAUDE.md says OpenIntend is documented in the README and docs/"` | passed | 0 | 671 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "re-pointed or met by the documentation"` | passed | 0 | 709 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "docs/superpowers/ keeps every dated file"` | passed | 0 | 674 ms | 1 |
| `npx vitest run tests/docs.test.ts -t "ledger and canonical files pass ledger --check"` | passed | 0 | 809 ms | 1 |
| `npx vitest run tests/hints/output.test.ts -t "validate shows the agent's hint under an issue in a spec"` | passed | 0 | 743 ms | 1 |
| `npx vitest run tests/hints/output.test.ts -t "an issue in an approved intent is the owner's"` | passed | 0 | 766 ms | 1 |
| `npx vitest run tests/hints/output.test.ts -t "a usage error ends with the next step"` | passed | 0 | 699 ms | 1 |
| `npx vitest run tests/hints/output.test.ts -t "a closed intent gate names the owner's command"` | passed | 0 | 697 ms | 1 |
| `npx vitest run tests/hints/output.test.ts -t "an owner command without a terminal gives the step to the owner"` | passed | 0 | 692 ms | 1 |
| `npx vitest run tests/hints/output.test.ts -t "a refused archive ends with the next step"` | passed | 0 | 758 ms | 1 |
| `npx vitest run tests/hints/rules.test.ts -t "no agent hint names an owner command or a protected edit"` | passed | 0 | 740 ms | 1 |
| `npx vitest run tests/hints/rules.test.ts -t "an unreadable change.yaml is the owner's to repair"` | passed | 0 | 698 ms | 1 |
| `npx vitest run tests/hints/output.test.ts -t "JSON carries the hint"` | passed | 0 | 770 ms | 1 |
| `npx vitest run tests/hints/output.test.ts -t "a usage error with --json prints the error as JSON"` | passed | 0 | 843 ms | 1 |
| `npx vitest run tests/hints/output.test.ts -t "each hook refusal carries a hint"` | passed | 0 | 846 ms | 1 |
| `npx vitest run tests/hints/output.test.ts -t "each guard finding carries a hint"` | passed | 0 | 1014 ms | 1 |
| `npx vitest run tests/hints/complete.test.ts` | passed | 0 | 654 ms | 5 |
| `npx vitest run tests/invariants/command-exits.test.ts tests/invariants/gate-sequences.test.ts tests/invariants/archive-sequences.test.ts` | passed | 0 | 9839 ms | 3 |
| `npx vitest run tests/commands/gate.test.ts tests/commands/publish.test.ts tests/commands/validate.test.ts` | passed | 0 | 21064 ms | 148 |
| `npx vitest run tests/hints/rules.test.ts -t "the same state gives the same hint"` | passed | 0 | 825 ms | 1 |
| `npx vitest run tests/hints/output.test.ts -t "existing JSON fields stay"` | passed | 0 | 733 ms | 1 |
| `npx vitest run tests/hints/rules.test.ts -t "runtime dependencies stay commander and yaml"` | passed | 0 | 693 ms | 1 |
| `npx vitest run tests/guard/judge.test.ts -t "workflow"` | passed | 0 | 1072 ms | 4 |
| `npx vitest run tests/guard/judge.test.ts -t "judge"` | passed | 0 | 967 ms | 1 |
| `npx vitest run tests/guard/judge.test.ts -t "head option"` | passed | 0 | 1053 ms | 1 |
| `npx vitest run tests/guard/owner-step.test.ts -t "owner steps"` | passed | 0 | 1149 ms | 12 |
| `npx vitest run tests/guard/owner-step.test.ts -t "not owner steps"` | passed | 0 | 860 ms | 7 |
| `npx vitest run tests/guard/owner-step.test.ts -t "output"` | passed | 0 | 1551 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "cannot read"` | passed | 0 | 2979 ms | 9 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "fails while"` | passed | 0 | 1428 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "not built"` | passed | 0 | 881 ms | 1 |
| `npx vitest run tests/hooks/coverage.test.ts -t "PowerShell"` | passed | 0 | 687 ms | 1 |
| `npx vitest run tests/hooks/coverage.test.ts -t "matcher"` | passed | 0 | 705 ms | 1 |
| `npx vitest run tests/hooks/coverage.test.ts -t "change.yaml"` | passed | 0 | 777 ms | 1 |
| `npx vitest run tests/guard/docs.test.ts` | passed | 0 | 732 ms | 5 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: the build passes"` | passed | 0 | 1542 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: everything else is refused"` | passed | 0 | 1493 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: a dist that throws on load"` | passed | 0 | 1104 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: unreadable input"` | passed | 0 | 996 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: a deciding failure refuses the build"` | passed | 0 | 791 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: nothing widens"` | passed | 0 | 779 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: the message names the fix"` | passed | 0 | 780 ms | 1 |
| `npx vitest run tests/hooks/fail-closed.test.ts -t "hook-stale-build: stop"` | passed | 0 | 786 ms | 1 |
| `npx vitest run tests/guard/docs.test.ts -t "hook-stale-build"` | passed | 0 | 620 ms | 2 |
| `npx vitest run tests/lasting-decisions/guard.test.ts -t "a changed file of the other change makes\|canonical text the archive did not write\|the label does not turn an edited change"` | passed | 0 | 3314 ms | 3 |
| `npx vitest run tests/lasting-decisions/hook.test.ts -t "a gate that is open, or closed for another reason\|change.yaml stays protected\|an agent cannot open the door"` | passed | 0 | 1197 ms | 3 |
| `npx vitest run tests/guard/archived-approvals.test.ts -t "added and archived"` | passed | 0 | 900 ms | 3 |
| `npx vitest run tests/guard/archived-approvals.test.ts -t "altered or removed"` | passed | 0 | 1056 ms | 6 |
| `npx vitest run tests/guard/archived-approvals.test.ts -t "approval after an undo"` | passed | 0 | 1246 ms | 1 |
| `npx vitest run tests/guard/archived-approvals.test.ts -t "not on the base"` | passed | 0 | 786 ms | 2 |
| `npx vitest run tests/guard/archived-approvals.test.ts -t "behind a link"` | passed | 0 | 710 ms | 1 |
| `npx vitest run tests/scripts.test.ts -t "dependencies"` | passed | 0 | 635 ms | 1 |
| `npx vitest run tests/guard/archived-approvals.test.ts -t "needs no label"` | passed | 0 | 1429 ms | 3 |
| `npx vitest run tests/guide.test.ts -t "asks every element in the template's order"` | passed | 0 | 653 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "each question names the element and says when it is required"` | passed | 0 | 648 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "follow-ups ask how an outcome is met, what must never happen and who is affected"` | passed | 0 | 658 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "asks outcomes and constraints by name then text until no name"` | passed | 0 | 654 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "guided: asks for the capability name when none is given"` | passed | 0 | 670 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "guided: an invalid capability name is asked again"` | passed | 0 | 677 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "guided: an empty capability name means none"` | passed | 0 | 685 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "answers are written as given under their element"` | passed | 0 | 659 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "a multi-line answer ends at an empty line and is trimmed"` | passed | 0 | 651 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "guided: writes the change from the answers"` | passed | 0 | 676 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "no question offers a default answer"` | passed | 0 | 647 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "an element with no answer keeps the template's text"` | passed | 0 | 649 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "names the required elements still empty"` | passed | 0 | 661 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "guided: says which required elements are still empty"` | passed | 0 | 666 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "guided: end of input writes nothing and exits 1"` | passed | 0 | 669 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "an interrupt closes the terminal"` | passed | 0 | 838 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "guided: a refusal comes before the first question"` | passed | 0 | 705 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "only stdin and stdout both a terminal, without --no-guide, guide"` | passed | 0 | 658 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "without a terminal new writes today's template and asks nothing"` | passed | 0 | 828 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "the --no-guide option writes today's template"` | passed | 0 | 797 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "guided: a capability that takes a delta is not asked about"` | passed | 0 | 682 ms | 1 |
| `npx vitest run tests/commands/instructions.test.ts -t "elicit tells the agent to ask one question at a time and use --no-guide"` | passed | 0 | 673 ms | 1 |
| `npx vitest run tests/commands/instructions.test.ts -t "elicit uses the dialogue's questions"` | passed | 0 | 690 ms | 1 |
| `npx vitest run tests/commands/instructions.test.ts -t "elicit --json"` | passed | 0 | 675 ms | 1 |
| `npx vitest run tests/guided-intent.test.ts -t "the README describes the guided dialogue and the elicit guide"` | passed | 0 | 632 ms | 1 |
| `npx vitest run tests/guided-intent.test.ts -t "no new runtime dependency and no network"` | passed | 0 | 617 ms | 1 |
| `npx vitest run tests/ledger-chain.test.ts -t "archive writes content hashes of the canonical files it published, and prev"` | passed | 0 | 726 ms | 1 |
| `npx vitest run tests/ledger-chain.test.ts -t "a line with prev and content round-trips byte for byte"` | passed | 0 | 668 ms | 1 |
| `npx vitest run tests/ledger-chain.test.ts -t "lineHash is the SHA-256 of the line text\|appendLine chains a new line to the line before it"` | passed | 0 | 697 ms | 2 |
| `npx vitest run tests/ledger-chain.test.ts -t "a verdict line carries prev"` | passed | 0 | 711 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "a verdict laid onto a moved ledger is chained"` | passed | 0 | 1262 ms | 1 |
| `npx vitest run tests/ledger-chain.test.ts -t "rechain sets prev of each added line against the base"` | passed | 0 | 682 ms | 1 |
| `npx vitest run tests/ledger-check.test.ts -t "an intact chain after earlier lines and matching canonical files\|an empty or missing ledger"` | passed | 0 | 711 ms | 2 |
| `npx vitest run tests/ledger-check.test.ts -t "an edited earlier line breaks the chain\|a removed line and a null prev\|a line without prev after the chain started"` | passed | 0 | 702 ms | 3 |
| `npx vitest run tests/ledger-check.test.ts -t "a canonical file that differs\|a canonical intent recorded as null\|a capability key outside"` | passed | 0 | 697 ms | 3 |
| `npx vitest run tests/ledger-check.test.ts -t "after a real archive the check passes\|through the binary: ledger --check"` | passed | 0 | 1032 ms | 2 |
| `npx vitest run tests/ledger-check.test.ts -t "CI runs ledger --check on every pull request and on main"` | passed | 0 | 662 ms | 1 |
| `npx vitest run tests/ledger-check.test.ts -t "summarise: figures per risk class\|ledger prints a line per risk class and names nobody"` | passed | 0 | 678 ms | 2 |
| `npx vitest run tests/commands/ledger.test.ts` | passed | 0 | 910 ms | 16 |
| `npx vitest run tests/ledger-check.test.ts -t "the README documents the new keys"` | passed | 0 | 683 ms | 1 |
| `npx vitest run tests/ledger-check.test.ts -t "a ledger written before the chain"` | passed | 0 | 673 ms | 1 |
| `npx vitest run tests/ledger-chain.test.ts -t "an earlier line stays as it was"` | passed | 0 | 694 ms | 1 |
| `npx vitest run tests/ledger-chain.test.ts -t "archive and verdict decide as before when the chain is broken\|a verdict line carries prev"` | passed | 0 | 778 ms | 2 |
| `npx vitest run tests/archive/verified.test.ts tests/commands/verdict.test.ts` | passed | 0 | 2234 ms | 64 |
| `npx vitest run tests/lasting-decisions/follow.test.ts -t "during the merge the ledger line follows the default branch"` | passed | 0 | 1758 ms | 1 |
| `npx vitest run tests/ledger-check.test.ts -t "hashing uses node:crypto only"` | passed | 0 | 679 ms | 1 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "loop stops for no progress after three rounds and names the checks"` | passed | 0 | 741 ms | 1 |
| `npx vitest run tests/loop/progress.test.ts -t "three rounds failing the same checks are no progress\|two rounds failing the same checks are not yet"` | passed | 0 | 633 ms | 2 |
| `npx vitest run tests/loop/progress.test.ts -t "a round without a run does not count"` | passed | 0 | 615 ms | 1 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "loop.no_progress_rounds sets the number of rounds"` | passed | 0 | 753 ms | 1 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "a stop for no progress ends when a run fails other checks"` | passed | 0 | 765 ms | 1 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "a stop for no progress ends when a run passes"` | passed | 0 | 741 ms | 1 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "a stop for no progress ends when the owner approves again"` | passed | 0 | 759 ms | 1 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "the stop stands while the same checks fail"` | passed | 0 | 756 ms | 1 |
| `npx vitest run tests/loop/progress.test.ts -t "another set of failing checks starts the count afresh\|another spec starts the count afresh\|a passing run is never no progress\|rounds before the owner's latest record do not count\|the latest run must still fail the same checks"` | passed | 0 | 622 ms | 5 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "loop records the failing checks and the spec in each round"` | passed | 0 | 733 ms | 1 |
| `npx vitest run tests/loop/progress.test.ts -t "failing checks are those that did not pass, once each"` | passed | 0 | 631 ms | 1 |
| `npx vitest run tests/loop/record.test.ts -t "a round may hold failing and spec"` | passed | 0 | 647 ms | 1 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "status shows a stop for no progress"` | passed | 0 | 738 ms | 1 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "the archive line counts the stops for no progress"` | passed | 0 | 769 ms | 1 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "instructions loop states the rule\|the README states the rule"` | passed | 0 | 827 ms | 2 |
| `npx vitest run tests/commands/approve.test.ts -t "approve asks about a loop stopped for no progress"` | passed | 0 | 801 ms | 1 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "gate, verify and archive do not read a stop for no progress"` | passed | 0 | 782 ms | 1 |
| `npx vitest run tests/loop/progress.test.ts -t "only the recorded rounds and the latest run decide"` | passed | 0 | 614 ms | 1 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "the budget still stops a loop whose failing checks change"` | passed | 0 | 765 ms | 1 |
| `npx vitest run tests/loop/progress.test.ts -t "rounds recorded before failing was recorded never count"` | passed | 0 | 628 ms | 1 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "an earlier loop.yaml is read as before\|a ledger line without the count shows it as unknown"` | passed | 0 | 748 ms | 2 |
| `npx vitest run tests/commands/loop-progress.test.ts -t "a loop whose failing checks change asks the owner nothing"` | passed | 0 | 845 ms | 1 |
| `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml, and nothing else"` | passed | 0 | 638 ms | 1 |
| `npx vitest run tests/commands/loop.test.ts` | passed | 0 | 1497 ms | 14 |
| `npx vitest run tests/loop` | passed | 0 | 1327 ms | 69 |
| `npx vitest run tests/change/load.test.ts -t "loop max_rounds is read from change.yaml\|a loop max_rounds that is not a positive integer is a usage error"` | passed | 0 | 723 ms | 9 |
| `npx vitest run tests/commands/new.test.ts -t "new writes the budget from the config or the default\|new --max-rounds sets the budget\|a budget that is not a positive integer creates nothing"` | passed | 0 | 818 ms | 3 |
| `npx vitest run tests/status.test.ts -t "a spent budget stops work\|a spent budget never stops a passing change\|a standing block is the owner step\|a block does not outrank a closed intent gate"` | passed | 0 | 653 ms | 4 |
| `npx vitest run tests/commands/approve.test.ts -t "the prompt states the budget\|approving again grants rounds\|nothing to approve while the loop runs\|a stopped loop is not approved without a confirmation\|a stopped loop still needs an interactive terminal\|a spent budget on a passing change is not a reason to approve\|approving again answers a block"` | passed | 0 | 1107 ms | 7 |
| `npx vitest run tests/change/hashes.test.ts -t "a change without a budget hashes as before\|the budget is part of the approval"` | passed | 0 | 680 ms | 2 |
| `npx vitest run tests/self.test.ts` | passed | 0 | 931 ms | 4 |
| `npx vitest run tests/commands/block.test.ts` | passed | 0 | 1614 ms | 9 |
| `npx vitest run tests/commands/status.test.ts -t "status shows the loop line\|status --json has the loop state\|a change without flow 2 has no loop line\|the list shows a blocked change as the owner step\|status writes nothing while a block stands"` | passed | 0 | 962 ms | 5 |
| `npx vitest run tests/invariants/loop-sequences.test.ts` | passed | 0 | 4944 ms | 2 |
| `npx vitest run tests/archive/verified.test.ts -t "the archive line records what the loop cost\|a change that never asked the loop has zero rounds and blocks"` | passed | 0 | 809 ms | 2 |
| `npx vitest run tests/commands/ledger.test.ts -t "ledger shows a rounds column\|ledger --json rows carry rounds"` | passed | 0 | 655 ms | 2 |
| `npx vitest run tests/ledger.test.ts -t "an archive line without the loop keys still reads\|a line with the loop keys and a line without round-trip"` | passed | 0 | 640 ms | 2 |
| `npx vitest run tests/commands/instructions.test.ts -t "instructions loop prints the contract\|instructions spec says not to weaken a check"` | passed | 0 | 786 ms | 2 |
| `npx vitest run tests/claude-hook.test.ts -t "loop.yaml is not edited by hand\|the loop and block commands are allowed"` | passed | 0 | 1210 ms | 2 |
| `npx vitest run tests/ci-guard.test.ts -t "removing or altering a loop event is a finding\|appending loop events is not a finding\|an archived loop.yaml is not a finding"` | passed | 0 | 1186 ms | 3 |
| `npx vitest run tests/naming.test.ts -t "the practice is written one way"` | passed | 0 | 742 ms | 1 |
| `npx vitest run tests/naming.test.ts -t "current text uses neither the old workflow name nor IDD"` | passed | 0 | 664 ms | 1 |
| `npx vitest run tests/naming.test.ts -t "naming check: IDD only in the README, docs and the label"` | passed | 0 | 618 ms | 1 |
| `npx vitest run tests/commands/accept.test.ts tests/commands/verify.test.ts -t "an old-flow change: refused, pointing at fidelity --review\|an old-flow change is refused"` | passed | 0 | 780 ms | 2 |
| `npx vitest run tests/commands/review.test.ts -t "the old word on an earlier-workflow change still points at fidelity --review"` | passed | 0 | 697 ms | 1 |
| `npx vitest run tests/commands/loop.test.ts tests/commands/block.test.ts -t "exit 2: an unknown change, a change without flow 2 and a broken loop.yaml\|wrong usage is exit 2 and records nothing"` | passed | 0 | 817 ms | 2 |
| `npx vitest run tests/verify/list.test.ts -t "verify --list: a change without checks, a change without flow 2, and wrong usage"` | passed | 0 | 775 ms | 1 |
| `npx vitest run tests/help.test.ts` | passed | 0 | 1241 ms | 4 |
| `npx vitest run tests/naming.test.ts -t "current text uses neither the old workflow name nor IDD\|naming check: canonical text and history are not read"` | passed | 0 | 707 ms | 2 |
| `npx vitest run tests/public-interfaces.test.ts` | passed | 0 | 25445 ms | 21 |
| `npx vitest run tests/naming.test.ts -t "naming check: the old name outside the README fails in any capitalisation"` | passed | 0 | 631 ms | 1 |
| `npx vitest run tests/naming.test.ts -t "naming check: a second README line with the old name fails"` | passed | 0 | 621 ms | 1 |
| `npx vitest run tests/naming.test.ts -t "naming check: identifiers keep the old name"` | passed | 0 | 618 ms | 1 |
| `npx vitest run tests/naming.test.ts -t "naming check: canonical text and history are not read"` | passed | 0 | 622 ms | 1 |
| `npx vitest run tests/naming.test.ts -t "the README gives the earlier name once"` | passed | 0 | 615 ms | 1 |
| `npx vitest run tests/naming.test.ts -t "the documentation names the intent-driven workflow"` | passed | 0 | 608 ms | 1 |
| `npx vitest run tests/docs.test.ts` | passed | 0 | 6764 ms | 14 |
| `npx vitest run tests/naming.test.ts -t "the README maps the framework's terms"` | passed | 0 | 623 ms | 1 |
| `npx vitest run tests/naming.test.ts -t "the README says which IDD it means"` | passed | 0 | 611 ms | 1 |
| `npx vitest run tests/naming.test.ts -t "framework terms for what OpenIntend does not build appear only in the terminology section"` | passed | 0 | 713 ms | 1 |
| `npx vitest run tests/self.test.ts -t "own repository validates"` | passed | 0 | 831 ms | 1 |
| `npx vitest run tests/decision-words-specs.test.ts` | passed | 0 | 735 ms | 5 |
| `npx vitest run tests/docs.test.ts -t "history is unchanged"` | passed | 0 | 816 ms | 2 |
| `npx vitest run tests/naming.test.ts -t "the identifiers keep their exact text"` | passed | 0 | 660 ms | 1 |
| `npx vitest run tests/change/hashes.test.ts tests/change/gates.test.ts tests/change/approvals.test.ts` | passed | 0 | 1491 ms | 78 |
| `npx vitest run tests/claude-hook.test.ts` | passed | 0 | 3923 ms | 202 |
| `npx vitest run tests/commands/hook.test.ts -t "pre-tool-use"` | passed | 0 | 1328 ms | 2 |
| `npx vitest run tests/ci-guard.test.ts` | passed | 0 | 2362 ms | 30 |
| `npx vitest run tests/commands/guard.test.ts` | passed | 0 | 2091 ms | 5 |
| `npx vitest run tests/scripts.test.ts -t "wrapper"` | passed | 0 | 1243 ms | 2 |
| `npx vitest run tests/scripts.test.ts -t "not built"` | passed | 0 | 1060 ms | 1 |
| `npx vitest run tests/commands/hook.test.ts -t "stop"` | passed | 0 | 1111 ms | 3 |
| `npx vitest run tests/commands/hooks.test.ts -t "install"` | passed | 0 | 1393 ms | 9 |
| `npx vitest run tests/commands/hooks.test.ts -t "twice"` | passed | 0 | 715 ms | 1 |
| `npx vitest run tests/commands/hooks.test.ts -t "parse"` | passed | 0 | 726 ms | 1 |
| `npx vitest run tests/commands/hooks.test.ts -t "dry run"` | passed | 0 | 688 ms | 1 |
| `npx vitest run tests/commands/hooks.test.ts -t "pre-push"` | passed | 0 | 779 ms | 2 |
| `npx vitest run tests/commands/hooks.test.ts -t "status"` | passed | 0 | 1300 ms | 3 |
| `npx vitest run tests/hooks/installed.test.ts -t "state"` | passed | 0 | 832 ms | 5 |
| `npx vitest run tests/commands/validate.test.ts -t "hook"` | passed | 0 | 779 ms | 3 |
| `npx vitest run tests/hooks/claude-code.test.ts -t "settings"` | passed | 0 | 917 ms | 19 |
| `npx vitest run tests/hooks/claude-code.test.ts -t "shell"` | passed | 0 | 881 ms | 23 |
| `npx vitest run tests/ci-guard.test.ts -t "hook"` | passed | 0 | 779 ms | 3 |
| `npx vitest run tests/commands/override.test.ts -t "terminal"` | passed | 0 | 846 ms | 2 |
| `npx vitest run tests/commands/override.test.ts -t "confirm"` | passed | 0 | 716 ms | 2 |
| `npx vitest run tests/commands/override.test.ts -t "refuse"` | passed | 0 | 816 ms | 3 |
| `npx vitest run tests/hooks/claude-code.test.ts -t "override"` | passed | 0 | 663 ms | 1 |
| `npx vitest run tests/hooks/rules.test.ts` | passed | 0 | 684 ms | 3 |
| `npx vitest run tests/loop/no-harness.test.ts` | passed | 0 | 642 ms | 2 |
| `npx vitest run tests/hooks/harness.test.ts` | passed | 0 | 962 ms | 2 |
| `npx vitest run tests/readme.test.ts -t "hooks"` | passed | 0 | 626 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "override: a change.yaml edit is published"` | passed | 0 | 1222 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "override: a change.yaml edit of no fact is published"` | passed | 0 | 1232 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "override: an intent edit is published"` | passed | 0 | 1202 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "override: a file changed on the default branch"` | passed | 0 | 1195 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "publish: a commit with no changes opens no pull request"` | passed | 0 | 1146 ms | 1 |
| `npx vitest run tests/product-name.test.ts -t "names the product and the command by the new names"` | passed | 0 | 714 ms | 1 |
| `npx vitest run tests/product-name.test.ts -t "the old name is found with its file and line, also across a line break"` | passed | 0 | 659 ms | 1 |
| `npx vitest run tests/product-name.test.ts -t "identifiers, the alias and the old variables beside the new ones are not the old name"` | passed | 0 | 663 ms | 1 |
| `npx vitest run tests/product-name.test.ts -t "canonical text, history and tests are not read"` | passed | 0 | 672 ms | 1 |
| `npx vitest run tests/product-name.test.ts -t "the README says once what the product was called"` | passed | 0 | 651 ms | 1 |
| `npx vitest run tests/product-name.test.ts -t "ivk and openintend give the same output and exit code"` | passed | 0 | 4380 ms | 1 |
| `npx vitest run tests/product-name.test.ts -t "help and messages name commands as ivk, whichever name started it"` | passed | 0 | 1433 ms | 1 |
| `npx vitest run tests/commands/approve.test.ts tests/commands/accept.test.ts tests/commands/block.test.ts tests/commands/fidelity.test.ts tests/commands/gate.test.ts tests/commands/hooks.test.ts tests/commands/init.test.ts tests/commands/instructions.test.ts tests/commands/loop.test.ts tests/commands/status.test.ts tests/commands/validate.test.ts` | passed | 0 | 5077 ms | 375 |
| `npx vitest run tests/product-name.test.ts -t "the package is named ivk, provides both commands and points to the repository"` | passed | 0 | 661 ms | 1 |
| `npx vitest run tests/product-name.test.ts -t "IVK_CHANGE names the change of the Stop hook, OPENINTEND_CHANGE still does, and the new one wins"` | passed | 0 | 1451 ms | 1 |
| `npx vitest run tests/product-name.test.ts -t "IVK_TEST_RESULTS names the report folder, OPENINTEND_TEST_RESULTS still does, and the new one wins"` | passed | 0 | 756 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "the setup command gets the starting checkout under its new and its old name"` | passed | 0 | 3441 ms | 1 |
| `npx vitest run tests/product-name.test.ts -t "the guard workflow and the pre-push hook are out of date, and one install updates them in place"` | passed | 0 | 1090 ms | 1 |
| `npx vitest run tests/product-name.test.ts -t "init replaces the instructions block in place, once"` | passed | 0 | 1066 ms | 1 |
| `npx vitest run tests/product-name.test.ts -t "the skill file is out of date, not foreign, and skills install updates it"` | passed | 0 | 1119 ms | 1 |
| `npx vitest run tests/product-name.test.ts -t "an owner-only command is refused"` | passed | 0 | 708 ms | 17 |
| `npx vitest run tests/product-name.test.ts -t "the folder, the markers and the other identifiers keep their exact text"` | passed | 0 | 922 ms | 1 |
| `npx vitest run tests/change/hashes.test.ts` | passed | 0 | 804 ms | 20 |
| `npx vitest run tests/product-name.test.ts -t "dated documents and the links to earlier CI runs are as they were"` | passed | 0 | 732 ms | 1 |
| `npx vitest run tests/decision-words-specs.test.ts -t "every title selection"` | passed | 0 | 783 ms | 2 |
| `npx vitest run tests/commands/init.test.ts -t "a new project validates and takes a change"` | passed | 0 | 1127 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "the risk option sets the default risk"` | passed | 0 | 707 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "inside another project"` | passed | 0 | 714 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "the block states the rules and commands"` | passed | 0 | 807 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "the block names nobody"` | passed | 0 | 874 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "a CLAUDE.md that does not point to AGENTS.md"` | passed | 0 | 781 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "instruction-file notes come from the shipped adapters"` | passed | 0 | 783 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "a second run does nothing"` | passed | 0 | 843 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "an existing project keeps its files"` | passed | 0 | 761 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "an outdated block is replaced and the rest is kept"` | passed | 0 | 737 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "an AGENTS.md without a block"` | passed | 0 | 712 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "a dry run writes nothing"` | passed | 0 | 752 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "json lists the same files"` | passed | 0 | 726 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "next steps after writing"` | passed | 0 | 701 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "the hook installer is named when the CLI has one"` | passed | 0 | 852 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "the line-ending line"` | passed | 0 | 714 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "the block names only commands the CLI has"` | passed | 0 | 818 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "the block carries the instructions text"` | passed | 0 | 737 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "the hook agrees with the block"` | passed | 0 | 745 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "the hook refuses an edit to every path the block says is never edited"` | passed | 0 | 855 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "damaged markers"` | passed | 0 | 711 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "an unreadable AGENTS.md"` | passed | 0 | 735 ms | 1 |
| `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml"` | passed | 0 | 645 ms | 1 |
| `npx vitest run tests/commands/init.test.ts -t "existing commands are unchanged"` | passed | 0 | 746 ms | 1 |
| `npx vitest run tests/commands/instructions.test.ts` | passed | 0 | 954 ms | 32 |
| `npx vitest run tests/verify/record.test.ts -t "a run whose ok disagrees with its counts is refused"` | passed | 0 | 689 ms | 1 |
| `npx vitest run tests/verify/strict-commands.test.ts` | passed | 0 | 1573 ms | 1 |
| `npx vitest run tests/verify/record.test.ts -t "a run with a missing or mistyped field is refused"` | passed | 0 | 646 ms | 1 |
| `npx vitest run tests/verify/record.test.ts -t "results must be whole and agree with the counts"` | passed | 0 | 651 ms | 1 |
| `npx vitest run tests/verify/record.test.ts -t "published must name a recorded run"` | passed | 0 | 642 ms | 1 |
| `npx vitest run tests/atomic.test.ts -t "a write that fails half way leaves every record as it was"` | passed | 0 | 667 ms | 1 |
| `npx vitest run tests/atomic.test.ts -t "a process killed while writing leaves either the old record or the new one"` | passed | 0 | 758 ms | 1 |
| `npx vitest run tests/atomic.test.ts -t "every record writer in src writes through writeAtomic\|writeAtomic replaces the whole file"` | passed | 0 | 639 ms | 2 |
| `npx vitest run tests/verify/list.test.ts -t "verify --list prints each distinct check"` | passed | 0 | 669 ms | 1 |
| `npx vitest run tests/verify/list.test.ts -t "verify --list --json gives the check list as JSON"` | passed | 0 | 765 ms | 1 |
| `npx vitest run tests/verify/list.test.ts -t "verify --list writes no file, records no run and leaves the loop untouched"` | passed | 0 | 1149 ms | 1 |
| `npx vitest run tests/verify/list.test.ts -t "a change without checks, a change without flow 2, and wrong usage"` | passed | 0 | 732 ms | 1 |
| `npx vitest run tests/help.test.ts -t "gate help names the steps\|approve help"` | passed | 0 | 987 ms | 2 |
| `npx vitest run tests/help.test.ts -t "archive help names what opens it\|the package description"` | passed | 0 | 904 ms | 2 |
| `npx vitest run tests/verify/record.test.ts -t "strict reading accepts every verify.yaml OpenIntend wrote"` | passed | 0 | 1303 ms | 1 |
| `npx vitest run tests/verify/evidence.test.ts -t "a run recorded before check results existed"` | passed | 0 | 730 ms | 1 |
| `npx vitest run tests/commands/gate.test.ts tests/commands/status.test.ts tests/commands/loop.test.ts tests/commands/block.test.ts` | passed | 0 | 2172 ms | 76 |
| `npx vitest run tests/archive/verified.test.ts tests/ledger.test.ts` | passed | 0 | 2041 ms | 56 |
| `npx vitest run tests/atomic.test.ts -t "atomic writes use only Node"` | passed | 0 | 676 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "a red run names its commit and a clean tree"` | passed | 0 | 1241 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "a red run on a dirty tree says so"` | passed | 0 | 1739 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "the record of an earlier run does not make the tree dirty"` | passed | 0 | 3058 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "outside git a red run records neither"` | passed | 0 | 1188 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "replay passes when the new checks fail on the code at red"` | passed | 0 | 1789 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "a check that passes on the code at red is named"` | passed | 0 | 1816 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "a baseline that fails on the code at red is named"` | passed | 0 | 2318 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "an error on the code at red is not red"` | passed | 0 | 1810 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "each item is replayed at its own red commit"` | passed | 0 | 2806 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "a test file removed since red is not replayed"` | passed | 0 | 1914 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "a replay without a red refuses and records nothing"` | passed | 0 | 772 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "replay wrong usage exits 2"` | passed | 0 | 2168 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "a red that cannot be replayed is named with its reason"` | passed | 0 | 2581 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "an item marked REPLAY none is not replayed"` | passed | 0 | 1553 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "a REPLAY line needs a reason and an item"` | passed | 0 | 721 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "a REPLAY line does not make a red stale"` | passed | 0 | 2254 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "replay without a test side or git exits 2"` | passed | 0 | 2506 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "replay settings that cannot be used are errors"` | passed | 0 | 810 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "the setup command runs in the temporary checkout"` | passed | 0 | 3985 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "a project below the root of its repository is replayed"` | passed | 0 | 1822 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "since: a new red run of an open change is replayed"` | passed | 0 | 2453 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "since: a change archived on the branch is replayed"` | passed | 0 | 3008 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "since: a red run on the base branch is not replayed"` | passed | 0 | 1881 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "since: a new red run without a commit fails"` | passed | 0 | 1387 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "since: an archived change without its red fails"` | passed | 0 | 2914 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "since: an unknown ref exits 2"` | passed | 0 | 1339 ms | 1 |
| `npx vitest run tests/verify/replay-repository.test.ts -t "this repository replays in CI"` | passed | 0 | 656 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "a replay is recorded per item"` | passed | 0 | 1813 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "fidelity says whether a red was replayed"` | passed | 0 | 4113 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "a malformed replay or commit is refused"` | passed | 0 | 5254 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "replay prints JSON"` | passed | 0 | 2505 ms | 1 |
| `npx vitest run tests/evals/guards.test.ts -t "replay: G15 and G17 are caught in CI"` | passed | 0 | 3905 ms | 1 |
| `npx vitest run tests/verify/replay-repository.test.ts -t "the documents say how to replay and its limits"` | passed | 0 | 648 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "replay leaves the checkout alone"` | passed | 0 | 5351 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "an interrupted replay removes its checkout"` | passed | 0 | 4261 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "a replay is never the passing run"` | passed | 0 | 3233 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "without git or a test side a change goes from red to archive"` | passed | 0 | 5622 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "archive requires a replay only when the project says so"` | passed | 0 | 12815 ms | 3 |
| `npx vitest run tests/verify/replay.test.ts -t "a change without flow 2 is unaffected"` | passed | 0 | 765 ms | 1 |
| `npx vitest run tests/verify/replay.test.ts -t "records without a commit are read as before"` | passed | 0 | 1710 ms | 1 |
| `npx vitest run tests/risk-policy.test.ts -t "no risk map gives today's rules"` | passed | 0 | 630 ms | 1 |
| `npx vitest run tests/risk-policy.test.ts -t "a class or a field left out keeps today's rule"` | passed | 0 | 632 ms | 1 |
| `npx vitest run tests/risk-policy.test.ts -t "the project file"` | passed | 0 | 644 ms | 1 |
| `npx vitest run tests/risk-policy.test.ts -t "names match case-insensitively"` | passed | 0 | 684 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "without a risk map the issues are today's"` | passed | 0 | 675 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "a listed section is required at its class"` | passed | 0 | 788 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "the outcome rule holds"` | passed | 0 | 713 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "project section: read like a built-in section"` | passed | 0 | 653 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "a delta replaces it"` | passed | 0 | 706 ms | 1 |
| `npx vitest run tests/project-sections.test.ts -t "new: the intent includes"` | passed | 0 | 698 ms | 1 |
| `npx vitest run tests/project-sections.test.ts -t "new, guided"` | passed | 0 | 667 ms | 1 |
| `npx vitest run tests/project-sections.test.ts -t "show: a project section"` | passed | 0 | 677 ms | 1 |
| `npx vitest run tests/project-sections.test.ts -t "approve summary"` | passed | 0 | 668 ms | 1 |
| `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance always"` | passed | 0 | 784 ms | 1 |
| `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance never"` | passed | 0 | 755 ms | 1 |
| `npx vitest run tests/change/acceptance-rule.test.ts -t "acceptance when-unchecked at standard"` | passed | 0 | 730 ms | 1 |
| `npx vitest run tests/change/acceptance-rule.test.ts -t "without a risk map the rule is today's"` | passed | 0 | 721 ms | 1 |
| `npx vitest run tests/change/acceptance-rule.test.ts -t "approve says what else"` | passed | 0 | 677 ms | 1 |
| `npx vitest run tests/risk-policy.test.ts -t "policy issues: each value"` | passed | 0 | 629 ms | 1 |
| `npx vitest run tests/risk-policy.test.ts -t "policy issues: a risk value that is not a map"` | passed | 0 | 630 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "policy check"` | passed | 0 | 708 ms | 1 |
| `npx vitest run tests/guard/policy-findings.test.ts -t "a dropped section and a lower acceptance rule"` | passed | 0 | 661 ms | 1 |
| `npx vitest run tests/guard/policy-findings.test.ts -t "removing the risk map"` | passed | 0 | 656 ms | 1 |
| `npx vitest run tests/guard/policy-findings.test.ts -t "a value the head cannot use"` | passed | 0 | 662 ms | 1 |
| `npx vitest run tests/guard/policy-findings.test.ts -t "a stronger policy, or a rewrite"` | passed | 0 | 657 ms | 1 |
| `npx vitest run tests/guard/policy-findings.test.ts -t "only the owner label"` | passed | 0 | 666 ms | 1 |
| `npx vitest run tests/commands/validate-risk-policy.test.ts -t "settled intents"` | passed | 0 | 811 ms | 1 |
| `npx vitest run tests/risk-policy.test.ts -t "docs: the risk policy is documented"` | passed | 0 | 635 ms | 1 |
| `npx vitest run tests/guard/zones.test.ts -t "reading force_high"` | passed | 0 | 678 ms | 14 |
| `npx vitest run tests/guard/zones.test.ts -t "matching"` | passed | 0 | 643 ms | 21 |
| `npx vitest run tests/commands/validate.test.ts -t "force_high: not a list of patterns"` | passed | 0 | 934 ms | 7 |
| `npx vitest run tests/commands/validate.test.ts -t "force_high: a pattern that matches no file"` | passed | 0 | 720 ms | 1 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "zone path without a covering change"` | passed | 0 | 693 ms | 1 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "covering change passes"` | passed | 0 | 786 ms | 2 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "does not cover"` | passed | 0 | 739 ms | 4 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "removed zone still counts"` | passed | 0 | 683 ms | 1 |
| `npx vitest run tests/commands/guard.test.ts -t "zone"` | passed | 0 | 1109 ms | 1 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "shrinking"` | passed | 0 | 689 ms | 6 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "growing"` | passed | 0 | 714 ms | 4 |
| `npx vitest run tests/guard/zones.test.ts -t "covers"` | passed | 0 | 625 ms | 25 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "only the owner label"` | passed | 0 | 726 ms | 1 |
| `npx vitest run tests/self.test.ts -t "zones"` | passed | 0 | 666 ms | 1 |
| `npx vitest run tests/readme.test.ts -t "zones"` | passed | 0 | 630 ms | 1 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "no zones"` | passed | 0 | 688 ms | 3 |
| `npx vitest run tests/commands/validate.test.ts -t "force_high: no zones"` | passed | 0 | 801 ms | 3 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "outside the zones"` | passed | 0 | 683 ms | 1 |
| `npx vitest run tests/guard/zone-findings.test.ts -t "archived before the zones"` | passed | 0 | 683 ms | 1 |
| `npx vitest run tests/change/classes.test.ts -t "without a canonical spec every item is new"` | passed | 0 | 645 ms | 1 |
| `npx vitest run tests/change/classes.test.ts -t "unchanged item is a regression\|changed CHECK line makes"` | passed | 0 | 641 ms | 2 |
| `npx vitest run tests/change/classes.test.ts -t "BASELINE line makes a changed item a baseline"` | passed | 0 | 643 ms | 1 |
| `npx vitest run tests/change/classes.test.ts -t "canonical BASELINE line keeps"` | passed | 0 | 645 ms | 1 |
| `npx vitest run tests/commands/validate.test.ts -t "baseline without a reason\|misplaced and repeated baselines"` | passed | 0 | 769 ms | 2 |
| `npx vitest run tests/commands/validate.test.ts -t "baseline on an unchanged item"` | passed | 0 | 752 ms | 1 |
| `npx vitest run tests/commands/validate.test.ts -t "a baseline with a reason on a new item is valid"` | passed | 0 | 733 ms | 1 |
| `npx vitest run tests/verify/report.test.ts -t "fidelity shows the class\|fidelity lists each baseline"` | passed | 0 | 673 ms | 2 |
| `npx vitest run tests/commands/show.test.ts -t "show marks the class"` | passed | 0 | 660 ms | 1 |
| `npx vitest run tests/commands/status.test.ts -t "status carries the classes"` | passed | 0 | 697 ms | 1 |
| `npx vitest run tests/archive/verified.test.ts -t "archive line counts the baselines"` | passed | 0 | 718 ms | 1 |
| `npx vitest run tests/commands/ledger.test.ts -t "ledger shows the baselines"` | passed | 0 | 654 ms | 1 |
| `npx vitest run tests/archive/verified.test.ts -t "a first archive adopts a passing test as a baseline"` | passed | 0 | 721 ms | 1 |
| `npx vitest run tests/archive/verified.test.ts -t "any mix of classes verifies and archives"` | passed | 0 | 732 ms | 1 |
| `npx vitest run tests/commands/status.test.ts -t "baselines add no owner step"` | passed | 0 | 745 ms | 1 |
| `npx vitest run tests/archive/verified.test.ts tests/commands/validate.test.ts` | passed | 0 | 3110 ms | 146 |
| `npx vitest run tests/commands/ledger.test.ts -t "a line without baselines shows -"` | passed | 0 | 661 ms | 1 |
| `npx vitest run tests/ledger.test.ts` | passed | 0 | 660 ms | 12 |
| `npx vitest run tests/commands/validate.test.ts -t "a change without flow 2 ignores BASELINE lines"` | passed | 0 | 708 ms | 1 |
| `npx vitest run tests/intent/serves.test.ts -t "a comma name alone"` | passed | 0 | 611 ms | 1 |
| `npx vitest run tests/intent/serves.test.ts -t "between other names"` | passed | 0 | 614 ms | 1 |
| `npx vitest run tests/intent/serves.test.ts -t "case and whitespace"` | passed | 0 | 605 ms | 1 |
| `npx vitest run tests/intent/serves.test.ts -t "longest name wins"` | passed | 0 | 612 ms | 1 |
| `npx vitest run tests/intent/serves.test.ts -t "no comma names"` | passed | 0 | 604 ms | 1 |
| `npx vitest run tests/intent/serves.test.ts -t "double quotes is one name"` | passed | 0 | 631 ms | 1 |
| `npx vitest run tests/intent/spec-file.test.ts -t "serves a comma name"` | passed | 0 | 640 ms | 1 |
| `npx vitest run tests/intent/spec-file.test.ts -t "serves a comma constraint"` | passed | 0 | 635 ms | 1 |
| `npx vitest run tests/intent/intent-file.test.ts -t "comma in a name"` | passed | 0 | 631 ms | 1 |
| `npx vitest run tests/intent/spec-file.test.ts -t "misspelt comma name"` | passed | 0 | 637 ms | 1 |
| `npx vitest run tests/change/coverage.test.ts -t "comma name"` | passed | 0 | 646 ms | 1 |
| `npx vitest run tests/verify/report.test.ts -t "comma name"` | passed | 0 | 654 ms | 1 |
| `npx vitest run tests/outline.test.ts -t "comma name"` | passed | 0 | 633 ms | 1 |
| `npx vitest run tests/intent/spec-file.test.ts tests/change/coverage.test.ts tests/verify/report.test.ts tests/outline.test.ts` | passed | 0 | 755 ms | 89 |
| `npx vitest run tests/verify/junit.test.ts -t "a pytest report"` | passed | 0 | 625 ms | 1 |
| `npx vitest run tests/verify/junit.test.ts -t "an error is a failed test\|the classname is never part of the name\|comments, processing instructions"` | passed | 0 | 635 ms | 3 |
| `npx vitest run tests/verify/junit.test.ts -t "a suite with an error or failure of its own"` | passed | 0 | 622 ms | 1 |
| `npx vitest run tests/verify/junit.test.ts -t "is not a test report"` | passed | 0 | 630 ms | 11 |
| `npx vitest run tests/verify/test-runners.test.ts -t "a single .xml file is read as JUnit"` | passed | 0 | 681 ms | 1 |
| `npx vitest run tests/verify/test-runners.test.ts -t "a folder: "` | passed | 0 | 676 ms | 1 |
| `npx vitest run tests/verify/runners.test.ts -t "declared runners are read after the built-in one"` | passed | 0 | 648 ms | 1 |
| `npx vitest run tests/verify/runners.test.ts -t "is a selection of a declared runner\|a declared name option is read\|a long name option may be written with ="` | passed | 0 | 646 ms | 5 |
| `npx vitest run tests/verify/runners.test.ts -t "is unplaceable"` | passed | 0 | 638 ms | 14 |
| `npx vitest run tests/verify/runners.test.ts -t "a substring pattern matches the name\|a test without a file is selected only"` | passed | 0 | 671 ms | 2 |
| `npx vitest run tests/verify/test-runners.test.ts -t "verify --results answers a pytest selection\|verify --results with a pytest setting, through the built binary"` | passed | 0 | 1001 ms | 2 |
| `npx vitest run tests/verify/test-runners.test.ts -t "a selection is answered only from reports in its"` | passed | 0 | 665 ms | 1 |
| `npx vitest run tests/verify/test-runners.test.ts -t "a declared runner's selection runs with its report added"` | passed | 0 | 669 ms | 1 |
| `npx vitest run tests/verify/test-runners.test.ts -t "a declared runner's selection that ran no test"` | passed | 0 | 674 ms | 1 |
| `npx vitest run tests/verify/test-runners.test.ts -t "verify <change> and archive read the setting"` | passed | 0 | 743 ms | 1 |
| `npx vitest run tests/verify/test-runners.test.ts -t "the safety rules hold for JUnit reports"` | passed | 0 | 660 ms | 1 |
| `npx vitest run tests/verify/test-runners.test.ts -t "a selection with a file filter over JUnit tests that have no file"` | passed | 0 | 675 ms | 1 |
| `npx vitest run tests/verify/test-runners.test.ts -t "verify --results fails a pytest command it cannot place"` | passed | 0 | 669 ms | 1 |
| `npx vitest run tests/verify/test-runners.test.ts -t "the documentation describes the report formats"` | passed | 0 | 669 ms | 1 |
| `npx vitest run tests/verify/runners.test.ts -t "a project without a setting has only the built-in Vitest runner\|the built-in runner is unchanged by declared ones\|report words are added"` | passed | 0 | 635 ms | 3 |
| `npx vitest run tests/verify/test-runners.test.ts -t "a Vitest project without a setting reads no .xml file"` | passed | 0 | 671 ms | 1 |
| `npx vitest run tests/verify/selection.test.ts tests/verify/results.test.ts` | passed | 0 | 4171 ms | 48 |
| `npx vitest run tests/verify/evidence.test.ts -t "a selection\|verify records each check\|archive refuses a change whose selection ran no test"` | passed | 0 | 735 ms | 6 |
| `npx vitest run tests/commands/verify.test.ts -t "results: "` | passed | 0 | 1025 ms | 12 |
| `npx vitest run tests/verify/test-runners.test.ts -t "a selection with a file filter over JUnit tests that have no file\|verify --results fails a pytest command it cannot place"` | passed | 0 | 670 ms | 2 |
| `npx vitest run tests/verify/runners.test.ts -t "is a broken project file"` | passed | 0 | 648 ms | 17 |
| `npx vitest run tests/verify/test-runners.test.ts -t "a broken runner setting is exit 2 before any check runs"` | passed | 0 | 711 ms | 1 |
| `npx vitest run tests/verify/runners.test.ts -t "validate reports a broken runner setting"` | passed | 0 | 637 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "figures per risk class"` | passed | 0 | 640 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "empty ledger has no classes"` | passed | 0 | 646 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "unknown is left out of the share met"` | passed | 0 | 664 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "corrected change keeps its verdict"` | passed | 0 | 652 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "minimum of five verdicts"` | passed | 0 | 660 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "rounded down"` | passed | 0 | 654 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "standing at 20 verdicts"` | passed | 0 | 709 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "standing below 85%"` | passed | 0 | 659 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "standing at 50 verdicts"` | passed | 0 | 672 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "corrected met does not count toward the standing"` | passed | 0 | 660 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "named as IDD's thresholds"` | passed | 0 | 675 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "json carries the figures"` | passed | 0 | 835 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "earlier lines are counted"` | passed | 0 | 674 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "nobody is named"` | passed | 0 | 650 ms | 1 |
| `npx vitest run tests/verdict-evidence.test.ts -t "report only"` | passed | 0 | 877 ms | 1 |
| `npx vitest run tests/readme.test.ts -t "verdict rates"` | passed | 0 | 628 ms | 1 |

## Dropped checks

None.

## Failures

None.
