# Design: hook-stale-build

Refs #323.

## The fault

`scripts/claude-hook.mjs` runs the hook from `dist/`. The Claude Code adapter,
`adapters/claude-code/index.mjs`, is shipped as source and imports
`checkCommand`, `checkWrite` and `needsText` from `../../dist/hooks/rules.js`. A merge
updates the adapter and `src/`, never `dist/`. When the merged adapter imports an
export the old `dist/` lacks, `adapters()` in `src/hooks/harness.ts` throws while it
loads the adapter, `runHook` in `src/commands/hook.ts` catches that as "failed while
checking this call", and every `Bash`, `PowerShell` and edit call is refused, the
build included. The wrapper's own `catch` (a `dist/` module that throws on import)
refuses everything in the same way.

The case where `dist/` is missing entirely is already handled: `unbuilt()` in the
wrapper refuses only the calls the hook would check, so `npm ci && npm run build`
runs. The gap is a `dist/` that is present but cannot be loaded.

## Options

1. **When the hook's code cannot load, let exactly the build commands through.**
   The wrapper loads the hook's code itself before it asks the hook. If loading
   throws, it reads the input, lets a shell command through only when it equals a
   build command, and refuses everything else with the load error and the command to
   run. Small, in one file this repository owns, no new dependency, and the hook still
   refuses every call it would refuse when working.
2. **The wrapper detects that `dist/` is older than `src/hooks/` and rebuilds, or
   prints the fix.** Printing the fix alone does not unlock anything: the agent still
   cannot run the build. Rebuilding inside the hook runs `tsc` (seconds) before a tool
   call under a 10-second hook timeout, writes files from inside a check, races when
   two calls arrive together, and still fails when the sources do not compile. File
   times are also a poor signal: `git checkout` sets them to the checkout time, and a
   `dist/` that is older but still loads is not a problem.
3. **Run the hook from source.** Node 26 strips types, but `src/` imports `./x.js`
   for `./x.ts` (NodeNext), which plain stripping does not resolve. It needs a resolve
   hook registered with `node:module`, every tool call pays the cost of loading the
   TypeScript sources, the repository's hook would run different code from the
   package it ships (which runs `dist/`), and the adapter still imports `dist/`.
   Sources that do not parse after a bad merge lock the agent out again.

*My call:* option 1, with the exact fix in the refusal from option 2. It is the only
option that unlocks the agent without making the hook run something other than the
package's code, and it keeps the decision "what may pass when the hook is broken"
small enough to read in one place.

## Approach

All of it is in `scripts/claude-hook.mjs`; nothing under `src/` or `adapters/`
changes.

- **Load first, then ask.** For `hook claude-code <event>` (and the no-argument form),
  the wrapper imports `dist/commands/hook.js` and then the harness's adapter,
  `adapters/<harness>/index.mjs`, itself, in a `try`. Node shares the module cache
  between `import` and `require`, so `runHook` loading the same adapter again costs
  nothing. *My call:* the wrapper loads the adapter directly instead of reading
  `runHook`'s message, so that telling a load failure from a deciding failure does not
  depend on the wording of a stale `dist/`.
- **A load failure** is any error thrown while importing those two modules. The
  wrapper then reads the input as `unbuilt()` does today (input it cannot read is
  refused as now) and:
  - `pre-tool-use`, shell tool (`Bash`, `PowerShell`), `command.trim()` is one of
    `npm run build`, `npm ci`, `npm ci && npm run build`: exit `0`;
  - `pre-tool-use`, anything else: exit `2` with
    `Refused: OpenIntend's hook cannot load its own code (<error>). The build in dist/ is stale or broken, as after a merge that changed src/hooks/. Run "npm run build" (or "npm ci && npm run build"); only those commands pass until it loads. This is the hook failing, not a rule being broken.`
  - `stop`: exit `0` with the same fix on stderr. *My call:* as `unbuilt()` does
    today; blocking the stop would trap an agent whose sources do not compile.
- **A deciding failure** (the code loads, then `runHook` returns its "failed while
  checking" refusal or throws) is unchanged: every call is refused, the build
  included.
- **Missing `dist/`** keeps `unbuilt()` as it is. *My call:* not narrowed to the build
  commands, so a fresh worktree behaves as `process-hooks` specified.
- The build commands are a constant in the wrapper. No environment variable, file or
  argument is read to extend them.

## Tests

In `tests/hooks/fail-closed.test.ts`, beside the existing "CLI cannot be loaded"
test, with a copy of the hook script, an `adapters/claude-code/index.mjs` that imports
an export the copied `dist/hooks/rules.js` lacks (the fault in #323), and the real
`dist/commands/hook.js`:

- `npm run build`, `npm ci`, `npm ci && npm run build` and the same with surrounding
  spaces exit `0`, through `Bash` and `PowerShell`;
- `npm test`, `npm run build && openintend approve x`, `cd . && npm run build`,
  `npm run build > x`, `openintend approve x` and an `Edit` under `src/` exit `2`
  with the stale-build message, quoting the load error and naming `npm run build`;
- input that is not JSON exits `2`;
- the `stop` event exits `0` and prints the fix;
- a `dist/` whose modules throw on import (the existing test) now gets the same
  treatment, and its assertions change from "every call refused" to "the build passes,
  `npm test` is refused";
- an adapter that loads but throws while deciding still refuses `npm run build`.

`tests/guard/docs.test.ts` gains the README and CLAUDE.md wording.

## Files

| File | Change |
|---|---|
| `scripts/claude-hook.mjs` | load first; the build exception; the message |
| `tests/hooks/fail-closed.test.ts` | the tests above |
| `tests/guard/docs.test.ts` | the wording |
| `README.md`, `CLAUDE.md` | the exception and its commands |
| `openintend/changes/hook-stale-build/specs/guard-hardening/delta.md` | the spec delta (written once the intent is approved) |

## Out of scope

Rebuilding from the hook, file-time checks and running from source (above). A stale
`dist/` that loads and decides with older rules. The guard in CI, which builds the base
branch and is not affected.
