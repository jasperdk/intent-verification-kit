import { mkdirSync, mkdtempSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { type ConfigKey, configIssues } from '../src/config.js';
import { runValidate } from '../src/commands/validate.js';
import {
  CONFIG_KEYS,
  defaultRisk,
  loopMaxRounds,
  loopNoProgressRounds,
  UsageError,
  verifyTimeoutMs,
} from '../src/project.js';

function project(config: string): string {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'openintend-config-')));
  mkdirSync(join(root, 'openintend'), { recursive: true });
  writeFileSync(join(root, 'openintend', 'config.yaml'), config);
  return root;
}

const thrown = (read: () => unknown): string | null => {
  try {
    read();
    return null;
  } catch (cause) {
    if (cause instanceof UsageError) return cause.reason;
    throw cause;
  }
};

test('unknown key without a suggestion: the key is named and nothing is suggested', () => {
  const issues = configIssues('version: 1\ninherits:\n  - base\n', CONFIG_KEYS);
  expect(issues).toEqual([
    { level: 'warning', code: 'config-unknown-key', line: 2, message: expect.stringContaining('"inherits"') },
  ]);
  expect(issues[0].message).not.toContain('did you mean');
});

test('not-read key: a key that is designed but not read is a warning on its line', () => {
  const keys: ConfigKey[] = [...CONFIG_KEYS, { path: 'later', kind: 'not-read', default: 'none' }];
  const issues = configIssues('version: 1\nlater: true\n', keys);
  expect(issues).toEqual([
    {
      level: 'warning',
      code: 'config-not-read',
      line: 2,
      message: '"later" is not read by this version of Intent Verification Kit',
    },
  ]);
  // Not set: nothing.
  expect(configIssues('version: 1\n', keys)).toEqual([]);
});

test('force_high is a read key: valid zones give no config issue', () => {
  expect(CONFIG_KEYS.find((k) => k.path === 'force_high')?.kind).toBe('read');
  expect(CONFIG_KEYS.some((k) => k.kind === 'not-read')).toBe(false);
  const root = project('version: 1\nforce_high:\n  - "openintend/**"\n');
  const r = runValidate({ cwd: root });
  expect(r.exitCode).toBe(0);
  expect(r.stdout).not.toContain('openintend/config.yaml');
}, 30_000);

test.each([
  ['no keys', '', { risk: 'standard', timeout: 600_000, rounds: 20, noProgress: 3 }],
  [
    'every read key',
    'version: 1\nproject: x\ndefault_risk: high\nverify:\n  timeout_seconds: 30\nloop:\n  max_rounds: 7\n  no_progress_rounds: 2\nforce_high: []\n',
    { risk: 'high', timeout: 30_000, rounds: 7, noProgress: 2 },
  ],
  ['the short form verify: 30', 'verify: 30\n', { risk: 'standard', timeout: 30_000, rounds: 20, noProgress: 3 }],
  ['empty verify and loop', 'verify:\nloop:\n', { risk: 'standard', timeout: 600_000, rounds: 20, noProgress: 3 }],
])('valid configs (%s): no error and the same settings', (_name, config, settings) => {
  const root = project(config);
  expect(configIssues(config, CONFIG_KEYS).filter((i) => i.level === 'error')).toEqual([]);
  expect(runValidate({ cwd: root }).exitCode).toBe(0);
  expect({
    risk: defaultRisk(root),
    timeout: verifyTimeoutMs(root),
    rounds: loopMaxRounds(root),
    noProgress: loopNoProgressRounds(root),
  }).toEqual(settings);
}, 30_000);

const VALUES: [string, (v: string) => string, (root: string) => unknown, string[]][] = [
  ['default_risk', (v) => `default_risk: ${v}\n`, defaultRisk, ['low', 'high', 'hgh', '3', '[]', 'null']],
  [
    'verify.timeout_seconds',
    (v) => `verify:\n  timeout_seconds: ${v}\n`,
    verifyTimeoutMs,
    ['1', '0.5', '0', '-1', 'soon', '.inf', 'null', '[]'],
  ],
  ['verify', (v) => `verify: ${v}\n`, verifyTimeoutMs, ['30', '0', 'soon', '[]', 'true']],
  ['loop.max_rounds', (v) => `loop:\n  max_rounds: ${v}\n`, loopMaxRounds, ['1', '20', '0', '2.5', 'x', 'null']],
  [
    'loop.no_progress_rounds',
    (v) => `loop:\n  no_progress_rounds: ${v}\n`,
    loopNoProgressRounds,
    ['1', '3', '0', '-2', '"x"', 'null'],
  ],
  ['loop', (v) => `loop: ${v}\n`, loopMaxRounds, ['5', 'x', '[]']],
];

test.each(VALUES)('the checks agree with the readers: %s', (_key, config, reader, values) => {
  for (const value of values) {
    const text = `version: 1\n${config(value)}`;
    const message = thrown(() => reader(project(text)));
    const errors = configIssues(text, CONFIG_KEYS).filter((i) => i.code === 'config-invalid-value');
    if (message === null) expect(errors, value).toEqual([]);
    else expect(errors.map((e) => e.message), value).toContain(message);
    // The line of the key, after `version: 1`.
    const line = config(value).trimEnd().split('\n').length + 1;
    expect(errors.every((e) => e.line === line), value).toBe(true);
  }
});
