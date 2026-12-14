// Shared by the tests of the change first-run (#424).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runApprove } from '../../src/commands/approve.js';
import { fakeTerminal, words } from '../helpers/cli.js';
import type { Repo } from '../helpers/remote.js';

export const NAME = 'Ada Lovelace';

/** Approve `id` in a repository as the owner would, at a fake terminal; what was shown is kept. */
export async function approve(r: Pick<Repo, 'root' | 'env'>, id = 'c1', extra: { noPr?: boolean } = {}) {
  const terminal = fakeTerminal(['', '1']);
  const result = await runApprove({ cwd: r.root, change: id, terminal, defaultName: () => NAME, publish: { env: r.env, ...extra } });
  return { ...result, shown: words(terminal.output()), out: words(result.stdout) };
}

/** A change.yaml with no intent, spec, capability or risk statement. */
export const EMPTY_CHANGE = (id: string) =>
  `id: ${id}\nrisk: standard\nflow: 2\nred: required\nimplementer: agent:test\ncreated: "2026-12-14"\n`;

export const readme = () => readFileSync(join(import.meta.dirname, '..', '..', 'README.md'), 'utf8');
