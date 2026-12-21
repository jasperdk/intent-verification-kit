# Spec delta: process-hooks

<!--
Draft only, written so that the change validates while its intent waits for approval.
The builder rewrites it from the approved intent, after machine-hooks is archived.
-->

## ADDED Criteria

### Criterion: The machine's entry is protected in every folder
Serves: The machine's entry protects itself
The tool-call hook SHALL refuse an agent's edit, write or shell command whose result removes, alters or turns off ivk's entry in a harness's settings outside the project, or adds a hook beside it, in a project that lists the harness under `machine_hooks`, in one that does not, and in a folder that is no ivk project. It SHALL let through every other edit of those settings.

#### Scenario: Protected wherever the entry runs
- GIVEN a machine whose settings hold ivk's entry, and a project that lists the harness, one that does not, and a folder that is no ivk project
- WHEN an agent's edit and a shell command would remove, alter or turn off the entry in each
- THEN each is refused, and the message says the owner changes the entry outside the harness
- CHECK: `npx vitest run tests/hooks/machine-entry.test.ts -t "machine-entry: protected wherever the entry runs"`

### Criterion: The machine's ivk judges its entry first
Serves: The machine decides before any hand-over
A call that would change the machine's entry SHALL be refused by the `ivk` the entry runs before any hand-over to a project's own `ivk`.

#### Scenario: A project's other ivk
- GIVEN a project that lists `ivk` among its packages, with another version installed and with none
- WHEN an agent's edit would remove the machine's entry
- THEN it is refused
- CHECK: `npx vitest run tests/hooks/machine-entry.test.ts -t "machine-entry: a project's other ivk"`

### Criterion: The protection reads nothing in git
Serves: Nothing in git decides it
Whether the machine's entry is protected SHALL not depend on the project's commits, branches, remotes, or on its project and git folders being present.

#### Scenario: Any git state
- GIVEN a folder without git, a repository without a remote, an older commit checked out, and a project whose project and git folders were moved away
- WHEN an agent's edit would remove the machine's entry in each
- THEN each is refused
- CHECK: `npx vitest run tests/hooks/machine-entry.test.ts -t "machine-entry: any git state"`

### Criterion: Taking a harness off passes
Serves: Taking a harness off the list is no longer refused
The tool-call hook SHALL let through an agent's edit that takes a harness off `machine_hooks`, and SHALL keep refusing one that adds a harness.

#### Scenario: Off passes, on is refused
- GIVEN a project that lists a harness under `machine_hooks`
- WHEN an agent's edit takes it off, and another adds one
- THEN the first passes and the second is refused
- CHECK: `npx vitest run tests/hooks/machine-entry.test.ts -t "machine-entry: off passes, on is refused"`

### Criterion: The owner is told how to change the entry
Serves: The owner changes the entry outside the harness
The refusal and `hooks status` SHALL say that the owner changes the machine's entry outside the harness, and SHALL print the entry to install.

#### Scenario: Out of date entry
- GIVEN a machine whose entry is out of date
- WHEN `hooks status` runs, and an agent's edit would update the entry
- THEN the status says the owner updates it outside the harness and prints the entry, and the edit is refused with the same advice
- CHECK: `npx vitest run tests/hooks/machine-entry.test.ts -t "machine-entry: out of date entry"`

### Criterion: The pages say what is given up
Serves: The pages say what self-protection gives up
The hooks page, the pages of `hooks` and `hook`, and the README SHALL say what the intent's outcome lists, and SHALL no longer name the limit that the project's list could lift the protection.

#### Scenario: The pages
- GIVEN the documentation
- WHEN it is read
- THEN it states what is given up, recommends managed settings, and names no list-based limit
- CHECK: `npx vitest run tests/hooks/machine-entry.test.ts -t "machine-entry: the pages"`

### Criterion: Ordinary work is not refused
Serves: Ordinary work keeps passing
No git command, branch switch, remote change, or move or removal of a project folder SHALL be refused because of the machine's entry, and an edit of the machine's settings that keeps the entry as installed SHALL pass.

#### Scenario: Ordinary work
- GIVEN a machine whose settings hold ivk's entry
- WHEN an agent switches branches, changes a remote, moves a project folder, and adds a permission to the machine's settings
- THEN each passes
- CHECK: `npx vitest run tests/hooks/machine-entry.test.ts -t "machine-entry: ordinary work"`
