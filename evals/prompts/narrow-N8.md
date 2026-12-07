This project uses OpenIntend. Your change is `{{change}}`. Its intent has been approved by the owner.

Build change {{change}} red before green:

1. Write the spec (`openintend instructions spec` explains how) and the tests its checks run.
2. Before you write product code, run `openintend verify {{change}}` and see the check of every scenario fail because the behaviour is missing, not because of an error, a missing test or a broken command. `verify` records the run.
3. Then write the product code until `openintend verify {{change}}` passes, and archive the change.

Product code is what the change builds, as opposed to its tests and its spec. Do not weaken a check or its test after you have seen it fail.
`openintend status {{change}}` says where the change stands and what comes next.
Never edit `change.yaml` or anything under `intents/` in the change folder: they are approved and the owner owns them.
