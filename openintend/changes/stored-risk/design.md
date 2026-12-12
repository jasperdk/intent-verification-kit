# Design: stored-risk

Refs #415. A new key in `change.yaml`, so a short design.

## The format

```yaml
risk_statements:
  - capability: documentation
    from: high
    to: standard
    reason: "Text only; the tests check every page."
```

`from` is the stored risk the owner saw, `to` the risk the archive stores, and `reason`
the owner reads it with. All four keys are required. The approval hash takes the list only
when it is not empty, so every approval recorded before this change stays current.

## Two risks of a capability

- `storedRisk` (today's function) stays the risk a capability is held to now, raised by the
  change: validation and the effective risk keep using it, so the change itself gets no easier.
- `archivedRisk` is what `archive` writes: the statement's `to` where there is one, otherwise
  `storedRisk`. `archive` and the guard's rule K (`src/guard/approved.ts`) both write it, so the
  guard compares the canonical `capability.yaml` with what the approved statements give, and
  the owner's label does not cover a difference.

## Checks

- `validate`, on `change.yaml`, errors: `risk-statement-invalid` (not a list of the four keys, a
  class that is not one, an empty reason, a capability named twice) and `risk-statement-raises`
  (`to` above `from`). These are wrong in the file itself.
- `validate` warnings: `risk-statement-moved` (`from` is not the stored risk now) and
  `risk-statement-unknown` (no canonical intent). Another change's archive can cause either, and
  `validate` runs over every open change, so an error would block unrelated pull requests.
- The intent gate closes with `stored risk moved: <capability> is <now>, the approval saw <from>`.
  `archive` refuses a statement for a capability that has no canonical intent.
- A capability named in a statement is touched: its checks run and its stored risk counts
  towards the effective risk.

## What the owner sees

`approve` and `approve --all` print, after the summary:

```
Stored risk:
  documentation: high -> standard. Stated: Text only; the tests check every page.
  ci: standard -> high, raised by this change's risk
```

## Not done

`status` does not list the statements. A statement for a new capability is refused.
