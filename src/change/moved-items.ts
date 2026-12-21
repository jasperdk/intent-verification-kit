import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { INTENT_SCHEMA } from '../intent/intent-file.js';
import { parseSections } from '../intent/sections.js';
import type { Issue } from '../intent/types.js';
import { namedItems } from './binding.js';
import { ownerNext } from '../hints.js';
import { changesDir } from './load.js';

/**
 * A named item an archive moved (archive-keeps-main-green): an outcome or a constraint the
 * archived change's intent added, altered or removed. An open change whose delta names that
 * item no longer applies to the canonical text; when the archive is dated on or after the
 * change's `created`, the change is corrected after the archive ("A named item is still
 * bound"), so `validate` reports the error as the warning `delta-item-moved`.
 */
export interface MovedItem {
  capability: string;
  /** The section, as the archived intent names it, such as `Outcomes`. */
  section: string;
  name: string;
  /** The archived change. */
  by: string;
  /** The archive's date, `YYYY-MM-DD`, from its folder name. */
  on: string;
}

export const MOVED_CODE = 'delta-item-moved';
const MOVABLE = new Set(['delta-item-missing', 'delta-item-exists']);
const ARCHIVE_FOLDER = /^(\d{4}-\d{2}-\d{2})-(.+)$/;
const normalise = (text: string) => text.replace(/\s+/g, ' ').trim().toLowerCase();

/** The `created` date of an open change (`YYYY-MM-DD`), or null when its `change.yaml` has none. */
export function createdOf(root: string, id: string): string | null {
  const file = join(changesDir(root), id, 'change.yaml');
  if (!existsSync(file)) return null;
  try {
    const created = (parse(readFileSync(file, 'utf8')) as { created?: unknown } | null)?.created;
    const text = created instanceof Date ? created.toISOString().slice(0, 10) : typeof created === 'string' ? created : null;
    return text !== null && /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : null;
  } catch {
    return null;
  }
}

/** The named items of the intents of every archived change, with its date. */
export function archivedMoves(root: string): MovedItem[] {
  const archive = join(changesDir(root), 'archive');
  if (!existsSync(archive)) return [];
  const moves: MovedItem[] = [];
  for (const folder of readdirSync(archive, { withFileTypes: true })) {
    const dated = ARCHIVE_FOLDER.exec(folder.name);
    if (!folder.isDirectory() || dated === null) continue;
    const intents = join(archive, folder.name, 'intents');
    if (!existsSync(intents)) continue;
    for (const cap of readdirSync(intents, { withFileTypes: true })) {
      if (!cap.isDirectory()) continue;
      const add = (section: string, name: string) => moves.push({ capability: cap.name, section, name, by: dated[2], on: dated[1] });
      const delta = join(intents, cap.name, 'delta.md');
      if (existsSync(delta)) for (const { section, name } of namedItems(readFileSync(delta, 'utf8'), INTENT_SCHEMA)) add(section, name);
      const whole = join(intents, cap.name, 'intent.md');
      if (existsSync(whole)) {
        for (const section of parseSections(readFileSync(whole, 'utf8'), INTENT_SCHEMA).sections) {
          for (const item of section.items ?? []) add(section.name, item.name);
        }
      }
    }
  }
  return moves.sort((a, b) => b.on.localeCompare(a.on) || a.by.localeCompare(b.by));
}

/** The newest archive dated on or after `created` that moved the item, or null. */
export function movedSince(moves: MovedItem[], created: string | null, capability: string, section: string, name: string): MovedItem | null {
  if (created === null) return null;
  return (
    moves.find(
      (m) =>
        m.on >= created &&
        m.capability === capability &&
        normalise(m.section) === normalise(section) &&
        normalise(m.name) === normalise(name),
    ) ?? null
  );
}

/** The item a `delta-item-missing` or `delta-item-exists` message is about: its kind, name and section. */
export function itemOfDeltaIssue(message: string): { kind: string; name: string; section: string } | null {
  const m = /^(.+?) "(.+)" (?:cannot be \w+: it is not in|already exists in) "## (.+?)"/.exec(message);
  return m === null ? null : { kind: m[1], name: m[2], section: m[3] };
}

/** The names a criterion of a spec delta serves, from its `Serves:` line. */
function servedBy(specDelta: string, criterion: string): string[] {
  const lines = specDelta.split(/\r?\n/);
  const start = lines.findIndex((line) => {
    const m = /^###\s+Criterion:\s*(.+?)\s*$/.exec(line);
    return m !== null && normalise(m[1]) === normalise(criterion);
  });
  if (start < 0) return [];
  for (const line of lines.slice(start + 1)) {
    if (/^#{1,3}\s/.test(line)) break;
    const m = /^Serves:\s*(.+)$/.exec(line.trim());
    if (m) return m[1].split(',').map((s) => s.trim()).filter(Boolean);
  }
  return [];
}

const what = (move: MovedItem) => `the archive of ${move.by} (${move.on})`;

/**
 * The issues of a delta of open change `id` for `capability`, with each `delta-item-missing`
 * or `delta-item-exists` on an item an archive moved since the change was created, or on a
 * criterion that serves such an item, turned into the warning `delta-item-moved`. The other
 * issues are as they were.
 */
export function withMovedItems(
  root: string,
  id: string,
  capability: string,
  folder: 'intents' | 'specs',
  deltaText: string,
  issues: Issue[],
  moves: MovedItem[] = archivedMoves(root),
): Issue[] {
  if (!issues.some((issue) => MOVABLE.has(issue.code))) return issues;
  const created = createdOf(root, id);
  return issues.map((issue) => {
    if (!MOVABLE.has(issue.code) || issue.level !== 'error') return issue;
    const item = itemOfDeltaIssue(issue.message);
    if (item === null) return issue;
    if (folder === 'intents') {
      const move = movedSince(moves, created, capability, item.section, item.name);
      if (move === null) return issue;
      return {
        ...issue,
        level: 'warning',
        code: MOVED_CODE,
        message: `${item.kind} "${item.name}" was moved by ${what(move)}, on or after ${id} was created (${created}): ${issue.message}`,
      };
    }
    // A criterion of the spec delta: moved when it serves a named item an archive moved.
    const served = servedBy(deltaText, item.name)
      .map((name) => ['Outcomes', 'Constraints'].map((section) => movedSince(moves, created, capability, section, name)).find((m) => m !== null) ?? null)
      .find((m) => m !== null);
    if (served === undefined || served === null) return issue;
    return {
      ...issue,
      level: 'warning',
      code: MOVED_CODE,
      message: `${item.kind} "${item.name}" serves "${served.name}", which was moved by ${what(served)}, on or after ${id} was created (${created}): ${issue.message}`,
    };
  });
}

/** The `delta-item-moved` warnings of an open change, as `validate` gives them for its delta files. */
export function movedItemsOf(issues: Array<{ path: string; issues: Issue[] }>, id: string): Array<{ path: string; issue: Issue }> {
  const prefix = `ivk/changes/${id}/`;
  return issues.flatMap((report) =>
    report.path.startsWith(prefix) ? report.issues.filter((issue) => issue.code === MOVED_CODE).map((issue) => ({ path: report.path, issue })) : [],
  );
}

/**
 * Why an open change cannot be verified while its delta names an item an archive moved: the
 * delta no longer applies, so nothing is run on a text it was not written for. Undefined when
 * no `delta-item-moved` warning is among the reports.
 */
export function movedRefusal(id: string, reports: Array<{ path: string; issues: Issue[] }>): { refusal: string; hint: string } | undefined {
  const moved = movedItemsOf(reports, id);
  if (moved.length === 0) return undefined;
  const lines = moved.map(({ path, issue }) => `${issue.line === undefined ? path : `${path}:${issue.line}`} ${issue.code} ${issue.message}`);
  return {
    refusal: [...lines, `${id}: its delta names an item an archive moved, so it no longer applies to the canonical text; no check was run`].join('\n'),
    hint: ownerNext(`have ivk/changes/${id}/intents/ corrected to fit the canonical text, then ivk approve ${id}`),
  };
}

/** `withMovedItems` for the issues of a file named by its project-relative path; other files' issues are as they were. */
export function withMovedItemsAt(root: string, path: string | null, issues: Issue[]): Issue[] {
  const m = path === null ? null : /^ivk\/changes\/([^/]+)\/(intents|specs)\/(.+)\/delta\.md$/.exec(path);
  if (m === null || m[1] === 'archive') return issues;
  let text = '';
  try {
    text = readFileSync(join(root, path!), 'utf8');
  } catch {
    // Without the text a criterion's Serves line is not read: the issue stays as it is.
  }
  return withMovedItems(root, m[1], m[3].split('/').pop()!, m[2] as 'intents' | 'specs', text, issues);
}
