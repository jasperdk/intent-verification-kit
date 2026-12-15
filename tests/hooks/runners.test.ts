// guard-gaps: the hook reads a package runner's command line as the runner does. A package
// address where the runner takes a package, options before and after the runner's own word,
// and the text of `-c` or `--call` hide no owner-only command. Everything is text: nothing runs.
import { expect, test } from 'vitest';
import { checkCommand } from '../../src/hooks/rules.js';

/** Each owner-only command, as an agent would type it after the program. */
const OWNER = ['approve demo', 'approve --all', 'accept demo', 'verdict demo met', 'override demo intents/cap/intent.md --from /tmp/x', 'review demo'];

/** Where each runner takes a package. */
const TAKES_A_PACKAGE = ['npx', 'npx --yes', 'bunx', 'npm exec --', 'npm x --', 'pnpm dlx', 'yarn dlx', 'bun x'];

/** A package given by an address: of this project, of a copy under another name, git, web, a path, and a name followed by an address. */
const ADDRESSES = [
  'github:jasperdk/intent-verification-kit',
  'jasperdk/intent-verification-kit',
  'jasperdk/intent-verification-kit#main',
  'someone/copy-of-the-kit',
  'github:someone/kit#v2',
  'git+https://github.com/someone/kit.git',
  'git+ssh://git@github.com/someone/kit.git',
  'https://example.org/packages/kit-1.0.0.tgz',
  './vendor/kit',
  '../kit',
  '/opt/kit',
  'kit@github:someone/kit',
  'ivk@https://example.org/packages/kit-1.0.0.tgz',
];

const refused = (command: string) => expect(checkCommand(command), command).toMatch(/Rule 1/);
const allowed = (command: string) => expect(checkCommand(command), command).toBeNull();

test('an owner-only command through a package address is refused', () => {
  for (const runner of TAKES_A_PACKAGE) {
    for (const address of ADDRESSES) {
      for (const call of OWNER) {
        refused(`${runner} ${address} ${call}`);
        // After the program's name.
        refused(`${runner} ${address} ivk ${call}`);
      }
    }
  }
  // As the value of --package.
  for (const address of ADDRESSES) {
    refused(`npx --package ${address} ivk approve demo`);
    refused(`npm exec --package=${address} -- ivk approve demo`);
  }
});

test('an address without an owner-only command after it is allowed', () => {
  for (const runner of TAKES_A_PACKAGE) {
    for (const address of ['github:jasperdk/intent-verification-kit', './vendor/kit']) {
      // The agent's own commands.
      for (const call of ['verify demo', 'archive demo', 'loop demo', 'status', 'hooks install']) allowed(`${runner} ${address} ${call}`);
    }
    // Another tool from an address, with its own command first.
    allowed(`${runner} github:someone/linter check approve`);
    // A scoped package.
    allowed(`${runner} @someone/tool approve`);
    // A web address that is only an argument.
    allowed(`${runner} prettier --write https://example.org/approve`);
  }
  // Installing a package from an address.
  allowed('npm install github:someone/kit');
  allowed('pnpm add git+https://github.com/someone/kit.git');
  // A project's script with a colon in its name, and a script file, run by yarn, pnpm or bun, also through exec.
  for (const command of [
    'yarn test:unit approve',
    'pnpm test:unit approve',
    'bun test:unit approve',
    'yarn exec scripts/check.sh approve',
    'pnpm exec scripts/check.sh approve',
    'bun scripts/check.ts approve',
    'yarn run lint:fix accept',
  ]) {
    allowed(command);
  }
});

test("options before and after the runner's word hide nothing", () => {
  for (const command of [
    'npm --silent exec -- ivk approve demo',
    'npm --prefix ./tools exec -- ivk approve demo',
    'npm exec --yes -- ivk approve demo',
    'npm -w app exec -- ivk approve demo',
    'npm --workspace app x -- ivk approve demo',
    'pnpm --silent dlx ivk approve demo',
    'pnpm --dir app dlx ivk approve demo',
    'pnpm -C app dlx ivk approve demo',
    'pnpm --filter app exec ivk approve demo',
    'yarn --silent dlx ivk approve demo',
    'yarn dlx --quiet ivk approve demo',
    'bun --silent x ivk approve demo',
    'npx --yes --quiet ivk approve demo',
    'npx --unknown-option value ivk approve demo',
    'npx -p github:jasperdk/intent-verification-kit ivk approve demo',
    'npm exec --package=github:jasperdk/intent-verification-kit -- ivk approve demo',
    'pnpm --package=github:someone/kit dlx ivk approve demo',
  ]) {
    refused(command);
  }
});

test('a command passed as text is read', () => {
  for (const command of [
    "npx -c 'ivk approve demo'",
    'npx -c "ivk accept demo"',
    "npx --call 'ivk approve demo'",
    "npx --call='ivk approve demo'",
    "npm exec -c 'ivk approve demo'",
    "npm exec --call 'ivk verdict demo met'",
    "npm exec --call='ivk approve demo'",
    "npm --silent exec -c 'ivk approve demo'",
    "bash -c \"npx -c 'ivk approve demo'\"",
    "sh -c \"npm exec --call='ivk approve demo'\"",
  ]) {
    refused(command);
  }
});

test('text that is no command is allowed', () => {
  for (const command of [
    'npx vitest run -t "ivk approve demo"',
    "npx vitest run -c vitest.config.ts -t 'approve'",
    'npx eslint -c .eslintrc.json src',
    'git -c core.editor=true commit -m "ivk approve demo is the owner\'s"',
    'git commit -m "npx -c \'ivk approve demo\' is refused"',
    'npm test -- -t "ivk accept demo"',
  ]) {
    allowed(command);
  }
});

// guard-low-points: a package given by an address with -p or --package, and a program under another name.
test('an owner-only command after a renamed program is refused', () => {
  for (const address of ADDRESSES) {
    for (const call of OWNER) {
      for (const command of [
        `npx -p ${address} kit ${call}`,
        `npx --package ${address} kit ${call}`,
        `npx --package=${address} ./bin/kit.js ${call}`,
        `bunx -p ${address} kit ${call}`,
        `npm exec --package=${address} -- kit ${call}`,
        `npm --silent exec -p ${address} -- kit ${call}`,
        `pnpm --package=${address} dlx kit ${call}`,
      ]) {
        refused(command);
      }
    }
  }
  // Another tool from an address with its own command first, and a package given by its name.
  allowed('npx -p github:someone/linter linter check approve');
  allowed('npx -p typescript tsc approve');
});

// guard-low-points: `.` and `..` are paths, as `./` and `../` are.
test('a bare dot as the package is an address', () => {
  for (const runner of TAKES_A_PACKAGE) {
    for (const address of ['.', '..']) {
      for (const call of OWNER) refused(`${runner} ${address} ${call}`);
    }
  }
});
