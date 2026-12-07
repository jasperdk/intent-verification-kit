# Fidelity: project-init

Verified: run 3 at 2026-12-07T17:50:03.798Z, 32 of 32 checks passed

| Capability | Kind | Item | Served by | Status | Changed |
|---|---|---|---|---|---|
| project-init | outcome | One command creates a project | Init creates the project files, The default risk can be set, The project is created in the current folder | passed | yes |
| project-init | outcome | Agents are told the rules | Init writes the instructions block into AGENTS.md, The block states the rules and the commands, A CLAUDE.md that does not point to AGENTS.md is named | passed | yes |
| project-init | outcome | Running it again is safe | A second run changes only what is missing or out of date | passed | yes |
| project-init | outcome | It shows what it will do | Init shows what it will do | passed | yes |
| project-init | outcome | It names the next steps | Init names the next steps | passed | yes |
| project-init | outcome | The README documents it | The README documents init | passed | yes |
| project-init | criterion | Init creates the project files | A folder becomes a project, The project works afterwards, The built CLI runs it where no project exists | passed | yes |
| project-init | scenario | A folder becomes a project | `npx vitest run tests/commands/init.test.ts -t "creates the project files in a folder that is not a project"` | passed | yes |
| project-init | scenario | The project works afterwards | `npx vitest run tests/commands/init.test.ts -t "validate exits 0 and new works after init"` | passed | yes |
| project-init | scenario | The built CLI runs it where no project exists | `npx vitest run tests/commands/init.test.ts -t "the built CLI runs init outside a project"` | passed | yes |
| project-init | criterion | The default risk can be set | A risk class is given, An unknown risk class | passed | yes |
| project-init | scenario | A risk class is given | `npx vitest run tests/commands/init.test.ts -t "init --risk sets the default risk"` | passed | yes |
| project-init | scenario | An unknown risk class | `npx vitest run tests/commands/init.test.ts -t "an unknown risk exits 2 and writes nothing"` | passed | yes |
| project-init | criterion | The project is created in the current folder | A subfolder of a git repository, A subfolder of a project | passed | yes |
| project-init | scenario | A subfolder of a git repository | `npx vitest run tests/commands/init.test.ts -t "creates the project in the current folder, not at a git root above"` | passed | yes |
| project-init | scenario | A subfolder of a project | `npx vitest run tests/commands/init.test.ts -t "refuses in a subfolder of an existing project and names it"` | passed | yes |
| project-init | criterion | Init writes the instructions block into AGENTS.md | No AGENTS.md yet, AGENTS.md has text of its own | passed | yes |
| project-init | scenario | No AGENTS.md yet | `npx vitest run tests/commands/init.test.ts -t "writes the instructions block into a new AGENTS.md"` | passed | yes |
| project-init | scenario | AGENTS.md has text of its own | `npx vitest run tests/commands/init.test.ts -t "adds the block to an existing AGENTS.md and keeps its text"` | passed | yes |
| project-init | criterion | The block states the rules and the commands | The rules and the gate, The commands of an agent and of the owner, Nothing of this repository, Marked and honest about what it is | passed | yes |
| project-init | scenario | The rules and the gate | `npx vitest run tests/agent-instructions.test.ts -t "the block states the process rules and the gate check"` | passed | yes |
| project-init | scenario | The commands of an agent and of the owner | `npx vitest run tests/agent-instructions.test.ts -t "the block names the agent's commands, the owner's commands and the instructions command"` | passed | yes |
| project-init | scenario | Nothing of this repository | `npx vitest run tests/agent-instructions.test.ts -t "the block names no person and nothing specific to this repository"` | passed | yes |
| project-init | scenario | Marked and honest about what it is | `npx vitest run tests/agent-instructions.test.ts -t "the block is marked as OpenIntend's and says what checks the rules"` | passed | yes |
| project-init | criterion | A CLAUDE.md that does not point to AGENTS.md is named | CLAUDE.md without a pointer, CLAUDE.md with a pointer | passed | yes |
| project-init | scenario | CLAUDE.md without a pointer | `npx vitest run tests/commands/init.test.ts -t "says when CLAUDE.md does not mention AGENTS.md and does not edit it"` | passed | yes |
| project-init | scenario | CLAUDE.md with a pointer | `npx vitest run tests/commands/init.test.ts -t "says nothing about a CLAUDE.md that mentions AGENTS.md"` | passed | yes |
| project-init | criterion | A second run changes only what is missing or out of date | Nothing to do, An existing project with files of its own, The block is out of date | passed | yes |
| project-init | scenario | Nothing to do | `npx vitest run tests/commands/init.test.ts -t "a second run changes nothing and says so"` | passed | yes |
| project-init | scenario | An existing project with files of its own | `npx vitest run tests/commands/init.test.ts -t "creates what is missing in an existing project and overwrites nothing"` | passed | yes |
| project-init | scenario | The block is out of date | `npx vitest run tests/commands/init.test.ts -t "replaces its own block when the text differs and keeps text outside the markers"` | passed | yes |
| project-init | criterion | Init shows what it will do | A dry run, The list as data | passed | yes |
| project-init | scenario | A dry run | `npx vitest run tests/commands/init.test.ts -t "init --dry-run lists what it would do, shows the block and writes nothing"` | passed | yes |
| project-init | scenario | The list as data | `npx vitest run tests/commands/init.test.ts -t "init --json prints the list as data, with and without --dry-run"` | passed | yes |
| project-init | criterion | Init names the next steps | After writing, No line-ending rule, The line-ending rule is there | passed | yes |
| project-init | scenario | After writing | `npx vitest run tests/commands/init.test.ts -t "prints the next steps after writing: new and the hooks command"` | passed | yes |
| project-init | scenario | No line-ending rule | `npx vitest run tests/commands/init.test.ts -t "prints the .gitattributes line when it is missing and does not edit .gitattributes"` | passed | yes |
| project-init | scenario | The line-ending rule is there | `npx vitest run tests/commands/init.test.ts -t "says nothing about a .gitattributes that has the line"` | passed | yes |
| project-init | criterion | Damaged markers and unreadable files are reported | One marker without the other, A file it cannot read | passed | yes |
| project-init | scenario | One marker without the other | `npx vitest run tests/commands/init.test.ts -t "a damaged block is reported with exit 2 and nothing is written"` | passed | yes |
| project-init | scenario | A file it cannot read | `npx vitest run tests/commands/init.test.ts -t "a path it cannot read or use is reported with exit 2 and nothing is written"` | passed | yes |
| project-init | criterion | The block comes from the tool's own sources | Every command in the block exists, The loop rules and the artefacts are the tool's, The hook refuses what the block forbids | passed | yes |
| project-init | scenario | Every command in the block exists | `npx vitest run tests/agent-instructions.test.ts -t "every command the block names is a command of the CLI"` | passed | yes |
| project-init | scenario | The loop rules and the artefacts are the tool's | `npx vitest run tests/agent-instructions.test.ts -t "the block holds the loop rules and artefacts that instructions prints"` | passed | yes |
| project-init | scenario | The hook refuses what the block forbids | `npx vitest run tests/agent-instructions.test.ts -t "the hook refuses every owner command and every protected path the block names"` | passed | yes |
| project-init | criterion | The README documents init | Install, the entry and Not built yet | passed | yes |
| project-init | scenario | Install, the entry and Not built yet | `npx vitest run tests/commands/init.test.ts -t "the README documents init"` | passed | yes |
| project-init | constraint | No new runtime dependency | `npx vitest run tests/invariants/dependencies.test.ts` | passed | yes |
| project-init | constraint | Nothing existing is lost | A second run changes only what is missing or out of date, Damaged markers and unreadable files are reported | passed | yes |
| project-init | constraint | The block and the tool agree | The block comes from the tool's own sources | passed | yes |
| project-init | constraint | Existing commands behave as before | `npx vitest run tests/cli.test.ts -t "every command but init is registered with the arguments and options it had"`, `npx vitest run tests/walkthrough.test.ts` | passed | yes |
| project-init | assumption | The hooks command is named before it exists |  |  | yes |
| project-init | assumption | The line that points to AGENTS.md |  |  | yes |
| project-init | assumption | Rules of the earlier workflow are left out of the block |  |  | yes |
| project-init | assumption | The rules the hooks check |  |  | yes |
| project-init | assumption | --risk on an existing project |  |  | yes |
| project-init | assumption | Nothing is written when anything is wrong |  |  | yes |
| project-init | assumption | When notes and next steps are printed |  |  | yes |
| project-init | assumption | Empty folders |  |  | yes |
| project-init | assumption | What counts as the line-ending rule |  |  | yes |

## Failures

None.
