# Fidelity: project-init

Verified: run 3 at 2026-12-08T06:19:37.417Z, 27 of 27 checks passed

| Capability | Kind | Item | Served by | Status | Changed | Class |
|---|---|---|---|---|---|---|
| project-init | outcome | One command creates a project | init creates the project files | passed | yes |  |
| project-init | outcome | Agents are told the rules | init writes the instructions block | passed | yes |  |
| project-init | outcome | Running it again is safe | init is safe to run again | passed | yes |  |
| project-init | outcome | It shows what it will do | init shows what it will do | passed | yes |  |
| project-init | outcome | It names the next steps | init names the next steps | passed | yes |  |
| project-init | outcome | The README documents it | The README documents init | passed | yes |  |
| project-init | criterion | init creates the project files | A new project validates and takes a change, The risk option sets the default risk, Inside another project | passed | yes |  |
| project-init | scenario | A new project validates and takes a change | `npx vitest run tests/commands/init.test.ts -t "a new project validates and takes a change"` | passed | yes | new |
| project-init | scenario | The risk option sets the default risk | `npx vitest run tests/commands/init.test.ts -t "the risk option sets the default risk"` | passed | yes | new |
| project-init | scenario | Inside another project | `npx vitest run tests/commands/init.test.ts -t "inside another project"` | passed | yes | new |
| project-init | criterion | init writes the instructions block | The block states the rules and commands, The block names nobody, A CLAUDE.md that does not point to AGENTS.md, Instruction-file notes come from the shipped adapters | passed | yes |  |
| project-init | scenario | The block states the rules and commands | `npx vitest run tests/commands/init.test.ts -t "the block states the rules and commands"` | passed | yes | new |
| project-init | scenario | The block names nobody | `npx vitest run tests/commands/init.test.ts -t "the block names nobody"` | passed | yes | new |
| project-init | scenario | A CLAUDE.md that does not point to AGENTS.md | `npx vitest run tests/commands/init.test.ts -t "a CLAUDE.md that does not point to AGENTS.md"` | passed | yes | new |
| project-init | scenario | Instruction-file notes come from the shipped adapters | `npx vitest run tests/commands/init.test.ts -t "instruction-file notes come from the shipped adapters"`, `npx vitest run tests/loop/no-harness.test.ts` | passed | yes | new |
| project-init | criterion | init is safe to run again | A second run does nothing, An existing project keeps its files, An outdated block is replaced and the rest is kept, An AGENTS.md without a block | passed | yes |  |
| project-init | scenario | A second run does nothing | `npx vitest run tests/commands/init.test.ts -t "a second run does nothing"` | passed | yes | new |
| project-init | scenario | An existing project keeps its files | `npx vitest run tests/commands/init.test.ts -t "an existing project keeps its files"` | passed | yes | new |
| project-init | scenario | An outdated block is replaced and the rest is kept | `npx vitest run tests/commands/init.test.ts -t "an outdated block is replaced and the rest is kept"` | passed | yes | new |
| project-init | scenario | An AGENTS.md without a block | `npx vitest run tests/commands/init.test.ts -t "an AGENTS.md without a block"` | passed | yes | new |
| project-init | criterion | init shows what it will do | A dry run writes nothing, JSON lists the same files | passed | yes |  |
| project-init | scenario | A dry run writes nothing | `npx vitest run tests/commands/init.test.ts -t "a dry run writes nothing"` | passed | yes | new |
| project-init | scenario | JSON lists the same files | `npx vitest run tests/commands/init.test.ts -t "json lists the same files"` | passed | yes | new |
| project-init | criterion | init names the next steps | Next steps after writing, The hook installer is named when the CLI has one, The line-ending line | passed | yes |  |
| project-init | scenario | Next steps after writing | `npx vitest run tests/commands/init.test.ts -t "next steps after writing"` | passed | yes | new |
| project-init | scenario | The hook installer is named when the CLI has one | `npx vitest run tests/commands/init.test.ts -t "the hook installer is named when the CLI has one"` | passed | yes | new |
| project-init | scenario | The line-ending line | `npx vitest run tests/commands/init.test.ts -t "the line-ending line"` | passed | yes | new |
| project-init | criterion | The README documents init | README sections | passed | yes |  |
| project-init | scenario | README sections | `npx vitest run tests/commands/init.test.ts -t "readme documents init"` | passed | yes | new |
| project-init | criterion | The block and the tool agree | The block names only commands the CLI has, The block carries the instructions text, The hook agrees with the block, The hook refuses the paths the block forbids | passed | yes |  |
| project-init | scenario | The block names only commands the CLI has | `npx vitest run tests/commands/init.test.ts -t "the block names only commands the CLI has"` | passed | yes | new |
| project-init | scenario | The block carries the instructions text | `npx vitest run tests/commands/init.test.ts -t "the block carries the instructions text"` | passed | yes | new |
| project-init | scenario | The hook agrees with the block | `npx vitest run tests/commands/init.test.ts -t "the hook agrees with the block"` | passed | yes | new |
| project-init | scenario | The hook refuses the paths the block forbids | `npx vitest run tests/commands/init.test.ts -t "the hook refuses an edit to every path the block says is never edited"` | passed | yes | new |
| project-init | criterion | Damaged input is left alone | Damaged markers, An unreadable AGENTS.md | passed | yes |  |
| project-init | scenario | Damaged markers | `npx vitest run tests/commands/init.test.ts -t "damaged markers"` | passed | yes | new |
| project-init | scenario | An unreadable AGENTS.md | `npx vitest run tests/commands/init.test.ts -t "an unreadable AGENTS.md"` | passed | yes | new |
| project-init | constraint | No new runtime dependency | `npx vitest run tests/invariants/dependencies.test.ts -t "runtime dependencies are commander and yaml"` | passed | yes | new |
| project-init | constraint | Nothing existing is lost | init is safe to run again, Damaged input is left alone | passed | yes |  |
| project-init | constraint | The block and the tool agree | The block and the tool agree | passed | yes |  |
| project-init | constraint | Existing commands behave as before | `npx vitest run tests/commands/init.test.ts -t "existing commands are unchanged"`, `npx vitest run tests/commands/instructions.test.ts` | passed | yes | new |
| project-init | assumption | Empty folders are enough |  |  | yes |  |
| project-init | assumption | What counts as the line-ending line |  |  | yes |  |
| project-init | assumption | The pointer line for CLAUDE.md |  |  | yes |  |
| project-init | assumption | Refusal inside another project is exit 1 |  |  | yes |  |
| project-init | assumption | A run writes all or nothing |  |  | yes |  |
| project-init | assumption | Harness text ships outside src/ |  |  | yes |  |

## Baselines

None.

## Failures

None.
