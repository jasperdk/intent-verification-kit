# Design: verdict-carries-merge

## Approach

`scripts/review-check.mjs` keeps deciding `review` from the latest counted verdict. What is
new is one question it asks only when that verdict names a commit R that is not the head:
does the head carry R? The answer comes from GitHub's API alone, with the same token, the
same rights and the same workflow. When the head carries R, the verdict counts at the head
in every rule of the check; when it does not, the check decides as before and adds why.

The script stays one file with no dependency. `.github/workflows/review.yml` does not change.
The owner applies the script's change (constraint "The owner patches the check"); the
agent writes the tests, the documentation and the patch.

## What the check reads

All reads are `GET` requests against the base repository (`GITHUB_REPOSITORY`), never a
fork:

| Read | What for |
|---|---|
| `/repos/{repo}` | the default branch's name |
| `/repos/{repo}/branches/{default}` | D, the default branch's head when the check runs |
| `/repos/{repo}/compare/{R}...{head}` | R is in the head's history (`ahead`) |
| `/repos/{repo}/git/commits/{sha}` | a commit's parents and tree |
| `/repos/{repo}/compare/{p}...{D}` | p is a commit of the default branch (`ahead` or `identical`) |
| `/repos/{repo}/compare/{P}...{Q}` | the merge base of a merge's two parents |
| `/repos/{repo}/git/trees/{tree}?recursive=1` | every path of a commit, with its mode and blob |
| `/repos/{repo}/contents/ivk/config.yaml?ref={D}` | the zones, from the default branch at D |

Each answer is read once per run (cached by commit or tree). No commit message, author,
date, branch name of the head, pull request text or label is read for the carry.

## The walk

1. The pull request's base branch must be the default branch, else: `base is not the default
   branch`.
2. `compare R...head` must say `ahead`, else: `<R> is not in the head's history`.
3. From the head, walk back towards R. Each commit C on the way must have exactly two
   parents. Parent order does not matter: the pull request side P is the parent that is R,
   or else the one parent that is no commit of the default branch; the main side Q is the
   other, and Q must be a commit of the default branch (reachable from D). Anything else —
   one parent, three, a merge of two default-branch commits that are not R, a merge of a
   commit not on the default branch (also a fork's own `main`) — gives `<C> is no merge of
   main`. The walk goes on at P until P is R.
4. The walk visits only the commits reachable from the head and not from R or the default
   branch. It visits at most 20; a 21st gives the doubt `more than 20 commits since <R>`.
   The default branch's commits a merge brings in are not counted: they are main's, and the
   per-file check below reads them as one tree.
5. For each merge, oldest first, with B the merge base of P and Q, the check reads the trees
   of B, P, Q and the merge M. For every path in any of the four (blobs and submodules; a
   folder is no path), content is the mode and the blob together. With A the paths where P
   differs from B and S the paths where Q differs from B:
   - a path in both A and S: `<M> changed <path> on both sides`;
   - a zone with a path of A and a path of S: `zone <pattern> touched on both sides in <M>`;
   - a path whose content in M is not P's (path in A) or Q's (elsewhere): `<M> has a change of
     its own in <path>`.
   An added or deleted path is a path missing from one tree; a rename is a deletion of one
   path and an addition of another, so it changes both; a mode-only change is a change.
6. Every merge passes: the head carries R.

The first reason found, in that order, is the one the description gives. The walk checks
every commit's parents (step 3) before reading any tree (step 5).

## Zones

The zones are the `force_high` list of `ivk/config.yaml` at D, read once. The script parses
only the form this repository writes: a `force_high:` key at the start of a line followed by
`- pattern` items (plain, single- or double-quoted, without escapes), comments and blank
lines. Any other form, a missing key, an empty or invalid pattern (the guard's own pattern
rules), a file that cannot be fetched or decoded: the doubt `zones unreadable`. The matcher
is the guard's (`src/guard/zones.ts`), copied, since the script imports nothing of the CLI;
a test holds the two equal on a table of patterns and paths, and the parser equal to
`zonesIn` on this repository's config.

The check's own files are zones (`scripts/review-check.mjs`, `.github/workflows/**`), so a
change of main to the check carries exactly when the pull request touches none of its zone.

## Doubt

Every failed or unexpected answer (an HTTP error, a missing field, a sha that is no full
hash, a `truncated` tree, a config without readable content) and the 20-commit bound end the
carry with `could not be decided: <what>`. The carry never throws: the check then decides as
if R were not carried, which fails, and sets no `error` status for it.

## The status

| Case | Description |
|---|---|
| Carried approval | `approved at <R>, carried to <head> over <n> merge(s) of <default>` |
| Carried request for changes | `no approval at <head>: latest verdict is changes requested at <R>, carried to <head>` |
| Objection after a carried approval | as today: `no approval at <head>: changes requested after the approval` |
| Not carried | today's failure, then `; not carried: <reason>` |

Hashes are short (8) in descriptions; a description longer than 140 characters is cut to 139
and `…`. On a carried verdict the log names R, every merge and each merge's main parent in
full.

A carried verdict counts at the head in every rule: an objection after it that names R, a
merge of the walk, the head or no commit blocks it. The owner-step rule, who counts as a
writer, how a first line reads, and the events are untouched.

## Files

- `scripts/review-check.mjs` (owner's patch): `carry()`, the zone reader and matcher, and
  `decide()` taking an optional `carry`; `decideOne()` asks for a carry only when the latest
  verdict names a commit other than the head.
- `tests/review-check/fake-github.ts`: a fake GitHub over a small commit graph, answering
  the reads above as GitHub does.
- `tests/review-check/carry.test.ts`: the carry's scenarios, through `run()`.
- `tests/review-check/readers/carry-before.mjs`: the script as it was before this change,
  for "Nothing else changes".
- `tests/review-check/workflow.test.ts`: the workflows and the documentation.
- `docs/ci.md`, `README.md`, `CLAUDE.md`: the rule.

## Out of scope

Reading trees only where they differ (a cheaper walk for very large repositories), and
deciding again when main moves without a pull request event: a merge of a commit that
reaches main later stays failing until the next event, which fails safe.
