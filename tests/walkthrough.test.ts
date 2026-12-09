// The flow-2 walkthrough, replayed from its README. Approvals and verdicts are the
// owner's: here they go through `approveIntentAs` and a scripted terminal, as a
// labelled test reviewer, never through this repository's own ledger.
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { runVerdict } from '../src/commands/verdict.js';
import { readLedger, summarise } from '../src/ledger.js';
import { REPO } from './helpers/build.js';
import { approveIntentAs, cli, fakeTerminal } from './helpers/cli.js';

const README = readFileSync(join(REPO, 'examples/handover/README.md'), 'utf8');
const ID = 'shift-handover';
const FIX = 'handover-cancelled';
const NOTE = 'Cancelled tasks should have been listed.';

interface Command {
  line: string;
  exit: number;
}
interface Block {
  section: string;
  commands: Command[];
  /** The plain block shown right after the commands, if any: what they print. */
  output: string[];
}

/** The README's `bash` blocks, in order, with the output block that follows each one. */
function blocks(markdown: string): Block[] {
  const result: Block[] = [];
  let section = '';
  let fence: string | null = null;
  let body: string[] = [];
  let lastClosed: Block | null = null;
  for (const raw of markdown.split('\n')) {
    const line = raw.trim();
    if (fence === null) {
      if (line.startsWith('## ')) section = line.slice(3);
      if (line.startsWith('```')) {
        fence = line.slice(3);
        body = [];
      } else if (line !== '') lastClosed = null;
      continue;
    }
    if (line !== '```') {
      body.push(line);
      continue;
    }
    if (fence === 'bash') {
      const commands = body
        .filter((text) => text !== '' && !text.startsWith('#'))
        .map((text) => {
          const [command, comment = ''] = text.split(/\s+#\s+/);
          const exit = /^exits (\d+)/.exec(comment);
          return { line: command.trim(), exit: exit ? Number(exit[1]) : 0 };
        });
      lastClosed = { section, commands, output: [] };
      result.push(lastClosed);
    } else if (fence === '' && lastClosed) {
      lastClosed.output = body.filter((text) => text !== '');
      lastClosed = null;
    }
    fence = null;
  }
  return result;
}

/** A line of a README output block as a whole-line pattern; `<date>` matches any date. */
function shownLine(shown: string): RegExp {
  const escaped = shown.replace(/[.*+?^$()|[\]{}\\]/g, '\\$&');
  return new RegExp(`^${escaped.replaceAll('<date>', '\\d{4}-\\d{2}-\\d{2}')}$`);
}

const replayed = blocks(README).filter((block) => block.section !== 'Set up');
const commands = replayed.flatMap((block) => block.commands.map((command) => command.line));

// Replays every command of examples/handover/README.md, in order, with the built binary
// and real checks. Where the README has a person approve or give a verdict, the test
// uses a labelled test reviewer and a scripted terminal.
test(
  'the handover walkthrough: intent, spec, verify, archive, a partly verdict and a correcting change',
  async () => {
    const repoLedger = readFileSync(join(REPO, 'openintend/ledger.jsonl'), 'utf8');
    const dir = realpathSync(mkdtempSync(join(tmpdir(), 'handover-')));
    cpSync(join(REPO, 'examples/handover'), dir, { recursive: true });
    const read = (path: string) => readFileSync(join(dir, path), 'utf8');
    const tasksBefore = read('tasks.json');

    async function run(line: string): Promise<{ exitCode: number | null; stdout: string; stderr: string }> {
      // Words as a shell splits them: a double-quoted part is one word.
      const words = [...line.matchAll(/"([^"]*)"|(\S+)/g)].map((m) => m[1] ?? m[2]);
      if (words[0] !== 'openintend') {
        const r = spawnSync('sh', ['-c', line], { cwd: dir, encoding: 'utf8' });
        return { exitCode: r.status, stdout: r.stdout, stderr: r.stderr };
      }
      const [, command, ...args] = words;
      if (command === 'approve') {
        expect(args).toHaveLength(1);
        approveIntentAs(dir, args[0]);
        return { exitCode: 0, stdout: '', stderr: '' };
      }
      if (command === 'verdict') {
        // The reasons offer the one outcome and "Write my own" (2); then the named verdict is confirmed (1).
        const terminal = fakeTerminal(['2', NOTE, '1']);
        return runVerdict({ cwd: dir, change: args[0], verdict: args[1], terminal });
      }
      return cli(dir, [command, ...args]);
    }

    for (const block of replayed) {
      let printed = '';
      for (const { line, exit } of block.commands) {
        const result = await run(line);
        expect({ line, exit: result.exitCode, stderr: result.stderr }).toMatchObject({ line, exit });
        printed += result.stdout + result.stderr;
      }
      // Each line the README shows is printed, as a whole line; `<date>` stands for any date.
      const lines = printed.split('\n').map((text) => text.trim());
      for (const shown of block.output) {
        const pattern = shownLine(shown);
        expect(lines.some((text) => pattern.test(text)), `${shown}\n---\n${printed}`).toBe(true);
      }
    }

    // What a reader can inspect afterwards.
    expect(read('tasks.json')).toBe(tasksBefore);
    expect(read(`openintend/intents/${ID}/intent.md`)).toContain('and what was cancelled');
    const spec = read(`openintend/intents/${ID}/spec.md`);
    expect(spec).toContain('Criterion: The note lists cancelled tasks apart');
    expect(spec).not.toContain('Assumption:');
    const archived = readdirSync(join(dir, 'openintend/changes/archive'));
    expect(archived.map((name) => name.slice(11)).sort()).toEqual([FIX, ID]);
    expect(readdirSync(join(dir, 'openintend/changes')).sort()).toEqual(['archive']);

    const ledger = readLedger(read('openintend/ledger.jsonl'));
    expect(ledger.map((entry) => entry.data)).toMatchObject([
      { v: 3, type: 'archive', id: ID, risk: 'standard', implementer: 'agent:example', assumptions: 1, baselines: 1, red: 1, red_to_baseline: 0, corrects: [] },
      { v: 3, type: 'verdict', id: ID, verdict: 'partly', note: NOTE },
      { v: 3, type: 'archive', id: FIX, criteria: 1, verify_runs: 1, failed_runs: 0, red: 1, corrects: [ID] },
    ]);
    // What the loop of the first change cost: it was asked twice while there was work,
    // blocked once, and the owner approved twice. The correcting change never asked.
    const [first, , second] = read('openintend/ledger.jsonl').trimEnd().split('\n');
    // The archive published on the passing run: it ran no check and recorded no run of its own.
    // The red run (run 1) is not a verify run here: it is counted as red.
    expect(first).toContain('"verify_runs":2,"failed_runs":1,"rounds":2,"approvals":2,"blocks":1,"spec_versions":2,');
    expect(first).toContain('"run":3,"run_by":"verify","removed":0,"no_progress_stops":0,"red":1,"red_to_baseline":0,"content":{"shift-handover":{');
    expect(second).toContain('"rounds":0,"approvals":1,"blocks":0,');
    // The loop record went into the archive with the change, in the order it happened.
    const loopYaml = read(`openintend/changes/archive/${archived.find((name) => name.slice(11) === ID)}/loop.yaml`);
    expect([...loopYaml.matchAll(/type: (\w+)/g)].map((m) => m[1])).toEqual(['round', 'block', 'stop', 'round']);
    const { rows, totals } = summarise(ledger);
    expect(rows.find((row) => row.id === ID)).toMatchObject({ verdict: 'partly', correctedBy: [FIX] });
    expect(totals).toEqual({ met: 0, partly: 1, missed: 0, none: 1, corrected: 1 });
    expect(cli(dir, ['validate']).exitCode).toBe(0);
    expect(cli(dir, ['verify']).exitCode).toBe(0);
    // Archive, verdict and correcting archive form one chain that agrees with the canonical files.
    const checked = cli(dir, ['ledger', '--check']);
    expect(checked.stdout).toContain('3 line(s); chained from line 1; 1 capability(ies) checked');
    expect(checked.exitCode).toBe(0);

    // The example never touches OpenIntend's own ledger.
    expect(readFileSync(join(REPO, 'openintend/ledger.jsonl'), 'utf8')).toBe(repoLedger);
  },
  // About 30 processes, each a Node start-up: well under this limit even under load.
  60_000,
);

test('the README asks the person for an approval per change, an answer to a block and a verdict, and nothing else', () => {
  const owner = commands.filter((line) => /^openintend (approve|accept|review|verdict|fidelity)\b/.test(line));
  expect(owner).toEqual([
    `openintend approve ${ID}`,
    // The second approval answers the block.
    `openintend approve ${ID}`,
    `openintend verdict ${ID} partly`,
    `openintend approve ${FIX}`,
  ]);
  expect(README).toContain(NOTE);
});

test('the README loops: a red run, a failing verify, a round, a block, a blocked stop, the second approval, a round, a pass, the archive, a stop', () => {
  const steps = commands
    .filter((line) => new RegExp(`^openintend (verify|loop|block|approve|archive) ${ID}\\b`).test(line))
    .map((line) => line.split(' ')[1]);
  expect(steps).toEqual(['approve', 'verify', 'verify', 'loop', 'block', 'loop', 'approve', 'loop', 'verify', 'archive', 'loop']);
  // The exit codes the README states for them: what the reader is told to expect.
  const exits = replayed
    .flatMap((block) => block.commands)
    .filter(({ line }) => new RegExp(`^openintend (verify|loop) ${ID}\\b`).test(line))
    .map(({ line, exit }) => `${line.split(' ')[1]} ${exit}`);
  expect(exits).toEqual(['verify 0', 'verify 1', 'loop 1', 'loop 0', 'loop 1', 'verify 0', 'loop 0']);
  for (const shown of ['continue (round 1 of 20)', 'stop (blocked)', 'stop (archived)', 'Loop: round 1 of 20; blocked']) {
    expect(README).toContain(shown);
  }
});

test('the README walks from new to ledger, with status, a delta and a correcting change', () => {
  expect(commands[0]).toMatch(new RegExp(`^openintend new ${ID} `));
  expect(commands.at(-1)).toBe('openintend ledger');
  expect(commands).toContain(`openintend status ${ID}`);
  expect(commands).toContain(`openintend verify ${ID}`);
  // Red before green: each change's new checks are seen failing before the code.
  expect(commands).toContain(`openintend verify ${ID} --red`);
  expect(commands).toContain(`openintend verify ${FIX} --red`);
  expect(commands).toContain(`openintend archive ${FIX}`);
  expect(commands.some((line) => line.startsWith(`openintend new ${FIX} `) && line.includes(`--corrects ${ID}`))).toBe(
    true,
  );
  expect(README).toContain('delta.md');
});
