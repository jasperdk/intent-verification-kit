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

`from` is the capability's `currentRisk` as the owner saw it, `to` the risk the archive stores, and `reason`
the owner reads it with. All four keys are required. The approval hash takes the list only
when it is not empty, so every approval recorded before this change stays current.

## Three risks of a capability

One name each, used the same way in the code, the messages and the docs. Where the intent says
"stored risk" of a capability as it is, it means `currentRisk`:

- **`currentRisk(root, capability)`**, new: the risk in the canonical `capability.yaml`, or the
  project default when none is stored. It leaves out the change's risk. `risk-statement-moved` and
  the intent gate compare `from` with it; `risk-statement-raises` compares `to` with `from`.
- **`storedRisk`** (today's function, unchanged): `currentRisk` raised by the change's risk. It
  is what the change is held to: validation and the effective risk keep using it, so the change
  itself gets no easier.
- **`archivedRisk`**, new: what `archive` writes. The statement's `to` where there is one,
  otherwise `storedRisk`. `archive` and the guard's rule K (`src/guard/approved.ts`) both write
  it, so the guard compares the canonical `capability.yaml` with what the approved statements
  give, and the owner's label does not cover a difference.

Example: `evals` has `currentRisk` `standard`; a high-risk change holds `from: standard, to:
standard`. `storedRisk` is `high`, so the change is checked at `high`, the statement is not
moved, and `archivedRisk` is `standard`.

## Checks

- `validate`, on `change.yaml`, errors: `risk-statement-invalid` (not a list of the four keys, a
  class that is not one, an empty reason, a capability named twice) and `risk-statement-raises`
  (`to` above `from`, whatever the change's risk). These are wrong in the file itself.
- `validate` warnings: `risk-statement-moved` (`from` is not `currentRisk`) and
  `risk-statement-unknown` (no canonical intent). Another change's archive can cause either, and
  `validate` runs over every open change, so an error would block unrelated pull requests.
- The intent gate closes with `stored risk moved: <capability> is <currentRisk>, the approval saw <from>`.
  `archive` refuses a statement for a capability that has no canonical intent.
- A capability named in a statement is touched: its checks run and its `currentRisk` counts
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
