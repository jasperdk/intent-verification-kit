# Spec delta: risk-zones

## MODIFIED Criteria

### Criterion: The README documents the zones as the Autonomy Boundary
Serves: The README documents the zones
The documentation (`docs/workflow.md`, linked from `README.md`) SHALL describe `force_high`, its pattern syntax, the two guard findings
and how to resolve them, and SHALL present the zones as OpenIntend's Autonomy
Boundary (with a link to
https://intentdrivendevelopment.org/concepts/autonomy-boundary/) alongside the
owner-only steps `approve`, `accept` and `verdict`, suggest security and compliance
paths as example zones, advise keeping the list short, and SHALL no longer list
`force_high` as not built.

#### Scenario: The section
- GIVEN `docs/workflow.md` and `docs/not-built-yet.md`
- WHEN they are read
- THEN the workflow page has the zones section with the Autonomy Boundary link, the syntax, both findings, the two validate codes and the advice, and the not-built list no longer names `force_high`
- CHECK: `npx vitest run tests/readme.test.ts -t "zones"`
