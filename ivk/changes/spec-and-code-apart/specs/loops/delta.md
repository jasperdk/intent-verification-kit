# Spec delta: loops

## ADDED Criteria

### Criterion: status and loop name the role of the next step
Serves: The next step names a role, One session works as today
The `--json` output of `ivk status <change>` and of `ivk loop <change>` SHALL hold a key `role` that is `spec` while the next step is writing the spec or its checks or recording the red run, `implement` for every later step of the implementer up to closing the change, and `null` when the next step is the owner's or nothing is left. Both commands SHALL read the role from the one decision about the next step. Every other key of both outputs SHALL be as on the default branch.

#### Scenario: Before the red run the step is the spec role's
- GIVEN an approved change whose spec is not written, and one whose spec is written and whose new items were not seen red
- WHEN `status --json` and `loop --json` are asked
- THEN both name the role `spec`
- CHECK: `npx vitest run tests/spec-and-code-apart/role.test.ts -t "before the red run the next step is the spec role's"`

#### Scenario: After the red run the step is the implementing role's
- GIVEN an approved change whose every new item was seen red for its present text
- WHEN `status --json` and `loop --json` are asked, before the code, after a failed verify run and after a passing one that is not yet queued
- THEN both name the role `implement`
- CHECK: `npx vitest run tests/spec-and-code-apart/role.test.ts -t "after the red run the next step is the implementing role's"`

#### Scenario: A spec edited after red goes back to the spec role
- GIVEN a change seen red whose spec was edited afterwards, so that the red run is stale
- WHEN `status --json` and `loop --json` are asked
- THEN both name the role `spec`
- CHECK: `npx vitest run tests/spec-and-code-apart/role.test.ts -t "a stale red run gives the step back to the spec role"`

#### Scenario: An owner's step names no role
- GIVEN a change that waits for an approval, one with a spent budget, and one that is queued with nothing left
- WHEN `status --json` and `loop --json` are asked
- THEN the role is `null` in both
- CHECK: `npx vitest run tests/spec-and-code-apart/role.test.ts -t "an owner's step and a finished change name no role"`

#### Scenario: Nothing else in the output changes
- GIVEN the changes of the scenarios above
- WHEN `status --json` and `loop --json` are asked without `--role`
- THEN every key other than `role` holds what the default branch gives, the exit codes are the same and the plain-text output is the same
- CHECK: `npx vitest run tests/spec-and-code-apart/role.test.ts -t "the role is an added key and nothing else changes"`

### Criterion: loop --role stops a session at the hand-over
Serves: A harness can stop a session at the hand-over, A hand-over adds no owner step, One session works as today
`ivk loop <change> --role <role>` SHALL accept `spec` and `implement` and refuse any other value as wrong usage, exit `2`. When the next step belongs to the other role it SHALL answer stop, exit `0`, name the other role and its step, count no round, and record one `hand-over` stop in `loop.yaml`; asked again while that hand-over stands it SHALL write nothing. When the next step belongs to the given role, or to the owner, or nothing is left, it SHALL answer as `ivk loop <change>` does without the option. A hand-over SHALL name no owner command.

#### Scenario: The spec session stops after red
- GIVEN a change seen red
- WHEN `ivk loop <change> --role spec` is asked
- THEN it exits `0`, says that the next step is the implementing role's, and `loop.yaml` gains one hand-over stop and no round
- CHECK: `npx vitest run tests/spec-and-code-apart/handover.test.ts -t "the spec session stops when the step is the implementing role's"`

#### Scenario: The implementing session stops when the spec is to be written
- GIVEN a change whose red run is missing or stale
- WHEN `ivk loop <change> --role implement` is asked
- THEN it exits `0` and says that the next step is the spec role's
- CHECK: `npx vitest run tests/spec-and-code-apart/handover.test.ts -t "the implementing session stops when the step is the spec role's"`

#### Scenario: Its own step continues
- GIVEN a change whose next step is the spec role's, and one whose next step is the implementing role's
- WHEN the loop is asked with that same role
- THEN it exits `1` with the step and counts a round, as without the option
- CHECK: `npx vitest run tests/spec-and-code-apart/handover.test.ts -t "a session continues on a step of its own role"`

#### Scenario: Asking again at a hand-over
- GIVEN a change at a hand-over that is already recorded
- WHEN the same role asks the loop three more times
- THEN each answer is the same stop and `loop.yaml` is unchanged
- CHECK: `npx vitest run tests/spec-and-code-apart/handover.test.ts -t "asking again at a hand-over writes nothing"`

#### Scenario: The owner's step outranks the role
- GIVEN a change that waits for the owner, with a role given
- WHEN the loop is asked
- THEN it answers as without the option, with the owner's command, and records no hand-over
- CHECK: `npx vitest run tests/spec-and-code-apart/handover.test.ts -t "an owner's step is answered as without a role"`

#### Scenario: An unknown role
- GIVEN a change
- WHEN the loop is asked with `--role review`, with an empty role, and with `--role Spec`
- THEN the first two exit `2` and write nothing, and `Spec` is read as `spec`
- CHECK: `npx vitest run tests/spec-and-code-apart/handover.test.ts -t "an unknown role is wrong usage"`

#### Scenario: Without a role nothing is recorded
- GIVEN a change at each step of its loop
- WHEN the loop is asked without `--role`
- THEN its answer, its exit code and what it writes to `loop.yaml` are as on the default branch
- CHECK: `npx vitest run tests/spec-and-code-apart/handover.test.ts -t "a loop without a role answers and records as before"`

### Criterion: The hook refuses a spec edit by the implementing role
Serves: An implementer does not edit the spec, One session works as today
With the implementing role set for the session, the Claude Code hook SHALL refuse an edit or write under `ivk/changes/<id>/specs/` of a change whose red run is on record, and the refusal SHALL name `ivk block <change> --item <scenario> --reason "…"`. Without that role set, or before a red run is on record, it SHALL decide as on the default branch.

#### Scenario: An implementer's spec edit after red
- GIVEN a change seen red and a session with the implementing role set
- WHEN the session edits or writes a file under the change's `specs/`
- THEN the hook refuses it and the refusal names the block command with `--item`
- CHECK: `npx vitest run tests/spec-and-code-apart/hook.test.ts -t "the hook refuses an implementer's spec edit after red"`

#### Scenario: Before red, and other files
- GIVEN a session with the implementing role set
- WHEN it edits the spec of a change with no red run on record, or a product file, a test, `design.md` or `tasks.md` of a change seen red
- THEN the hook lets each through
- CHECK: `npx vitest run tests/spec-and-code-apart/hook.test.ts -t "before red and outside specs the implementer's edit passes"`

#### Scenario: No role, or the spec role
- GIVEN a change seen red and a session with no role set, and one with the spec role set
- WHEN each edits a file under the change's `specs/`
- THEN the hook lets it through, as on the default branch
- CHECK: `npx vitest run tests/spec-and-code-apart/hook.test.ts -t "without the implementing role a spec edit passes as before"`

### Criterion: A block on a scenario is the spec role's to answer
Serves: An objection goes to the spec role first, A hand-over adds no owner step
A standing block whose `--item` names a scenario or a criterion of the change's spec, recorded while a red run is on record, SHALL make the next step the spec role's in `status` and in the loop: both SHALL show the item and the reason and name no owner command, and `ivk loop <change> --role implement` SHALL answer stop as at a hand-over. A standing block with no item, or whose item names an outcome or a constraint of the intent, or one recorded with no red run on record, SHALL be the owner's as on the default branch.

#### Scenario: An objection to a scenario
- GIVEN a change seen red and a block with `--item` naming one of its scenarios
- WHEN `status` and the loop are asked, without a role and with each role
- THEN the next step is the spec role's with the item and the reason, the implementing role is told to stop, the spec role to continue, and no owner command is named
- CHECK: `npx vitest run tests/spec-and-code-apart/objection.test.ts -t "a block on a scenario goes to the spec role"`

#### Scenario: The spec role answers and red is recorded again
- GIVEN that objection
- WHEN the spec session edits the scenario and lifts the block, and when it lifts the block without an edit
- THEN after the edit the next step is the spec role's until red is recorded again, and after a lift without an edit it is the implementing role's
- CHECK: `npx vitest run tests/spec-and-code-apart/objection.test.ts -t "after the answer the step follows the red run"`

#### Scenario: A block on the intent stays the owner's
- GIVEN a change seen red and a block with no item, one naming an outcome and one naming a constraint
- WHEN `status` and the loop are asked
- THEN each is the owner's step, as on the default branch
- CHECK: `npx vitest run tests/spec-and-code-apart/objection.test.ts -t "a block without an item or on the intent is the owner's"`

### Criterion: The loop records who took each role
Serves: The record shows who did what
`ivk loop <change> --role <role> --as agent:<name>` SHALL write that name to `performers.spec` or `performers.implement` of the change's `change.yaml` without closing the `intent` gate, and SHALL refuse a name that is neither `human` nor `agent:<name>` as wrong usage. The archive line SHALL carry both.

#### Scenario: Two sessions, two names
- GIVEN an approved change, a spec session that asks the loop as `agent:spec-writer` and an implementing session that asks as `agent:builder`
- WHEN the change is verified and archived
- THEN its `change.yaml` and its ledger line hold `performers.spec: agent:spec-writer` and `performers.implement: agent:builder`, and the `intent` gate stayed open throughout
- CHECK: `npx vitest run tests/spec-and-code-apart/performers.test.ts -t "the roles' names reach change.yaml and the ledger line"`

#### Scenario: A name that is no performer
- GIVEN a change
- WHEN the loop is asked with `--as` and a person's name, or with `--as` and no `--role`
- THEN it exits `2` and writes nothing
- CHECK: `npx vitest run tests/spec-and-code-apart/performers.test.ts -t "a name that is no performer is wrong usage"`

### Criterion: The loops page holds the two-session recipe and its limit
Serves: A recipe for two sessions, The role is advisory
`docs/loops.md` SHALL hold a recipe for an outer loop that runs the spec role and the implementing role in separate sessions, with the harness version it was run with, and SHALL say under its limits that the role is advisory: the CLI stops no agent that ignores it, nothing checks that two sessions differed, and only the replay holds against a spec changed after red. `ivk instructions loop` SHALL name `--role` and the objection by `ivk block --item`.

#### Scenario: The recipe and the limit are on the page
- GIVEN the documentation page on loops and the loop instructions
- WHEN they are read
- THEN the page holds the two-session recipe with a harness version and the limit in those terms, and the instructions name `--role` and the objection
- CHECK: `npx vitest run tests/spec-and-code-apart/docs.test.ts -t "the loops page holds the two-session recipe and says the role is advisory"`

#### Scenario: An agent that ignores the role is not stopped
- GIVEN a change seen red
- WHEN `verify`, `gate` and `archive --queue` are run by a session that gave no role or the spec role
- THEN each behaves as on the default branch: the role refuses nothing in the CLI
- CHECK: `npx vitest run tests/spec-and-code-apart/role.test.ts -t "the CLI refuses nothing for a role"`

## ADDED Assumptions

### Assumption: The role is set for the hook by an environment variable
The intent says "with the implementing role set" and not how. A hook sees a tool call, not the `--role` a loop was asked with, so the harness sets `IVK_ROLE=implement` in the session's environment and the adapter reads it. To be confirmed by the owner before the build.

### Assumption: The name comes from --as
The intent says the CLI writes the names when a session asks the loop with its role. The session gives its name with `--as agent:<name>`; without it nothing is written to `performers`.
