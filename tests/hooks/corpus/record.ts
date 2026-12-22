// hook-shell-spellings: what the recording is made of. Only the recording step uses this
// file (IVK_RECORD_CORPUS=1, see tests/hooks/hook-shell-spellings.test.ts): it takes the
// commands of the hook tests from their files, and builds the recorded commit.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, realpathSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { runInNewContext } from 'node:vm';

/** The test files whose commands the corpus holds: the hook tests and each adapter's. */
const FOLDERS = ['tests/hooks', 'tests/codex-adapter', 'tests/opencode-adapter', 'tests/pi-adapter'];
const FILES = ['tests/claude-hook.test.ts', 'tests/ci-guard.test.ts'];

/** A string literal of the test source: quoted on one line, or a template with no placeholder. */
const LITERAL = /'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\$]|\\.|\$(?!\{))*`/g;

/** The string literals of the hook tests that read as a command line: words with a space between. */
export function extractTestCommands(repo: string): string[] {
  const files = [
    ...FOLDERS.flatMap((dir) =>
      existsSync(join(repo, dir))
        ? readdirSync(join(repo, dir)).filter((f) => f.endsWith('.ts')).map((f) => `${dir}/${f}`)
        : [],
    ),
    ...FILES.filter((f) => existsSync(join(repo, f))),
  ].filter((f) => !f.startsWith('tests/hooks/corpus/'));
  const found = new Set<string>();
  for (const file of files.sort()) {
    for (const m of readFileSync(join(repo, file), 'utf8').matchAll(LITERAL)) {
      if (m[0].length > 4000) continue;
      let text: unknown;
      try {
        text = runInNewContext(m[0]);
      } catch {
        continue;
      }
      if (typeof text !== 'string') continue;
      const t = text.trim();
      if (t.length >= 3 && /\s/.test(t) && /^[A-Za-z0-9.\/~$({:>!\-"'\\]/.test(t)) found.add(text);
    }
  }
  return [...found];
}

const isRepository = (dir: string) => spawnSync('git', ['-C', dir, 'rev-parse', '--git-dir']).status === 0;

/**
 * The git repository that holds the commits: this checkout, or, where the tests run in a copy that
 * is no repository (a replay's checkout of the code at red), the checkout its packages come from.
 */
function repositoryOf(repo: string): string {
  if (isRepository(repo)) return repo;
  try {
    const from = dirname(dirname(realpathSync(join(repo, 'node_modules', '.bin'))));
    if (isRepository(from)) return from;
  } catch {}
  throw new Error(`neither ${repo} nor the checkout its packages come from is a git repository`);
}

/** A build of a commit in a temporary folder, with this checkout's packages: its folder. */
export function buildCommit(repo: string, commit: string): string {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'ivk-recorded-')));
  const archive = spawnSync('git', ['-C', repositoryOf(repo), 'archive', '--format=tar', commit], { maxBuffer: 1 << 30 });
  if (archive.status !== 0) throw new Error(`git archive ${commit} failed: ${archive.stderr}`);
  const tar = spawnSync('tar', ['-x', '-C', dir], { input: archive.stdout });
  if (tar.status !== 0) throw new Error(`tar failed: ${tar.stderr}`);
  symlinkSync(join(repo, 'node_modules'), join(dir, 'node_modules'));
  const tsc = spawnSync(join(repo, 'node_modules', '.bin', 'tsc'), ['-p', dir], { encoding: 'utf8' });
  if (tsc.status !== 0) throw new Error(`building ${commit} failed: ${tsc.stdout}${tsc.stderr}`);
  return dir;
}
