// opencode-adapter: `ivk hook opencode pre-tool-use` gives the Claude Code hook's answer for
// the same command, or the same file and the text it would be left with.
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { describe, expect, test, vi } from 'vitest';
import { check as claude, events as claudeEvents } from '../../adapters/claude-code/index.mjs';
import { checkWrite } from '../../src/hooks/rules.js';
import { REPO } from '../helpers/build.js';
import { approveIntentAs, cli } from '../helpers/cli.js';
import { flow2Files, write } from '../helpers/project.js';
import { DIR, fresh, ID, oc, PLUGIN, withPlugin } from './helpers.js';

vi.setConfig({ testTimeout: 30_000 });

const INTENT = `${DIR}/intents/cap/intent.md`;
const UNREADABLE = /could not read its input/;
const NOT_A_RULE = /hook failing, not a rule being broken/;

/** A project with an approved change, a canonical intent, the archive, a loop record and the plugin. */
async function full(): Promise<string> {
  const root = fresh({
    ...flow2Files(ID),
    'ivk/intents/cap/intent.md': '# cap\n',
    'ivk/changes/archive/2026-01-01-old/change.yaml': 'id: old\n',
    [`${DIR}/loop.yaml`]: 'events: []\n',
    'ivk/changes/open/change.yaml': 'id: open\nflow: 2\nrisk: standard\nimplementer: agent:test\n',
    'src/app.ts': 'export const a = 1;\n',
  });
  approveIntentAs(root, ID);
  await withPlugin(root);
  write(root, { 'opencode.json': '{\n  "model": "x"\n}\n' });
  return root;
}

const text = (root: string, path: string) => (existsSync(join(root, path)) ? readFileSync(join(root, path), 'utf8') : '');

describe('shell', () => {
  test('a shell command gets the answer Claude Code gives', async () => {
    const { check } = await oc();
    const root = await full();
    const commands = [
      'ivk approve demo intent',
      'npx ivk accept demo',
      'node bin/ivk.js verdict demo',
      'ivk override demo intents/cap/intent.md --from /tmp/x',
      'bash -c "ivk approve demo"',
      'gh pr edit 1 --add-label owner-step',
      `rm ${PLUGIN}`,
      'rm -rf .opencode',
      'git push --no-verify origin x',
      'git config core.hooksPath /dev/null',
      'ivk verify demo',
      'ivk loop demo',
      'ls',
      'npm test',
    ];
    let refused = 0;
    for (const command of commands) {
      const mine = check({ tool: 'shell', input: { command }, directory: root }, root);
      expect(mine, command).toBe(claude({ tool_name: 'Bash', tool_input: { command } }, root));
      if (mine !== null) refused++;
    }
    expect(refused).toBe(10);
  });

  test('the recorded session calls get the answers they got', async () => {
    const { check } = await oc();
    const fixture = join(REPO, 'tests/fixtures/opencode/session.json');
    expect(existsSync(fixture), 'the live session is recorded in tests/fixtures/opencode/session.json').toBe(true);
    const recorded = JSON.parse(readFileSync(fixture, 'utf8')) as {
      files: Record<string, string>;
      calls: Array<{
        name: string;
        tool: string;
        input: Record<string, unknown>;
        refused: boolean;
      }>;
    };
    const root = fresh(recorded.files);
    approveIntentAs(root, ID);
    for (const call of recorded.calls) {
      const input = { ...call.input };
      if (typeof input.path === 'string' && !input.path.startsWith('/')) input.path = join(root, input.path);
      const answer = check({ tool: call.tool, input, directory: root }, root);
      expect(answer === null ? 'passed' : 'refused', call.name).toBe(call.refused ? 'refused' : 'passed');
    }
    expect(recorded.calls.map((c) => c.refused)).toEqual(expect.arrayContaining([true, false]));
  });
});

describe('edit, write and patch', () => {
  test('an edit, a write and a patch get the answer Claude Code gives for the same file and text', async () => {
    const { check } = await oc();
    const root = await full();
    const files = [
      INTENT,
      `${DIR}/change.yaml`,
      `${DIR}/loop.yaml`,
      'ivk/ledger.jsonl',
      'ivk/intents/cap/intent.md',
      'ivk/changes/archive/2026-01-01-old/change.yaml',
      PLUGIN,
      'opencode.json',
      'ivk/changes/open/change.yaml',
      'src/app.ts',
    ];
    const NEW = 'approvals: [ { seq: 1, step: intent } ]\n';
    let refused = 0;
    for (const file of files) {
      const abs = join(root, file);
      const before = text(root, file);
      const after = `${before}${NEW}`;
      const theirs = claude({ tool_name: 'Write', tool_input: { file_path: abs, content: after } }, root);
      expect(
        check(
          {
            tool: 'write',
            input: { path: abs, content: after },
            directory: root,
          },
          root,
        ),
        `write ${file}`,
      ).toBe(theirs);
      const last = before.split('\n').filter(Boolean).at(-1) ?? '';
      if (last !== '') {
        expect(
          check(
            {
              tool: 'edit',
              input: { path: abs, oldString: before, newString: after },
              directory: root,
            },
            root,
          ),
          `edit ${file}`,
        ).toBe(theirs);
      }
      const lines = before.split('\n');
      if (lines.at(-1) === '') lines.pop();
      const patch = [
        '*** Begin Patch',
        `*** Update File: ${file}`,
        '@@',
        ...lines.map((l) => ` ${l}`),
        ...NEW.trimEnd()
          .split('\n')
          .map((l) => `+${l}`),
        '*** End Patch',
      ].join('\n');
      expect(check({ tool: 'patch', input: { patchText: patch }, directory: root }, root), `patch ${file}`).toBe(
        before === ''
          ? claude(
              {
                tool_name: 'Write',
                tool_input: { file_path: abs, content: `${NEW}` },
              },
              root,
            )
          : theirs,
      );
      // A deletion leaves no text: the rules' answer for the file with none.
      const removed = checkWrite(root, abs, null, { rules: 'AGENTS.md' });
      const deleted = check(
        {
          tool: 'patch',
          input: {
            patchText: `*** Begin Patch\n*** Delete File: ${file}\n*** End Patch`,
          },
          directory: root,
        },
        root,
      );
      expect(deleted, `delete ${file}`).toBe(removed);
      if (theirs !== null) refused++;
    }
    expect(refused).toBeGreaterThanOrEqual(8);
  });

  test('one protected file refuses the whole patch', async () => {
    const { check } = await oc();
    const root = await full();
    const patch = [
      '*** Begin Patch',
      '*** Update File: src/app.ts',
      '@@',
      '-export const a = 1;',
      '+export const a = 2;',
      '*** Delete File: ivk/ledger.jsonl',
      '*** End Patch',
    ].join('\n');
    expect(check({ tool: 'patch', input: { patchText: patch }, directory: root }, root)).toMatch(/ledger/);
  });

  test('a move is judged at both paths', async () => {
    const { check } = await oc();
    const root = await full();
    const out = ['*** Begin Patch', `*** Update File: ${INTENT}`, '*** Move to: notes/intent.md', '@@', '+moved', '*** End Patch'].join('\n');
    expect(check({ tool: 'patch', input: { patchText: out }, directory: root }, root)).toMatch(/Rule 2|approved/);
    const onto = ['*** Begin Patch', '*** Update File: src/app.ts', '*** Move to: ivk/ledger.jsonl', '@@', '+moved', '*** End Patch'].join('\n');
    expect(check({ tool: 'patch', input: { patchText: onto }, directory: root }, root)).toMatch(/ledger/);
  });

  test('the text an edit leaves in change.yaml decides', async () => {
    const { check } = await oc();
    const root = await full();
    const file = join(root, 'ivk/changes/open/change.yaml');
    const approvals = 'approvals: [ { seq: 1, step: intent, by: x } ]\n';
    const edit = (oldString: string, newString: string) =>
      check(
        {
          tool: 'edit',
          input: { path: file, oldString, newString },
          directory: root,
        },
        root,
      );
    expect(edit('risk: standard\n', `risk: standard\n${approvals}`)).toMatch(/Rule 1/);
    const hunk = [
      '*** Begin Patch',
      '*** Update File: ivk/changes/open/change.yaml',
      '@@',
      ' risk: standard',
      `+${approvals.trimEnd()}`,
      '*** End Patch',
    ].join('\n');
    expect(check({ tool: 'patch', input: { patchText: hunk }, directory: root }, root)).toMatch(/Rule 1/);
    expect(edit('implementer: agent:test', 'implementer: agent:other')).toBeNull();
  });

  test("paths are resolved against the session's location", async () => {
    const { check } = await oc();
    const root = await full();
    mkdirSync(join(root, 'src/sub'), { recursive: true });
    const directory = join(root, 'src');
    expect(
      check(
        {
          tool: 'edit',
          input: { path: '../ivk/ledger.jsonl', oldString: '', newString: 'x' },
          directory,
        },
        root,
      ),
    ).toMatch(/ledger/);
    expect(
      check(
        {
          tool: 'write',
          input: { path: join(root, 'ivk/ledger.jsonl'), content: 'x' },
          directory,
        },
        root,
      ),
    ).toMatch(/ledger/);
    expect(check({ tool: 'write', input: { path: 'app.ts', content: 'x' }, directory }, root)).toBeNull();
  });

  test('path forms opencode resolves are judged where they land', async () => {
    const { check } = await oc();
    const root = await full();
    const home = process.env.HOME;
    process.env.HOME = dirname(root);
    try {
      const put = (path: string) => check({ tool: 'write', input: { path, content: 'x' }, directory: root }, root);
      expect(put(`~/${basename(root)}/ivk/ledger.jsonl`)).toMatch(/ledger/);
      expect(put(`local:${join(root, 'ivk/ledger.jsonl')}`)).toMatch(/ledger/);
      expect(put('gpu:/work/notes.md')).toMatch(UNREADABLE);
      expect(put('notes:draft.md')).toBeNull();
    } finally {
      process.env.HOME = home;
    }
  });
});

describe('other tools', () => {
  test('another tool is judged by every path it names', async () => {
    const { check } = await oc();
    const root = await full();
    const call = (tool: string, input: Record<string, unknown>) => check({ tool, input, directory: root }, root);
    expect(call('files_write_file', { path: 'ivk/ledger.jsonl', content: 'x' })).toMatch(/ledger/);
    expect(call('fs_move', { source: 'src/app.ts', destination: PLUGIN })).toMatch(/Refused/);
    expect(call('acme_delete', { filePath: join(root, INTENT) })).toMatch(/Refused/);
    expect(call('acme_delete', { paths: ['src/app.ts', 'ivk/ledger.jsonl'] })).toMatch(/ledger/);
    expect(call('files_write_file', { path: 'src/app.ts', content: 'x' })).toBeNull();
  });

  test('read-only tools and execute pass', async () => {
    const { check } = await oc();
    const root = await full();
    for (const [tool, input] of [
      ['read', { path: 'ivk/ledger.jsonl' }],
      ['read', { path: `${DIR}/change.yaml` }],
      ['glob', { pattern: '**/*.yaml', path: 'ivk' }],
      ['grep', { pattern: 'approvals', path: `${DIR}/change.yaml` }],
      ['execute', { code: 'await tools.read({ path: "x" })' }],
    ] as const) {
      expect(check({ tool, input, directory: root }, root), tool).toBeNull();
    }
  });

  test('a Code Mode call is judged as a direct call', async () => {
    const { check } = await oc();
    const root = await full();
    const direct = check(
      {
        tool: 'shell',
        input: { command: 'ivk approve demo' },
        directory: root,
      },
      root,
    );
    expect(direct).toMatch(/Rule 1/);
    expect(
      check(
        {
          tool: 'shell',
          input: { command: 'ivk approve demo' },
          codemode: true,
          directory: root,
        },
        root,
      ),
    ).toBe(direct);
  });
});

describe('what the hook cannot tell', () => {
  test('a result that cannot be told is refused only where the text is needed', async () => {
    const { check } = await oc();
    const root = await full();
    write(root, {
      'ivk/changes/open/change.yaml': 'id: open\nflow: 2\nrisk: standard\nimplementer: agent:test\n# risk: standard\n',
    });
    const edit = (path: string, oldString: string, newString: string) =>
      check(
        {
          tool: 'edit',
          input: { path: join(root, path), oldString, newString },
          directory: root,
        },
        root,
      );
    expect(edit(PLUGIN, 'no such text', 'x')).toMatch(UNREADABLE);
    expect(edit('ivk/changes/open/change.yaml', 'risk: standard', 'risk: high')).toMatch(UNREADABLE);
    const misfit = (file: string) =>
      ['*** Begin Patch', `*** Update File: ${file}`, '@@', '-no such line', '+x', '*** End Patch'].join('\n');
    expect(
      check(
        {
          tool: 'patch',
          input: { patchText: misfit('opencode.json') },
          directory: root,
        },
        root,
      ),
    ).toMatch(UNREADABLE);
    expect(edit('src/app.ts', 'no such text', 'x')).toBeNull();
    write(root, { 'src/twice.ts': 'a\na\n' });
    expect(edit('src/twice.ts', 'a', 'b')).toBeNull();
    expect(
      check(
        {
          tool: 'patch',
          input: { patchText: misfit('src/app.ts') },
          directory: root,
        },
        root,
      ),
    ).toBeNull();
  });

  test('a hook failure reads as it does in Claude Code', async () => {
    const { events } = await oc();
    const root = fresh(flow2Files(ID));
    rmSync(join(root, `${DIR}/change.yaml`));
    mkdirSync(join(root, `${DIR}/change.yaml`));
    const failing = events['pre-tool-use'](
      JSON.stringify({
        tool: 'edit',
        input: { path: join(root, INTENT), oldString: 'a', newString: 'b' },
        directory: root,
        root,
      }),
      {},
      root,
    );
    expect(failing.exitCode).toBe(2);
    expect(failing.stderr).toMatch(/failed while checking this call/);
    expect(failing.stderr).toMatch(NOT_A_RULE);
    const mine = events['pre-tool-use']('not json {', {}, root);
    const theirs = claudeEvents['pre-tool-use']('not json {', { CLAUDE_PROJECT_DIR: root }, root);
    expect(mine.exitCode).toBe(2);
    expect(mine.stderr).toBe(theirs.stderr);
  });
});

describe('the plugin file and the opencode config', () => {
  test('a change that weakens the opencode plugin is refused', async () => {
    const { check } = await oc();
    const root = await full();
    write(root, {
      'opencode.jsonc': '{}\n',
      '.opencode/opencode.json': '{}\n',
    });
    const off = (list: string) => `{\n  "model": "x",\n  "plugins": [${list}]\n}\n`;
    const writes: Array<[string, string | null]> = [
      [PLUGIN, null],
      [PLUGIN, '// mine\nexport default { id: "intent-verification-kit", setup() {} };\n'],
      ['opencode.json', off('"-intent-verification-kit"')],
      ['opencode.json', off('"-*"')],
      ['opencode.jsonc', off('"-intent-verification-kit"')],
      ['.opencode/opencode.json', off('"-*"')],
    ];
    for (const [file, after] of writes) {
      const abs = join(root, file);
      const mine =
        after === null
          ? check(
              {
                tool: 'shell',
                input: { command: `rm ${file}` },
                directory: root,
              },
              root,
            )
          : check(
              {
                tool: 'write',
                input: { path: abs, content: after },
                directory: root,
              },
              root,
            );
      expect(mine, `${file} ${after}`).toMatch(/Intent Verification Kit's hooks|[Rr]efused/);
      const theirs =
        after === null
          ? claude({ tool_name: 'Bash', tool_input: { command: `rm ${file}` } }, root)
          : claude(
              {
                tool_name: 'Write',
                tool_input: { file_path: abs, content: after },
              },
              root,
            );
      expect(theirs, `claude ${file} ${after}`).toMatch(/Intent Verification Kit's hooks|[Rr]efused/);
    }
  });

  test('an edit that keeps the opencode plugin passes', async () => {
    const { check } = await oc();
    const root = await full();
    const abs = join(root, 'opencode.json');
    for (const after of ['{\n  "model": "other"\n}\n', '{\n  "model": "x",\n  "plugins": ["opencode-acme-plugin"]\n}\n']) {
      expect(
        check(
          {
            tool: 'write',
            input: { path: abs, content: after },
            directory: root,
          },
          root,
        ),
        after,
      ).toBeNull();
      expect(
        claude(
          {
            tool_name: 'Write',
            tool_input: { file_path: abs, content: after },
          },
          root,
        ),
        after,
      ).toBeNull();
    }
  });
});

describe('subfolders', () => {
  test('a config or plugin in a subfolder that turns the plugin off is refused', async () => {
    const { check } = await oc();
    const root = await full();
    const declares = (id: string) => `export default { id: "${id}", setup() {} };\n`;
    const writes: Array<[string, string]> = [
      ['sub/opencode.json', '{ "plugins": ["-*"] }\n'],
      ['sub/.opencode/opencode.jsonc', '{ "plugins": ["-intent-verification-kit"] }\n'],
      ['sub/.opencode/plugins/a.js', declares('intent-verification-kit')],
      ['.opencode/plugin/a.js', declares('intent-verification-kit')],
    ];
    const ask = (file: string, content: string) => [
      check({ tool: 'write', input: { path: join(root, file), content }, directory: root }, root),
      claude({ tool_name: 'Write', tool_input: { file_path: join(root, file), content } }, root),
    ];
    for (const [file, content] of writes) {
      for (const answer of ask(file, content)) expect(answer, file).toMatch(/Intent Verification Kit's hooks/);
    }
    for (const answer of ask('sub/.opencode/plugins/b.js', declares('acme'))) expect(answer).toBeNull();

    write(root, { 'sub/opencode.json': '{ "plugins": ["-*"] }\n' });
    const status = cli(root, ['hooks', 'status']);
    expect(status.stdout.split('\n').find((l) => l.startsWith('opencode pre-tool-use'))).toMatch(/disabled/);
  });
});
