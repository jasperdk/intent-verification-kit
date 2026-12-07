# Fidelity: project-init

Verified: run 1 at 2026-12-07T17:49:40.725Z, 24 of 24 checks passed

| Capability | Kind | Item | Served by | Status | Changed |
|---|---|---|---|---|---|
| project-init | outcome | One command creates a project | init creates the project files | passed | yes |
| project-init | outcome | Agents are told the rules | init writes the instructions block | passed | yes |
| project-init | outcome | Running it again is safe | init is safe to run again | passed | yes |
| project-init | outcome | It shows what it will do | init shows what it will do | passed | yes |
| project-init | outcome | It names the next steps | init names the next steps | passed | yes |
| project-init | outcome | The README documents it | The README documents init | passed | yes |
| project-init | criterion | init creates the project files | A new project validates and takes a change, The risk option sets the default risk, Inside another project | passed | yes |
| project-init | scenario | A new project validates and takes a change | `npx vitest run tests/commands/init.test.ts -t "a new project validates and takes a change"` | passed | yes |
| project-init | scenario | The risk option sets the default risk | `npx vitest run tests/commands/init.test.ts -t "the risk option sets the default risk"` | passed | yes |
| project-init | scenario | Inside another project | `npx vitest run tests/commands/init.test.ts -t "inside another project"` | passed | yes |
| project-init | criterion | init writes the instructions block | The block states the rules and commands, The block names nobody, A CLAUDE.md that does not point to AGENTS.md | passed | yes |
| project-init | scenario | The block states the rules and commands | `npx vitest run tests/commands/init.test.ts -t "the block states the rules and commands"` | passed | yes |
| project-init | scenario | The block names nobody | `npx vitest run tests/commands/init.test.ts -t "the block names nobody"` | passed | yes |
| project-init | scenario | A CLAUDE.md that does not point to AGENTS.md | `npx vitest run tests/commands/init.test.ts -t "a CLAUDE.md that does not point to AGENTS.md"` | passed | yes |
| project-init | criterion | init is safe to run again | A second run does nothing, An existing project keeps its files, An outdated block is replaced and the rest is kept, An AGENTS.md without a block | passed | yes |
| project-init | scenario | A second run does nothing | `npx vitest run tests/commands/init.test.ts -t "a second run does nothing"` | passed | yes |
| project-init | scenario | An existing project keeps its files | `npx vitest run tests/commands/init.test.ts -t "an existing project keeps its files"` | passed | yes |
| project-init | scenario | An outdated block is replaced and the rest is kept | `npx vitest run tests/commands/init.test.ts -t "an outdated block is replaced and the rest is kept"` | passed | yes |
| project-init | scenario | An AGENTS.md without a block | `npx vitest run tests/commands/init.test.ts -t "an AGENTS.md without a block"` | passed | yes |
| project-init | criterion | init shows what it will do | A dry run writes nothing, JSON lists the same files | passed | yes |
| project-init | scenario | A dry run writes nothing | `npx vitest run tests/commands/init.test.ts -t "a dry run writes nothing"` | passed | yes |
| project-init | scenario | JSON lists the same files | `npx vitest run tests/commands/init.test.ts -t "json lists the same files"` | passed | yes |
| project-init | criterion | init names the next steps | Next steps after writing, The hook installer is named when the CLI has one, The line-ending line | passed | yes |
| project-init | scenario | Next steps after writing | `npx vitest run tests/commands/init.test.ts -t "next steps after writing"` | passed | yes |
| project-init | scenario | The hook installer is named when the CLI has one | `npx vitest run tests/commands/init.test.ts -t "the hook installer is named when the CLI has one"` | passed | yes |
| project-init | scenario | The line-ending line | `npx vitest run tests/commands/init.test.ts -t "the line-ending line"` | passed | yes |
| project-init | criterion | The README documents init | README sections | passed | yes |
| project-init | scenario | README sections | `npx vitest run tests/commands/init.test.ts -t "readme documents init"` | passed | yes |
| project-init | criterion | The block and the tool agree | The block names only commands the CLI has, The block carries the instructions text, The hook agrees with the block | passed | yes |
| project-init | scenario | The block names only commands the CLI has | `npx vitest run tests/commands/init.test.ts -t "the block names only commands the CLI has"` | passed | yes |
| project-init | scenario | The block carries the instructions text | `npx vitest run tests/commands/init.test.ts -t "the block carries the instructions text"` | passed | yes |
| project-init | scenario | The hook agrees with the block | `npx vitest run tests/commands/init.test.ts -t "the hook agrees with the block"` | passed | yes |
| project-init | criterion | Damaged input is left alone | Damaged markers, An unreadable AGENTS.md | passed | yes |
| project-init | scenario | Damaged markers | `npx vitest run tests/commands/init.test.ts -t "damaged markers"` | passed | yes |
| project-init | scenario | An unreadable AGENTS.md | `npx vitest run tests/commands/init.test.ts -t "an unreadable AGENTS.md"` | passed | yes |
| project-init | constraint | No new runtime dependency | `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml"` | passed | yes |
| project-init | constraint | Nothing existing is lost | init is safe to run again, Damaged input is left alone | passed | yes |
| project-init | constraint | The block and the tool agree | The block and the tool agree | passed | yes |
| project-init | constraint | Existing commands behave as before | `npx vitest run tests/commands/init.test.ts -t "existing commands are unchanged"`, `npx vitest run tests/commands/instructions.test.ts` | passed | yes |
| project-init | assumption | Empty folders are enough |  |  | yes |
| project-init | assumption | What counts as the line-ending line |  |  | yes |
| project-init | assumption | The pointer line for CLAUDE.md |  |  | yes |
| project-init | assumption | Refusal inside another project is exit 1 |  |  | yes |
| project-init | assumption | A run writes all or nothing |  |  | yes |

## Failures

None.
