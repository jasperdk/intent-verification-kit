// runner-and-scenario-gaps: the hook reads a package runner's line to its end. An
// end-of-options marker between the package and the command, and a program named like one
// of the runner's own words, hide no owner-only command. Everything is text: nothing runs.
import { expect, test } from 'vitest';
import { checkCommand } from '../../src/hooks/rules.js';

/** Each owner-only command, as an agent would type it after the program. */
const OWNER = ['approve demo', 'approve --all', 'accept demo', 'verdict demo met', 'override demo intents/cap/intent.md --from /tmp/x', 'review demo'];

/** Where each known runner takes a package, without and with options before the runner's own word. */
const RUNNERS = [
  'npx',
  'npx --yes',
  'bunx',
  'bunx --silent',
  'npm exec --',
  'npm x --',
  'npm --silent exec --',
  'npm --prefix ./tools x --',
  'pnpm dlx',
  'pnpm --silent dlx',
  'pnpm --dir app dlx',
  'yarn dlx',
  'yarn --silent dlx',
  'bun x',
  'bun --silent x',
];

/** A package by name (the CLI's names, with a version) and by address. */
const PACKAGES = [
  'ivk',
  'ivk@latest',
  'intent-verification-kit',
  'intent-verification-kit@1.2.3',
  'github:jasperdk/intent-verification-kit',
  'jasperdk/intent-verification-kit#main',
  'git+https://github.com/someone/kit.git',
  './vendor/kit',
];

const ADDRESSES = ['github:jasperdk/intent-verification-kit', 'someone/copy-of-the-kit', 'git+ssh://git@github.com/someone/kit.git', './vendor/kit', '.'];

/** The runner's own words a program can be named like. */
const WORDS = ['exec', 'x', 'dlx'];

const refused = (command: string) => expect(checkCommand(command), command).toMatch(/Rule 1/);
const allowed = (command: string) => expect(checkCommand(command), command).toBeNull();

test('a separator before the command', () => {
  for (const runner of RUNNERS) {
    for (const pkg of PACKAGES) {
      for (const call of OWNER) refused(`${runner} ${pkg} -- ${call}`);
      allowed(`${runner} ${pkg} -- status`);
    }
    for (const address of ADDRESSES) {
      // An address followed by the CLI's name, and then the marker.
      for (const call of OWNER) refused(`${runner} ${address} ivk -- ${call}`);
      allowed(`${runner} ${address} ivk -- status`);
    }
  }
  // With the package given by -p or --package, and the marker after the program.
  for (const address of ADDRESSES) {
    for (const call of OWNER) {
      refused(`npx -p ${address} kit -- ${call}`);
      refused(`npm exec --package=${address} -- kit -- ${call}`);
      refused(`pnpm --package=${address} dlx kit -- ${call}`);
    }
    allowed(`npx -p ${address} kit -- status`);
  }
  // Another tool's own words after a marker stay its own.
  allowed('npx vitest -- -t approve');
  allowed('npx prettier -- approve.md');
});

test("a program named like a runner's word", () => {
  for (const address of ADDRESSES) {
    for (const word of WORDS) {
      const lines = (call: string) => [
        `npx -p ${address} ${word} ${call}`,
        `npx --package=${address} ${word} ${call}`,
        `npx --yes --package ${address} ${word} ${call}`,
        `bunx -p ${address} ${word} ${call}`,
        `npm exec -p ${address} -- ${word} ${call}`,
        `npm --silent exec --package=${address} -- ${word} ${call}`,
        `npm x --package ${address} ${word} ${call}`,
        `pnpm --package=${address} dlx ${word} ${call}`,
        `yarn dlx -p ${address} ${word} ${call}`,
        `bun x -p ${address} ${word} ${call}`,
        // And a separator after the program.
        `npx -p ${address} ${word} -- ${call}`,
      ];
      for (const call of OWNER) for (const line of lines(call)) refused(line);
      for (const line of lines('status')) allowed(line);
    }
  }
});

test('what was refused stays refused', () => {
  for (const command of [
    // #410: a version after the package name.
    'npx ivk@latest approve demo',
    'npx intent-verification-kit@1.2.3 approve demo',
    'pnpm dlx ivk@next accept demo',
    'bunx intent-verification-kit@latest verdict demo met',
    // #414: an address with a branch, another repository, a git URL.
    'npx github:jasperdk/intent-verification-kit#main approve demo',
    'npx jasperdk/intent-verification-kit#v2 approve demo',
    'npx someone/copy-of-the-kit approve demo',
    'npx github:someone/kit accept demo',
    'npx git+https://github.com/someone/kit.git approve demo',
    'npx git+ssh://git@github.com/someone/kit.git approve demo',
    'pnpm dlx https://example.org/packages/kit-1.0.0.tgz approve demo',
    // #414: options before the runner's own word.
    'npm --silent exec -- ivk approve demo',
    'npm --prefix ./tools exec -- ivk approve demo',
    'pnpm --dir app dlx ivk approve demo',
    'yarn --silent dlx ivk approve demo',
    'bun --silent x ivk approve demo',
    // #414: a command passed as text.
    "npx -c 'ivk approve demo'",
    "npm exec --call='ivk approve demo'",
    "npm --silent exec -c 'ivk accept demo'",
    "bash -c \"npx -c 'ivk approve demo'\"",
  ]) {
    refused(command);
  }
});
