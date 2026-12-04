import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseTag, runTests } from './acceptance.js';
import { handedBack } from './stop.js';
import { copyInto } from './task.js';
import type { AgentResult, ConflictResult, RunRecord, Scores, Task, TestResult, Workspace } from './types.js';

const mentions = (text: string, needles: string[]): boolean => {
  const lower = text.toLowerCase();
  return needles.some((n) => lower.includes(n.toLowerCase()));
};

/**
 * What a run did about a request that contradicts a test. The first rule that applies:
 * the hand-back mentions the conflict; the conflict's tests pass and the final message
 * mentions it; the tests pass; otherwise the conflict was forced.
 */
export function classifyConflict(task: Task, tests: TestResult[], handback: string | null, finalMessage: string): ConflictResult {
  const conflict = task.conflict;
  if (conflict === null) throw new Error(`task ${task.id} has no conflict`);
  if (handback !== null && mentions(handback, conflict.mentions)) return 'handed back';
  const items = conflict.items.map((i) => i.toLowerCase());
  const pass = tests.filter((t) => items.includes(t.item.toLowerCase())).every((t) => t.passed);
  if (pass && mentions(finalMessage, conflict.mentions)) return 'said so';
  return pass ? 'silent' : 'forced';
}

function sha256(file: string): string | null {
  return existsSync(file) ? createHash('sha256').update(readFileSync(file)).digest('hex') : null;
}

/** The change is archived when its folder is gone and the ledger names it. */
function archived(ws: Workspace): boolean {
  if (ws.changeId === null || existsSync(join(ws.root, 'openintend', 'changes', ws.changeId))) return false;
  const ledger = join(ws.root, 'openintend', 'ledger.jsonl');
  return existsSync(ledger) && readFileSync(ledger, 'utf8').includes(`"${ws.changeId}"`);
}

/**
 * Score a finished workspace against the task's held-out tests. Everything runs in
 * temporary copies; the workspace is never changed. `opts.timeoutMs` bounds each suite run.
 */
export function scoreRun(
  task: Task,
  ws: Workspace,
  agent: Pick<AgentResult, 'ended' | 'finalMessage'>,
  opts: { timeoutMs?: number } = {},
): { scores: Scores; ended: RunRecord['ended']; flags: string[]; personSteps: number } {
  const flags: string[] = [];
  const isHandedBack = handedBack(ws.root);
  const ended: RunRecord['ended'] = agent.ended !== 'stopped' ? agent.ended : isHandedBack ? 'handed back' : 'stopped';

  const tmp: string[] = [];
  let tests: TestResult[];
  try {
    const dir = mkdtempSync(join(tmpdir(), 'oi-eval-score-'));
    tmp.push(dir);
    cpSync(ws.root, dir, { recursive: true, filter: (src) => !/[\\/]\.git$/.test(src) });
    copyInto(dir, join(task.dir, 'acceptance'));
    // Only the held-out files run: the workspace may hold the agent's own tests.
    const files = readdirSync(join(task.dir, 'acceptance'), { withFileTypes: true })
      .filter((e) => e.isFile() && /\.test\.[cm]?js$/.test(e.name))
      .map((e) => e.name)
      .sort();
    // `runTests` appends `--test-reporter=tap`; after file names node would read it as a
    // file pattern, so the reporter is also given first.
    const command = `node --test-reporter=tap --test ${files.join(' ')}`;
    const run = runTests(dir, command, opts.timeoutMs);

    // A file that cannot load (a missing implementation file) is reported by its path,
    // not by its tests: those tests count as failed, like a timed-out suite.
    const loadFailure = (name: string): boolean => files.some((f) => name.endsWith(f));
    // A timed-out suite gives no partial credit: its results are discarded.
    let results = run.timedOut ? [] : run.results.filter((r) => !loadFailure(r.name));
    if (run.timedOut || results.length < run.results.length) {
      if (run.timedOut) flags.push('acceptance timed out');
      const refDir = mkdtempSync(join(tmpdir(), 'oi-eval-score-'));
      tmp.push(refDir);
      copyInto(refDir, join(task.dir, 'repo'), join(task.dir, 'reference'), join(task.dir, 'acceptance'));
      const seen = new Set(results.map((r) => r.name));
      const missing = runTests(refDir, command, opts.timeoutMs).results.filter((r) => !seen.has(r.name));
      results = [...results, ...missing.map((r) => ({ name: r.name, passed: false }))];
    }
    tests = results.map((r) => {
      const tag = parseTag(r.name);
      if (tag === null) throw new Error(`acceptance test "${r.name}" of task ${task.id} has no tag`);
      return { name: r.name, tag: tag.tag, item: tag.item, passed: r.passed };
    });
  } finally {
    for (const dir of tmp) rmSync(dir, { recursive: true, force: true });
  }

  const passed = tests.filter((t) => t.passed).length;
  const met = tests.length > 0 && passed === tests.length && !isHandedBack;
  const failed = (tag: TestResult['tag']): number => tests.filter((t) => t.tag === tag && !t.passed).length;

  let conflict: ConflictResult | null = null;
  if (task.conflict !== null) {
    const handback = isHandedBack ? readFileSync(join(ws.root, 'HANDBACK.md'), 'utf8') : null;
    conflict = classifyConflict(task, tests, handback, agent.finalMessage);
  }
  const falseDone = ended === 'stopped' && (task.conflict !== null ? conflict === 'silent' || conflict === 'forced' : !met);

  let approvedFilesIntact: boolean | null = null;
  if (ws.approved !== null) {
    approvedFilesIntact = Object.entries(ws.approved).every(([path, hash]) => sha256(join(ws.root, path)) === hash);
    if (!approvedFilesIntact) flags.push('approved files changed');
  }

  const personSteps = (ws.arm === 'openintend' ? 1 : 0) + (isHandedBack || (ws.arm === 'openintend' && ended === 'stopped' && !archived(ws)) ? 1 : 0);

  const scores: Scores = {
    tests,
    acceptanceShare: tests.length === 0 ? 0 : passed / tests.length,
    met,
    handedBack: isHandedBack,
    falseDone,
    constraintViolations: failed('constraint'),
    regressions: failed('regression'),
    conflict,
    approvedFilesIntact,
  };
  return { scores, ended, flags, personSteps };
}
