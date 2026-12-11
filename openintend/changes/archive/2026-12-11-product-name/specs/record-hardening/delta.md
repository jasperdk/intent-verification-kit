# Spec delta: record-hardening

## MODIFIED Constraint Checks

### Constraint: Valid records stay valid
- CHECK: `npx vitest run tests/verify/record.test.ts -t "strict reading accepts every verify.yaml OpenIntend wrote"`
- CHECK: `npx vitest run tests/loop`
- CHECK: `npx vitest run tests/archive/reuse.test.ts -t "a run recorded without a checked state is read as before and never reused"`
- CHECK: `npx vitest run tests/verify/evidence.test.ts -t "a run recorded before check results existed"`

## MODIFIED Assumptions

### Assumption: What strict reading leaves alone
Strict reading checks every field the format defines and does not refuse keys it
does not know, as `loop.yaml` is read today: refusing them would stop a project whose
newer Intent Verification Kit added a field, and the intent's harm to avoid is refusing a record
that was written correctly.
