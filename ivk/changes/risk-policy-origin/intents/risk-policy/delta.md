# Delta: risk-policy

## ADDED Outcomes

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

## ADDED Constraints

### Constraint: Without the request key, nothing changes
A project that requires a request at no class gets the same results, records and guard workflow as today.

### Constraint: A person needs no request
`ivk approve` opens the gate with or without a request.

### Constraint: Off here until agents have their own identity
This repository requires no request and hands the `intent` gate to no opener but a person until its agents have an identity of their own (#31), as the owner settled on 21 December 2026.
