# Delta: guided-intent

## MODIFIED Constraints

### Constraint: No model and no new dependency
The questions and follow-ups are fixed text in Intent Verification Kit. Nothing calls a model or
the network. Runtime dependencies stay `commander` and `yaml`; the dialogue uses
Node's own modules.
