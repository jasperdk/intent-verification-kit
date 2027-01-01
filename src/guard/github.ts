import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import type { FileAsked } from './owner-file.js';
import type { Asked } from './owners.js';
import { REQUEST_LABEL, type RequestAsked, type RequestFacts } from './request.js';

/** Every page of a list \`gh api\` gives for \`path\`, asked in \`cwd\`, or why it cannot be had. */
function ghPages(env: NodeJS.ProcessEnv, cwd: string, path: string): unknown[] | string {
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
}

const text = (value: unknown) => (typeof value === 'string' ? value : '');
const field = (entry: unknown, ...keys: string[]): string => {
  let at: unknown = entry;
  for (const key of keys) at = (at as Record<string, unknown> | null | undefined)?.[key];
  return text(at);
};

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
  const head = (pr.head ?? {}) as Record<string, unknown>;
  const author = text((pr.user as Record<string, unknown> | undefined)?.login);
  const sha = text(head.sha);
  const ref = text(head.ref);
  const headRepo = text((head.repo as Record<string, unknown> | undefined)?.full_name);
  if (author === '' || sha === '' || ref === '') return unknown('the event of the workflow run does not say who opened the pull request or what it holds');
  if (headRepo.toLowerCase() !== repo.toLowerCase()) {
    return unknown(`the pull request comes from another repository (${headRepo || 'one GitHub does not name'}), and GitHub records the pushes to its branch there`);
  }

  const pages = (path: string) => ghPages(env, cwd, path);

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

/** The one question the guard asks GitHub about a request (risk-policy-origin). */
export const REQUEST_QUERY = `query($owner: String!, $name: String!, $number: Int!) {
  repository(owner: $owner, name: $name) {
    nameWithOwner
    label(name: "${REQUEST_LABEL}") { createdAt updatedAt }
    issueOrPullRequest(number: $number) {
      __typename
      ... on Issue {
        title createdAt lastEditedAt state stateReason
        editor { login }
        repository { nameWithOwner }
        labels(first: 100) { nodes { name } pageInfo { hasNextPage } }
        timelineItems(first: 100, itemTypes: [LABELED_EVENT, UNLABELED_EVENT, RENAMED_TITLE_EVENT]) {
          nodes {
            __typename
            ... on LabeledEvent { createdAt actor { login } label { name } }
            ... on UnlabeledEvent { createdAt actor { login } label { name } }
            ... on RenamedTitleEvent { createdAt actor { login } }
          }
          pageInfo { hasNextPage }
        }
        userContentEdits(first: 100) { nodes { editedAt editor { login } } pageInfo { hasNextPage } }
      }
      ... on PullRequest { repository { nameWithOwner } }
    }
  }
}`;

/** GitHub's answer to `REQUEST_QUERY` as the guard needs it, for the base repository `repo`. Never throws. */
export function requestFactsOf(answer: unknown, repo: string): RequestAsked {
  const at = (value: unknown, ...keys: string[]): unknown => {
    let here = value;
    for (const key of keys) here = (here as Record<string, unknown> | null | undefined)?.[key];
    return here;
  };
  const text = (value: unknown) => (typeof value === 'string' ? value : '');
  const errors = at(answer, 'errors');
  if (Array.isArray(errors) && errors.length > 0) return { unknown: `GitHub answered with an error: ${text(at(errors[0], 'message')).split('\n')[0]}` };
  const repository = at(answer, 'data', 'repository');
  if (repository === null || typeof repository !== 'object') return { unknown: 'GitHub does not answer for the repository' };
  const item = at(repository, 'issueOrPullRequest') as Record<string, unknown> | null | undefined;
  const label = at(repository, 'label');
  const facts: RequestFacts = {
    kind: null,
    repository: '',
    baseRepository: repo,
    title: '',
    createdAt: '',
    state: 'OPEN',
    stateReason: null,
    labels: [],
    label: label !== null && typeof label === 'object' ? { createdAt: text(at(label, 'createdAt')), updatedAt: text(at(label, 'updatedAt')) } : null,
    events: [],
    edits: [],
  };
  if (item === null || item === undefined) return facts;
  const kind = text(item.__typename);
  facts.repository = text(at(item, 'repository', 'nameWithOwner'));
  if (kind !== 'Issue') return { ...facts, kind: kind === 'PullRequest' ? 'PullRequest' : null };
  const nodes = (value: unknown): unknown[] | null => (at(value, 'pageInfo', 'hasNextPage') === false && Array.isArray(at(value, 'nodes')) ? (at(value, 'nodes') as unknown[]) : null);
  const labels = nodes(item.labels);
  const timeline = nodes(item.timelineItems);
  const edits = nodes(item.userContentEdits);
  if (labels === null || timeline === null || edits === null) return { unknown: 'GitHub gives more labels, events or edits of it than the guard reads, or none it can read' };
  facts.kind = 'Issue';
  facts.title = text(item.title);
  facts.createdAt = text(item.createdAt);
  facts.state = item.state === 'CLOSED' ? 'CLOSED' : 'OPEN';
  facts.stateReason = typeof item.stateReason === 'string' ? item.stateReason : null;
  facts.labels = labels.map((l) => text(at(l, 'name')));
  for (const node of timeline) {
    const type = text(at(node, '__typename'));
    const entry = { actor: text(at(node, 'actor', 'login')), at: text(at(node, 'createdAt')) };
    if (type === 'LabeledEvent' || type === 'UnlabeledEvent') {
      facts.events.push({ type: type === 'LabeledEvent' ? 'labeled' : 'unlabeled', label: text(at(node, 'label', 'name')), ...entry });
    } else if (type === 'RenamedTitleEvent') facts.edits.push({ what: 'title', ...entry });
  }
  // The list of edits holds the text as it was opened too, at the time it was opened: that is no change.
  for (const node of edits) {
    const editedAt = text(at(node, 'editedAt'));
    if (editedAt !== '' && editedAt === facts.createdAt) continue;
    facts.edits.push({ what: 'text', actor: text(at(node, 'editor', 'login')), at: editedAt });
  }
  // The issue's own last edit counts too, should a revision be missing from the list (one deleted
  // from the history, say): who GitHub says made it, or nobody it names, which no owner is.
  const lastEditedAt = text(item.lastEditedAt);
  if (lastEditedAt !== '' && !facts.edits.some((e) => e.what === 'text' && e.at === lastEditedAt)) {
    facts.edits.push({ what: 'text', actor: text(at(item, 'editor', 'login')), at: lastEditedAt });
  }
  return facts;
}

/**
 * What GitHub says about request `number` of the repository the workflow runs for
 * (`GITHUB_REPOSITORY`, which GitHub sets), asked with `gh api graphql` in `cwd` with the token
 * the workflow hands it. Never throws: what cannot be had is `unknown`, with the reason.
 */
export function askRequest(env: NodeJS.ProcessEnv, cwd: string, number: number): RequestAsked {
  const repo = env.GITHUB_REPOSITORY ?? '';
  const m = /^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/.exec(repo);
  if (m === null) return { unknown: 'GITHUB_REPOSITORY does not name a repository' };
  const r = spawnSync('gh', ['api', 'graphql', '-f', `query=${REQUEST_QUERY}`, '-F', `owner=${m[1]}`, '-F', `name=${m[2]}`, '-F', `number=${number}`], {
    cwd,
    env: { ...env, GH_PROMPT_DISABLED: '1', GH_NO_UPDATE_NOTIFIER: '1' },
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
    timeout: 60_000,
  });
  if ((r.error as NodeJS.ErrnoException | undefined)?.code === 'ENOENT') return { unknown: 'the gh program is not installed' };
  if (r.error || r.status !== 0) return { unknown: `gh api graphql failed: ${(r.stderr || r.error?.message || 'no answer').trim().split('\n')[0]}` };
  try {
    return requestFactsOf(JSON.parse(r.stdout), repo);
  } catch {
    return { unknown: 'gh api graphql did not answer with JSON' };
  }
}


/** The one question about a pull request's reviews the guard asks (owner-file-review). */
export const FILE_REVIEWS_QUERY = `query($owner: String!, $name: String!, $number: Int!) {
  repository(owner: $owner, name: $name) {
    pullRequest(number: $number) {
      reviews(first: 100) {
        nodes { databaseId url state submittedAt lastEditedAt author { login } editor { login } commit { oid } }
        pageInfo { hasNextPage }
      }
    }
  }
}`;

/**
 * What GitHub says about the pull request a guard workflow run judges, for the owner-file route
 * (owner-file-review): who opened it, its head, base and the default branch from the run's event;
 * the pushes to its branch (the repository's activity); its reviews (one GraphQL question); and
 * whether an active rule on its base branch requires a branch to be up to date before it merges
 * (the rules of the branch, readable with read access). Asked with \`gh\` in \`cwd\` with the
 * workflow's read-only token. Never throws: what cannot be had is \`unknown\`, with the reason.
 */
export function askOwnerFile(env: NodeJS.ProcessEnv, cwd: string): FileAsked {
  const unknown = (reason: string): FileAsked => ({ unknown: reason });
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
  const m = /^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/.exec(repo);
  if (m === null) return unknown('GITHUB_REPOSITORY does not name a repository');
  const author = field(pr, 'user', 'login');
  const head = field(pr, 'head', 'sha');
  const ref = field(pr, 'head', 'ref');
  const base = field(pr, 'base', 'ref');
  const defaultBranch = field(event, 'repository', 'default_branch');
  const headRepo = field(pr, 'head', 'repo', 'full_name');
  if (author === '' || head === '' || ref === '' || base === '' || defaultBranch === '') {
    return unknown('the event of the workflow run does not say who opened the pull request, what it holds, where it goes or which branch is the default');
  }
  if (headRepo.toLowerCase() !== repo.toLowerCase()) {
    return unknown(`the pull request comes from another repository (${headRepo || 'one GitHub does not name'}), and GitHub records the pushes to its branch there`);
  }

  const activity = ghPages(env, cwd, `repos/${repo}/activity?ref=${encodeURIComponent(`refs/heads/${ref}`)}&per_page=100`);
  if (typeof activity === 'string') return unknown(activity);
  const pushes = activity.map((entry) => ({ actor: field(entry, 'actor', 'login'), at: field(entry, 'timestamp'), after: field(entry, 'after') }));

  const r = spawnSync('gh', ['api', 'graphql', '-f', `query=${FILE_REVIEWS_QUERY}`, '-F', `owner=${m[1]}`, '-F', `name=${m[2]}`, '-F', `number=${number}`], {
    cwd,
    env: { ...env, GH_PROMPT_DISABLED: '1', GH_NO_UPDATE_NOTIFIER: '1' },
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
    timeout: 60_000,
  });
  if ((r.error as NodeJS.ErrnoException | undefined)?.code === 'ENOENT') return unknown('the gh program is not installed');
  if (r.error || r.status !== 0) return unknown(`gh api graphql failed: ${(r.stderr || r.error?.message || 'no answer').trim().split('\n')[0]}`);
  let answer: unknown;
  try {
    answer = JSON.parse(r.stdout);
  } catch {
    return unknown('gh api graphql did not answer with JSON');
  }
  const block = (answer as { data?: { repository?: { pullRequest?: { reviews?: { nodes?: unknown; pageInfo?: { hasNextPage?: unknown } } } } } } | null)?.data
    ?.repository?.pullRequest?.reviews;
  if (block === undefined || !Array.isArray(block.nodes) || block.pageInfo?.hasNextPage !== false) {
    return unknown('GitHub gives more reviews of the pull request than the guard reads, or none it can read');
  }
  const reviews = (block.nodes as unknown[]).map((node) => {
    const id = (node as { databaseId?: unknown } | null)?.databaseId;
    const editor = field(node, 'editor', 'login');
    const editedAt = field(node, 'lastEditedAt');
    return {
      id: typeof id === 'number' ? id : 0,
      url: field(node, 'url'),
      login: field(node, 'author', 'login'),
      state: field(node, 'state'),
      commit: field(node, 'commit', 'oid'),
      submittedAt: field(node, 'submittedAt'),
      body: '',
      editor: editor === '' ? null : editor,
      editedAt: editedAt === '' ? null : editedAt,
    };
  });

  const rules = ghPages(env, cwd, `repos/${repo}/rules/branches/${encodeURIComponent(base)}?per_page=100`);
  if (typeof rules === 'string') return unknown(rules);
  const upToDate = rules.some(
    (rule) =>
      field(rule, 'type') === 'required_status_checks' &&
      (rule as { parameters?: { strict_required_status_checks_policy?: unknown } } | null)?.parameters?.strict_required_status_checks_policy === true,
  );
  return { author, pushes, head, reviews, base, defaultBranch, upToDate };
}
