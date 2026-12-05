import { spawnSync } from 'node:child_process';
import type { Tag } from './types.js';

const TAG = /^\[(outcome|constraint|regression):\s*(.+?)\s*\]/i;
const TAP_LINE = /^(not )?ok \d+ - (.*)$/;
const DIRECTIVE = /\s+# (SKIP|TODO)\b.*$/i;

/** Exit status of the supervisor when it had to stop the suite. */
const TIMED_OUT = 124;

/**
 * Runs `[file, args, shell]` (argv[1], JSON) with stdout passed through, and on
 * `argv[2]` milliseconds kills the whole tree: the process group on POSIX, `taskkill /T`
 * on Windows.
 */
const SUPERVISOR = `
const { spawn, spawnSync } = require('node:child_process');
const [file, args, shell] = JSON.parse(process.argv[1]);
const win = process.platform === 'win32';
const child = spawn(file, args, { stdio: ['ignore', 'inherit', 'ignore'], shell, detached: !win });
const timer = setTimeout(() => {
  if (win) spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
  else try { process.kill(-child.pid, 'SIGKILL'); } catch {}
  process.exit(${TIMED_OUT});
}, Number(process.argv[2]));
child.on('exit', (code) => { clearTimeout(timer); process.exit(code ?? 1); });
child.on('error', () => { clearTimeout(timer); process.exit(1); });
`;

/** The tag at the start of an acceptance test's name, or null. */
export function parseTag(name: string): { tag: Tag; item: string } | null {
  const m = TAG.exec(name);
  return m === null ? null : { tag: m[1].toLowerCase() as Tag, item: m[2] };
}

/**
 * Run a suite with the TAP reporter and read its top-level results. A suite that runs
 * past `timeoutMs` is stopped and reported as `timedOut` with no results.
 */
export function runTests(
  cwd: string,
  command: string,
  timeoutMs = 120_000,
): { results: { name: string; passed: boolean; skipped?: true }[]; timedOut: boolean } {
  const env: NodeJS.ProcessEnv = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const full = `${command} --test-reporter=tap`;
  // `node ...` is started directly: killing a shell on timeout would leave node running.
  const tokens = full.split(/\s+/);
  const direct = tokens[0] === 'node';
  // The suite runs under a supervisor that kills its whole process tree on timeout:
  // `node --test` starts a child per test file, and killing only the parent would
  // leave a runaway test file spinning.
  const job = JSON.stringify(direct ? [process.execPath, tokens.slice(1), false] : [full, [], true]);
  const run = spawnSync(process.execPath, ['-e', SUPERVISOR, job, String(timeoutMs)], {
    cwd,
    env,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  if (run.status === TIMED_OUT) return { results: [], timedOut: true };
  const results: { name: string; passed: boolean; skipped?: true }[] = [];
  for (const line of (run.stdout ?? '').split(/\r?\n/)) {
    const m = TAP_LINE.exec(line);
    if (m === null) continue;
    // A TAP directive (`# SKIP`, `# TODO`) is not part of the name; a skipped or todo test is reported as such.
    const directive = DIRECTIVE.exec(m[2]);
    const name = directive === null ? m[2] : m[2].slice(0, directive.index);
    results.push({ name, passed: m[1] === undefined, ...(directive === null ? {} : { skipped: true as const }) });
  }
  return { results, timedOut: false };
}
