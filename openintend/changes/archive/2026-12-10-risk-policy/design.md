# Design: risk-policy

## Approach

**One reader for the policy.** A new `src/risk-policy.ts` reads `risk:` from
`config.yaml` and returns a `RiskPolicy`: for each of the three classes, the required
section names and the acceptance rule, filled from today's defaults where the map is
silent. `DEFAULT_POLICY` is today's rules, taken from `REQUIRED` and the `high` check
in `src/change/gates.ts`, so a project without `risk:` reads the same values as today.
`policyIssues(value)` returns the problems `validate` reports (`risk-policy-invalid`,
an error with the line). Like `zonesOf`, the reader never throws for a bad value: it
reports it and uses the default for that field.

**Sections.** `INTENT_SCHEMA` stays the six built-in sections. `intentSchema(policy)`
appends each project section, as a section with no items, so `parseSections` reads it
and it no longer lands in `otherHeadings`. `REQUIRED` becomes
`policy[risk].sections`; `requiredElements(risk)` takes the policy as well, so
`show`, the `approve` summary (`src/summary.ts`), `src/guide.ts` and the coverage code
that already call it list the project section with the others. `new` writes the
required project sections of the change's class as empty headings after
`Ethical Considerations`. Names match case-insensitively, so `security` in the map
and `## Security` in the intent are the same section; a name equal to a built-in
section is that section. A listed section, `Outcomes` included, is checked by
`missing-element` and `empty-element` only. The outcome rule stays outside the policy,
unchanged: `no-outcome-or-constraint` at `low`, `no-outcome` at `standard` and `high`,
whatever the lists say, so the guard has nothing to compare for it. The default lists
are today's `REQUIRED` exactly (`standard` does not list `Outcomes`; `high` lists all
six), so the default policy reports the same issues as today: at `high` a missing or
empty `## Outcomes` gets `missing-element` or `empty-element` and `no-outcome`, at
`standard` it gets `no-outcome` only.

**Approved and canonical intents.** `validateIntentFile` gets the gate state: for an
intent whose `intent` gate is open, and for a canonical intent, a section that the
policy requires but the intent lacks is reported as `missing-element` at warning level
instead of error. Built-in requirements that hold today keep their level, because
today's policy is the default and an approved intent already meets it.

**Acceptance.** `reviewNeeded(change, risk)` and `reviewGate` in `src/change/gates.ts`
ask `acceptanceRule(policy, risk)` instead of testing `risk !== 'high'`:
`never` gives the open gate with `not asked at this risk`, `always` asks while there is
no accepting decision bound to the current files, and `when-unchecked` is today's code.
`status.ts`, `archive/verified.ts`, `approve.ts` and the `accept` refusal in
`reviewBlocker` read the same function, so every `risk === 'high'` that means "an
acceptance may be asked" goes through one place. `risk === 'high'` checks that mean
something else (the typed ID in `approve`, the zones' covering change) stay.

**Guard.** A new finding in `src/guard/guard.ts`, beside the zone findings F and G:
H. the policy of the head is weaker than the policy of the base. Both are read with the
same reader from the base and head `config.yaml`; the finding names each class and
field that weakened (`high: no longer requires "Security"`,
`standard: acceptance always -> never`). It is reported through `byOwner`, as G is, so
the label `owner-step` turns it into a notice and nothing else waives it.

**validate and strict-config.** `risk` is checked by a project-wide `validate` with
the config's other keys. If `strict-config` is on `main` first, `risk` joins
`CONFIG_KEYS` as a read key whose check is `policyIssues`; if this change is first,
`strict-config` adds it when it is built.

## Coordination with open changes

| Change | Overlap | How it is handled |
|---|---|---|
| `strict-config` (#251) | The table of known `config.yaml` keys | Second one built adds `risk` (above) |
| `results-formats` | Adds a runner key to `config.yaml` | No shared code; the README config table gets both |
| `red-before-green` | When an acceptance is opened or required; `src/templates.ts` | Its rules feed rows; this change only decides whether rows ask. Rebase on whichever lands first |
| `docs-split` | Moves the `config.yaml` docs out of `README.md` | The `risk:` docs go wherever the config docs live when this is built |
| `fix-hints` | `validate` messages | The new code follows whatever hint format is on `main` |

## Risks

`src/change/gates.ts`, `src/guard/**` and `src/commands/approve.ts` are in
`force_high`; this change is `high` for that reason too. The default policy must equal
today's behaviour exactly: the existing gate, accept, status and archive tests run
unchanged against a project without `risk:`, and that is the main regression check.
