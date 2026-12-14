# risk-policy

## Intent

A change's risk class decides two things: which intent sections `validate` requires, and whether a person is asked to accept the result. Both are fixed in the code today. A team cannot require a "Security" section at `high`, cannot stop asking for an acceptance it never needs, and cannot ask for one at `standard` where it would want one.

This capability makes those two rules settings in `openintend/config.yaml`, per risk class. A project that sets nothing gets exactly today's rules. Success is that a team can fit the checks and the human step to its own risk, and that an agent cannot quietly lower the policy it is held to.

## Domain Context

- **Risk class:** `low`, `standard` or `high`, set in a change's `change.yaml`.
- **Risk policy:** the `risk:` map in `config.yaml`. For each class it can name the required sections and the acceptance rule. A class or a field it leaves out keeps today's rule.
- **Required section:** an intent section that must be present and not empty at a class. Today: `Intent` at `low`; `Intent` and `Domain Context` at `standard`; all six sections at `high`.
- **Outcome rule:** the number of items an intent needs at a class, apart from its sections. Today: at least one outcome or constraint at `low`, and at least one outcome at `standard` and `high`.
- **Built-in section:** one of `Intent`, `Domain Context`, `Outcomes`, `Constraints`, `Out of Scope` and `Ethical Considerations`.
- **Project section:** a section named in the risk policy that is not a built-in section, such as `Security`.
- **Acceptance rule:** when a person is asked to accept a verified change before it is archived: `never`, `when-unchecked` or `always`. Today: `when-unchecked` at `high` (a row is unchecked, or the last acceptance answered `fix`), `never` at `low` and `standard`.
- **Weaker policy:** a policy under which some class no longer requires a section it required before, or has an acceptance rule lower than before (`always` is above `when-unchecked`, which is above `never`).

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
The guard reports a finding when a pull request makes the risk policy weaker, including by removing the `risk:` map, unless the pull request carries the owner's `owner-step` label. A stronger policy is not a finding. *My call:* the guard compares the policy in effect on the base and on the head, not the text, so rewriting the map without weakening it is not a finding.

### Outcome: The README documents the policy
`README.md` describes the `risk:` map with its fields, defaults and an example, the new `validate` errors and the guard finding.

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

## Out of Scope

`force_high` and risk zones, built by `risk-zones` (#266). Saying in `status` and `approve` which rule raised a change's risk, which belongs with the zones because only the guard sees the diff. Custom steps or gates. A fourth risk class. Items (`### <Kind>:`) in a project section. Inherited intents. A hook rule for `config.yaml`: as for the zones, the guard is the check that binds. Changes without `flow: 2`.

## Ethical Considerations

The people affected are owners, who decide how much attention a change gets, and agents and contributors held to the policy. The harm this reduces is a one-size policy that either asks a person about changes that do not need it or misses a section a team's domain needs, such as security or privacy. The harm to avoid is an agent that lowers its own bar: that is why weakening the policy is a finding only the owner's label waives. A setting that asks for an acceptance at every class brings back the uniform review that risk classes exist to remove, so the README should say to raise the bar only where a mistake is costly.
