# Spec delta: risk-policy

## ADDED Criteria

### Criterion: A new change takes the class of the default branch
Serves: The setting counts from the default branch
`ivk new` without `--risk` SHALL write the change's class from `default_risk` on the default branch, as the checkout's git has it, and from the checkout's own `default_risk` only where there is no default branch; it SHALL still write the class as `risk:` in `change.yaml`, a class given with `--risk` SHALL be written as typed, and the command's page SHALL say which `default_risk` is meant.

#### Scenario: A checkout with another default
- GIVEN a default branch with `default_risk: standard`, and a checkout whose own config raises it to `high`, or lowers it to `low`, edited or committed
- WHEN `new <id>` runs there without `--risk`, also in a project that is a folder of its repository
- THEN the change is created with the class of the default branch
- CHECK: `npx vitest run tests/new-default-risk.test.ts -t "new-default-risk: new writes the class of the default branch"`

#### Scenario: The owner still sees the class
- GIVEN a default branch with `default_risk: high` and a checkout that says `standard`
- WHEN `new <id>` runs without `--risk`
- THEN `change.yaml` declares `risk: "high"`, so the class is in the file the owner approves
- CHECK: `npx vitest run tests/new-default-risk.test.ts -t "new-default-risk: the class is still written into change.yaml"`

#### Scenario: A class given by hand
- GIVEN a default branch and a checkout that name different defaults
- WHEN `new <id> --risk <class>` runs for each class
- THEN the change is created with the class typed
- CHECK: `npx vitest run tests/new-default-risk.test.ts -t "new-default-risk: --risk is written as typed"`
- BASELINE: `--risk` already decides the class; the check keeps the default branch's value from replacing a class a person typed

#### Scenario: No default branch
- GIVEN a project outside git, and a repository without a remote, each with its own `default_risk`
- WHEN `new <id>` runs without `--risk`
- THEN the change is created with the checkout's `default_risk`
- CHECK: `npx vitest run tests/new-default-risk.test.ts -t "new-default-risk: without a default branch the checkout decides"`
- BASELINE: without a default branch the checkout's config is already what `new` reads; the check keeps that fallback

#### Scenario: A copy of the default branch that is behind
- GIVEN a remote whose default branch raised `default_risk` to `high` after the checkout last fetched, and a checkout that says `low`
- WHEN `new <id>` runs without `--risk` before a fetch, and again after one
- THEN the first change has the class the checkout's copy of the default branch names, and the second has `high`
- CHECK: `npx vitest run tests/new-default-risk.test.ts -t "new-default-risk: the default branch is read as the checkout has it"`

#### Scenario: A default branch that names no class
- GIVEN a default branch whose config leaves `default_risk` out, and one that holds no config, and a checkout that says `high`
- WHEN `new <id>` runs without `--risk`
- THEN the change is created at `standard`
- CHECK: `npx vitest run tests/new-default-risk.test.ts -t "new-default-risk: a default branch that names no class reads standard"`

#### Scenario: A class on the default branch that cannot be read
- GIVEN a default branch whose `default_risk` is no class, and a checkout that says `high`
- WHEN `new <id>` runs without `--risk`, and then with `--risk high`
- THEN the first exits 2, names `default_risk` on the default branch and `--risk`, and creates nothing; the second creates the change at `high`
- CHECK: `npx vitest run tests/new-default-risk.test.ts -t "new-default-risk: an unreadable class on the default branch refuses"`

#### Scenario: The page of the command
- GIVEN the documentation of `new` and of `config.yaml`
- WHEN a reader looks up where the default class comes from
- THEN the page of `new` names `default_risk` on the default branch as the checkout's git has it, and the checkout's where there is no default branch, and the table of config keys says the same of `ivk new`
- CHECK: `npx vitest run tests/new-default-risk.test.ts -t "new-default-risk: the page says which default_risk"`

## ADDED Assumptions

### Assumption: A default branch without the setting reads standard
The intent names the checkout's `default_risk` only where there is no default branch. Where the default branch exists and its config leaves `default_risk` out, or it holds no `config.yaml`, `new` writes `standard`, the value an omitted `default_risk` has everywhere and the one the gates read from the same source. Falling back on the checkout there would let a branch's own config set the class again, which the outcome rules out.

### Assumption: An unreadable class on the default branch stops new
Where the default branch's `default_risk` is no class (or its config is no YAML), `new` without `--risk` exits 2 and creates nothing, as it does for a broken project file, and names `--risk` as the way on. The intent is silent on this; taking the checkout's value instead would be a fallback the intent allows only where there is no default branch, and guessing `standard` would hide a broken setting from the owner.

### Assumption: The template's sections are read at the class written
The intent leaves the required sections of the template with the checkout's risk policy. They are read from that policy at the class `new` writes, which is now the default branch's where `--risk` is not given.
