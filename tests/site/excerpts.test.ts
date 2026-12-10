// The outputs on the landing page are recorded in `site/excerpts.json` from a run of the
// handover example. This test runs the example again and compares. With
// RECORD_SITE_EXCERPTS=1 it writes the file instead of comparing (see site/README.md).
// The owner's steps of the example go through the test helpers, as a labelled test
// reviewer, in a temporary copy.
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runVerdict } from '../../src/commands/verdict.js';
import { REPO } from '../helpers/build.js';
import { approveIntentAs, cli, fakeTerminal } from '../helpers/cli.js';
import { named, settings, site, type Excerpt, type Excerpts } from '../helpers/site.js';

const ID = 'shift-handover';

/** Run the example as its README does, and keep what the page shows of it. */
async function replay(command: string): Promise<Excerpts> {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'site-handover-')));
  cpSync(join(REPO, 'examples/handover'), dir, { recursive: true });
  const change = join(dir, 'openintend/changes', ID);
  const copy = (from: string, to: string) => cpSync(join(dir, 'drafts', from), to);
  const kept: Excerpts = {};
  const keep = (key: string, line: string, exit: number | null, printed: string, lines?: number) => {
    const all = named(printed, command).trim().split('\n');
    kept[key] = { command: line, output: all.slice(0, lines).join('\n'), exit: exit ?? -1 };
    if (lines !== undefined && all.length > lines) kept[key].cut = true;
  };
  /** A command as it is typed: an argument with a space in it is quoted. */
  const typed = (args: string[]) => args.map((arg) => (arg.includes(' ') ? `"${arg}"` : arg)).join(' ');
  const run = (args: string[], key?: string, lines?: number) => {
    const result = cli(dir, args);
    if (key !== undefined) keep(key, `${command} ${typed(args)}`, result.exitCode, result.stdout + result.stderr, lines);
    return result;
  };

  expect(run(['new', ID, '--capability', ID, '--implementer', 'agent:example']).exitCode).toBe(0);
  copy('intent.md', join(change, 'intents', ID, 'intent.md'));
  approveIntentAs(dir, ID);
  mkdirSync(join(change, 'specs', ID), { recursive: true });
  copy('spec-first.md', join(change, 'specs', ID, 'spec.md'));
  run(['verify', ID, '--red'], 'red');
  run(['verify', ID], 'fail', 2);
  run(['loop', ID], 'continue');
  const why = 'The intent does not say whether a cancelled task belongs on the note';
  run(['block', ID, '--reason', why, '--item', 'The next shift knows what is left'], 'block');
  approveIntentAs(dir, ID);
  run(['loop', ID]);
  copy('spec.md', join(change, 'specs', ID, 'spec.md'));
  copy('handover.js', join(dir, 'handover.js'));
  const note = spawnSync('node', ['handover.js'], { cwd: dir, encoding: 'utf8' });
  keep('note', 'node handover.js', note.status, note.stdout);
  run(['verify', ID], 'pass');
  run(['archive', ID], 'archive');
  run(['loop', ID], 'stop');
  const terminal = fakeTerminal(['2', 'Cancelled tasks should have been listed.', '1']);
  const verdict = await runVerdict({ cwd: dir, change: ID, verdict: 'partly', terminal });
  keep('verdict', `${command} verdict ${ID} partly`, verdict.exitCode, verdict.stdout + verdict.stderr);
  keep('ledger', '', 0, readFileSync(join(dir, 'openintend/ledger.jsonl'), 'utf8').trim().split('\n')[1]);
  return kept;
}

/** An excerpt without what differs in every run: dates and hashes. */
const steady = (excerpt: Excerpt | undefined, command: string) =>
  excerpt && {
    ...excerpt,
    command: named(excerpt.command, command),
    output: named(excerpt.output, command)
      .replace(/\d{4}-\d{2}-\d{2}/g, '<date>')
      .replace(/\b[0-9a-f]{64}\b/g, '<hash>'),
  };

/** The names of the excerpts that are not what the tool printed. */
export function stale(recorded: Excerpts, printed: Excerpts, command: string): string[] {
  const keys = [...new Set([...Object.keys(recorded), ...Object.keys(printed)])];
  return keys.filter(
    (key) => JSON.stringify(steady(recorded[key], command)) !== JSON.stringify(steady(printed[key], command)),
  );
}

test(
  'every recorded output is what the tool prints for the handover example',
  async () => {
    const { command } = settings();
    const printed = await replay(command);
    if (process.env.RECORD_SITE_EXCERPTS === '1') {
      writeFileSync(join(REPO, 'site/excerpts.json'), `${JSON.stringify(printed, null, 2)}\n`);
    }
    const recorded = JSON.parse(site('excerpts.json')) as Excerpts;
    expect(Object.keys(recorded)).toContain('verdict');
    const changed = stale(recorded, printed, command);
    expect(changed, `differs from what the tool prints now: ${JSON.stringify(printed, null, 2)}`).toEqual([]);
  },
  // About 15 processes, each a Node start-up.
  60_000,
);

test('a changed word, exit code or line is reported, a new date or hash is not', () => {
  const recorded = JSON.parse(site('excerpts.json')) as Excerpts;
  const { command } = settings();
  const change = (key: string, edit: Partial<Excerpt>) => ({ ...recorded, [key]: { ...recorded[key], ...edit } });
  expect(stale(recorded, recorded, command)).toEqual([]);
  expect(stale(recorded, change('pass', { output: recorded.pass.output.replace('passed', 'succeeded') }), command)).toEqual(['pass']);
  expect(stale(recorded, change('continue', { exit: 0 }), command)).toEqual(['continue']);
  expect(stale(recorded, change('fail', { output: recorded.fail.output.split('\n')[0] }), command)).toEqual(['fail']);
  const { stop, ...without } = recorded;
  expect(stop.exit).toBe(0);
  expect(stale(recorded, without, command)).toEqual(['stop']);
  const later = recorded.ledger.output.replace(/\d{4}-\d{2}-\d{2}/, '2031-01-02').replace(/[0-9a-f]{64}/, 'a'.repeat(64));
  expect(later).not.toBe(recorded.ledger.output);
  expect(stale(recorded, change('ledger', { output: later }), command)).toEqual([]);
});
