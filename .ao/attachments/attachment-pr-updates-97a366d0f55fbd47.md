CI is failing on PR #714 "feat(ci): skip the suite for a pull request that changes no code (ci-skips-unchanged-code, task 1)" (orchestrator/openintend-336/ci-skips-unchanged-code → main).

Failed: verify (failed)
Failure URL: https://github.com/jasperdk/intent-verification-kit/actions/runs/50887398385/job/157074516647

Log tail (last 20 lines):
```
2026-12-21T20:13:48.4457318Z [command]/usr/bin/git config --local --name-only --get-regexp ^includeIf\.gitdir:
2026-12-21T20:13:48.4484362Z includeif.gitdir:/home/runner/work/intent-verification-kit/intent-verification-kit/.git.path
2026-12-21T20:13:48.4485727Z includeif.gitdir:/home/runner/work/intent-verification-kit/intent-verification-kit/.git/worktrees/*.path
2026-12-21T20:13:48.4486761Z includeif.gitdir:/github/workspace/.git.path
2026-12-21T20:13:48.4487576Z includeif.gitdir:/github/workspace/.git/worktrees/*.path
2026-12-21T20:13:48.4492551Z [command]/usr/bin/git config --local --get-all includeif.gitdir:/home/runner/work/intent-verification-kit/intent-verification-kit/.git.path
2026-12-21T20:13:48.4515814Z /home/runner/work/_temp/git-credentials-a30b77d2-ca9b-4d1d-9d0a-8089c2971c06.config
2026-12-21T20:13:48.4524680Z [command]/usr/bin/git config --local --unset includeif.gitdir:/home/runner/work/intent-verification-kit/intent-verification-kit/.git.path \/home\/runner\/work\/_temp\/git\-credentials\-a30b77d2\-ca9b\-4d1d\-9d0a\-8089c2971c06\.config
2026-12-21T20:13:48.4571839Z [command]/usr/bin/git config --local --get-all includeif.gitdir:/home/runner/work/intent-verification-kit/intent-verification-kit/.git/worktrees/*.path
2026-12-21T20:13:48.4596989Z /home/runner/work/_temp/git-credentials-a30b77d2-ca9b-4d1d-9d0a-8089c2971c06.config
2026-12-21T20:13:48.4605353Z [command]/usr/bin/git config --local --unset includeif.gitdir:/home/runner/work/intent-verification-kit/intent-verification-kit/.git/worktrees/*.path \/home\/runner\/work\/_temp\/git\-credentials\-a30b77d2\-ca9b\-4d1d\-9d0a\-8089c2971c06\.config
2026-12-21T20:13:48.4635219Z [command]/usr/bin/git config --local --get-all includeif.gitdir:/github/workspace/.git.path
2026-12-21T20:13:48.4658652Z /github/runner_temp/git-credentials-a30b77d2-ca9b-4d1d-9d0a-8089c2971c06.config
2026-12-21T20:13:48.4676931Z [command]/usr/bin/git config --local --unset includeif.gitdir:/github/workspace/.git.path \/github\/runner_temp\/git\-credentials\-a30b77d2\-ca9b\-4d1d\-9d0a\-8089c2971c06\.config
2026-12-21T20:13:48.4704498Z [command]/usr/bin/git config --local --get-all includeif.gitdir:/github/workspace/.git/worktrees/*.path
2026-12-21T20:13:48.4728135Z /github/runner_temp/git-credentials-a30b77d2-ca9b-4d1d-9d0a-8089c2971c06.config
2026-12-21T20:13:48.4733740Z [command]/usr/bin/git config --local --unset includeif.gitdir:/github/workspace/.git/worktrees/*.path \/github\/runner_temp\/git\-credentials\-a30b77d2\-ca9b\-4d1d\-9d0a\-8089c2971c06\.config
2026-12-21T20:13:48.4768817Z [command]/usr/bin/git submodule foreach --recursive git config --local --show-origin --name-only --get-regexp remote.origin.url
2026-12-21T20:13:48.5025366Z Removing credentials config '/home/runner/work/_temp/git-credentials-a30b77d2-ca9b-4d1d-9d0a-8089c2971c06.config'
2026-12-21T20:13:48.5188384Z Cleaning up orphan processes
```

Failed: review (failed)
Failure URL: https://github.com/jasperdk/intent-verification-kit/pull/714#issuecomment-7925274313

Log tail (last 20 lines):
```
2026-12-21T20:13:48.4457318Z [command]/usr/bin/git config --local --name-only --get-regexp ^includeIf\.gitdir:
2026-12-21T20:13:48.4484362Z includeif.gitdir:/home/runner/work/intent-verification-kit/intent-verification-kit/.git.path
2026-12-21T20:13:48.4485727Z includeif.gitdir:/home/runner/work/intent-verification-kit/intent-verification-kit/.git/worktrees/*.path
2026-12-21T20:13:48.4486761Z includeif.gitdir:/github/workspace/.git.path
2026-12-21T20:13:48.4487576Z includeif.gitdir:/github/workspace/.git/worktrees/*.path
2026-12-21T20:13:48.4492551Z [command]/usr/bin/git config --local --get-all includeif.gitdir:/home/runner/work/intent-verification-kit/intent-verification-kit/.git.path
2026-12-21T20:13:48.4515814Z /home/runner/work/_temp/git-credentials-a30b77d2-ca9b-4d1d-9d0a-8089c2971c06.config
2026-12-21T20:13:48.4524680Z [command]/usr/bin/git config --local --unset includeif.gitdir:/home/runner/work/intent-verification-kit/intent-verification-kit/.git.path \/home\/runner\/work\/_temp\/git\-credentials\-a30b77d2\-ca9b\-4d1d\-9d0a\-8089c2971c06\.config
2026-12-21T20:13:48.4571839Z [command]/usr/bin/git config --local --get-all includeif.gitdir:/home/runner/work/intent-verification-kit/intent-verification-kit/.git/worktrees/*.path
2026-12-21T20:13:48.4596989Z /home/runner/work/_temp/git-credentials-a30b77d2-ca9b-4d1d-9d0a-8089c2971c06.config
2026-12-21T20:13:48.4605353Z [command]/usr/bin/git config --local --unset includeif.gitdir:/home/runner/work/intent-verification-kit/intent-verification-kit/.git/worktrees/*.path \/home\/runner\/work\/_temp\/git\-credentials\-a30b77d2\-ca9b\-4d1d\-9d0a\-8089c2971c06\.config
2026-12-21T20:13:48.4635219Z [command]/usr/bin/git config --local --get-all includeif.gitdir:/github/workspace/.git.path
2026-12-21T20:13:48.4658652Z /github/runner_temp/git-credentials-a30b77d2-ca9b-4d1d-9d0a-8089c2971c06.config
2026-12-21T20:13:48.4676931Z [command]/usr/bin/git config --local --unset includeif.gitdir:/github/workspace/.git.path \/github\/runner_temp\/git\-credentials\-a30b77d2\-ca9b\-4d1d\-9d0a\-8089c2971c06\.config
2026-12-21T20:13:48.4704498Z [command]/usr/bin/git config --local --get-all includeif.gitdir:/github/workspace/.git/worktrees/*.path
2026-12-21T20:13:48.4728135Z /github/runner_temp/git-credentials-a30b77d2-ca9b-4d1d-9d0a-8089c2971c06.config
2026-12-21T20:13:48.4733740Z [command]/usr/bin/git config --local --unset includeif.gitdir:/github/workspace/.git/worktrees/*.path \/github\/runner_temp\/git\-credentials\-a30b77d2\-ca9b\-4d1d\-9d0a\-8089c2971c06\.config
2026-12-21T20:13:48.4768817Z [command]/usr/bin/git submodule foreach --recursive git config --local --show-origin --name-only --get-regexp remote.origin.url
2026-12-21T20:13:48.5025366Z Removing credentials config '/home/runner/work/_temp/git-credentials-a30b77d2-ca9b-4d1d-9d0a-8089c2971c06.config'
2026-12-21T20:13:48.5188384Z Cleaning up orphan processes
```

Use the included log tail and failure URL first; fetch full CI logs only if you need additional context. Fix the issues and push again.
PR: https://github.com/jasperdk/intent-verification-kit/pull/714