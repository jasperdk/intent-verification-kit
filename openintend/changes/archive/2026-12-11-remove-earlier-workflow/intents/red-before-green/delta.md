# Delta: red-before-green

## MODIFIED Constraints

### Constraint: Unbound changes behave as before
`flow: 2` changes opened before this rule exists validate, verify, gate and archive with the same exit codes as before. On an unbound change `verify --red` may be run and is recorded and shown, but nothing requires it.
