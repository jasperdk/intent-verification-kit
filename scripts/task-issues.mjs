#!/usr/bin/env node
// Create or update one GitHub issue per task of an open change.
//
// Usage: node scripts/task-issues.mjs <change> [--repo <owner/name>] [--dry-run]
//
// Run it from the project root. Titles and task text come from
// openintend/changes/<change>/tasks.md (sections "## <n>. <title>"). Dependencies,
// owned files, a note and labels come from the optional
// openintend/changes/<change>/issues.yaml, which no approval covers:
//
//   labels: [enhancement]          # added when an issue is created; never removed
//   tasks:
//     2:
//       depends_on: [1]            # task numbers; shown as the looked-up issue numbers
//       owns: [src/x.ts, README.md]
//       note: Free text shown under the task.
//
// An issue belongs to a task when its body carries the marker
// "<!-- openintend-task: <change>/<n> -->" or, for issues written by hand before
// this script, its title starts with "<change> <n>/<total>: ". Open issues are
// updated when their title or body differs; closed issues are left alone; missing
// issues are created. Running it twice changes nothing the second time. It never
// assigns an issue: assignment starts a worker.
//
// Workflow rules are not copied into issues; each issue links to CLAUDE.md.
// Exit codes: 0 done, 1 a gh call failed, 2 wrong usage or a broken file.

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const USAGE = 'usage: node scripts/task-issues.mjs <change> [--repo <owner/name>] [--dry-run]';
const TASK_KEYS = new Set(['depends_on', 'owns', 'note']);
const TOP_KEYS = new Set(['labels', 'tasks']);

class UsageError extends Error {}

/** Numbered sections of tasks.md: `## <n>. <title>`, ignoring headings in fences. */
export function parseTasks(text) {
  const tasks = [];
  let fence = null;
  let current = null;
  for (const line of text.replace(/\r\n/g, '\n').split('\n')) {
    const f = /^\s*(```+|~~~+)/.exec(line);
    if (f) {
      if (fence === null) fence = f[1];
      else if (f[1][0] === fence[0] && f[1].length >= fence.length) fence = null;
    }
    const heading = fence === null && !f ? /^## (\d+)\.\s+(.+?)\s*$/.exec(line) : null;
    if (heading) {
      current = { number: Number(heading[1]), title: heading[2], lines: [] };
      tasks.push(current);
    } else if (fence === null && !f && /^#{1,2} /.test(line)) {
      current = null;
    } else if (current) {
      current.lines.push(line);
    }
  }
  return tasks.map(({ number, title, lines }) => ({ number, title, text: lines.join('\n').trim() }));
}

/** issues.yaml checked against the tasks; throws UsageError naming the problem. */
export function parseMeta(text, tasks) {
  const doc = text === null ? {} : (parse(text) ?? {});
  if (typeof doc !== 'object' || Array.isArray(doc)) throw new UsageError('issues.yaml: expected a mapping');
  for (const key of Object.keys(doc)) {
    if (!TOP_KEYS.has(key)) throw new UsageError(`issues.yaml: unknown key "${key}"`);
  }
  const labels = doc.labels ?? [];
  if (!Array.isArray(labels) || labels.some((l) => typeof l !== 'string')) {
    throw new UsageError('issues.yaml: labels must be a list of names');
  }
  const numbers = new Set(tasks.map((t) => t.number));
  const meta = new Map();
  for (const [key, value] of Object.entries(doc.tasks ?? {})) {
    const n = Number(key);
    if (!numbers.has(n)) throw new UsageError(`issues.yaml: task ${key} is not in tasks.md`);
    const entry = value ?? {};
    for (const k of Object.keys(entry)) {
      if (!TASK_KEYS.has(k)) throw new UsageError(`issues.yaml: task ${key}: unknown key "${k}"`);
    }
    const depends = entry.depends_on ?? [];
    const owns = entry.owns ?? [];
    if (!Array.isArray(depends) || !Array.isArray(owns)) {
      throw new UsageError(`issues.yaml: task ${key}: depends_on and owns must be lists`);
    }
    for (const d of depends) {
      if (!numbers.has(Number(d))) throw new UsageError(`issues.yaml: task ${key} depends on task ${d}, which is not in tasks.md`);
    }
    if (entry.note !== undefined && typeof entry.note !== 'string') {
      throw new UsageError(`issues.yaml: task ${key}: note must be text`);
    }
    meta.set(n, { depends_on: depends.map(Number), owns: owns.map(String), note: entry.note });
  }
  return { labels, meta };
}

export const marker = (change, n) => `<!-- openintend-task: ${change}/${n} -->`;
export const issueTitle = (change, task, total) => `${change} ${task.number}/${total}: ${task.title}`;

/** The body of a task's issue. `numbers` maps task numbers to issue numbers found so far. */
export function issueBody({ change, repo, task, total, meta = {}, numbers }) {
  const base = `https://github.com/${repo}`;
  const dir = `openintend/changes/${change}`;
  const lines = [
    marker(change, task.number),
    `Task ${task.number} of ${total} of the OpenIntend change [\`${change}\`](${base}/tree/HEAD/${dir}).`,
    '',
    `How to work on it: [CLAUDE.md](${base}/blob/HEAD/CLAUDE.md). ` +
      `The intents and the design are in the change folder; section ${task.number} of ` +
      `[\`tasks.md\`](${base}/blob/HEAD/${dir}/tasks.md) is this task.`,
  ];
  const depends = meta.depends_on ?? [];
  if (depends.length > 0) {
    const refs = depends.map((d) => (numbers.has(d) ? `#${numbers.get(d)}` : `task ${d} (no issue yet)`));
    lines.push('', `Depends on: ${refs.join(', ')}`);
  }
  lines.push('', '## The task', '', task.text || '_No text in tasks.md._');
  if (meta.note) lines.push('', meta.note.trim());
  const owns = meta.owns ?? [];
  if (owns.length > 0) {
    lines.push('', '## Files this task owns', '', ...owns.map((p) => `- \`${p}\``));
  }
  lines.push('', `_Generated by \`scripts/task-issues.mjs\`; edit \`tasks.md\` or \`${dir}/issues.yaml\` and run it again instead of editing this issue._`);
  return `${lines.join('\n')}\n`;
}

/**
 * Which existing issue belongs to each task: the marker first, then the title shape.
 * `pages` yields arrays of issues; each page is matched and dropped, so only the
 * matching issues are kept. Pull requests are skipped.
 */
export function match(change, tasks, pages) {
  const escaped = change.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const byMarker = new Map();
  const byTitle = new Map();
  for (const page of pages) {
    for (const issue of page) {
      if (issue.pull_request) continue;
      for (const task of tasks) {
        const n = task.number;
        if (!byMarker.has(n) && (issue.body ?? '').includes(marker(change, n))) byMarker.set(n, issue);
        else if (!byTitle.has(n) && new RegExp(`^${escaped} ${n}/\\d+: `).test(issue.title)) byTitle.set(n, issue);
      }
    }
  }
  const found = new Map();
  for (const task of tasks) {
    const issue = byMarker.get(task.number) ?? byTitle.get(task.number);
    if (issue) found.set(task.number, { ...issue, state: String(issue.state).toUpperCase() });
  }
  return found;
}

const PER_PAGE = 100;

/** Every issue of the repository, one page of the REST API at a time. */
function* issuePages(repo) {
  for (let page = 1; ; page++) {
    const items = JSON.parse(gh(['api', `repos/${repo}/issues?state=all&per_page=${PER_PAGE}&page=${page}`]));
    yield items;
    if (items.length < PER_PAGE) return;
  }
}

function args(argv) {
  const out = { change: undefined, repo: undefined, dryRun: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dry-run') out.dryRun = true;
    else if (a === '--repo') {
      out.repo = argv[++i];
      if (!out.repo || !/^[\w.-]+\/[\w.-]+$/.test(out.repo)) throw new UsageError(`--repo needs <owner/name>\n${USAGE}`);
    } else if (a.startsWith('-')) throw new UsageError(`unknown option ${a}\n${USAGE}`);
    else if (out.change === undefined) out.change = a;
    else throw new UsageError(`unexpected argument ${a}\n${USAGE}`);
  }
  if (!out.change) throw new UsageError(USAGE);
  return out;
}

function gh(argv, input) {
  // A page of 100 issues with long bodies can exceed the 1 MiB default.
  return execFileSync('gh', argv, {
    encoding: 'utf8',
    input,
    stdio: ['pipe', 'pipe', 'inherit'],
    maxBuffer: 256 * 1024 * 1024,
  });
}

export function main(argv, root = process.cwd(), log = console.log) {
  const opts = args(argv);
  const dir = join(root, 'openintend', 'changes', opts.change);
  if (opts.change === 'archive' || !existsSync(join(dir, 'tasks.md'))) {
    throw new UsageError(`no open change "${opts.change}" with a tasks.md under openintend/changes/`);
  }
  const tasks = parseTasks(readFileSync(join(dir, 'tasks.md'), 'utf8'));
  if (tasks.length === 0) throw new UsageError(`tasks.md of "${opts.change}" has no tasks ("## <n>. <title>")`);
  const metaPath = join(dir, 'issues.yaml');
  const { labels, meta } = parseMeta(existsSync(metaPath) ? readFileSync(metaPath, 'utf8') : null, tasks);

  const repo = opts.repo ?? JSON.parse(gh(['repo', 'view', '--json', 'nameWithOwner'])).nameWithOwner;
  // Read every page before creating anything: an issue past the first page still counts.
  const found = match(opts.change, tasks, issuePages(repo));
  const total = tasks.length;
  const numbers = new Map([...found].map(([n, i]) => [n, i.number]));
  const body = (task) => issueBody({ change: opts.change, repo, task, total, meta: meta.get(task.number), numbers });

  // Create the missing issues first, so every dependency has a number to show.
  const created = [];
  for (const task of tasks) {
    if (found.has(task.number)) continue;
    const title = issueTitle(opts.change, task, total);
    if (opts.dryRun) {
      log(`would create "${title}"`);
      created.push(task);
      continue;
    }
    const labelArgs = labels.flatMap((l) => ['--label', l]);
    const url = gh(['issue', 'create', '--repo', repo, '--title', title, '--body-file', '-', ...labelArgs], body(task));
    const number = Number(/(\d+)\s*$/.exec(url.trim())?.[1]);
    numbers.set(task.number, number);
    found.set(task.number, { number, title, body: body(task), state: 'OPEN', fresh: true });
    created.push(task);
    log(`created #${number} "${title}"`);
  }

  // Then bring every open issue up to date, including ones just created.
  for (const task of tasks) {
    const want = { title: issueTitle(opts.change, task, total), body: body(task) };
    const issue = found.get(task.number);
    if (!issue) {
      log(want.body);
      continue;
    }
    if (issue.state !== 'OPEN') {
      log(`#${issue.number} is closed; left alone`);
      continue;
    }
    if (issue.title === want.title && issue.body === want.body) {
      if (!issue.fresh) log(`#${issue.number} unchanged`);
      continue;
    }
    log(`${opts.dryRun ? 'would update' : 'updated'} #${issue.number} "${want.title}"`);
    if (opts.dryRun) log(want.body);
    else gh(['issue', 'edit', String(issue.number), '--repo', repo, '--title', want.title, '--body-file', '-'], want.body);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    if (error instanceof UsageError) {
      console.error(error.message);
      process.exit(2);
    }
    console.error(error.message);
    process.exit(1);
  }
}
