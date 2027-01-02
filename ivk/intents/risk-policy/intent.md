# risk-policy

## Intent

A change's risk class decides which intent sections `validate` requires and whether a person accepts the result; both are settings. The intent approval is not: every change waits for a person before anything is built. The owner asked: "human gates should be configurable so ivk can support a lights off software factory".

Success is that a project can hand each person step to its policy, per risk class, so a change goes from request to archive with nobody present; that the record never claims a person acted; that checks decide as before; and that no agent or pull request can switch its own gates off.

## Domain Context

- **Risk class:** `low`, `standard` or `high`, set in a change's `change.yaml`.
- **Risk policy:** the `risk:` map in `config.yaml`. For each class it can name the required sections, the acceptance rule and the intent rule. A class or a field it leaves out keeps today's rule.
- **Required section:** an intent section that must be present and not empty at a class. Today: `Intent` at `low`; `Intent` and `Domain Context` at `standard`; all six sections at `high`.
- **Outcome rule:** the number of items an intent needs at a class, apart from its sections. Today: at least one outcome or constraint at `low`, and at least one outcome at `standard` and `high`.
- **Built-in section:** one of `Intent`, `Domain Context`, `Outcomes`, `Constraints`, `Out of Scope` and `Ethical Considerations`.
- **Project section:** a section named in the risk policy that is not a built-in section, such as `Security`.
- **Acceptance rule:** when a person is asked to accept a verified change before it is archived: `never`, `when-unchecked` or `always`. Today: `when-unchecked` at `high` (a row is unchecked, or the last acceptance answered `fix`), `never` at `low` and `standard`.
- **Intent rule:** who opens the `intent` gate at a class: `person` (today, by `ivk approve`) or `policy`.
- **Person step:** a step that waits for a person today: the intent approval and the acceptance. The verdict waits for nobody and is not one.
- **Policy-opened gate:** a gate the default rules leave to a person, opened instead because the policy on the default branch says none is needed.
- **Lights-off project:** one whose policy hands every person step at every class to the policy.
- **Weaker policy:** a policy under which some class no longer requires a section it required before, has a lower acceptance rule (`always` > `when-unchecked` > `never`), or an intent rule of `policy` where it had `person`.

## Outcomes

### Outcome: The required sections per class are a setting
`risk.<class>.sections` in `config.yaml` lists the sections an intent of that class must have, present and not empty. `validate` applies that list instead of today's list for the class. *My call:* the outcome rule is not a setting: it holds at each class as today, whatever the list names. Naming `Outcomes` in a list requires only that the `## Outcomes` heading is present and not empty, as any listed section, so the defaults give exactly today's issues.

### Outcome: A project can add its own section
A project section is read from an intent like the built-in sections, required at the classes that name it, and shown in `show` and in the summary `approve` prints. The intent that `new` writes includes it as an empty heading for the change's class. *My call:* a project section is free text, with no items; the guided dialogue of `new` does not ask about it.

### Outcome: When an acceptance is asked is a setting per class
`risk.<class>.acceptance` is `never`, `when-unchecked` or `always`. `status`, `gate`, `accept` and `archive` follow it: at `always` an acceptance is asked even when every row is checked, and at `never` it is not asked even when a row is unchecked.

### Outcome: The policy is checked
`validate` reports a `risk:` value it cannot use as an error with its line: a class that is not one of the three, an acceptance rule that is not one of the three, or a section list that is not a list of names. *My call:* `risk` joins the keys that `strict-config` defines; whichever of the two changes is built second makes them agree.

### Outcome: A weaker policy needs the owner
The guard reports a finding when a pull request makes the risk policy weaker, including by removing the `risk:` map, unless it carries the owner's `owner-step` label. *My call:* the hook also refuses an edit that weakens it. A stronger policy is not a finding. The guard compares the policy in effect, not the text.

### Outcome: The README documents the policy
`README.md` describes the `risk:` map with its fields, defaults and an example, the new `validate` errors and the guard finding.

### Outcome: The person steps are listed
The README and `docs/` list every person step, the setting that hands it to the policy, and the steps no setting hands over.

### Outcome: The intent approval is a setting per class
`risk.<class>.intent` is `person` or `policy`, read at the change's governing class: the highest of its own risk, `default_risk` and the stored risk of every capability it touches. At `policy` the `intent` gate opens once the change validates, and `status`, `gate`, `loop` and `archive` follow it. A zone raise is the guard's: `gate` cannot know which paths a change will touch, so a pull request that touches a `force_high` zone needs a covering change of risk `high`, and the guard reports one without it. *My call:* where the policy opens the gate of a change whose own `risk` is below `high` in a project with zones, whatever its governing class, `gate` says that a zone path needs a change of risk `high`. *My call:* no named presets; the documentation shows the lights-off map as an example, and `high` is handed over only by naming it.

### Outcome: Lights off is possible
In a lights-off project a change goes from `ivk new` to `ivk archive` with no command answered by a person.

### Outcome: The record says a policy opened it
A policy-opened gate is recorded in `change.yaml` and in the archive's ledger line as opened by the policy, with the key, its value and the commit of the default branch it was read from. *My call:* `verify` writes it under its own key, never under `approvals:` or `reviews:`, so no entry there lacks a person. *My call:* a step has at most one record; `validate` and the guard report a record that repeats a step.

### Outcome: The setting counts from the default branch
Gates follow the risk policy and `default_risk` on the default branch, and the guard judges a policy record against the base branch's policy, so a pull request's own config edit opens none of its gates. *My call:* the documentation's limits say that the gate reads the default branch as the checkout's git has it, so where that copy is out of date or was changed locally a local gate can open by a policy the default branch does not hold, and that the guard, which reads the base branch, is the check that binds. `ivk new` without `--risk` writes the class from `default_risk` on the default branch, not from the checkout's own config, and still writes it as `risk:` in `change.yaml`, so the owner sees the class when approving the intent; `docs/commands/new.md` says which `default_risk` that is. *My call:* as the gates do, it reads the default branch as the checkout's git has it, and the checkout's `default_risk` only where there is no default branch. The required intent sections of the template `ivk new` writes still follow the checkout's risk policy; that is outside this change.

### Outcome: Open changes follow a new setting
After a setting merges, a stronger rule closes the policy-opened gates of open changes, which then wait for a person; a weaker one opens gates still waiting. A person's records stay valid either way. *My call:* while changes the policy opened are open, the owner's pull request that makes the setting stronger, `default_risk` included, is no finding, and one that makes it weaker passes with the owner's label.

### Outcome: What passed without a person stays visible
`status` names open changes whose gates a policy opened. `ledger` marks such archives and counts them, and `ledger --evidence` gives their verdict figures apart, so they can be audited or given a verdict later.

### Outcome: Nobody to hand to, still blocked
When the loop contract says to block, the agent blocks, whatever the policy; `status` shows the change blocked until a person acts.

### Outcome: An intent without a person
At `policy`, the agent writes the intent from the request, quotes it, and marks each element it added as *My call*.

### Outcome: The policy can require an owner's request
`risk.<class>.request: required` limits every opener of the `intent` gate other than a person to a change that names an owner's request: `request:` in its `change.yaml`, an issue number of the project's repository. Without one that counts, the change waits for `ivk approve`. The owner asked that the policy cover "the work I asked for, inside these limits". *My call:* a key of its own, not a value of the intent rule, so it combines with any opener; `validate` reports another value, a `request:` that is no number, and the key where `owners` names nobody, as errors.

### Outcome: A request is an issue an owner marked
A request counts when it is an issue of the base repository, not a pull request or a redirect; its title starts with the change's id and a colon; a login in `owners` on the base branch made its latest labelling `ivk-request`, by the label's name then, and the label is still on; nobody outside `owners` changed its title or text since; and it is not closed as not planned, by its current state. A later labelling by another login, or a rename of a label to or from that name, ends it. *My call:* the label is the owner's act, the title says which change; closed as completed counts, since the change's own pull request may close it.

### Outcome: One request, one change
`gate` and the guard refuse a change whose request another change, open or archived, already names, and `validate` reports two changes naming one request, so two pull requests merged side by side turn the default branch red.

### Outcome: A later edit of the request
An owner's edit after the labelling keeps the request; the guard notes it. Anyone else's ends it until an owner labels it again. *My call:* the times are GitHub's, never a date an agent writes.

### Outcome: gate holds the form, the guard holds who
Where a request is required, `ivk gate`, which cannot ask GitHub, opens the gate for a change naming one no other change names, and says the guard checks the rest. The guard binds, as for the zones: for every pull request that adds or changes a file in the change's folder, and the one that queues or archives it, it judges the request named on the head in full, and reports one that does not count, naming what is missing. Other pull requests are not asked.

### Outcome: The intent quotes its request
Where a request is required, the agent quotes it in the intent and marks each element it added as *My call*.

### Outcome: The record names the request
A gate opened where a request is required is recorded with the request beside the key, its value and the commit; the ledger line, `status` and `ledger` name it. *My call:* never that an owner asked: that is GitHub's word.

### Outcome: Dropping the request is a weaker policy
Taking `request: required` off a class is a weaker policy: the guard reports it without the owner's label, and the hook refuses an agent's edit that does it. Adding it closes the gates of that class's open changes that no person opened and no request backs.

### Outcome: The documentation says what a request proves
`README.md` and `docs/` describe the key, what makes a request count, the findings and the limits: a request proves an owner asked for a change by that name, not that the intent matches; an edit after the guard's last run is seen only by the change's next pull request; and where owner and agents share one GitHub account, the guard cannot tell who marked a request, so it proves nothing about who asked (#31).

### Outcome: The check follows this repository's setting
The canonical check of this repository's own policy asserts what "What this repository hands to the policy" says, and fails when `ivk/config.yaml` says otherwise, in either direction. Its test, `README.md` and `docs/` say the same, including that `high` is handed over although the documentation advises switching it off last; none still says the intent gate here waits for a person at every class.

### Outcome: The setting and its check reach the default branch together
The owner's config edit, the changed check, its test, the documentation and this change's archive reach `main` in one merge, so no commit of `main` fails `verify`, before or after it. The order: the worker pushes a branch with the check, its test and the documentation; the owner commits the config lines on it; the worker then runs `ivk verify` and `ivk archive risk-policy-here` (in the pull request, not `--queue`: with only a queue the merge would still hold the old canonical check, which the new config fails), removes the old check's test in the same commit, and pushes that commit; last, the owner opens the pull request from that branch and adds the label `owner-step`, so the owner opened it, added the label and made every push after it. The worker never writes the config edit, never opens that pull request and never adds the label; a fix needed after the label is the owner's push.

## Constraints

### Constraint: A project without a risk map behaves as before
With no `risk:` key, every command and the guard give the same results, output and exit codes as today.

### Constraint: The three classes stay
A project tunes `low`, `standard` and `high` and cannot add a fourth class.

### Constraint: Existing records stay valid
Approvals, acceptances, ledger lines and archived changes are read as before. *My call:* a section the policy newly requires is a warning, not an error, for an intent whose gate is already approved and for a canonical intent, so a stricter policy does not break approved or archived work that may no longer be edited.

### Constraint: No new step for a person unless the project asks for one
Only a project that sets `always`, or `when-unchecked` at a class that had `never`, gets an acceptance it did not get before.

### Constraint: Never an agent-settable bypass
No option, environment variable or file an agent can set waives the weaker-policy finding. Only the owner's label does.

### Constraint: No new runtime dependency
The runtime dependencies stay `commander` and `yaml`.

### Constraint: Checks never switch off
No setting skips `validate`, the red run, `verify`, the replay or the guard, or opens a gate a failing check keeps closed.

### Constraint: Some steps are always a person's
Weakening the risk policy or the zones, a risk statement, a change risk below `default_risk`, `override` and the verdict stay a person's. A change holding one of them waits for `ivk approve`. A change never escapes a person by declaring a class below its governing class. *My call:* how `gate` sees that a change weakens the policy or the zones is left to the design.

### Constraint: The default is today
Without an intent rule every command, record and guard result is as before, with two exceptions: the hook refuses an edit that weakens the policy, and *My call:* the acceptance rule is read from the default branch, so a checkout whose `acceptance` differs from it gets the default branch's answer. What this repository sets is in "What this repository hands to the policy".

### Constraint: A policy is never a person
No record names a person, `human` or a name for a policy-opened gate.

### Constraint: Without the request key, nothing changes
A project that requires a request at no class gets the same results, records and guard workflow as today.

### Constraint: A person needs no request
`ivk approve` opens the gate with or without a request.

### Constraint: What this repository hands to the policy
This repository hands the `intent` gate to the policy at `standard` and `high` (`risk.standard.intent: policy`, `risk.high.intent: policy`) and requires no request at any class, as the owner settled on 29 December 2026 (#832): the terminal the owner steps need does not work for the owner, and the factory should run without it. `low` keeps `person`, as #832 leaves it; *My call:* this changes nothing in practice, since `default_risk` is `standard` and a change's governing class is never below it. The acceptance rule is not handed over: it stays the default at every class. *My call:* `high` is handed over with no end set, not only until `ai-approver` (#675) can approve; the owner decides this in the approval of this intent, and a later return of `high` to `person` is a stronger policy that needs no label.

### Constraint: What stays a person's here
The owner merges every pull request; no worker merges one. Making the risk policy or the zones weaker still needs the owner's label `owner-step`, on a pull request the owner opened and pushed. `ivk override` and `ivk verdict` stay the owner's, and a change that weakens the risk policy or the zones, sets a risk statement or declares a risk below `default_risk` still waits for `ivk approve`. The hook still refuses an agent an edit that makes the policy weaker, and the guard still judges every policy record against the base branch.

## Out of Scope

`force_high` and risk zones (`risk-zones`). Saying in `status` and `approve` which rule raised a change's risk, which belongs with the zones because only the guard sees the diff. Inherited intents. Custom steps or gates beyond the two person steps. A fourth risk class. Items in a project section. Changes without `flow: 2`. Choosing, claiming or dispatching work, merging pull requests, or a second agent inside the product: the factory around ivk does that. How a person is asked (`intent-elicitation`). *My call:* an eval: the ledger split measures the effect on real changes.

## Ethical Considerations

The people affected are owners, who decide how much attention a change gets, and anyone relying on archived work. The harm is work nobody looked at being taken as approved. Three things limit it: checks still decide; the record never claims a person; and the owner alone, on the default branch, can hand a step over. Agents cannot lower their own bar. A lights-off archive is judged only by its checks, so the documentation says to switch off `high` last and give policy-opened changes a verdict.
