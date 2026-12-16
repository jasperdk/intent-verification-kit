# Spec delta: lasting-decisions

## MODIFIED Criteria

### Criterion: The guard lets an archive close the gate of another change
Serves: An archive may close the gate of another change, A person or the owner's policy opens every intent gate
When a pull request archives a change and that closes the intent gate of another open change, the guard SHALL pass with a notice that names the other change, what was archived and the moved items, when no file of the other change differs from the base and the canonical text is what the archive gives. In any other case the closed gate SHALL be a finding.

#### Scenario: An archive closes a gate
- GIVEN two approved changes that name the same outcome
- WHEN a pull request archives one of them
- THEN the guard exits 0 with a notice naming both and the outcome, and the other change stays closed until a person approves it
- CHECK: `npx vitest run tests/lasting-decisions/guard.test.ts -t "an archive that closes the gate of another change passes"`

#### Scenario: With the owner's label
- GIVEN the same pull request with the label `owner-step`
- WHEN the guard runs
- THEN the notice is printed and is not among what the label covered
- CHECK: `npx vitest run tests/lasting-decisions/guard.test.ts -t "the notice is printed with the label too"`

#### Scenario: In GitHub Actions
- GIVEN the same pull request
- WHEN the guard runs in GitHub Actions
- THEN the notice is an annotation
- CHECK: `npx vitest run tests/lasting-decisions/guard.test.ts -t "in GitHub Actions the notice is an annotation"`

#### Scenario: A file of the other change differs
- GIVEN the same pull request
- WHEN it also edits, adds or links a file in the other change's folder, also one that is not text, with or without the label
- THEN the closed gate is a finding
- CHECK: `npx vitest run tests/lasting-decisions/guard.test.ts -t "a changed file of the other change makes|differs only in bytes that are not text|the label does not turn an edited change"`

#### Scenario: Canonical text the archive did not write
- GIVEN the same pull request
- WHEN it also edits the canonical intent by hand, or alters the archived change's intent so that the two agree
- THEN the closed gate is a finding
- CHECK: `npx vitest run tests/lasting-decisions/guard.test.ts -t "canonical text the archive did not write|an intent that was altered before it was archived"`

#### Scenario: Two archives in one pull request
- GIVEN a pull request that archives two changes to the same outcome, one after the other
- WHEN the guard runs
- THEN the notice names both
- CHECK: `npx vitest run tests/lasting-decisions/guard.test.ts -t "two archives in one pull request"`

#### Scenario: A change bound to a whole intent
- GIVEN another change that supplies a complete intent for the capability
- WHEN the archive changes that capability
- THEN the notice names the capability that moved
- CHECK: `npx vitest run tests/lasting-decisions/guard.test.ts -t "a change bound to a whole canonical intent is reported"`

### Criterion: The agent may correct a moved intent
Serves: A moved intent is corrected before the owner is asked, A person or the owner's policy opens every intent gate
While an item the latest approval was bound to has another canonical text than it was approved on, the hook SHALL let an agent edit the files under that change's `intents/`, and SHALL keep refusing edits of its `change.yaml`. What was approved SHALL decide it, never the files as the agent left them, and the gate SHALL stay closed until a person approves.

#### Scenario: A moved item
- GIVEN an approved change whose gate another archive closed
- WHEN the agent edits its intents twice
- THEN both edits pass
- CHECK: `npx vitest run tests/lasting-decisions/hook.test.ts -t "once a moved item closed the gate the agent may correct the intents"`

#### Scenario: The decision is still a person's
- GIVEN the same change
- WHEN the agent edits `change.yaml`, and later a person approves the corrected intent
- THEN the edit is refused, the gate was closed until the approval, and after it the intents are protected again
- CHECK: `npx vitest run tests/lasting-decisions/hook.test.ts -t "change.yaml stays protected, the gate stays closed"`

#### Scenario: An edit made to open the door
- GIVEN an approved change none of whose named items moved
- WHEN its files are changed to name an item that did move, or a capability that the approval did not cover
- THEN edits of its intents are still refused, also for an approval recorded without its named items
- CHECK: `npx vitest run tests/lasting-decisions/hook.test.ts -t "an agent cannot open the door with an edit"`

#### Scenario: A gate that is open or closed for another reason
- GIVEN changes whose gate is open, closed by an edit, or closed by an answer `revise-intent`
- WHEN the agent edits their intents
- THEN each edit is refused
- CHECK: `npx vitest run tests/lasting-decisions/hook.test.ts -t "a gate that is open, or closed for another reason"`

#### Scenario: An older approval
- GIVEN an approval recorded without its named items, with and without the git history it was made on
- WHEN an item moved
- THEN the intents may be edited with that history and are protected without it
- CHECK: `npx vitest run tests/lasting-decisions/hook.test.ts -t "an older approval opens the door only when the history"`

#### Scenario: A complete intent
- GIVEN an approved change that supplies a complete intent for an existing capability
- WHEN that canonical intent moved
- THEN the agent may correct it
- CHECK: `npx vitest run tests/lasting-decisions/hook.test.ts -t "a change with a complete intent may be corrected"`

#### Scenario: Files that cannot be read
- GIVEN a change whose `change.yaml` or record of named items is damaged
- WHEN the agent edits its intents
- THEN the edit is refused
- CHECK: `npx vitest run tests/lasting-decisions/hook.test.ts -t "a change whose files cannot be read keeps its intents protected"`

