# Spec delta: review-check

## ADDED Criteria

### Criterion: A carried verdict counts at the head
Serves: The check passes only on an approval at the head, The check follows the pull request, A verdict carries over a clean merge of main
The check SHALL count a verdict at commit R as a verdict at the head when the head carries R. It carries R only when: the base branch is the default branch; R is in the head's history; and every commit reachable from the head and not from R or the default branch has exactly two parents, one R or the merge before it and the other a commit of the default branch, in either order. A commit of the default branch SHALL be one reachable from the base repository's default-branch head when the check runs, never a fork's own branch. For each such merge, no file may be changed both on the pull request's side and on main's side since the merge base of its parents, and every file SHALL have the pull request side's content where that side changed it and the default-branch parent's content elsewhere. A file SHALL be every path in either parent, the merge base or the merge, so an added and a deleted path count. A rename SHALL count as a change of both paths. Content SHALL include the mode, so a change of the mode alone is a change. When more than 20 commits are reachable from the head and not from R or the default branch, the head SHALL NOT carry R; the default branch's commits a merge brings in SHALL NOT count towards the 20. In every other case the verdict SHALL count only at the commit it names.

#### Scenario: One clean merge of main
- GIVEN an approval at R, then a head that is a merge of R and a commit of main, where main changed only files the pull request did not
- WHEN the check decides
- THEN it passes
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "an approval carries over a clean merge of main"`

#### Scenario: Two merges of main in a row
- GIVEN an approval at R, then two clean merges of main, one after the other
- WHEN the check decides
- THEN it passes, naming both merges in the log
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "an approval carries over two merges of main"`

#### Scenario: A file both sides changed
- GIVEN an approval at R, then a merge of main where main and the pull request changed the same file in different lines, so git merges it without a conflict
- WHEN the check decides
- THEN it fails, naming the merge and the file
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "a file both sides changed carries nothing"`

#### Scenario: A commit besides the merge
- GIVEN an approval at R, then a commit of the pull request's own and a merge of main, in either order
- WHEN the check decides
- THEN it fails, naming the commit that is no merge of main
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "any other commit since the verdict carries nothing"`

#### Scenario: A rebase
- GIVEN an approval at R, then a head rebased on main, so R is not in its history
- WHEN the check decides
- THEN it fails, saying the commit is not in the head's history
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "a rebase carries nothing"`

#### Scenario: Another base branch
- GIVEN an approval at R on a pull request whose base is not the default branch, then a clean merge of that base
- WHEN the check decides
- THEN it fails, saying the base is not the default branch
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "a base other than the default branch carries nothing"`

#### Scenario: Every path counts
- GIVEN an approval at R, then clean merges of main where the pull request added a file, main deleted one, main renamed one and the pull request changed only a file's mode; and merges whose only difference from the clean merge is, in turn, an added file, a deleted file, a renamed file and a file whose mode alone changed; and merges where the pull request renamed a file main changed, and where main changed only the mode of a file the pull request changed
- WHEN the check decides each
- THEN the clean merges pass, and each other fails, naming the merge and a file
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "every path counts: added, deleted, renamed and mode-only files"`

#### Scenario: The parent order of a merge
- GIVEN an approval at R, then the same clean merge of main twice, once with R as its first parent and once with main's commit first, and the same merge with a change of its own in both orders
- WHEN the check decides each
- THEN the clean merges both pass and the others both fail with the same reason
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "the parent order of a merge does not matter"`

### Criterion: A zone both sides touch carries nothing
Serves: A zone both sides touch carries nothing
For each merge of main, the check SHALL read the `force_high` patterns from `ivk/config.yaml` at the default branch's head when the check runs, never from the pull request, and SHALL carry nothing when a file the pull request changed since the merge base and a file main's side changed match the same pattern. Main's changes to a zone the pull request does not touch SHALL still carry, including a change to the check itself when the pull request touches none of its zone. A zone list that cannot be read or parsed SHALL carry nothing. The failure SHALL name the zone.

#### Scenario: Both sides in one zone, different files
- GIVEN an approval at R, a zone `src/guard/**` on the default branch, a pull request that changed `src/guard/a.ts`, then a clean merge of main that changed `src/guard/b.ts`
- WHEN the check decides
- THEN it fails, naming the zone
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "a zone both sides touch carries nothing"`

#### Scenario: Main alone touches a zone or the check
- GIVEN an approval at R on a pull request that touches no zone, then a clean merge of main that changed a zoned file and the check's script
- WHEN the check decides
- THEN it passes
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "a zone only main touches still carries"`

#### Scenario: The check's own zone
- GIVEN an approval at R on a pull request that changed a workflow, then a clean merge of main that changed the review workflow
- WHEN the check decides
- THEN it fails, naming the zone of the workflows
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "a change of main to the check carries only when the pull request touches none of its zone"`

#### Scenario: The zones come from the default branch
- GIVEN the same as the first scenario, where the pull request's own `ivk/config.yaml` removes the zone
- WHEN the check decides
- THEN it fails, naming the zone the default branch holds
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "the zones are read from the default branch"`

#### Scenario: Zones that cannot be read
- GIVEN an approval at R and a clean merge of main, where the default branch's `ivk/config.yaml` cannot be read, and then cannot be parsed
- WHEN the check decides each
- THEN each fails, saying the carry could not be decided
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "zones that cannot be read carry nothing"`

### Criterion: A request for changes is carried
Serves: A request for changes carries too
A verdict of "changes requested" at R, and a later first line asking for changes at R, SHALL count at a head that carries R, exactly as an approval does.

#### Scenario: Changes requested, then a merge of main
- GIVEN a latest verdict of changes requested at R, then a clean merge of main
- WHEN the check decides
- THEN it fails, and the description says the request was carried from R to the head
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "a request for changes carries over a merge of main"`

#### Scenario: An objection after the approval
- GIVEN an approval at R, then a first line asking for changes at R, then a clean merge of main
- WHEN the check decides
- THEN it fails: changes requested after the approval
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "an objection at a carried commit still blocks"`

### Criterion: Only content decides the carry
Serves: Nothing written makes a change look like a merge
The carry SHALL read only commits, their parents and their files from GitHub, and the default branch's history. No commit message, author, committer, date, branch name, pull request title, body or label, and no review or comment text other than the verdict and the commit it names, SHALL change it.

#### Scenario: A merge that keeps a change of its own
- GIVEN an approval at R, then a commit with the message "Merge branch 'main'" and a main parent whose content differs from git's merge in one file
- WHEN the check decides
- THEN it fails, naming the merge and the file
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "a merge with a change of its own carries nothing"`

#### Scenario: Merges that are not of main
- GIVEN an approval at R, then, in turn, a merge of a commit that is not on the default branch, a merge of a fork's own main that the base repository's default branch does not hold, and a merge with three parents
- WHEN the check decides each
- THEN each fails, naming the commit that is no merge of main
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "a merge of another branch or of three parents carries nothing"`

#### Scenario: Words change nothing
- GIVEN the same commits twice, with different commit messages, authors, dates, branch names, pull request text and labels other than owner-step
- WHEN the check decides each
- THEN both results are the same
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "messages, names and pull request text do not change the carry"`

### Criterion: CI does not read the carry
Serves: CI still judges the merged code
No workflow other than the review workflow and the review event workflow that starts it SHALL name the review check's script or the status `review`, and no step of CI SHALL depend on it.

#### Scenario: The workflows
- GIVEN this repository's workflows
- WHEN they are read
- THEN only the review workflow runs the check's script, and no other workflow names its status or skips a step on it
- BASELINE: no workflow read the check before this change, and this change adds none; the check guards that it stays so
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "no other workflow reads the review check"`

### Criterion: The description names what was carried
Serves: The check says what it carried
On a carried approval the description SHALL name the reviewed commit, the head and the number of merges of main. The log SHALL name the full hashes of the reviewed commit, each merge and each merge's default-branch parent. When the latest verdict's commit is not carried, the description SHALL keep today's text and add the first reason from the fixed list. When a carried verdict asks for changes, it SHALL say so. No description SHALL exceed GitHub's 140 characters.

#### Scenario: A carried approval
- GIVEN an approval at R carried over two merges of main
- WHEN the check decides
- THEN the description is "approved at <R>, carried to <head> over 2 merges of main", and the log names every full hash
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "a carried approval names its commit, the head and the merges"`

#### Scenario: A carry that fails
- GIVEN an approval at R and a head whose path from R holds a commit that is no merge of main
- WHEN the check decides
- THEN the description is today's failure followed by "not carried:" and the reason naming that commit, within 140 characters
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "a failed carry names its first reason"`

### Criterion: The documentation gives the rule
Serves: The documentation says when a verdict carries
`docs/ci.md`, the README and `CLAUDE.md` SHALL say that a verdict carries over a merge of main and nothing else, that a rebase never carries, that a merge pushed with a fix needs a new verdict, and that CI, not a reviewer, judges the merged code.

#### Scenario: The pages
- GIVEN the CI documentation, the README and the agents' rules
- WHEN they are read
- THEN each names the carry, the rebase, the merge with a fix and CI's part
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the documentation says when a verdict carries"`

## ADDED Constraint Checks

### Constraint: Doubt carries nothing
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "a carry that cannot be decided is no carry: a failed call, a truncated list, an unreadable file, more than 20 commits"`

### Constraint: The carry is bounded and quick
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "the carry walks at most 20 commits and reads only the API"`
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the review check runs only base branch code with one write right"`

### Constraint: Nothing else changes
- CHECK: `npx vitest run tests/review-check/carry.test.ts -t "without a merge of main since the latest verdict every decision is as before"`
- BASELINE: the check already decides these pull requests; the check keeps the carry from changing any of them

### Constraint: The owner patches the check
- CHECK: `npx vitest run tests/review-check/workflow.test.ts -t "the review check's files are a zone"`
- BASELINE: the script is already a zone; the check keeps it one, so a change to it stays at high risk
