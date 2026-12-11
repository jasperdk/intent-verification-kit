# Spec delta: replay

## MODIFIED Criteria

### Criterion: The project names its test side and what to run first
Serves: The project says which files are the test side
`verify.test_paths` in `config.yaml` SHALL be the list of globs, relative to the project root, of the files a replay takes from the present checkout; every other file SHALL come from the red commit. Without it, or outside a git repository, `verify --replay` SHALL exit `2` and say what to add. `verify.replay_setup` SHALL run once in each temporary checkout before its checks, with the path of the starting checkout in `IVK_CHECKOUT` and, under its old name, in `OPENINTEND_CHECKOUT`; when it fails, the items of that checkout SHALL be `cannot replay`.

#### Scenario: No test side named
- GIVEN a project without `verify.test_paths`, or with an empty list, and one that is not a git repository
- WHEN the agent replays a change
- THEN each exits 2; the first two say to add `verify.test_paths` to `openintend/config.yaml`, the last that a git repository is needed
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "replay without a test side or git exits 2"`

#### Scenario: A value that cannot be used
- GIVEN `test_paths` that is not a list, or holds an absolute path, `replay_setup` that is not text, or `replay_required` that is not true or false
- WHEN validate runs
- THEN each is an error that names the key
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "replay settings that cannot be used are errors"`

#### Scenario: The setup command
- GIVEN a check that needs a file git ignores, and a setup command that links it from the starting checkout
- WHEN the agent replays the change
- THEN the replay exits 0; with a setup command that fails it exits 1 and says so with the end of its output
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "the setup command runs in the temporary checkout"`

#### Scenario: A project in a folder of its repository
- GIVEN a project that is a folder inside a larger repository, whose code reads a file beside that folder
- WHEN the agent replays its change
- THEN it exits 0
- CHECK: `npx vitest run tests/verify/replay.test.ts -t "a project below the root of its repository is replayed"`
