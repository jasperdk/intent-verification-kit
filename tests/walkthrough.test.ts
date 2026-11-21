import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { parseIntent } from '../src/intent/parse.js';
import { readLedger } from '../src/ledger.js';
import { REPO } from './helpers/build.js';
import { approveAs, cli } from './helpers/cli.js';
import { write } from './helpers/project.js';
import { fillReport, makeReady, reviewAs } from './helpers/workflow.js';

const ID = 'shift-handover';

// Replays examples/handover/README.md with the built binary. Where the README
// has a person approve or review, the test uses labelled test reviewers.
test('the handover walkthrough: a passing implementation is sent back and the correction archived', () => {
  const repoLedger = readFileSync(join(REPO, 'openintend/ledger.jsonl'), 'utf8');
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'handover-')));
  cpSync(join(REPO, 'examples/handover'), dir, { recursive: true });
  const read = (path: string) => readFileSync(join(dir, path), 'utf8');
  const node = (...args: string[]) => spawnSync('node', args, { cwd: dir, encoding: 'utf8' });
  const tasksBefore = read('tasks.json');
  const change = `openintend/changes/${ID}`;

  // Round one: the starter project is valid, and nothing is approved yet.
  expect(cli(dir, ['validate']).exitCode).toBe(0);
  expect(cli(dir, ['gate', ID, 'intent']).exitCode).toBe(1);
  approveAs(dir, ID, ['intent', 'design', 'tasks']);
  for (const step of ['intent', 'design', 'tasks']) expect(cli(dir, ['gate', ID, step]).exitCode).toBe(0);

  // The first implementation passes its scenario and lists both tasks.
  expect(node('--test', 'handover.test.js').status).toBe(0);
  const first = node('handover.js').stdout;
  expect(first).toContain('Restock gloves');
  expect(first).toContain('Count stock');
  expect(read('tasks.json')).toBe(tasksBefore);

  // Archive cannot be reached directly.
  expect(cli(dir, ['fidelity', ID]).exitCode).toBe(0);
  fillReport(dir, ID, 'first implementation');
  expect(cli(dir, ['archive', ID]).exitCode).toBe(1);
  expect(read('openintend/ledger.jsonl')).toBe('');

  // The reviewer sees the list and reopens intent.
  reviewAs(dir, ID, 'reopen', 'completed tasks obscure what the next shift still has to do');
  expect(cli(dir, ['gate', ID, 'intent']).exitCode).toBe(1);
  expect(cli(dir, ['archive', ID]).exitCode).toBe(1);

  // Round two: revised intent, approved again.
  cpSync(join(dir, 'round-two/intent.md'), join(dir, change, 'intents', ID, 'intent.md'));
  expect(cli(dir, ['validate']).exitCode).toBe(0);
  approveAs(dir, ID, ['intent', 'design', 'tasks']);

  // The revised scenario fails on the first implementation, then passes on the correction.
  cpSync(join(dir, 'round-two/handover.test.js'), join(dir, 'handover.test.js'));
  expect(node('--test', 'handover.test.js').status).not.toBe(0);
  cpSync(join(dir, 'round-two/handover.js'), join(dir, 'handover.js'));
  expect(node('--test', 'handover.test.js').status).toBe(0);
  const second = node('handover.js').stdout;
  expect(second).toContain('Restock gloves');
  expect(second).not.toContain('Count stock');
  expect(read('tasks.json')).toBe(tasksBefore);

  // Fresh evidence, an accepting review, the last two approvals, archive.
  fillReport(dir, ID, 'corrected implementation');
  reviewAs(dir, ID, 'accept');
  approveAs(dir, ID, ['fidelity', 'archive']);
  const archived = cli(dir, ['archive', ID]);
  expect(archived.exitCode).toBe(0);

  // What a reader can inspect afterwards.
  const folder = readdirSync(join(dir, 'openintend/changes/archive')).find((name) => name.endsWith(ID))!;
  const archive = `openintend/changes/archive/${folder}`;
  expect(readdirSync(join(dir, archive, 'reviews'))).toEqual(['01', '02']);
  expect(read(`${archive}/reviews/01/intents/${ID}/intent.md`)).toContain('lists every task title');
  expect(read(`${archive}/reviews/01/fidelity.md`)).toContain('- Decision: reopen');
  expect(read(`${archive}/fidelity.md`)).toContain('- Decision: accept');
  expect(read(`openintend/intents/${ID}/intent.md`)).toContain('outstanding');
  const events = readLedger(read('openintend/ledger.jsonl'));
  expect(events).toHaveLength(1);
  expect(events[0].data).toMatchObject({ v: 2, id: ID, revisions: 2, decision: 'accept', risk: 'standard' });
  expect(cli(dir, ['validate']).exitCode).toBe(0);
  expect(cli(dir, ['archive', ID]).exitCode).toBe(0);

  // A later change to the same capability starts with `new` and is written as a delta.
  const NEXT = 'handover-count';
  const canonicalBefore = read(`openintend/intents/${ID}/intent.md`);
  expect(cli(dir, ['new', NEXT, '--capability', ID, '--implementer', 'agent:example']).exitCode).toBe(0);
  const delta = `openintend/changes/${NEXT}/intents/${ID}/delta.md`;
  expect(read(delta)).toContain(`# Delta: ${ID}`);
  // The untouched template is not a valid delta, and `status` says what to do next.
  expect(cli(dir, ['validate']).exitCode).not.toBe(0);
  expect(cli(dir, ['status', NEXT]).stdout).toContain('Next (implementer): openintend validate');
  write(dir, {
    [delta]:
      `# Delta: ${ID}\n\n## ADDED Criteria\n\n` +
      '### Criterion: The note says how many tasks are outstanding\n' +
      'The handover note SHALL end with the number of outstanding tasks.\n\n' +
      '#### Scenario: One task outstanding\n' +
      '- GIVEN one outstanding task WHEN the handover note is printed THEN its last line is "1 outstanding"\n',
  });
  expect(cli(dir, ['validate']).exitCode).toBe(0);
  // Once the delta is valid, the next step is the owner's: approving the plan.
  const ready = cli(dir, ['status', NEXT, '--json']);
  expect(ready.exitCode).toBe(0);
  expect(JSON.parse(ready.stdout).next).toEqual({ who: 'owner', command: `openintend approve ${NEXT}` });
  makeReady(dir, NEXT);
  const report = read(`openintend/changes/${NEXT}/fidelity.md`);
  expect(report).toContain('The note says how many tasks are outstanding');
  expect(report).not.toContain('The note lists outstanding tasks only');
  expect(cli(dir, ['archive', NEXT]).exitCode).toBe(0);

  // The canonical intent gained exactly that criterion; the rest is unchanged.
  // Items are compared by name and text; their line numbers move.
  const criteria = (text: string) => parseIntent(text).criteria.map((c) => c.name);
  const items = (text: string) => {
    const doc = parseIntent(text);
    return [...doc.criteria, ...doc.constraints].map(({ name, body }) => ({ name, body }));
  };
  const canonicalAfter = read(`openintend/intents/${ID}/intent.md`);
  expect(criteria(canonicalAfter)).toEqual([
    ...criteria(canonicalBefore),
    'The note says how many tasks are outstanding',
  ]);
  expect(items(canonicalAfter)).toEqual(expect.arrayContaining(items(canonicalBefore)));
  expect(items(canonicalAfter)).toHaveLength(items(canonicalBefore).length + 1);
  const both = readLedger(read('openintend/ledger.jsonl'));
  expect(both).toHaveLength(2);
  expect(both.map((event) => event.data.id)).toEqual([ID, NEXT]);
  expect(cli(dir, ['validate']).exitCode).toBe(0);

  // The example never touches OpenIntend's own ledger.
  expect(readFileSync(join(REPO, 'openintend/ledger.jsonl'), 'utf8')).toBe(repoLedger);
});

test('the README asks the person for three decisions per completed change, with no per-step approvals', () => {
  const readme = readFileSync(join(REPO, 'examples/handover/README.md'), 'utf8');
  const commands = readme.split('\n').map((line) => line.trim()).filter((line) => line.startsWith('openintend '));
  const approvals = commands.filter((line) => line.startsWith('openintend approve'));
  const reviews = commands.filter((line) => line.endsWith('--review'));
  // Round one ends in a reopen: plan approval and review. Round two: plan, review, archive.
  expect(approvals).toEqual(Array(3).fill(`openintend approve ${ID}`));
  expect(reviews).toHaveLength(2);
});

test('the README shows status as the way to see what is next, and new with a delta for a later change', () => {
  const readme = readFileSync(join(REPO, 'examples/handover/README.md'), 'utf8');
  const commands = readme.split('\n').map((line) => line.trim()).filter((line) => line.startsWith('openintend '));
  expect(commands).toContain(`openintend status ${ID}`);
  expect(commands.some((line) => line.startsWith(`openintend new `) && line.includes(`--capability ${ID}`))).toBe(
    true,
  );
  expect(readme).toContain('delta.md');
});
