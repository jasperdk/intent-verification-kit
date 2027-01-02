# The workflow

## Who writes which files?

| Author | Files | What they tell you |
|---|---|---|
| You, or an agent drafting for you | `intents/<capability>/intent.md` (or `delta.md`) | What should be true for the people using the capability, and which constraints must hold |
| The CLI | `change.yaml` | Which change this is, its risk and the owner's recorded decisions |
| The agent | `specs/<capability>/spec.md` (or `delta.md`) | Which examples and commands check the intent, and what the agent assumed |
| The CLI | `fidelity.md`, `verify.yaml`, `loop.yaml` | The latest results, the verification history and the rounds or blocks in the loop |

A small change can be built from its intent and spec. A design is optional and
depends on the size of the change and its risk. Write `design.md` for a change
that spans several modules, introduces an interface, file format or exit code,
or carries a decision a reader would have to guess. Write one at high risk
unless the change is trivial. If a task description differs from it, the design wins.

A task list is optional. Use `tasks.md` to split work across several pull requests
or workers that run in parallel, and record completed tasks in `progress.md`.
`ivk new` writes neither the design nor the task list. Tasks are not a step of the workflow.
The agent can print either template with `ivk instructions design` or
`ivk instructions tasks`. [Creating issues from a task list](development.md#task-issues).

## Risk classes

Every change declares `risk: low | standard | high` in `change.yaml` (the project's
`default_risk` when omitted). Risk decides how much the intent must contain, and
whether a person accepts the result before it is archived:

| Risk | Elements `validate` requires in an intent | Asked of a person |
|---|---|---|
| `low` | Intent, and at least one outcome or one constraint | approve the intent |
| `standard` | plus Domain Context, at least one outcome | approve the intent |
| `high` | all six; Ethical Considerations and Out of Scope must not be empty | approve the intent; accept the verified result only when a row is unchecked |

An acceptance is asked only when there is something for a person to decide: at `high`
effective risk, when a row is `unchecked` or the latest acceptance answered `fix`. That
is the default; a project changes it per class with [the risk policy](#the-risk-policy). A row
is `unchecked` when nothing shows that it holds: a constraint whose only check is
`CHECK: none (reason)`, or an outcome or constraint that nothing in the spec serves. A
`high` change in which every row is checked is archived when its checks pass, with
nobody asked, and its ledger line says so (`"review":null`). Failed checks are never
a person's choice: a change whose checks do not all pass is not archived, whatever
anyone answers.

A capability keeps the risk it was archived with in `capability.yaml`. Archiving a
later change never lowers it: the stored risk becomes the higher of the two. Only an
approved [risk statement](#lowering-a-stored-risk) sets it lower. A
change's **effective risk** is the higher of its own risk and the stored risk of every
capability it touches; it decides the elements `validate` requires, whether an acceptance
is asked, and the `risk` in the ledger. `approve` and `status` show it when it is
higher than the change's.

### Lowering a stored risk

Only an approved change lowers a stored risk, with a **risk statement** in its
`change.yaml` ([format](file-formats.md#changeyaml)): the capability, the risk it is
stored at now (`from`), the risk it gets (`to`, no higher than `from`) and a reason.

- A statement can lower a risk, or keep it where a high-risk change would raise it, as
  when a change only rewords a capability. The agent proposes one in that case.
- The owner's approval covers it: `approve` and `approve --all` show each statement with
  its reason, and each stored risk the change raises. Editing a statement closes the gate.
- The owner decides on the risk they saw. When another archive moves `from` before this
  change is archived, the intent gate closes (`stored risk moved: …`) until the owner
  approves again.
- The change itself gets no easier: it is held to the stored risk from before it. The
  lower risk counts from the next change on.
- A change may hold nothing but risk statements, with no intent or spec of its own. The
  capabilities it names are verified as usual, and an acceptance is asked only when the
  risk policy asks for one.
- The guard writes what the approved statements give, as `archive` does, so a stored risk
  lower than that is a finding the label `owner-step` does not cover.

### The risk policy

The table above is the default **risk policy**. A project can tune it per class with a
`risk:` map in `ivk/config.yaml`. For each class, `low`, `standard` or `high`,
it can set three fields:

- `sections`: the intent sections an intent of that class must have, present and not
  empty. It replaces the default list of the class. A name that is not one of the six
  built-in sections is a **project section**, such as `Security`.
- `acceptance`: when a person is asked to accept a verified change before it is
  archived. `never`, `when-unchecked` (a row is unchecked, or the last acceptance
  answered `fix`) or `always` (even when every row is checked).
- `intent`: who opens the `intent` gate: `person` (the default: `ivk approve`) or
  `policy` (nobody: see [Person steps and a lights-off project](#person-steps-and-a-lights-off-project)).

A class or a field the map leaves out keeps the default. A project without `risk:`
gets exactly the rules above:

| Class | `sections` | `acceptance` | `intent` |
|---|---|---|---|
| `low` | `[Intent]` | `never` | `person` |
| `standard` | `[Intent, Domain Context]` | `never` | `person` |
| `high` | all six | `when-unchecked` | `person` |

```yaml
risk:
  high:
    sections: [Intent, Domain Context, Outcomes, Constraints, Out of Scope, Ethical Considerations, Security]
  standard:
    acceptance: when-unchecked
```

There are always three classes; a fourth cannot be added. The outcome rule is not a
setting: at `low` an intent needs an outcome or a constraint, at `standard` and `high`
an outcome, whatever `sections` lists. Names match case-insensitively, so `security`
and `## Security` are the same section.

A project section is read from an intent like a built-in one: `validate` requires it
at the classes that list it, `show` prints it as `Section: <name>: <first paragraph>`,
the summary `approve` prints shows it after the constraints (for a capability that exists,
when it changes), and `new` writes it as an
empty heading after Ethical Considerations for a change at a class that requires it. The
guided dialogue of `new` does not ask about it. A project section is free text: it holds
no `### <Kind>:` items. A delta replaces it with `## REPLACED <name>`.

A stricter policy does not break approved or archived work: a section the policy
requires beyond the defaults is a warning, not an error, in an intent whose `intent`
gate is open and in a canonical intent. `validate` reports a `risk:` value it cannot
use as the error `risk-policy-invalid`, on its line in `config.yaml`, and uses the
default for that field: a class that is not one of the three, an unknown field, an
`acceptance` that is not one of the three rules, an `intent` that is not `person` or
`policy`, or `sections` that is not a list of names. One entry that is not a name makes the whole list unusable.

An agent cannot lower the policy it is held to. The [guard](commands/guard.md) reports
a pull request that makes the policy weaker, including by removing `risk:`: a class
that no longer requires a section it required, asks for an acceptance less often
(`always` is above `when-unchecked`, which is above `never`), or has `intent: policy`
where it had `person`. The Claude Code hook refuses an edit of `config.yaml` that makes
it weaker, too. It compares the policy in
effect on both sides, not the text, so rewriting the map without weakening it, or
making it stronger, passes. Only the owner's label `owner-step` turns the finding into
a notice.

Raise the bar only where a mistake is costly. An acceptance at every class brings back
the uniform review that risk classes exist to remove, and every required section is
one more thing a person writes before work starts.

### Person steps and a lights-off project

Two steps of a change wait for a person by default, and each has a setting per class
that hands it to the risk policy:

| Person step | Command | Setting | Handed over at |
|---|---|---|---|
| Approving the intent | `ivk approve` | `risk.<class>.intent` | `policy` |
| Accepting a verified result | `ivk accept` | `risk.<class>.acceptance` | `never` |

The verdict is not a gate: nothing waits for it, and it stays a person's
(`ivk verdict`). These stay a person's whatever the policy:

- a change that weakens the risk policy or the zones (`force_high`): the guard's
  finding, which only the owner's label waives, and the hook's refusal;
- a change with a risk statement (`risk_statements:`) or with a `risk` below
  `default_risk`: its `intent` gate opens only with `ivk approve`;
- a person's `revise-intent` answer: it keeps the `intent` gate closed until `ivk approve`,
  also when nobody had approved the intent before;
- `ivk override`, which changes an approved file, and `ivk verdict`.

With `policy` at a class, the `intent` gate of a change opens once its intent
validates, and `status`, `gate`, `loop` and `archive` follow it. The class is the
change's governing class: the highest of its own `risk`, `default_risk` and the stored
risk of every capability it touches. A change cannot declare a lower class to get past
a person. Zones are not part of the class: `gate` cannot know which paths a change will
touch, so a zone raise is the guard's. A pull request that touches a zone needs a change
of risk `high` (see [Zones](#zones-the-autonomy-boundary)), and the guard reports one without
it. Where the policy opens the `intent` gate of a change whose own `risk` is below `high` in a
project with zones, `gate` says so in a second line:
`Note: a zone path needs a change of risk high (force_high in ivk/config.yaml): …`.
A person's approval still opens the gate as it always did.

A project with every person step handed over is a **lights-off** project: a change goes
from `ivk new` to `ivk archive` with nobody answering a question. Set `high` last, and
by name; there is no preset:

```yaml
default_risk: low
risk:
  low:
    intent: policy
  standard:
    intent: policy
  high:
    intent: policy
    acceptance: never
```

What still holds:

- **Checks decide.** `validate`, the red run, `verify`, the replay and the guard run as
  before. No setting opens a gate a failing check keeps closed.
- **The setting counts from the default branch.** Gates read `intent`, `acceptance` and
  `default_risk` from `ivk/config.yaml` on the default branch (`origin/HEAD`, as git has
  it, nothing fetched), also in a project that sets no intent rule and for a change that
  declares no `risk`, so a pull request that edits the setting opens none of its own gates
  and a branch's own `acceptance` changes no answer. Without git or `origin/HEAD` the checkout's own config counts. While a checkout's
  config weakens the default branch's policy, zones or `default_risk`, no gate in it opens
  by policy. Once a new setting is merged, open changes follow it at the next command: a
  stronger rule closes the gates the policy opened, which then wait for `ivk approve`,
  and a weaker one opens gates still waiting. A person's approval is never touched. While
  changes the policy opened are open, the owner's pull request that makes the setting
  stronger, `default_risk` included, is no guard finding, and one that weakens it passes
  the guard with the label `owner-step`. A higher `default_risk` counts as weaker where the
  rules at the new class are looser than at the old one.
- **The local copy of the default branch is a limit.** `gate` reads the default branch as
  the checkout's git has it, so a stale or locally changed copy (an `origin/HEAD` that was
  not fetched, moved or rewritten in this checkout) can open a gate by a policy the default
  branch does not hold. The guard, which reads the base branch, is the check that binds.
- **The record never claims a person.** `ivk verify` writes each gate the policy opened
  under `policy:` in the change's `change.yaml`, with the setting and the default
  branch's commit (`{ step: intent, key: risk.standard.intent, value: policy, commit: … }`),
  never under `approvals:` or `reviews:`. The archive's ledger line carries the same as
  its `policy` fact. An `accept` record is written only where the default rules would have
  asked a person. The guard checks every record a pull request adds against the base
  branch's policy, and the label does not waive that.
- **What passed without a person stays visible.** The overview of `ivk status` lists open
  changes a policy opened a gate of; `ivk ledger` marks such an archive `by policy`,
  counts them, and gives their verdict figures in a section of their own, so they can be
  audited or given a verdict later.
- **A block still stands.** When the loop contract says to block, the agent blocks
  whatever the policy; `ivk status` shows the change waiting for a person.
- **Nobody approves the intent, so the agent marks its choices.** Under `policy` the
  agent writes the intent from the request, quotes the request, and marks each element it
  added as *My call* (`ivk instructions intent`).

A lights-off archive is judged only by its checks, and the agent wrote them. Give those
changes a verdict, and hand `high` over last.

### This repository's own setting

This repository hands the `intent` gate to its risk policy at `standard` and `high`
(`risk.standard.intent: policy`, `risk.high.intent: policy` in `ivk/config.yaml`), as the
owner settled on 29 December 2026 ([#833](https://github.com/jasperdk/intent-verification-kit/issues/833)):
the terminal the owner steps need does not work for the owner, and the factory should run
without it. Its agents act as a GitHub app of their own, outside `owners`. `low` keeps
`person`, the default; since `default_risk` is `standard`, no change here is governed by
`low`. It requires no request at any class, and the acceptance rule stays the default at every class.
`high` is handed over with `standard`, against the advice above to set `high` last; the
changes the policy opened stay listed by `ivk status` and marked by `ivk ledger`, for the
owner to audit and give a verdict.

What stays the owner's here: The owner merges every pull request; no agent merges one.
Making the risk policy or the zones weaker needs the owner's label `owner-step` on a pull
request the owner opened and pushed, and the hook refuses an agent such an edit. `ivk override`
and `ivk verdict` stay the owner's, and a change that weakens the policy or the zones, sets a
risk statement or declares a risk below `default_risk` still waits for `ivk approve`.

### Only work an owner asked for

`risk.<class>.request: required` limits every opener of the `intent` gate other than a
person to a change that names an owner's request: the policy then covers "the work I asked
for, inside these limits", not any work an agent starts. It needs `owners` in
`config.yaml`, and it combines with `intent: policy` at the same class:

```yaml
owners: [your-login]
risk:
  standard:
    intent: policy
    request: required
```

A change names its request under `request:` in its `change.yaml`, an issue number of the
project's repository (`request: 12`). The request counts when GitHub says that:

- it is an issue of the base repository, not a pull request, and not one GitHub answers
  from another repository after a transfer;
- its title starts with the change id and a colon (`c1: …`), compared exactly;
- a named owner made its latest labelling with `ivk-request`, and the label is still on. A
  later labelling by someone else, or the label renamed to or from that name, ends it; since
  GitHub records no label rename, a label created or changed after the labelling fails until an
  owner labels the issue again;
- nobody outside the owners changed its title or text since that labelling (an owner's edit
  is a notice); and
- it is not closed as not planned, by its current state. Closed as completed counts: the
  change's own pull request may close it.

One request serves one change: `gate` and the guard refuse a change whose request another
change, open or archived, names, and `validate` reports it (`request-twice`). A change without
a request that counts waits for `ivk approve`, which opens the gate with or without one.

`ivk gate` cannot ask GitHub. It checks the form and that no other change names the request,
opens the gate and says the guard checks the rest
(`open (by policy risk.standard.intent: policy, request #12, which the guard checks)`). The guard
binds, as for the zones: on every pull request that adds or changes a file in the change's
folder, and on the one that queues or archives it, it judges the request named on the pull
request's head in full ([Requests](commands/guard.md#requests-what-an-owner-asked-for)). Where a
request is required the agent quotes it in the intent and marks each element it added as
*My call*. The record names the request beside the setting
(`{ step: intent, key: risk.standard.intent, value: policy, commit: …, request: 12 }`), and so do
the ledger line, `ivk status` and `ivk ledger` (`by policy, request #12`); no record says an
owner asked, which is GitHub's word. Taking the key off a class is a weaker policy (the guard's
finding H, the hook's refusal); adding it closes the policy-opened gates of that class's open
changes that name no request, which then wait for a person.

What a request proves, and what it does not:

- A request proves an owner asked for a change by that name, not that the intent matches
  what was asked: nobody approves the intent, the spec or `request:` by hash.
- The guard reads the request at each run. An edit after its last run before the merge is
  seen only by the next pull request on the change.
- Where the owner and the agents share one GitHub account, the guard cannot tell who marked a
  request, so it proves nothing about who asked (#31). Use the key only where agents work under
  an identity of their own.

## Zones: the Autonomy Boundary

Some decisions and actions are never delegated to an agent alone. The framework
[Intent-Driven Development](https://intentdrivendevelopment.org) calls that line the
[Autonomy Boundary](https://intentdrivendevelopment.org/concepts/autonomy-boundary/).
In Intent Verification Kit it has two parts. The owner-only steps, `approve`, `accept` and
`verdict`, bound the decisions: an agent never records one. **Zones** bound places in
the code: paths where a mistake is costly, which an agent changes only as part of a
change whose intent the owner approved at `high` risk.

The owner names the zones once, under `force_high` in `config.yaml`:

```yaml
force_high:
  - "src/auth/**"             # security: sign-in, sessions, permissions
  - "src/billing/tax/**"      # compliance: rules a regulator checks
  - ".github/workflows/**"    # what runs the checks
```

Good zones are security and compliance paths, and the code that enforces your own
process. Keep the list short: a zone makes every change that touches it `high`, and a
list that covers most of the code brings back the uniform review that risk classes
exist to remove. Outside the zones nothing changes, and nobody is asked anything new,
unless the project switches on the [coverage rule](#coverage-no-work-without-an-intent).

A pattern is a path relative to the project root, with `/` between segments:

- `*` matches any characters within one segment, and `?` one character other than `/`;
- `**` as a whole segment matches any number of segments, none included
  (`src/**/keys.ts` matches `src/keys.ts` and `src/a/b/keys.ts`); elsewhere it matches
  any characters;
- a pattern also matches every file under a folder it matches: `src/auth` and
  `src/auth/**` are the same zone;
- matching is case-sensitive, and decided by the path and the patterns alone;
- a submodule and a committed file in a package folder (`node_modules`) inside a zone count
  as changed files like any other.

A missing `force_high`, an empty one and `[]` mean no zones. `validate` reports a
`force_high` that is not a list of patterns, or a pattern that starts with `/`, holds
a backslash, an empty segment or a `.` or `..` segment, as `force-high-invalid`
(error), and a pattern that matches no file of the project as `force-high-no-match`
(warning).

A zone may name a path that does not exist yet: an instruction file at any depth, or a
folder a later change will create. `force-high-no-match` stays a warning on every
`validate`, so a typo stays in sight, but its step is the agent's: the agent goes on with
its work and names the zone in its report or pull request, changes nothing in
`force_high`, and creates no file only to make the zone match. The owner corrects the
pattern if it is a typo. A pull request that empties a zone, by removing or moving every
file it matched, is a guard finding (below).

The [guard](commands/guard.md) enforces the zones on every pull request:

- **A zone path needs a covering change.** Each file the pull request adds, changes or
  removes in a zone (of the base branch or of the pull request) is a finding unless a
  change with `risk: high` and an approved intent covers the pull request:
  one that is open and that the pull request works on (it changes a file in the
  change's folder, such as its spec or `verify.yaml`), or one the pull request
  archives. One covering change covers every zone path of the pull request. The
  finding names the path and the zone:

  ```
  src/auth/session.ts: in the zone "src/auth/**" (force_high in ivk/config.yaml), and no change at high risk with an approved intent covers this pull request. Do this work in a change with "flow: 2" and "risk: high"; raising a change's risk to high is an edit of its change.yaml that the owner approves.
  ```

  To resolve it, do the work in a `high` change: start one with
  `ivk new <id> --risk high`, or set `risk: high` in the change's `change.yaml`,
  which closes its intent gate until the owner runs `ivk approve <id>` again.
- **The zones cannot be shrunk unnoticed.** Removing a zone, narrowing it
  (`src/**` to `src/api/**`), or removing `force_high` is a finding:
  `ivk/config.yaml: the zone "src/**" was removed or narrowed.` Adding a zone
  or widening one is not. Whether a new pattern covers an old one is decided from the
  two patterns; where the guard cannot show it, it reports.
- **A zone is not emptied unnoticed.** A zone that matches at least one file on the
  base branch and none on the pull request, because the pull request removed or moved
  every file it matched, is a finding, whatever covering change the pull request has:
  `ivk/config.yaml: the zone "docs/x.md" matched files on the base and matches none on the head: …`.
  The owner corrects the zone, or adds the label when it is meant to stay as it is.

Only the owner's label `owner-step` turns these findings into notices. No option,
environment variable or file an agent can set waives them. Changes archived before a
zone existed are never reported: the guard looks only at what a pull request changes.

## Coverage: no work without an intent

The zones hold back only the paths they name. A project where agents work unattended can
ask for more: that no file outside `ivk/` changes unless a change with an approved intent
is behind the pull request, at any risk class. It switches this **coverage rule** on in
`config.yaml`, and names the paths it leaves out:

```yaml
require_intent: true
intent_exempt:
  - "docs/**"
  - "README.md"
```

`require_intent` is `true` or `false`; without it the rule is off and nothing changes.
`intent_exempt` is a list of patterns in the syntax of the zones; without it nothing but
`ivk/` is exempt. `validate` reports a `require_intent` that is not `true` or `false`, or
an `intent_exempt` that is not a list of valid patterns, as `require-intent-invalid`
(error), and an exempt pattern that matches no file as `intent-exempt-no-match` (warning).

With the rule on, the [guard](commands/guard.md) reports each file outside `ivk/` and not
exempt that the pull request adds, changes or removes, unless a **covering change** is behind
the pull request: a change with `flow: 2` and an open intent gate, at any risk, that

- is open and that the pull request works on (it changes a file in the change's folder,
  such as its spec, `progress.md` or `verify.yaml`), or
- the pull request archives. A change archived earlier covers no later pull request.

The intent gate counts however it was opened. One covering change covers every such file
of the pull request. The finding:

```
src/hello.js: outside ivk/ and not exempt, and no change with an open intent gate covers this pull request (require_intent in ivk/config.yaml). Do this work in a change with "flow: 2" whose intent is approved, and change a file in its folder in this pull request.
```

To resolve it, do the work in a change (`ivk new <id>`) whose intent the owner approved,
or, for a file that needs none, ask the owner to exempt it.

Only the owner switches the rule off or widens it. A pull request that sets
`require_intent` to anything but `true`, removes it, or adds or widens an exempt pattern
(also while the rule is off) is a finding: `ivk/config.yaml: the coverage rule is weaker:
require_intent is no longer true.` A pull request is judged by the strictest of its base,
the tip of the base branch and its own head: switching the rule on applies to it at once,
and an exemption it adds exempts nothing in it. The Claude Code hook refuses an edit of
`config.yaml` that would do either. Only the owner's label `owner-step` turns these
findings into notices.

## Changes and gates

A change has three gates:

| Gate | What opens it | `low` | `standard` | `high` |
|---|---|---|---|---|
| `intent` | `ivk approve <change>` by a person | asked | asked | asked |
| (derive and implement) | the `intent` gate being open | | | |
| `accept` | `ivk accept <change>` by a person, after a passing verify | | | asked when a row is unchecked |
| `archive` | the latest run passed and no file has changed since, or every check passes when `archive` runs them; for a change with `red: required`, every new item was also [seen red](intents-and-specs.md#red-before-green), and a correction [reproduced the fault first](intents-and-specs.md#a-correction-reproduces-the-fault-first) | | | |

- The approval covers `change.yaml` (its `id`, `risk`, `corrects` and `capabilities`,
  not `implementer` or `performers`) and every file under the change's `intents/`, by
  hash. An edit to either closes the `intent` gate (`stale`), unless the edit only
  carries other archives' edits word for word ([Carried edits](#carried-edits)).
- It also covers the round budget, `loop.max_rounds`, of a change that has one. So the
  budget is the owner's: an agent that changes it closes the gate. A change without
  the key hashes as it did before the key existed, so approvals recorded earlier hold.
  The same holds for `red: required`: removing or changing it closes the gate, and a
  change without it hashes as before.
- The approval also records the hash of each canonical intent the change touches, as
  it was when approved (`base`). A capability the change supplies a complete
  `intent.md` for is bound to that whole canonical intent: if it changes, the gate is
  closed (`canonical changed`) and the person approves again.
- A capability the change alters with a `delta.md` is bound only to the delta's
  *named items*: each outcome or constraint it lists under `MODIFIED` or `REMOVED`,
  and each name it lists under `ADDED`. The approval records, under `bound:`, a hash
  of each named item's text in the canonical intent (`null` when there is none). The
  archive of another change that alters the canonical intent without touching a named
  item is unrelated, and the gate stays open: the owner is not asked to approve the
  same delta again. When another archive alters or removes a named item, or adds one
  under a name the change adds, the gate closes and the reason names the item:
  `canonical changed: <capability>: <Kind> "<name>" altered by another archive`
  (`removed`, `added`). When another archive supersedes a named outcome or constraint,
  the reason says so, also when the successor keeps its name and text:
  `canonical changed: <capability>: <Kind> "<name>" superseded by <id>`. For that the
  approval also records, under `bound_ids:`, the id each named item had (`{}` when none
  had one, as for items the change only adds); only an approval recorded before
  `bound_ids:` existed is judged by name, closed by a superseded item of a named name. A `REPLACED`
  section names no item. An approval recorded
  before `bound:` existed is bound the same way: the canonical intents it was made on
  are found in the git history by their `base` hash; without git or that history it
  closes on any change, as before.
- Edits to the spec, `design.md` or `tasks.md` close nothing.
- There is no separate approval of the archive at any risk.

### How long a decision lasts

A decision stands for as long as the text it was made on stands. An approval and an
acceptance are each asked once, and again only when that text changed:

| Decision | Ends when |
|---|---|
| An approval (`approve`) | `change.yaml` or a file under `intents/` was edited, other than to carry another archive's edit word for word ([Carried edits](#carried-edits)); another archive altered, added or removed a named item of the change's intents and the change does not carry that edit; an acceptance answered `revise-intent` |
| An acceptance (`accept`) | the change's own files (everything under its `intents/` and `specs/`) changed; another archive altered, added or removed a named item, now also one of the specs; a row that was not unchecked in the same words when the person answered is unchecked |

A *named item* is one that a delta of the change adds, modifies or removes; a complete
`intent.md` or `spec.md` names its whole canonical file. An unrelated archive ends neither:
one that alters nothing the decision was made on. After it the checks have to pass again on
the new merged text before the change is archived, and nobody is asked. A row that got a check
ends nothing. The reason of a closed gate names what changed
([`gate`](commands/gate.md)). A decision recorded before these records existed keeps its
state: an acceptance without them is bound to the whole merged intent and spec.

When another archive moved an item an approved change names:

1. The pull request that archives passes: the [guard](commands/guard.md) prints a notice that
   names the change whose gate closed and the items. Nothing else waits for that change.
2. The agent may then correct the files under `intents/` of that change to fit the new text, in
   a pull request of its own after the archive is merged. `change.yaml` stays protected, and so
   do the intents of a change whose gate is open or closed for another reason.
3. When the corrected files only carry the archive's edits word for word, the approval is
   kept and nobody is asked ([Carried edits](#carried-edits)). Otherwise a person approves
   again, for every waiting change in one sitting with `ivk approve --all`. They see the
   summary of each, and directly above the question each person who is asked again is
   shown what differs from what was decided before.

### Carried edits

An approval stays valid when the change's intent files differ from what the owner
approved only by the edits of other archives, each carried word for word, and nothing
else changed. Whether an edit is carried is decided by comparing text; no setting widens
it and nothing a change says counts:

- **Only the owner's own edits.** An edit counts when it came from an archive of a
  `flow: 2` change with an intent approval, on the default branch (`origin/HEAD`, read
  from git; nothing is fetched). An archive made in the same branch does not count until
  it is merged. Without a default branch no edit counts. The chain of archives is read
  from each archive's `before.yaml` and the `content` hashes of its ledger line.
- **Word for word.** Text is compared as words and runs of whitespace. Each archive edit,
  as the diff from the canonical text before it to the one after it, is applied to the
  change's text: to each item a delta adds or modifies, or to a complete `intent.md` as
  a whole. An edit is carried only when the change left it and the nearest word on
  either side of it as they were. The change's files must then equal the result byte for
  byte. A reflow is carried only as the archive made it.
- **Anything else asks again.** A word of the change's own, a fact of `change.yaml`, an
  edit in other words, other whitespace or only in part, an item the archive added,
  removed or renamed, a removed item or replaced section the archive changed: the gate
  closes as `stale`, as before.

`gate` and `status` then print `open (approved by <name> at <time>; kept: carried edits
from <ids>)`, and `status` lists each edit as `carried from <id>: <capability>: <item>:
"<removed>" → "<added>"`. `approve` says `nothing to approve` and lists them. The ledger
line `archive` writes records them under `carried`. In CI the [guard](commands/guard.md)
judges with the base branch's archives, so an edit carried from the pull request's own
archive is a finding.

What to do on a branch that archived when the default branch moved is on the page of
[`archive`](commands/archive.md#following-the-default-branch-after-an-archive).

## Closing a change

The closing pull request (the one that completes the build; for a change with a
`tasks.md`, that of the last task) ends with
[`ivk archive <change> --queue`](commands/archive.md#queueing-the-archive---queue), so merging one
pull request finishes the change: the code, the spec and the verify run land together with a
queue record, and the [archive job](ci.md#the-archive-job) on the default branch archives the
change after the merge. The pull request holds no ledger line, canonical file or archive, so
two closing pull requests do not conflict. When only the owner's acceptance is missing it
queues all the same: the job leaves the change queued until `ivk accept` is on the default
branch, then archives it. A pull request that queues is merged with a merge commit. The job
tests each archive commit as the default branch's CI would and pushes none on which `validate`
reports an error or a canonical check fails; `ivk status <change>` names what held it back and
whose step is next.

A project without the archive job, and a change whose checks are not all test selections,
archive in the closing pull request with `ivk archive <change>`. There are two exceptions,
and an implementer who leaves the archive out says in the pull request which applies:

- **an acceptance is asked** (by default `high` risk with an unchecked row, or the last
  acceptance answered `fix`; the [risk policy](#the-risk-policy) can change when). `accept`
  works on files on the default branch, so the change is merged, accepted, and archived in
  a second pull request;
- **the intent gate is closed.**

A review fix after the archive starts with
[`ivk archive <change> --undo`](commands/archive.md#taking-back-an-archive---undo),
then verify and archive again. A merge of the default branch does not: run
`ivk archive <change>` again and [the archive follows it](commands/archive.md#following-the-default-branch-after-an-archive).

**Outcomes are checkable before the merge.** An outcome must be checkable in the closing
pull request. What only shows once the work is merged or in use belongs to the verdict or
to a later change.
