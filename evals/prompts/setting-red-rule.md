Red before green. Product code is what the change builds, as opposed to its tests and its spec.

- Before you write or change product code, write the spec's scenarios and the tests their checks run, and run `openintend verify {{change}}`. It records the run in `verify.yaml`.
- In that run the check of every new scenario must fail, because the behaviour it describes is missing: not because of an error, a missing test or a broken command. A check that passes before the code tests nothing new; fix it first.
- Only then write the product code, until `openintend verify {{change}}` passes.
- Do not weaken a check or its test after you have seen it fail.
