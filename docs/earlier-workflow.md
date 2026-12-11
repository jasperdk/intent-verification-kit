# Changes opened before the intent-driven workflow

Before the intent-driven workflow there was another one, the earlier workflow. It is removed: no command
offers it, and nothing can be opened, approved or archived in it. What it recorded stays
as it was written, and this page says how to read it.

It asked a person for five approvals on every change (`intent`, `design`, `tasks`,
`fidelity` and `archive`) and for a review of a report the agent filled in by hand. The
intent held the criteria and the scenarios itself, so there was no spec, and no command
that showed a scenario holds. Other texts also call it the governed workflow.

## An open change of it

A change whose `change.yaml` has no `flow: 2` (the key is missing or `1`) belongs to it.
Every command that is given such a change refuses it with the same message, exits `2`
and writes nothing:

```
$ ivk status old-change
"old-change" is a change of the earlier workflow, which is removed: openintend/changes/old-change/change.yaml has no "flow: 2"
Next (owner): keep what you need of its text, remove openintend/changes/old-change, and start an intent-driven change: ivk new old-change, or another ID. An agent stops here and says so.
```

`ivk status` without a change and `ivk approve --all` name it with that message and go on
with the others, and `ivk validate` reports it as the error `earlier-workflow`. No command
converts one: criteria and scenarios do not become outcomes by renaming headings. The step
is the owner's because the folder may hold approvals a person recorded.

## Commands that are gone

| Was | What it did | Now |
|---|---|---|
| `ivk fidelity <change>` | Wrote the report with a row per criterion, scenario and constraint, for the agent to fill in | [`ivk verify`](commands/verify.md) runs the checks and writes the report |
| `ivk fidelity <change> --review` | Recorded the owner's review of that report | [`ivk accept`](commands/accept.md), when there is something to decide |
| `ivk review <change>` | The old name of `accept` | [`ivk accept`](commands/accept.md) |
| `ivk approve <change> <step>` and `ivk gate <change> <step>` for `design`, `tasks` and `fidelity` | Approved, or asked for, one of the five steps | Only the intent is approved; the steps of [`ivk gate`](commands/gate.md) are `intent`, `accept` and `archive` |

The [tool-call hook](commands/hook.md) still refuses `fidelity --review` and `review` to an
agent, because an older version of the tool may be installed and run them.

## Archived changes

An archived change of it is still known by its ID: `ivk status <id>` says when it was
archived, `ivk verdict <id>` takes a verdict and shows its criteria, and
`ivk new <id> --corrects <old id>` accepts it. Its folder holds:

| File | What it is |
|---|---|
| `change.yaml` | `approvals:` has an entry per approved step, each with the hash of what it covered and of the step before it; `reviews:` has an entry per review, with its decision (`accept`, `accept-deviation`, `correct` or `reopen`), its reason and its scores |
| `intents/` | The intents and deltas, in the old format |
| `design.md`, `tasks.md` | The design and the task list, which were approved too |
| `fidelity.md` | The report: each row's status (`met`, `partial`, `unmet` or `not addressed`) and its evidence, as the agent wrote them |
| `reviews/<nn>/` | A copy of all this as it stood at each review |

## Old ledger lines

A ledger line with `v` 2 (or 1) is a change archived by it. The oldest line may have no
version at all. `ivk ledger` lists them with their score, and `ivk ledger --check` accepts
them:

```json
{"v":2,"id":"streamlined-approval","date":"2026-11-21","risk":"high","implementer":"agent:claude","performers":{"intent":"agent:claude","design":"agent:claude","tasks":"agent:claude","implement":"agent:claude"},"completeness":100,"correctness":98,"consistency":100,"alignment":100,"overall":98,"decision":"accept","revisions":1}
```

`completeness` is the share of the report's rows that were addressed and `correctness` the
share of scenario rows marked met with evidence, both worked out from what the agent wrote.
`consistency` and `alignment` are scores the reviewer gave, or `null` when none was asked.
`overall` is the lowest of them. They are a judgement at the time, made by hand, and do not
compare with the checks and verdicts of the changes since.

## Old-format intents

An intent of it has the elements Intent, Domain Context, Success Criteria, Validation,
Constraints and Ethical Considerations. Its criteria are `### Criterion: <name>` under
Success Criteria, with `#### Scenario: <name>` under each. A delta in that format works on
Criteria and Constraints.

A project may still hold canonical intents in it. `ivk validate` names each with the one
warning `old-format` and does not judge it, `ivk show` outlines its criteria, scenarios and
constraints, and `ivk verify` skips it. The next change to such a capability replaces it: it
supplies a complete `intent.md` and `spec.md`, and a delta against it is an error.
