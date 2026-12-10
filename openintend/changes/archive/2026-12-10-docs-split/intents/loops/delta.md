# Delta: loops

## MODIFIED Outcomes

### Outcome: Recipes that were run
The documentation page on loops, which the README links to, shows how to wire the
contract into harnesses, and every recipe printed there was run on the handover
example with the harness version it names. A recipe that was not run, or did not
work, is not printed. That page also states the limits of the contract plainly, and
the README's limits link to them.

## MODIFIED Constraints

### Constraint: No harness code in the product
Nothing under `src/` is specific to a harness. Wiring a harness is a recipe in the
documentation and configuration the owner adds.
