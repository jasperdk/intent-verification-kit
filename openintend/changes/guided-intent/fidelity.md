# Fidelity: guided-intent

Verified: run 1 at 2026-12-07T14:45:05.337Z, 25 of 26 checks passed

| Capability | Kind | Item | Served by | Status | Changed |
|---|---|---|---|---|---|
| guided-intent | outcome | A person at a terminal is asked | The dialogue follows the template, Outcomes and constraints one by one, The capability is asked for when none is given | passed | yes |
| guided-intent | outcome | Answers are written as given | Answers are written as given | passed | yes |
| guided-intent | outcome | An empty answer leaves the element to fill | An empty answer is skipped | passed | yes |
| guided-intent | outcome | Ctrl+C writes nothing | An interrupted dialogue writes nothing | passed | yes |
| guided-intent | outcome | Without a terminal nothing changes | Without a terminal nothing changes | failed | yes |
| guided-intent | outcome | The dialogue can be skipped | Without a terminal nothing changes | failed | yes |
| guided-intent | outcome | An agent runs the same dialogue | The elicit guide | passed | yes |
| guided-intent | outcome | The README says how | The README describes it | passed | yes |
| guided-intent | criterion | The dialogue follows the template | Every element in order, Required elements are marked, Socratic follow-ups | passed | yes |
| guided-intent | scenario | Every element in order | `npx vitest run tests/guide.test.ts -t "asks every element in the template's order"` | passed | yes |
| guided-intent | scenario | Required elements are marked | `npx vitest run tests/guide.test.ts -t "each question names the element and says when it is required"` | passed | yes |
| guided-intent | scenario | Socratic follow-ups | `npx vitest run tests/guide.test.ts -t "follow-ups ask how an outcome is met, what must never happen and who is affected"` | passed | yes |
| guided-intent | criterion | Outcomes and constraints one by one | Two outcomes, then none | passed | yes |
| guided-intent | scenario | Two outcomes, then none | `npx vitest run tests/guide.test.ts -t "asks outcomes and constraints by name then text until no name"` | passed | yes |
| guided-intent | criterion | The capability is asked for when none is given | A name is asked, An invalid name, No capability | passed | yes |
| guided-intent | scenario | A name is asked | `npx vitest run tests/commands/new.test.ts -t "guided: asks for the capability name when none is given"` | passed | yes |
| guided-intent | scenario | An invalid name | `npx vitest run tests/commands/new.test.ts -t "guided: an invalid capability name is asked again"` | passed | yes |
| guided-intent | scenario | No capability | `npx vitest run tests/commands/new.test.ts -t "guided: an empty capability name means none"` | passed | yes |
| guided-intent | criterion | Answers are written as given | Answers under their elements, Several lines, The whole change from the answers, No suggested answer | passed | yes |
| guided-intent | scenario | Answers under their elements | `npx vitest run tests/guide.test.ts -t "answers are written as given under their element"` | passed | yes |
| guided-intent | scenario | Several lines | `npx vitest run tests/guide.test.ts -t "a multi-line answer ends at an empty line and is trimmed"` | passed | yes |
| guided-intent | scenario | The whole change from the answers | `npx vitest run tests/commands/new.test.ts -t "guided: writes the change from the answers"` | passed | yes |
| guided-intent | scenario | No suggested answer | `npx vitest run tests/guide.test.ts -t "no question offers a default answer"` | passed | yes |
| guided-intent | criterion | An empty answer is skipped | Nothing answered, Required and empty | passed | yes |
| guided-intent | scenario | Nothing answered | `npx vitest run tests/guide.test.ts -t "an element with no answer keeps the template's text"` | passed | yes |
| guided-intent | scenario | Required and empty | `npx vitest run tests/guide.test.ts -t "names the required elements still empty"`, `npx vitest run tests/commands/new.test.ts -t "guided: says which required elements are still empty"` | passed | yes |
| guided-intent | criterion | An interrupted dialogue writes nothing | End of input, Ctrl+C, Refused before asking | passed | yes |
| guided-intent | scenario | End of input | `npx vitest run tests/commands/new.test.ts -t "guided: end of input writes nothing and exits 1"` | passed | yes |
| guided-intent | scenario | Ctrl+C | `npx vitest run tests/guide.test.ts -t "Ctrl+C closes the terminal"` | passed | yes |
| guided-intent | scenario | Refused before asking | `npx vitest run tests/commands/new.test.ts -t "guided: a refusal comes before the first question"` | passed | yes |
| guided-intent | criterion | Without a terminal nothing changes | When to guide, A script runs new, --no-guide, A delta | failed | yes |
| guided-intent | scenario | When to guide | `npx vitest run tests/guide.test.ts -t "only stdin and stdout both a terminal, without --no-guide, guide"` | passed | yes |
| guided-intent | scenario | A script runs new | `npx vitest run tests/commands/new.test.ts -t "without a terminal new writes today's template and asks nothing"` | passed | yes |
| guided-intent | scenario | --no-guide | `npx vitest run tests/commands/new.test.ts -t "--no-guide writes today's template"` | failed | yes |
| guided-intent | scenario | A delta | `npx vitest run tests/commands/new.test.ts -t "guided: a capability that takes a delta is not asked about"` | passed | yes |
| guided-intent | criterion | The elicit guide | What the guide says, Same questions, JSON | passed | yes |
| guided-intent | scenario | What the guide says | `npx vitest run tests/commands/instructions.test.ts -t "elicit tells the agent to ask one question at a time and use --no-guide"` | passed | yes |
| guided-intent | scenario | Same questions | `npx vitest run tests/commands/instructions.test.ts -t "elicit uses the dialogue's questions"` | passed | yes |
| guided-intent | scenario | JSON | `npx vitest run tests/commands/instructions.test.ts -t "elicit --json"` | passed | yes |
| guided-intent | criterion | The README describes it | README | passed | yes |
| guided-intent | scenario | README | `npx vitest run tests/guided-intent.test.ts -t "the README describes the guided dialogue and the elicit guide"` | passed | yes |
| guided-intent | constraint | No model and no new dependency | `npx vitest run tests/guided-intent.test.ts -t "no new runtime dependency and no network"` | passed | yes |
| guided-intent | constraint | Nothing is decided for the person | Answers are written as given | passed | yes |
| guided-intent | constraint | The template and the dialogue do not drift | The dialogue follows the template, The elicit guide | passed | yes |
| guided-intent | assumption | Interrupted means exit 1 on stderr |  |  | yes |
| guided-intent | assumption | Required-and-empty is told on stdout |  |  | yes |
| guided-intent | assumption | A follow-up answer needs no label |  |  | yes |

## Failures

### `npx vitest run tests/commands/new.test.ts -t "--no-guide writes today's template"`: failed (exit 1)

```
file:///Users/jasperai/.ao/data/worktrees/openintend/openintend-82/node_modules/vitest/dist/chunks/cac.BK306qhQ.js:405
          throw new CACError(`Unknown option \`${name.length > 1 ? `--${name}` : `-${name}`}\``);
                ^

CACError: Unknown option `--guide writes today's template`
    at Command.checkUnknownOptions (file:///Users/jasperai/.ao/data/worktrees/openintend/openintend-82/node_modules/vitest/dist/chunks/cac.BK306qhQ.js:405:17)
    at CAC.runMatchedCommand (file:///Users/jasperai/.ao/data/worktrees/openintend/openintend-82/node_modules/vitest/dist/chunks/cac.BK306qhQ.js:605:13)
    at CAC.parse (file:///Users/jasperai/.ao/data/worktrees/openintend/openintend-82/node_modules/vitest/dist/chunks/cac.BK306qhQ.js:546:12)
    at file:///Users/jasperai/.ao/data/worktrees/openintend/openintend-82/node_modules/vitest/dist/cli.js:10:13
    at ModuleJob.run (node:internal/modules/esm/module_job:569:25)
    at async node:internal/modules/esm/loader:650:26
    at async asyncRunEntryPointWithESMLoader (node:internal/modules/run_main:105:5)

Node.js v26.13.0
```
