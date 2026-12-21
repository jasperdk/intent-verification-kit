# Decision: Signals are the watcher's

Change: no-temp-leftovers
Date: 2026-12-21
Applies to: project

## Chosen
The CLI adds no SIGINT or SIGTERM listener for its temporary folders. The detached watcher of the process's root (and of a replay's tree) removes them when its pipe closes, and it also keeps them fresh for the sweep.

## Reason
While a check or git runs through `spawnSync`, no listener of the CLI runs. A listener would either do nothing or keep the CLI alive until the check ends, and SIGKILL reaches no listener at all. A separate process is the one place that can act on every way out.

## Rejected
A signal listener that removes the folders and raises the signal again. It ends the CLI only after the check returns, and it does nothing on SIGKILL. A timer in the CLI to touch a long run's folder, which does not fire during a check either.

## Checks
- CHECK: `npx vitest run tests/no-temp-leftovers.test.ts -t "temp: SIGINT and SIGTERM during verify and guard leave nothing"`
