# Handover walkthrough

A small application taken through OpenIntend from a person's intent to the ledger.
It takes about ten minutes and shows the one thing checks cannot: a result that
passes every check the agent wrote and still falls short of what the person wanted.
The verdict records that, and a correcting change fixes it.

You play the person in charge. You are asked for two things: to approve an intent
before anything is built, and afterwards to say whether the result met it. In between
the agent works in a loop, and comes back to you once, when it is stuck. Steps
marked **You** need a real terminal, because they record those decisions. Steps
marked **Agent** can be done by a coding agent or by you.

## Set up

In the OpenIntend repository:

```sh
npm install && npm run build && npm link
```

Then copy this folder somewhere outside the repository and work there:

```sh
cp -R examples/handover ~/handover-walkthrough && cd ~/handover-walkthrough
```

The copy has its own `openintend/` folder and an empty ledger. Nothing you do here is
written to OpenIntend's own ledger. The application is `handover.js`: it prints a
handover note from `tasks.json` for the next shift. It starts as a first attempt that
is not right yet. `drafts/` holds the files the
walkthrough has you or the agent write, so you can copy them instead of typing.

`tests/walkthrough.test.ts` in the OpenIntend repository replays every command in the
`bash` blocks below, in order, and checks the output shown after them.

## The intent

1. **You** open a change for a new capability, `shift-handover`:

   ```bash
   openintend new shift-handover --capability shift-handover --implementer agent:example
   ```

   It writes `change.yaml` (with `flow: 2`) and a template for the intent. The
   untouched template is not a valid intent yet:

   ```bash
   openintend validate   # exits 1: the intent's elements are empty
   ```

2. **You** write the intent. It says why the note exists and what must be true for the
   people it serves, not how to build it:

   ```markdown
   # Shift handover

   ## Intent
   When a shift ends, the next one must know what is left to do. Today that is passed on by word of mouth, and things get forgotten.

   ## Domain Context
   A task has a title and a status: open, done or cancelled.

   ## Outcomes

   ### Outcome: The next shift knows what is left
   Someone coming on shift sees what still has to be done without asking anyone.

   ## Constraints

   ### Constraint: Read only
   The handover never changes the task list.
   ```

   It is in `drafts/intent.md`:

   ```bash
   cp drafts/intent.md openintend/changes/shift-handover/intents/shift-handover/intent.md
   openintend validate
   ```

3. **Agent** checks whether it may start:

   ```bash
   openintend gate shift-handover intent   # exits 1: nobody has approved the intent
   openintend status shift-handover
   ```

   ```
   shift-handover intent: closed (no approval)
   Next (owner): openintend approve shift-handover
   ```

   `status` shows the gates and the next step, and whose it is. Run it at any point in
   this walkthrough when you are not sure what comes next.

4. **You** approve the intent:

   ```bash
   openintend approve shift-handover
   ```

   It shows a summary of the intent (its purpose, outcomes and constraints), what the
   approval covers (`change.yaml` and the intent), the risk, and what else you will be
   asked for at that risk: at `standard`, nothing until the verdict. It offers your git
   name (press Enter to accept it) and two numbered choices; type `1` to approve. A
   change needs this one approval; in this walkthrough you give a second one, to answer
   the agent when it is stuck.

## The spec and the code

5. **Agent** derives the spec from the approved intent. It is not approved; it says how
   the agent will show that the intent is met:

   ```markdown
   # Spec: shift-handover

   ## Criteria

   ### Criterion: The note lists open tasks
   Serves: The next shift knows what is left
   The handover note SHALL list the title of every open task, one per line, and SHALL NOT list a task that is done.

   #### Scenario: One task open, one done
   - GIVEN the tasks "Restock gloves" (open) and "Count stock" (done)
   - WHEN the handover note is printed
   - THEN it lists "Restock gloves" and not "Count stock"
   - CHECK: `node --test --test-name-pattern="open tasks" handover.test.js`

   ## Constraint Checks

   ### Constraint: Read only
   - CHECK: `node --test --test-name-pattern="leaves the tasks unchanged" handover.test.js`
   - BASELINE: the note never wrote to the task list; the test predates this change
   ```

   The note already left the task list alone, so the agent declares the read-only
   check a *baseline*, with the reason: it describes behaviour the code has, not work
   this change does.

   It is in `drafts/spec-first.md`:

   ```bash
   mkdir -p openintend/changes/shift-handover/specs/shift-handover
   cp drafts/spec-first.md openintend/changes/shift-handover/specs/shift-handover/spec.md
   openintend validate
   ```

6. **Agent** shows red before green. Before it fixes the code, `handover.js` as it is
   in this folder, it records a *red run*: the check of the new scenario must fail on
   the code as it is, and the baseline's check must pass:

   ```bash
   openintend verify shift-handover --red
   ```

   ```
   shift-handover: run 1 is a red run; 2 of 2 items did what their class says
   ```

   `openintend new` wrote `red: required` into `change.yaml`, so `verify` and `archive`
   will not pass until every new scenario has been seen failing like this, for the text
   and command it has. A check that passed here would be a finding: the behaviour
   exists already, or the check tests nothing. Then the agent runs the spec's checks
   against its first attempt:

   ```bash
   node handover.js
   openintend verify shift-handover   # exits 1: the note lists a task that is done
   ```

   ```
   - Count stock
   shift-handover: run 2, 1 of 2 checks passed; wrote openintend/changes/shift-handover/fidelity.md
   `node --test --test-name-pattern="open tasks" handover.test.js`: failed (exit 1)
   ```

   Every `CHECK:` command runs once from the project root. `verify` writes
   `openintend/changes/shift-handover/fidelity.md`, a row for the outcome, the
   criterion, its scenario and the constraint, and appends the run to `verify.yaml`.

## The loop: may the agent stop?

An agent that works on its own needs to know when it is done. It does not decide that
itself; it asks:

7. **Agent** asks whether it may stop:

   ```bash
   openintend loop shift-handover   # exits 1: keep working
   ```

   ```
   shift-handover: continue (round 1 of 20). Next (implementer): openintend verify shift-handover
   ```

   Exit `1` means there is work left. A harness that runs the agent in a loop uses
   this exit code to send it back to work. The round is recorded in the change's
   `loop.yaml`, and `20` is the round budget `openintend new` wrote into `change.yaml`,
   which you approved with the intent.

8. **Agent** gets stuck. Fixing the note, it sees a cancelled task and cannot tell from
   the intent whether that is "left to do". It does not guess and it does not bend the
   check: it hands the question to you and stops.

   ```bash
   openintend block shift-handover --reason "The intent does not say whether a cancelled task belongs on the note" --item "The next shift knows what is left"
   openintend loop shift-handover
   ```

   ```
   shift-handover: blocked. Next (owner): read the block, then openintend approve shift-handover or openintend block shift-handover --lift
   shift-handover: stop (blocked). Next (owner): read the block, then openintend approve shift-handover or openintend block shift-handover --lift
   ```

   Now `loop` exits `0`: the agent may stop, because the next step is yours.

9. **You** read the block and answer it:

   ```bash
   openintend status shift-handover
   ```

   ```
   Loop: round 1 of 20; blocked
   Next (owner): read the block, then openintend approve shift-handover or openintend block shift-handover --lift
   Note: The intent does not say whether a cancelled task belongs on the note
   ```

   You could change the intent to settle it. You are busy, the intent looks fine to
   you, and you approve it again as it is, which tells the agent to go on:

   ```bash
   openintend approve shift-handover
   ```

   This time `approve` shows why the loop stopped (`The loop stopped: blocked.`, with
   the reason) before it offers the numbered choices.

10. **Agent** asks again, and goes on:

    ```bash
    openintend loop shift-handover   # exits 1: keep working
    ```

    ```
    shift-handover: continue (round 1 of 20). Next (implementer): openintend verify shift-handover
    ```

    The count starts again with your approval. Told to go on with the intent as it is,
    the agent decides about cancelled tasks itself and records the decision in the
    spec as an assumption, so it is not a guess made unseen:

    ```markdown
    ## Assumptions

    ### Assumption: Cancelled tasks are left off
    The intent does not mention cancelled tasks. They are left off the note, because nobody on the next shift has to act on them.
    ```

    The spec with the assumption is `drafts/spec.md` and the corrected code
    `drafts/handover.js`:

    ```bash
    cp drafts/spec.md openintend/changes/shift-handover/specs/shift-handover/spec.md
    cp drafts/handover.js handover.js
    node handover.js
    openintend verify shift-handover
    ```

    ```
    - Restock gloves
    shift-handover: run 3, 2 of 2 checks passed; wrote openintend/changes/shift-handover/fidelity.md
    ```

11. **Agent** archives. At `standard` risk nobody is asked to accept the result first. The run
    just made passed and no file has changed since, so `archive` publishes on it; had a
    file changed, it would run every check again itself and publish only if they pass:

    ```bash
    openintend archive shift-handover
    openintend show shift-handover
    openintend loop shift-handover
    ```

    ```
    shift-handover: archived 1 capability(ies) (shift-handover); verify run 3 passed earlier and no file has changed since, so no check was run again; one ledger line written
    Criterion: The note lists open tasks → The next shift knows what is left
    shift-handover: stop (archived)
    ```

    `openintend/intents/shift-handover/` now holds the intent and the spec as the
    source of truth, and `openintend/ledger.jsonl` has one `archive` line with what was
    checked (one outcome, one criterion, two checks, one assumption, one baseline, one
    item seen red) and what the loop cost: two rounds, two approvals, one block. `loop` now exits `0` for good.

## The verdict: passing is not the same as right

12. **You** read the note as the incoming shift would. "Order masks" was cancelled, and
    nothing tells the next shift so: someone orders the masks anyway. Every check
    passed, because the agent checked what it assumed, and when it asked, you waved
    the question through. The intent was met only in part:

    ```bash
    openintend verdict shift-handover partly
    ```

    ```
    shift-handover: verdict partly recorded
    ```

    It shows the ledger entry and the outcome the change set out to make true, then
    offers reasons to pick by number: the outcome that fell short, or `2` to write
    your own. Type `2`, then `Cancelled tasks should have been listed.`, and confirm
    with `1`. The verdict is appended to the ledger. It blocks nothing; it is the
    measurement. Without `partly` on the command line you pick the verdict from a
    numbered list instead.

## A correcting change

13. **You** open a change that corrects the archived one:

    ```bash
    openintend new handover-cancelled --capability shift-handover --corrects shift-handover --implementer agent:example
    ```

    `shift-handover` now has a canonical intent, so `new` writes a `delta.md` instead
    of a whole intent: it names only what changes. Amend the outcome:

    ```markdown
    # Delta: shift-handover

    ## MODIFIED Outcomes

    ### Outcome: The next shift knows what is left
    Someone coming on shift sees what still has to be done, and what was cancelled, without asking anyone.
    ```

    ```bash
    cp drafts/correction/intent-delta.md openintend/changes/handover-cancelled/intents/shift-handover/delta.md
    openintend validate
    ```

14. **You** approve it, as before:

    ```bash
    openintend approve handover-cancelled
    ```

15. **Agent** adds a criterion for cancelled tasks and removes the assumption, as a
    spec delta (`drafts/correction/spec-delta.md`), and writes the test first:

    ```bash
    mkdir -p openintend/changes/handover-cancelled/specs/shift-handover
    cp drafts/correction/spec-delta.md openintend/changes/handover-cancelled/specs/shift-handover/delta.md
    cp drafts/correction/handover.test.js handover.test.js
    openintend verify handover-cancelled --red
    ```

    ```
    handover-cancelled: run 1 is a red run; 1 of 1 items did what their class says
    ```

    The red run shows the new check failing on the old code. It runs only the new
    scenario: the open-tasks scenario and the read-only constraint are unchanged from
    the canonical spec, regressions, which `verify` checks again but which need no red.
    Then the correction:

    ```bash
    cp drafts/correction/handover.js handover.js
    node handover.js
    ```

    ```
    - Restock gloves
    Cancelled:
    - Order masks
    ```

16. **Agent** verifies and archives:

    ```bash
    openintend verify handover-cancelled
    openintend archive handover-cancelled
    ```

    ```
    handover-cancelled: run 2, 3 of 3 checks passed; wrote openintend/changes/handover-cancelled/fidelity.md
    handover-cancelled: archived 1 capability(ies) (shift-handover); verify run 2 passed earlier and no file has changed since, so no check was run again; one ledger line written
    ```

    The canonical intent now has the amended outcome and the canonical spec the new
    criterion, without the assumption.

## The ledger

17. Anyone can read what happened:

    ```bash
    openintend ledger
    ```

    ```
    shift-handover  <date>  standard  agent:example  checks 2  unchecked 0  assumptions 1  baselines 1  failed runs 1  rounds 2  removed 0  no-progress stops 0  red 1  red to baseline 0  partly  corrected by handover-cancelled
    handover-cancelled  <date>  standard  agent:example  checks 1  unchecked 0  assumptions 0  baselines 0  failed runs 0  rounds 0  removed 0  no-progress stops 0  red 1  red to baseline 0  -
    met 0, partly 1, missed 0, no verdict 1, corrected 1
    By risk class:
    standard: archived 2, corrected 1 (too few for a rate), met 0, partly 1, missed 0, no verdict 1
    ```

    One row per archived change: what it added or modified that was checked, its
    assumptions and baselines, how many verify runs failed, the rounds of its loop, how
    many new items were seen red, the verdict, and what corrected it. The first change shows `partly` and
    `corrected by handover-cancelled`; the totals count one `partly` and one corrected,
    and the last line gives the same per risk class. `openintend ledger --check` checks
    that each line is chained to the one before it and that the canonical files are the
    ones the ledger says were published.
    You can give the correcting change a verdict of its own later.

## Limits you should know about

- **A passing check proves only what the command tests.** The agent wrote both the
  scenarios and the checks, so `verify` cannot show that the intent was met. Step 12 is
  the case in point; the verdict is the measurement.
- **A red run is a record, not proof of order.** `verify.yaml` is a file the agent
  writes; red before green shows each new check could fail, not when the code was written.
- **A spec is a script.** `verify` and `archive` run its `CHECK:` commands with your
  permissions. Read a spec before you run it, as you would a script.
- **The loop is a signal, not a lock.** `loop` counts the rounds it is asked about,
  and the budget bounds an agent that asks. An agent that never asks counts nothing,
  and a block can be lifted by the agent that recorded it. A harness limit on turns,
  time or money is still needed.
- **An approval and a verdict are records, not proof.** `approve` and `verdict` refuse
  to run without an interactive terminal. But anyone who can write to the repository
  can edit `change.yaml` or the ledger directly.
- **Archive is not safe against interruption or concurrent use.** If it is killed
  part-way, check that `openintend/intents/<capability>/` has the new files, that the
  change folder is under `openintend/changes/archive/`, and that the ledger has one
  line for the change. Do not run two archives in the same project at once.
