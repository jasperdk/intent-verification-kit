# Handover walkthrough

A small application run through OpenIntend from intent to archive. It takes about
fifteen minutes and shows the one thing tests cannot: a result that passes its
scenario and still misses what you wanted.

You play the person in charge. Steps marked **You** need a real terminal, because
they record your decisions. Steps marked **Agent** can be done by a coding agent or by
you.

## Set up

In the OpenIntend repository:

```bash
npm install && npm run build && npm link
```

Then copy this folder somewhere outside the repository and work there:

```bash
cp -R examples/handover ~/handover-walkthrough && cd ~/handover-walkthrough
```

The copy has its own `openintend/` folder and an empty ledger. Nothing you do here is
written to OpenIntend's own ledger.

## Round one: approve an intent and build it

1. **You** read the intent in
   `openintend/changes/shift-handover/intents/shift-handover/intent.md`. It asks for a
   handover note that lists every task title.

2. **Agent** checks the project and the gate:

   ```bash
   openintend validate
   openintend gate shift-handover intent
   ```

   `validate` passes. `gate` exits 1 with `closed (no approval)`: nothing may be built
   on an intent nobody has approved.

3. **You** approve the intent, then the design and the tasks. Each asks for your name
   and for the change ID to be typed back:

   ```bash
   openintend approve shift-handover intent
   openintend approve shift-handover design
   openintend approve shift-handover tasks
   ```

   The three gates now report `open`.

4. **Agent** runs the implementation that is already in this folder:

   ```bash
   node --test handover.test.js
   node handover.js
   ```

   The tests pass. The note reads:

   ```
   - Restock gloves
   - Count stock
   ```

5. **Agent** prepares the fidelity report and fills it in:

   ```bash
   openintend fidelity shift-handover
   ```

   In `openintend/changes/shift-handover/fidelity.md`, set the `Implementation:` line
   (for example `first implementation`), and give every row a status and evidence,
   such as `met` and the name of the test.

6. **Agent** tries to archive anyway:

   ```bash
   openintend archive shift-handover
   ```

   It refuses and lists what is missing. The ledger is still empty.

## The review: passing is not the same as right

7. **You** look at the note from step 4 as the incoming shift would. "Count stock" is
   already done. Listing it next to work that is still open makes the note worse, not
   better. The scenario passed because the intent asked for the wrong thing.

   ```bash
   openintend fidelity shift-handover --review
   ```

   Give your own scores and reasons. A low alignment score is the honest one here.
   Choose the decision `reopen` and say why.

8. **Agent** checks the gates again:

   ```bash
   openintend gate shift-handover intent
   ```

   It is closed, `superseded by reopen`, although no file has changed. Your first
   review is kept in `openintend/changes/shift-handover/reviews/01/`.

## Round two: correct the intent, then the code

9. **Agent** proposes the revised intent, which asks for outstanding tasks only:

   ```bash
   cp round-two/intent.md openintend/changes/shift-handover/intents/shift-handover/intent.md
   ```

10. **You** read it and approve intent, design and tasks again, as in step 3.

11. **Agent** updates the test to the new scenario and runs it against the old code:

    ```bash
    cp round-two/handover.test.js handover.test.js
    node --test handover.test.js
    ```

    It fails, as it should. Then the correction:

    ```bash
    cp round-two/handover.js handover.js
    node --test handover.test.js
    node handover.js
    ```

    The tests pass and the note reads `- Restock gloves`.

12. **Agent** refreshes the report. The old criterion's rows are gone and the new ones
    are `not addressed`:

    ```bash
    openintend fidelity shift-handover
    ```

    Change the `Implementation:` line (for example `corrected implementation`) and fill
    in the new rows.

13. **You** review again and, if the note now serves the next shift, accept:

    ```bash
    openintend fidelity shift-handover --review
    openintend approve shift-handover fidelity
    openintend approve shift-handover archive
    ```

14. **Agent** archives:

    ```bash
    openintend archive shift-handover
    openintend validate
    ```

## What to look at afterwards

- `openintend/intents/shift-handover/intent.md` is the revised intent, now the source
  of truth, with its risk in `capability.yaml`.
- `openintend/changes/archive/<date>-shift-handover/reviews/01/` holds the first
  intent, the report you reviewed and your decision to reopen. `reviews/02/` holds
  the accepted round.
- `change.yaml` in the archived folder lists who approved each step and when.
- `openintend/ledger.jsonl` has exactly one event. It records `"revisions":2` and who
  performed each step as `human` or `agent:<name>`, never a name.

## Limits you should know about

- **An approval is a record, not proof.** `approve` and `fidelity --review` refuse to
  run without an interactive terminal and have no option that skips it. But anyone who
  can write to the repository, including an agent with shell access, can edit
  `change.yaml` directly. The gates govern what the CLI will do; they do not make the
  files tamper-proof.
- **Archive is not safe against interruption or concurrent use.** It checks everything
  before it writes, and running it again after success does nothing. If it is killed
  part-way, check three things by hand: that `openintend/intents/<capability>/` has
  the reviewed intent, that the change folder is under `openintend/changes/archive/`,
  and that `openintend/ledger.jsonl` has one line for the change. Do not run two
  archives in the same project at once.
- **Every step is fully reviewed.** This version treats all gates as Red. Lighter
  review for trusted work comes later.
