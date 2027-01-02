import { canonicalLabel } from '../context/layout.js';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { writeAtomic } from '../atomic.js';
import { git, gitBytes } from '../change/history.js';
import { canonicalDir, readBytesIfExists, readIfExists } from '../change/load.js';
import { lineHash, type PublishedContent, rechain } from '../ledger.js';
import { defaultBranch } from './default-branch.js';
import { ledgerFile } from './publish.js';

/**
 * A branch that archived and then merged the default branch: put the branch's own
 * ledger lines after the default branch's, with the hash each holds of the line before
 * it. Nothing else is written, so the archive stands. It is refused when the default
 * branch published a capability the branch published too, or when that cannot be told.
 */
export interface Follow {
  /** `nothing`: there is nothing to put in order, or nothing to tell it by. */
  outcome: 'nothing' | 'followed' | 'refused';
  refusals: string[];
  /** The default branch, when it can be read. */
  branch: string | null;
  /** The branch can still follow once it merged the newest default branch; otherwise it starts over. */
  mergeFirst?: boolean;
}

interface Line {
  raw: string;
  type: string;
  id: string;
  content: Record<string, PublishedContent> | null;
  prev: unknown;
}

/**
 * The ledger's lines without git's conflict markers. Text between `|||||||` and
 * `=======` is what both sides started from, so it is no line of either.
 */
function ledgerTexts(text: string): string[] {
  const lines: string[] = [];
  let started = false;
  for (const line of text.split(/\r?\n/)) {
    if (/^\|{7}( |$)/.test(line)) started = true;
    else if (/^={7}$/.test(line)) started = false;
    else if (!started && !/^(<{7}|>{7})( |$)/.test(line) && line.trim() !== '') lines.push(line);
  }
  return lines;
}

const isMap = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value);
const isContent = (value: unknown): value is Record<string, PublishedContent> =>
  isMap(value) &&
  Object.keys(value).length > 0 &&
  Object.values(value).every((c) => isMap(c) && typeof c.spec === 'string' && (c.intent === null || typeof c.intent === 'string'));

/** A line as the ledger's own reader tells it; any line that is not read has no type and no content. */
function lineOf(raw: string): Line {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    data = null;
  }
  const entry = isMap(data) ? data : {};
  return {
    raw,
    type: entry.v === 3 && typeof entry.type === 'string' ? entry.type : '',
    id: String(entry.id ?? entry.change ?? ''),
    content: isContent(entry.content) ? entry.content : null,
    prev: entry.prev,
  };
}

/** Whether every line that says what comes before it is right, as `ledger --check` reads the chain. */
function inOrder(lines: Line[]): boolean {
  let chained = false;
  return lines.every((line, i) => {
    if (line.prev === undefined) return !chained;
    chained = true;
    return line.prev === (i === 0 ? null : lineHash(lines[i - 1].raw));
  });
}

/** The lines of `lines` that are not in `known`, and how many of `known` are missing, each line counted as often as it stands. */
function without(lines: string[], known: string[]): { rest: string[]; missing: number } {
  const left = new Map<string, number>();
  for (const line of known) left.set(line, (left.get(line) ?? 0) + 1);
  const rest = lines.filter((line) => {
    const n = left.get(line) ?? 0;
    if (n > 0) left.set(line, n - 1);
    return n === 0;
  });
  return { rest, missing: [...left.values()].reduce((sum, n) => sum + n, 0) };
}

const sha = (bytes: Buffer | null) => (bytes === null ? null : createHash('sha256').update(bytes).digest('hex'));

export function followDefaultBranch(root: string, id: string): Follow {
  const found = defaultBranch(root);
  const branch = found?.name ?? null;
  // Git is given the commit, never the name (strict-base).
  const tip = found?.commit ?? '';
  const nothing: Follow = { outcome: 'nothing', refusals: [], branch };
  const refuse = (refusals: string[], mergeFirst = false): Follow => ({ outcome: 'refused', refusals, branch, mergeFirst });
  const text = readIfExists(ledgerFile(root));
  if (text === null || branch === null) return nothing;

  const texts = ledgerTexts(text);
  const ledgerAt = (commit: string) => gitBytes(root, ['show', `${commit}:./ivk/ledger.jsonl`])?.toString('utf8') ?? '';
  const theirs = ledgerAt(tip);
  const theirLines = ledgerTexts(theirs).map(lineOf);
  const archiveOf = (line: Line) => line.type === 'archive' && line.id === id;
  // The archive is not this branch's own: it is on the default branch, or there is none.
  if (theirLines.some(archiveOf) || !texts.map(lineOf).some(archiveOf)) return nothing;

  // What the branch holds of the default branch: in HEAD, or in the merge that is under way.
  const holds = (commit: string) => git(root, ['merge-base', '--is-ancestor', tip, commit]) !== null;
  const merging = git(root, ['rev-parse', '--verify', '--quiet', 'MERGE_HEAD'])?.trim();
  const merged = holds('HEAD') || (merging !== undefined && merging !== '' && holds(merging));
  const conflicted = text.split(/\r?\n/).some((line) => /^(<{7}|>{7}|\|{7})( |$)/.test(line));
  const point = merged ? tip : git(root, ['merge-base', tip, 'HEAD'])?.trim();
  const held = point === undefined ? [] : ledgerTexts(ledgerAt(point));
  if (!conflicted && held.every((line, i) => texts[i] === line) && inOrder(texts.map(lineOf))) return nothing;
  if (!merged) return refuse([`the ledger is out of order and this branch does not hold the newest ${branch}: merge ${branch} into this branch first`], true);

  const { rest, missing } = without(texts, theirLines.map((line) => line.raw));
  if (missing > 0) return refuse([`${missing} line(s) of ${branch} are missing in ivk/ledger.jsonl, or not as they are there`]);
  const own = rest.map(lineOf);

  // What the default branch added since the archive was made: every line after the one the branch's first line followed.
  const refusals: string[] = [];
  const first = own[0];
  const after = first.prev === null ? 0 : theirLines.findIndex((line) => lineHash(line.raw) === first.prev) + 1;
  if (first.prev !== null && after === 0) {
    return refuse([`the line the archive line of ${first.id} followed is no line of ${branch}, so what ${branch} added since cannot be told`]);
  }
  for (const line of own) {
    if (line.type !== 'verdict' && line.content === null) refusals.push(`the ledger line of ${line.id || 'a change'} on this branch does not say what it published`);
  }
  const key = (capability: string) => capability.toLowerCase();
  const published = new Map(own.flatMap((line) => Object.keys(line.content ?? {}).map((capability) => [key(capability), capability] as const)));
  const shared = new Set<string>();
  for (const line of theirLines.slice(after)) {
    if (line.type === 'verdict') continue;
    if (line.content === null) {
      refusals.push(`the ledger line of ${line.id || 'a change'} on ${branch} does not say what it published`);
      continue;
    }
    for (const capability of Object.keys(line.content)) {
      if (!published.has(key(capability))) continue;
      shared.add(key(capability));
      refusals.push(`${branch} published ${capability} too, with ${line.id}`);
    }
  }
  // The canonical files are still what the branch published: the later line of two counts.
  const latest = new Map(own.flatMap((line) => Object.entries(line.content ?? {})));
  for (const [capability, content] of latest) {
    // A merge of two published texts is neither: the shared capability is already named.
    if (shared.has(key(capability))) continue;
    for (const name of ['intent', 'spec'] as const) {
      if (sha(readBytesIfExists(join(canonicalDir(root, capability), `${name}.md`))) !== content[name]) {
        refusals.push(`${canonicalLabel(root, capability)}/${name}.md is not what this branch published`);
      }
    }
  }
  if (refusals.length > 0) return refuse(refusals);

  // The default branch's bytes, then the branch's own lines, of which only `prev` changes.
  const base = theirs === '' || theirs.endsWith('\n') ? theirs : `${theirs}\n`;
  writeAtomic(ledgerFile(root), `${base}${rechain(base, own.map((line) => line.raw).join('\n'))}\n`);
  return { outcome: 'followed', refusals: [], branch };
}

/** How to start over after a refusal, in the order that loses nothing. */
export function startOver(id: string, branch: string): string {
  return (
    `1) leave the merge: git merge --abort, or when it is committed, go back to the commit before it, on a new branch from that commit when the merge was pushed; ` +
    `2) run ivk archive ${id} --undo, then commit with git add -A ivk; ` +
    `3) merge ${branch}, then run ivk verify ${id} and ivk archive ${id}. ` +
    `Taking the archive back before the merge is left would lose what ${branch} published`
  );
}
