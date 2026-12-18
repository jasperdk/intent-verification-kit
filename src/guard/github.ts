import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import type { Asked } from './owners.js';

/**
 * What GitHub says about the pull request a guard workflow run judges (owner-identities):
 * who opened it and which commit is judged, from the event GitHub writes for the run
 * (`GITHUB_EVENT_PATH`); who added the label `owner-step` last, from the issue events of the
 * pull request; and who pushed to its branch, from the repository's activity. GitHub is asked
 * with the `gh` program, in `cwd` (the judge's folder, never the pull request's), with the
 * token the workflow hands it (`GH_TOKEN`). Never throws: what cannot be had is `unknown`,
 * with the reason.
 */
export function askGitHub(env: NodeJS.ProcessEnv, cwd: string): Asked {
  const unknown = (reason: string): Asked => ({ unknown: reason });
  const eventPath = env.GITHUB_EVENT_PATH;
  if (!eventPath) return unknown('no event of a workflow run: GITHUB_EVENT_PATH is not set');
  let event: unknown;
  try {
    event = JSON.parse(readFileSync(eventPath, 'utf8'));
  } catch {
    return unknown('the event of the workflow run does not read');
  }
  const pr = (event as { pull_request?: unknown } | null)?.pull_request as Record<string, unknown> | undefined;
  const number = pr?.number;
  if (pr === undefined || pr === null || typeof number !== 'number') return unknown('the event of the workflow run holds no pull request');
  const repo = env.GITHUB_REPOSITORY ?? '';
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)) return unknown('GITHUB_REPOSITORY does not name a repository');
  const text = (value: unknown) => (typeof value === 'string' ? value : '');
  const head = (pr.head ?? {}) as Record<string, unknown>;
  const author = text((pr.user as Record<string, unknown> | undefined)?.login);
  const sha = text(head.sha);
  const ref = text(head.ref);
  const headRepo = text((head.repo as Record<string, unknown> | undefined)?.full_name);
  if (author === '' || sha === '' || ref === '') return unknown('the event of the workflow run does not say who opened the pull request or what it holds');
  if (headRepo.toLowerCase() !== repo.toLowerCase()) {
    return unknown(`the pull request comes from another repository (${headRepo || 'one GitHub does not name'}), and GitHub records the pushes to its branch there`);
  }

  const pages = (path: string): unknown[] | string => {
    const r = spawnSync('gh', ['api', '--paginate', '--slurp', path], {
      cwd,
      env: { ...env, GH_PROMPT_DISABLED: '1', GH_NO_UPDATE_NOTIFIER: '1' },
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
      timeout: 60_000,
    });
    if ((r.error as NodeJS.ErrnoException | undefined)?.code === 'ENOENT') return 'the gh program is not installed';
    if (r.error || r.status !== 0) return `gh api ${path.split('?')[0]} failed: ${(r.stderr || r.error?.message || 'no answer').trim().split('\n')[0]}`;
    try {
      const all = JSON.parse(r.stdout) as unknown;
      if (!Array.isArray(all)) return `gh api ${path.split('?')[0]} did not answer with a list`;
      return all.flatMap((page) => (Array.isArray(page) ? page : [page]));
    } catch {
      return `gh api ${path.split('?')[0]} did not answer with JSON`;
    }
  };
  const field = (entry: unknown, ...keys: string[]): string => {
    let at: unknown = entry;
    for (const key of keys) at = (at as Record<string, unknown> | null | undefined)?.[key];
    return text(at);
  };

  const events = pages(`repos/${repo}/issues/${number}/events?per_page=100`);
  if (typeof events === 'string') return unknown(events);
  // The last time the label was added or taken off: the label counts only from an addition.
  const last = events.filter((e) => ['labeled', 'unlabeled'].includes(field(e, 'event')) && field(e, 'label', 'name').toLowerCase() === 'owner-step').at(-1);
  const label = last !== undefined && field(last, 'event') === 'labeled' ? { actor: field(last, 'actor', 'login'), at: field(last, 'created_at') } : null;

  const activity = pages(`repos/${repo}/activity?ref=${encodeURIComponent(`refs/heads/${ref}`)}&per_page=100`);
  if (typeof activity === 'string') return unknown(activity);
  const pushes = activity.map((entry) => ({ actor: field(entry, 'actor', 'login'), at: field(entry, 'timestamp'), after: field(entry, 'after') }));
  return { author, label, pushes, head: sha };
}
