# `ivk verdict <change> [met|partly|missed]`

Records your judgement of an archived change: whether the result met the intent. Needs
an interactive terminal. The verdict may be left out; you then pick it from a list.
It refuses:

1. without an interactive terminal (`verdict needs an interactive terminal: ...`),
   exit `2`, before anything is read;
2. a value other than `met`, `partly` or `missed`, exit `2`;
3. a change that is not archived, open changes included (`"<id>" is not an archived
   change`), exit `1`.

It shows the change's row from the ledger, its current verdict, for a change with an
acceptance whether files changed after it (`After the acceptance: no file changed.`,
`<k> file(s) changed.`, `files changed, how many is not known.` or `not known whether
files changed.`), and what the change set out to make true: the outcomes in its folder under `openintend/changes/archive/`
(for a change archived under the [earlier workflow](../earlier-workflow.md), its criteria), with the path to the full text.

```
Giving a verdict on "shift-handover", archived on 2026-12-01 (standard,
agent:claude): 2 check(s), 0 unchecked, 1 assumption(s), 0 failed verify run(s).
Current verdict: none
It set out to make this true:
  - The next shift knows what is left: Someone coming on shift sees what still
    has to be done without asking anyone.
Full text: openintend/changes/archive/2026-12-01-shift-handover/intents/
The verdict records no name. A later verdict on this change is appended and
replaces it in "ivk ledger".
  1. met: the result does what the intent asked
  2. partly: some of it fell short
  3. missed: it does not do what was asked
Choice (1-3):
```

You answer with a number. For `partly` and `missed` it then offers reasons to pick by
number, `Fell short: "<outcome>"` per outcome and `Write my own` last; the text of
what you picked and wrote, joined with `; `, is the note. `met` asks for no note and
records an empty one. With the verdict given on the command line the list is skipped
and, after the reasons, you confirm with `1. Record "<verdict>"` or
`2. Do not record`. Nothing is preselected: an empty answer or one that is not a
number of the list is asked again, and after three nothing is recorded.

It appends one `v` 3 verdict line to `openintend/ledger.jsonl` and records no
name, and [opens a pull request](../commands.md#an-owner-step-opens-its-own-pull-request) with that
line (`--no-pr` prints the commands instead, and a project can set another route: see
[Publishing owner steps](../file-formats.md#publishing-owner-steps)). If the change's ledger entry or its archived intent changes while you are being
asked, such as another verdict on it, nothing is recorded. Nothing waits for a verdict and it changes nothing
else. A later verdict on the same change is appended too; `ledger` uses the latest.

To fix what a verdict found, open a correcting change with
`ivk new <id> --corrects <archived-change>`.
