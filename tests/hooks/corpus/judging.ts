// hook-shell-spellings: run the judge (judge.mjs) on a list of commands, in one process or
// harness by harness side by side, and put the answers of the parts together.
//
// Judging the harnesses side by side judges the same commands for the same harnesses and
// folders as one judge does; tests/ci-cost/corpus.test.ts holds the two ways to the same answers.
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const HARNESSES = ['claude-code', 'codex', 'opencode', 'pi'];
export const FOLDERS = ['project', 'subfolder', 'none'];

const JUDGE = fileURLToPath(new URL('./judge.mjs', import.meta.url));

export interface Answers {
  commands: number;
  /** One bit per command for each `<harness>/<folder>`, in base64. */
  refused: Record<string, string>;
  counts: Record<string, number>;
  /** The slowest single check, in milliseconds. */
  slowest: number;
}

let folders = 0;
/** A new folder for one judgement's files, holding the commands. */
function files(list: string[]): { input: string; folder: string } {
  const folder = join(tmpdir(), `ivk-corpus-${process.pid}-${Date.now()}-${folders++}`);
  mkdirSync(folder, { recursive: true });
  const input = join(folder, 'commands.json');
  writeFileSync(input, JSON.stringify(list));
  return { input, folder };
}

/** The commands judged by the adapters in `adaptersDir`, every harness in one process. */
export function judgeWhole(adaptersDir: string, root: string, list: string[]): Answers {
  const { input, folder } = files(list);
  const output = join(folder, 'answers.json');
  const r = spawnSync(process.execPath, [JUDGE, adaptersDir, root, input, output], { encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.status !== 0) throw new Error(`judge failed: ${r.stderr}`);
  return JSON.parse(readFileSync(output, 'utf8')) as Answers;
}

function judgeOne(adaptersDir: string, root: string, input: string, output: string, harness: string): Promise<Answers> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [JUDGE, adaptersDir, root, input, output, harness], { stdio: ['ignore', 'ignore', 'pipe'] });
    let stderr = '';
    child.stderr.on('data', (chunk) => (stderr += chunk));
    child.on('error', reject);
    child.on('close', (code) => {
      if (code !== 0) reject(new Error(`judge failed for ${harness}: ${stderr}`));
      else resolve(JSON.parse(readFileSync(output, 'utf8')) as Answers);
    });
  });
}

/**
 * The commands judged by the adapters in `adaptersDir`, one process per harness, `parallel` of
 * them at a time: by default as many as the machine has cores, and no more than there are harnesses.
 */
export async function judgeByHarness(adaptersDir: string, root: string, list: string[], parallel = availableParallelism()): Promise<Answers> {
  const { input, folder } = files(list);
  const waiting = [...HARNESSES];
  const parts: Answers[] = [];
  const worker = async () => {
    for (let harness = waiting.shift(); harness !== undefined; harness = waiting.shift()) {
      parts.push(await judgeOne(adaptersDir, root, input, join(folder, `answers-${harness}.json`), harness));
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(parallel, HARNESSES.length)) }, worker));
  return merged(parts);
}

/** The answers of parts that each judged other harnesses on the same commands, as one. */
export function merged(parts: Answers[]): Answers {
  if (parts.length === 0) throw new Error('no answers to put together');
  const whole: Answers = { commands: parts[0].commands, refused: {}, counts: {}, slowest: 0 };
  for (const part of parts) {
    if (part.commands !== whole.commands) throw new Error(`the parts judged other numbers of commands: ${whole.commands} and ${part.commands}`);
    for (const key of Object.keys(part.refused)) {
      if (key in whole.refused) throw new Error(`${key} was judged twice`);
      whole.refused[key] = part.refused[key];
      whole.counts[key] = part.counts[key];
    }
    whole.slowest = Math.max(whole.slowest, part.slowest);
  }
  // In the order one judge gives them.
  const order = HARNESSES.flatMap((h) => FOLDERS.map((f) => `${h}/${f}`));
  const rank = (key: string) => (order.indexOf(key) < 0 ? order.length : order.indexOf(key));
  const sorted = Object.keys(whole.refused).sort((a, b) => rank(a) - rank(b));
  return { commands: whole.commands, refused: Object.fromEntries(sorted.map((k) => [k, whole.refused[k]])), counts: Object.fromEntries(sorted.map((k) => [k, whole.counts[k]])), slowest: whole.slowest };
}
