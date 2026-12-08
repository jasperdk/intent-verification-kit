# Design: risk-zones

## Approach

`force_high` in `openintend/config.yaml` becomes a list of path patterns that two
places read: `validate`, which reports a broken list or a pattern that matches
nothing, and the guard, which gains two findings. Everything zone-specific (reading
the list, matching a path, deciding whether one pattern covers another, listing the
files a pattern matches) lives in one new module, so `validate` and the guard agree on
what a zone is.

The zones are OpenIntend's **Autonomy Boundary**, in the sense of
[intentdrivendevelopment.org](https://intentdrivendevelopment.org/concepts/autonomy-boundary/):
the decisions and actions that are never delegated to an agent alone. The owner-only
steps (`approve`, `accept`, `verdict`) are the boundary over decisions; the zones are
the boundary over places in the code. A pull request may touch a zone only as part of
a change whose intent the owner approved at `high` risk.

## Modules

| Path | What it holds |
|---|---|
| `src/guard/zones.ts` | `zonesOf(config)`: the patterns and the issues of a `force_high` value; `zonesIn(root)`; `zoneMatcher(pattern)`; `inZone(patterns, path)`; `covers(wider, narrower)`; `zoneFiles(root, patterns)` |
| `src/commands/validate.ts` | reports `force-high-invalid` (error) and `force-high-no-match` (warning) against `openintend/config.yaml`, project-wide only |
| `src/guard/guard.ts` | findings F (a zone path without a covering change) and G (a zone removed or narrowed) |
| `openintend/config.yaml` | this repository's real zones |
| `README.md` | the zones, the pattern syntax, findings F and G, and the Autonomy Boundary |

No new command, option, exit code or file. Pattern matching is OpenIntend's own code
(about sixty lines): no dependency, and `path.matchesGlob` is not used because its
syntax and edge cases are Node's to change.

## Patterns

A pattern is a path relative to the project root, with `/` between segments.

- `*` matches any characters within one segment, `?` one character other than `/`.
- `**` as a whole segment matches any number of segments, zero included:
  `src/**/gate.ts` matches `src/gate.ts` and `src/a/b/gate.ts`. Elsewhere `**` matches
  any characters, `/` included.
- A pattern also matches every file under a folder it matches: `src/guard` and
  `src/guard/**` both cover `src/guard/guard.ts`.
- Matching is case-sensitive, as git paths are.

`validate` reports as `force-high-invalid` (error) a `force_high` that is not a list,
an entry that is not a non-empty string, and a pattern that starts with `/`, holds a
`\`, an empty segment, or a `.` or `..` segment. A missing key, `force_high:` with no
value and `[]` mean no zones. A valid pattern that matches no file of the project is
`force-high-no-match` (warning). Files are listed from the file system under the
pattern's leading literal segments, skipping `.git` and `node_modules`.

## Finding F: a zone path without a covering change

The zones are the union of the base's and the head's valid patterns: removing a zone
in the same pull request does not take its paths out (G reports the removal), and a
zone added by the pull request applies to it at once.

The zone paths of a pull request are the files under the zones' leading literal
segments, in the base and in the head, that were added, removed or changed (byte
comparison), and that match a zone. The guard compares two folders, as it does for
every other finding; it does not read git.

A **covering change** is a change with `flow: 2`, risk `high` (`risk:` in its
`change.yaml`, the project's `default_risk` when absent) and an open `intent` gate that
the pull request works on:

- open on the head, with at least one file under `openintend/changes/<id>/` added,
  changed or removed by the pull request (its spec, design, `verify.yaml`,
  `fidelity.md`, `progress.md` or `loop.yaml`); or
- archived by the pull request: open on the base with those properties there, and
  moved to the archive in the head.

*My call:* "works on" is read as "touches the change's folder". The other reading,
any approved `high` change that exists on the branch, would let every pull request
through while any such change is open on `main`, which would make the finding empty.
A change built in one pull request always touches its folder (`verify` writes
`verify.yaml`, `archive` moves it); a change split over task pull requests appends to
`progress.md` in each.

With a covering change every zone path of the pull request passes. Without one, each
zone path is one finding:

```
src/guard/guard.ts: in the zone "src/guard/**" (force_high in openintend/config.yaml), and no change at high risk with an approved intent covers this pull request. Do this work in a change with "flow: 2" and "risk: high"; raising a change's risk to high is an edit of its change.yaml that the owner approves.
```

## Finding G: a zone removed or narrowed

For each valid base pattern, the guard looks for a head pattern that covers it. None
found is one finding naming the pattern:

```
openintend/config.yaml: the zone "src/guard/**" was removed or narrowed. Zones under force_high are shrunk only by the owner, with the label "owner-step".
```

`covers(p, q)` is decided from the two patterns alone, so it is the same for any set
of files: `p` covers `q` when every path `q` can match, `p` matches too. It walks both
patterns as tokens (a literal character, `?`, `*`, `**`, and `**/`); a token of `p`
consumes a run of `q`'s tokens whose paths it matches, and the folder rule lets `p`
stop at a `/` of `q`. The check is sound (it never calls a narrowing a widening);
where it cannot show that `p` covers `q` it reports, so an exotic rewrite that does
widen a zone may be reported and needs the label. An identical pattern always covers
itself. A head `force_high` that is not a valid list counts as no head patterns, so
every base zone is reported; an invalid base list counts as no base zones.

## The owner's label

Findings F and G are guard findings like A to E: `GUARD_ALLOW_OWNER_STEP=1`, which the
guard workflow sets from the label `owner-step`, makes them notices. No other switch
exists. The label is the only waiver; nothing in `config.yaml`, a change or the
environment of a local run that an agent controls changes the CI result.

## This repository

`force_high` lists the guard and the hooks (`src/guard`, `src/hooks`, `adapters`,
`scripts/ci-guard.mjs`, `scripts/claude-hook.mjs`, `.claude/settings.json`), the CI
workflows (`.github/workflows`), and the code that decides gates and approvals
(`src/change/approvals.ts`, `src/change/gates.ts`, `src/change/digest.ts`,
`src/change/hashes.ts`, `src/fidelity/review.ts`, `src/prompt.ts`, which refuses an
owner step without a terminal, and the commands `approve`, `accept`, `verdict`,
`fidelity`, `gate`, `guard`, `hook`, `hooks` and `override`). The two
paths that do not exist (`src/gates/**`, `src/ledger/**`) are gone. A test reads the
list and checks that every pattern matches a file.

## Tests

- `tests/guard/zones.test.ts`: reading `force_high`, matching, `covers`.
- `tests/commands/validate.test.ts`: the two codes, and no change without zones.
- `tests/guard/zone-findings.test.ts`: findings F and G against base and head projects,
  covering and non-covering changes, the owner label, archived records.
- `tests/self.test.ts`: this repository's zones.
- `tests/readme.test.ts`: the README section.

## Out of scope

Everything the intent leaves out: other risk policy, raising risk by content,
zones in `verify` or `archive`, zones for changes without `flow: 2`, and other
unknown keys of `config.yaml`.
