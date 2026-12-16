# Fidelity: intent-elicitation

Verified: run 5 at 2026-12-16T23:20:38.560Z, 45 of 45 checks passed
Removed: 2 item(s), in the rows marked removed

| Capability | Kind | Item | Served by | Status | Changed | Class | Red |
|---|---|---|---|---|---|---|---|
| guided-intent | outcome | A person at a terminal is asked | The dialogue follows the template, Outcomes and constraints one by one, The capability is asked for when none is given | passed | yes |  |  |
| guided-intent | outcome | Answers are written as given | Answers are written as given | passed |  |  |  |
| guided-intent | outcome | An empty answer leaves the element to fill | An empty answer is skipped | passed |  |  |  |
| guided-intent | outcome | Ctrl+C writes nothing | An interrupted dialogue writes nothing | passed |  |  |  |
| guided-intent | outcome | Without a terminal nothing changes | Without a terminal nothing changes | passed | yes |  |  |
| guided-intent | outcome | The dialogue can be skipped | Without a terminal nothing changes | passed |  |  |  |
| guided-intent | outcome | An agent runs the same dialogue | The elicit guide | passed |  |  |  |
| guided-intent | outcome | The README says how | The README describes it | passed | yes |  |  |
| guided-intent | outcome | The person chooses the capabilities first | The capability is asked for when none is given | passed | yes |  |  |
| guided-intent | outcome | An agent proposes the capabilities and says why | The agent proposes capabilities with reasons | passed | yes |  |  |
| guided-intent | outcome | A change without a capability is named as such | A change without a capability is named | passed | yes |  |  |
| guided-intent | outcome | Answers are probed | Answers are probed, The agent probes further | passed | yes |  |  |
| guided-intent | outcome | The agent also probes what a list cannot | The agent probes further | passed | yes |  |  |
| guided-intent | outcome | The person can cut it short | The dialogue can be cut short | passed | yes |  |  |
| guided-intent | outcome | Depth follows the risk | Depth follows the risk | passed | yes |  |  |
| guided-intent | outcome | Probing keeps the intent short | The length is shown before writing | passed | yes |  |  |
| guided-intent | criterion | The dialogue follows the template | Every element in order, Required elements are marked, Socratic follow-ups | passed |  |  |  |
| guided-intent | scenario | Every element in order | `npx vitest run tests/guide.test.ts -t "asks every element in the template's order"` | passed |  | regression | regression |
| guided-intent | scenario | Required elements are marked | `npx vitest run tests/guide.test.ts -t "each question names the element and says when it is required"` | passed |  | regression | regression |
| guided-intent | scenario | Socratic follow-ups | `npx vitest run tests/guide.test.ts -t "follow-ups ask how an outcome is met, what must never happen and who is affected"` | passed |  | regression | regression |
| guided-intent | criterion | Outcomes and constraints one by one | Two outcomes, then none | passed |  |  |  |
| guided-intent | scenario | Two outcomes, then none | `npx vitest run tests/guide.test.ts -t "asks outcomes and constraints by name then text until no name"` | passed |  | regression | regression |
| guided-intent | criterion | The capability is asked for when none is given | The capabilities are listed, Existing and new, An invalid name | passed | yes |  |  |
| guided-intent | scenario | The capabilities are listed | `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: capabilities are listed with their README line"` | passed | yes | new | run 1 |
| guided-intent | scenario | Existing and new | `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: existing and new capabilities are chosen"` | passed | yes | new | run 1 |
| guided-intent | scenario | An invalid name | `npx vitest run tests/commands/new.test.ts -t "guided: an invalid capability name is asked again"` | passed |  | regression | regression |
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
| guided-intent | criterion | Without a terminal nothing changes | When to guide, A script runs new, --no-guide, A delta | passed | yes |  |  |
| guided-intent | scenario | When to guide | `npx vitest run tests/guide.test.ts -t "only stdin and stdout both a terminal, without --no-guide, guide"` | passed |  | regression | regression |
| guided-intent | scenario | A script runs new | `npx vitest run tests/commands/new.test.ts -t "without a terminal new writes today's template and asks nothing"` | passed | yes | baseline | baseline |
| guided-intent | scenario | --no-guide | `npx vitest run tests/commands/new.test.ts -t "the --no-guide option writes today's template"` | passed | yes | baseline | baseline |
| guided-intent | scenario | A delta | `npx vitest run tests/commands/new.test.ts -t "guided: a capability that takes a delta is not asked about"` | passed |  | regression | regression |
| guided-intent | criterion | The elicit guide | What the guide says, Same questions, JSON | passed |  |  |  |
| guided-intent | scenario | What the guide says | `npx vitest run tests/commands/instructions.test.ts -t "elicit tells the agent to ask one question at a time and use --no-guide"` | passed |  | regression | regression |
| guided-intent | scenario | Same questions | `npx vitest run tests/commands/instructions.test.ts -t "elicit uses the dialogue's questions"` | passed |  | regression | regression |
| guided-intent | scenario | JSON | `npx vitest run tests/commands/instructions.test.ts -t "elicit --json"` | passed |  | regression | regression |
| guided-intent | criterion | The README describes it | README | passed | yes |  |  |
| guided-intent | scenario | README | `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: the new page describes capabilities and probes"` | passed | yes | new | run 1 |
| guided-intent | criterion | The agent proposes capabilities with reasons | What the guide says about capabilities | passed | yes |  |  |
| guided-intent | scenario | What the guide says about capabilities | `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: elicit proposes capabilities with reasons"` | passed | yes | new | run 1 |
| guided-intent | criterion | A change without a capability is named | A script starts a change without a capability, The person names none | passed | yes |  |  |
| guided-intent | scenario | A script starts a change without a capability | `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: no capability is named in the output"` | passed | yes | new | run 1 |
| guided-intent | scenario | The person names none | `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: choosing none is named in the output"` | passed | yes | new | run 1 |
| guided-intent | criterion | Answers are probed | A vague word is probed, An outcome seen only after the merge is challenged, Probing goes on while the person adds something, No probe offers an answer | passed | yes |  |  |
| guided-intent | scenario | A vague word is probed | `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: a vague word is probed"` | passed | yes | new | run 1 |
| guided-intent | scenario | An outcome seen only after the merge is challenged | `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: an after-merge outcome is challenged"` | passed | yes | new | run 1 |
| guided-intent | scenario | Probing goes on while the person adds something | `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: probing continues until nothing is added"` | passed | yes | new | run 1 |
| guided-intent | scenario | No probe offers an answer | `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: no probe offers an answer"` | passed | yes | new | run 1 |
| guided-intent | criterion | The agent probes further | What the guide says about probing | passed | yes |  |  |
| guided-intent | scenario | What the guide says about probing | `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: elicit probes contradictions and assumptions"` | passed | yes | new | run 1 |
| guided-intent | criterion | The dialogue can be cut short | /done, A plain done is an answer | passed | yes |  |  |
| guided-intent | scenario | /done | `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: /done writes what was answered"` | passed | yes | new | run 1 |
| guided-intent | scenario | A plain done is an answer | `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: a plain done is an answer"` | passed | yes | baseline | baseline |
| guided-intent | criterion | Depth follows the risk | Three risks | passed | yes |  |  |
| guided-intent | scenario | Three risks | `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: depth by risk"` | passed | yes | new | run 1 |
| guided-intent | criterion | The length is shown before writing | Too long, The agent shortens only with the person's words | passed | yes |  |  |
| guided-intent | scenario | Too long | `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: the word limit is named"` | passed | yes | new | run 1 |
| guided-intent | scenario | The agent shortens only with the person's words | `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: elicit shortens only with the person's words"` | passed | yes | new | run 1 |
| guided-intent | constraint | No model and no new dependency | Answers are probed, `npx vitest run tests/guided-intent.test.ts -t "no new runtime dependency and no network"` | passed |  | regression | regression |
| guided-intent | constraint | Nothing is decided for the person | Answers are written as given, The agent proposes capabilities with reasons, Answers are probed | passed | yes |  |  |
| guided-intent | constraint | The template and the dialogue do not drift | The dialogue follows the template, The elicit guide | passed |  |  |  |
| guided-intent | assumption | Interrupted means exit 1 on stderr |  |  |  |  |  |
| guided-intent | assumption | Required-and-empty is told on stdout |  |  |  |  |  |
| guided-intent | assumption | A follow-up answer needs no label |  |  |  |  |  |
| guided-intent | scenario | A name is asked | `npx vitest run tests/commands/new.test.ts -t "guided: asks for the capability name when none is given"` | removed | yes |  |  |
| guided-intent | scenario | No capability | `npx vitest run tests/commands/new.test.ts -t "guided: an empty capability name means none"` | removed | yes |  |  |

A red run is a record the agent writes, not proof that it came before the code. Red: the red run in which a new item was seen failing; stale: its text or a CHECK line changed since; error: its checks failed only for a reason that is not red (not found or not executable, a test file did not load, tests ran but none failed, the test report could not be read); no red: never seen failing. Replayed: the present checks, run on the code at the commit of that run, did there what the class of the item says; a red run alone was never replayed.

## Decisions

| Decision | Applies to | From | Checks | Status | Red |
|---|---|---|---|---|---|
| A Codex config the reader cannot read counts as off | project | current | `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed |  |
| Coverage candidates are the paths git tracks | project | current | `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed |  |
| The Codex entry finds the project itself and fails closed | project | current | `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"`, `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"`, `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed |  |
| The project README is derived, never a source | project | current | `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed |  |

## Criteria

The criteria this change revises or supersedes. The agent decides a revision; a criterion that serves other items is superseded.

- Revises criterion: guided-intent#R7 "Without a terminal nothing changes"
- Revises criterion: guided-intent#R9 "The README describes it"
- Supersedes criterion: guided-intent#R3 "The capability is asked for when none is given" by "The capability is asked for when none is given" (it serves other items)

## Baselines

- guided-intent / scenario / A script runs new: with a capability, new without a terminal already writes the same files and output; this change only adds output for a change that names no capability
- guided-intent / scenario / --no-guide: --no-guide already writes the template and asks nothing; the scenario only names the command ivk
- guided-intent / scenario / A plain done is an answer: the dialogue already writes any answer as given, "done" included; this change adds /done beside it and must keep this

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/guide.test.ts -t "asks every element in the template's order"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "each question names the element and says when it is required"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "follow-ups ask how an outcome is met, what must never happen and who is affected"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "asks outcomes and constraints by name then text until no name"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: capabilities are listed with their README line"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: existing and new capabilities are chosen"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "guided: an invalid capability name is asked again"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "answers are written as given under their element"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "a multi-line answer ends at an empty line and is trimmed"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "guided: writes the change from the answers"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "no question offers a default answer"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "an element with no answer keeps the template's text"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "names the required elements still empty"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "guided: says which required elements are still empty"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "guided: end of input writes nothing and exits 1"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "an interrupt closes the terminal"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "guided: a refusal comes before the first question"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guide.test.ts -t "only stdin and stdout both a terminal, without --no-guide, guide"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "without a terminal new writes today's template and asks nothing"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "the --no-guide option writes today's template"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/new.test.ts -t "guided: a capability that takes a delta is not asked about"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/instructions.test.ts -t "elicit tells the agent to ask one question at a time and use --no-guide"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/instructions.test.ts -t "elicit uses the dialogue's questions"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/commands/instructions.test.ts -t "elicit --json"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: the new page describes capabilities and probes"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: elicit proposes capabilities with reasons"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: no capability is named in the output"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: choosing none is named in the output"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: a vague word is probed"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: an after-merge outcome is challenged"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: probing continues until nothing is added"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: no probe offers an answer"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: elicit probes contradictions and assumptions"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: /done writes what was answered"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: a plain done is an answer"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: depth by risk"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: the word limit is named"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/intent-elicitation.test.ts -t "intent-elicitation: elicit shortens only with the person's words"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/guided-intent.test.ts -t "no new runtime dependency and no network"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/codex-adapter/install.test.ts -t "a config the reader cannot read is refused and says a plain form can be read"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/intent-coverage.test.ts -t "intent-coverage: through the built binary"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry exits 2 whenever it cannot find or run the launcher"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/codex-adapter/cli.test.ts -t "the installed entry finds the project from a folder with its own repository"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/codex-adapter/hook.test.ts -t "nothing below the project folder moves it"` | passed | 0 | 0 ms | 1 |
| `npx vitest run tests/project-readme/render.test.ts -t "no command reads the project README"` | passed | 0 | 0 ms | 1 |

## Dropped checks

None.

## Failures

None.
