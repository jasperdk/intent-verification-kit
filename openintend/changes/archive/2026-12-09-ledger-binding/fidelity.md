# Fidelity: ledger-binding

Verified: run 4 at 2026-12-09T10:52:39.391Z, 19 of 19 checks passed
Removed: none

| Capability | Kind | Item | Served by | Status | Changed | Class |
|---|---|---|---|---|---|---|
| ledger-binding | outcome | An archive line names the content it published | Archive lines carry the hashes of the canonical files | passed | yes |  |
| ledger-binding | outcome | Each new line is chained to the one before | Every appended line is chained | passed | yes |  |
| ledger-binding | outcome | One command checks the ledger | ledger --check reports every broken link and differing file | passed | yes |  |
| ledger-binding | outcome | CI runs the check | CI runs the check | passed | yes |  |
| ledger-binding | outcome | The owner sees corrections by risk class | ledger shows figures per risk class | passed | yes |  |
| ledger-binding | outcome | The README states what the check proves | The README documents the keys, the check and its limit | passed | yes |  |
| ledger-binding | criterion | Archive lines carry the hashes of the canonical files | A change is archived, The keys round-trip | passed | yes |  |
| ledger-binding | scenario | A change is archived | `npx vitest run tests/ledger-chain.test.ts -t "archive writes content hashes of the canonical files it published, and prev"` | passed | yes | new |
| ledger-binding | scenario | The keys round-trip | `npx vitest run tests/ledger-chain.test.ts -t "a line with prev and content round-trips byte for byte"` | passed | yes | new |
| ledger-binding | criterion | Every appended line is chained | Lines appended in turn, A verdict, A verdict published onto a moved default branch | passed | yes |  |
| ledger-binding | scenario | Lines appended in turn | `npx vitest run tests/ledger-chain.test.ts -t "lineHash is the SHA-256 of the line text\|appendLine chains a new line to the line before it"` | passed | yes | new |
| ledger-binding | scenario | A verdict | `npx vitest run tests/ledger-chain.test.ts -t "a verdict line carries prev"` | passed | yes | new |
| ledger-binding | scenario | A verdict published onto a moved default branch | `npx vitest run tests/commands/publish.test.ts -t "a verdict laid onto a moved ledger is chained"`, `npx vitest run tests/ledger-chain.test.ts -t "rechain sets prev of each added line against the base"` | passed | yes | new |
| ledger-binding | criterion | ledger --check reports every broken link and differing file | An intact ledger, An edited, removed or unchained line, A canonical file edited, removed or added, After a real archive, and through the binary | passed | yes |  |
| ledger-binding | scenario | An intact ledger | `npx vitest run tests/ledger-check.test.ts -t "an intact chain after earlier lines and matching canonical files\|an empty or missing ledger"` | passed | yes | new |
| ledger-binding | scenario | An edited, removed or unchained line | `npx vitest run tests/ledger-check.test.ts -t "an edited earlier line breaks the chain\|a removed line and a null prev\|a line without prev after the chain started"` | passed | yes | new |
| ledger-binding | scenario | A canonical file edited, removed or added | `npx vitest run tests/ledger-check.test.ts -t "a canonical file that differs\|a canonical intent recorded as null\|a capability key outside"` | passed | yes | new |
| ledger-binding | scenario | After a real archive, and through the binary | `npx vitest run tests/ledger-check.test.ts -t "after a real archive the check passes\|through the binary: ledger --check"` | passed | yes | new |
| ledger-binding | criterion | CI runs the check | The workflow file | passed | yes |  |
| ledger-binding | scenario | The workflow file | `npx vitest run tests/ledger-check.test.ts -t "CI runs ledger --check on every pull request and on main"` | passed | yes | new |
| ledger-binding | criterion | ledger shows figures per risk class | Two classes, one too small for a rate | passed | yes |  |
| ledger-binding | scenario | Two classes, one too small for a rate | `npx vitest run tests/ledger-check.test.ts -t "summarise: figures per risk class\|ledger prints a line per risk class and names nobody"`, `npx vitest run tests/commands/ledger.test.ts` | passed | yes | new |
| ledger-binding | criterion | The README documents the keys, the check and its limit | The README | passed | yes |  |
| ledger-binding | scenario | The README | `npx vitest run tests/ledger-check.test.ts -t "the README documents the new keys"` | passed | yes | new |
| ledger-binding | criterion | Earlier lines are read as before | A ledger from before the chain | passed | yes |  |
| ledger-binding | scenario | A ledger from before the chain | `npx vitest run tests/ledger-check.test.ts -t "a ledger written before the chain"`, `npx vitest run tests/ledger-chain.test.ts -t "an earlier line stays as it was"` | passed | yes | new |
| ledger-binding | criterion | Archive and verdict decide as before | A broken chain | passed | yes |  |
| ledger-binding | scenario | A broken chain | `npx vitest run tests/ledger-chain.test.ts -t "archive and verdict decide as before when the chain is broken\|a verdict line carries prev"`, `npx vitest run tests/archive/verified.test.ts tests/commands/verdict.test.ts` | passed | yes | new |
| ledger-binding | constraint | Earlier lines stay readable | Earlier lines are read as before | passed | yes |  |
| ledger-binding | constraint | Only the CLI writes the ledger | Archive and verdict decide as before | passed | yes |  |
| ledger-binding | constraint | Nobody is named | ledger shows figures per risk class | passed | yes |  |
| ledger-binding | constraint | No signing and no new dependency | `npx vitest run tests/ledger-check.test.ts -t "hashing uses node:crypto only"` | passed | yes | new |
| ledger-binding | constraint | Archive and verdict decide as before | Archive and verdict decide as before | passed | yes |  |
| ledger-binding | assumption | The hash covers the line's text without its line ending |  |  | yes |  |
| ledger-binding | assumption | Too few is fewer than five |  |  | yes |  |
| ledger-binding | assumption | The latest line with content for a capability is the reference |  |  | yes |  |
| ledger-binding | assumption | A line without prev after the chain started is a finding |  |  | yes |  |

## Baselines

None.

## Checks

| Check | Status | Exit | Duration | Tests |
|---|---|---|---|---|
| `npx vitest run tests/ledger-chain.test.ts -t "archive writes content hashes of the canonical files it published, and prev"` | passed | 0 | 894 ms | 1 |
| `npx vitest run tests/ledger-chain.test.ts -t "a line with prev and content round-trips byte for byte"` | passed | 0 | 850 ms | 1 |
| `npx vitest run tests/ledger-chain.test.ts -t "lineHash is the SHA-256 of the line text\|appendLine chains a new line to the line before it"` | passed | 0 | 817 ms | 2 |
| `npx vitest run tests/ledger-chain.test.ts -t "a verdict line carries prev"` | passed | 0 | 972 ms | 1 |
| `npx vitest run tests/commands/publish.test.ts -t "a verdict laid onto a moved ledger is chained"` | passed | 0 | 1846 ms | 1 |
| `npx vitest run tests/ledger-chain.test.ts -t "rechain sets prev of each added line against the base"` | passed | 0 | 798 ms | 1 |
| `npx vitest run tests/ledger-check.test.ts -t "an intact chain after earlier lines and matching canonical files\|an empty or missing ledger"` | passed | 0 | 811 ms | 2 |
| `npx vitest run tests/ledger-check.test.ts -t "an edited earlier line breaks the chain\|a removed line and a null prev\|a line without prev after the chain started"` | passed | 0 | 807 ms | 3 |
| `npx vitest run tests/ledger-check.test.ts -t "a canonical file that differs\|a canonical intent recorded as null\|a capability key outside"` | passed | 0 | 906 ms | 3 |
| `npx vitest run tests/ledger-check.test.ts -t "after a real archive the check passes\|through the binary: ledger --check"` | passed | 0 | 1140 ms | 2 |
| `npx vitest run tests/ledger-check.test.ts -t "CI runs ledger --check on every pull request and on main"` | passed | 0 | 804 ms | 1 |
| `npx vitest run tests/ledger-check.test.ts -t "summarise: figures per risk class\|ledger prints a line per risk class and names nobody"` | passed | 0 | 866 ms | 2 |
| `npx vitest run tests/commands/ledger.test.ts` | passed | 0 | 1223 ms | 15 |
| `npx vitest run tests/ledger-check.test.ts -t "the README documents the new keys"` | passed | 0 | 905 ms | 1 |
| `npx vitest run tests/ledger-check.test.ts -t "a ledger written before the chain"` | passed | 0 | 790 ms | 1 |
| `npx vitest run tests/ledger-chain.test.ts -t "an earlier line stays as it was"` | passed | 0 | 815 ms | 1 |
| `npx vitest run tests/ledger-chain.test.ts -t "archive and verdict decide as before when the chain is broken\|a verdict line carries prev"` | passed | 0 | 877 ms | 2 |
| `npx vitest run tests/archive/verified.test.ts tests/commands/verdict.test.ts` | passed | 0 | 1999 ms | 63 |
| `npx vitest run tests/ledger-check.test.ts -t "hashing uses node:crypto only"` | passed | 0 | 777 ms | 1 |

## Dropped checks

None.

## Failures

None.
