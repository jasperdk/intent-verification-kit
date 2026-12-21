# Delta: risk-policy

## ADDED Outcomes

### Outcome: The policy can count only for an owner's request
`risk.<class>.intent` may also be `request`: the policy then opens the `intent` gate only of a change that names an owner's request, and every other change of the class waits for `ivk approve`. A change names its request as `request:` in its `change.yaml`: an issue of the project's own repository. The owner asked that the policy cover "the work I asked for, inside these limits", not anything an agent decides to start. *My call:* a third value of the intent rule, not a new key, so it is read, checked and weakened like the other two; `validate` reports a `request:` that is no issue number, and `request` in a project whose `owners` names nobody, as errors.

### Outcome: A request is an owner's issue that names the change
A request counts when a login in `owners` on the base branch opened the issue, its title starts with the change's id and a colon, nobody outside `owners` changed its title or text, and it is not closed as not planned. *My call:* the request names the change rather than carrying a label: the owner picks the work and its name in one act, while a label says who blessed an issue but not for which change.

### Outcome: One request, one change
A request opens the policy for one change. The guard reports a change whose request another change, open or archived, already names, and `validate` reports two changes naming one request, so two pull requests merged side by side turn the default branch red instead of both passing.

### Outcome: A later edit of the request
An owner's edit after the change was opened keeps the request the owner's; the guard reports it as a notice, so a reader knows the intent may follow the earlier text. An edit by anyone else ends the request: the gate waits for a person, or for a new request from the owner. *My call:* the owner's later word stands rather than closing the gate, because nothing compares an intent with its request.

### Outcome: gate holds the form, the guard holds who
`ivk gate` cannot ask GitHub. At `request` it opens the gate when the change names a request that no other change names, and says that the guard checks who made it. The guard is the check that binds, as for the zones: it reports a pull request that works on a change opened by `request` whose request does not count, naming what is missing and that `ivk approve` is the other way.

### Outcome: The record names the request
A gate opened by `request` is recorded as opened by the policy, with the request beside the key, its value and the commit, and the archive's ledger line, `status` and `ledger` name it. *My call:* the record says which request, never that an owner asked: that is GitHub's word, and the guard's.

### Outcome: request sits between person and policy
For the weaker-policy finding, the hook and open changes, `request` is weaker than `person` and stronger than `policy`: moving a class from `policy` to `request` closes the policy-opened gates of open changes without a request that counts, and moving it from `request` to `policy` needs the owner's label.

### Outcome: The documentation says what one account gets
`README.md` and `docs/` describe `request`, what makes a request count, the findings and the limits. Where the owner and the agents share one GitHub account, the guard cannot tell who opened or edited a request: such a project gets the request's form, one change per request and a record that names it, not proof that the owner asked. The proof needs agents with an identity of their own (#31).

## ADDED Constraints

### Constraint: Without request, nothing changes
A project that sets `request` at no class gets the same results, output, exit codes, records and guard workflow as today.

### Constraint: Only the policy is limited
A person's `ivk approve` opens the gate of a change with or without a request, as today.
