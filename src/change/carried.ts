import { createHash } from 'node:crypto';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { defaultBranch } from '../archive/default-branch.js';
import { INTENT_SCHEMA } from '../intent/intent-file.js';
import { parseSectionDelta } from '../intent/section-delta.js';
import { parseSections, section } from '../intent/sections.js';
import { itemText } from './binding.js';
import { type DigestContent, readDigestContent } from './digest.js';
import { approvalHash, intentFiles } from './hashes.js';
import { approvedChange, canonicalInHistory, git } from './history.js';
import { type Approval, canonicalDir, type Change, readIfExists } from './load.js';
import { carryEdits } from './merge3.js';

/**
 * carried-edits: whether a change's intent files differ from what its approval was given
 * on only by the edits of other archives, each carried word for word (see `merge3.ts`).
 * Everything here only reads, and answers `null` whenever the answer is not a clear yes:
 * the gate then closes as before.
 *
 * An archive counts only when it is on the default branch (`origin/HEAD`, read from git,
 * never the working tree) or, where `Change.archives` names a project, in that project
 * (the guard names the base branch's checkout); when its change was `flow: 2` with an
 * intent approval; and when its ledger line there gives the canonical text it wrote.
 */

/** One archive's edit, carried into a change. */
export interface CarriedEdit {
  /** The archived change the edit came from. */
  from: string;
  capability: string;
  /** The item the edit is in (`Outcome "O"`), or `intent.md` for a complete intent. */
  item: string;
  removed: string;
  added: string;
}

/** An archive that may be carried from, for the capabilities asked about. */
interface Trusted {
  id: string;
  folder: string;
  /** The canonical intent it replaced, by capability: what its `before.yaml` holds. */
  before: Map<string, string | null>;
  /** The sha256 of the canonical intent it wrote, by capability: what its ledger line holds. */
  after: Map<string, string | null>;
}

const ARCHIVE = 'ivk/changes/archive';
const LEDGER = 'ivk/ledger.jsonl';
const sha = (text: string) => createHash('sha256').update(Buffer.from(text, 'utf8')).digest('hex');

/** Where trusted archives are read from: paths are project-relative. */
interface Source {
  /** The archive folders, with the capabilities under each one's `intents/`. */
  folders(): Map<string, string[]>;
  read(path: string): string | null;
}

function folderSource(project: string): Source {
  return {
    folders() {
      const out = new Map<string, string[]>();
      const dir = join(project, ARCHIVE);
      if (!existsSync(dir)) return out;
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        if (!entry.isDirectory()) continue;
        const intents = join(dir, entry.name, 'intents');
        const capabilities: string[] = [];
        const walk = (at: string, prefix: string) => {
          for (const child of readdirSync(at, { withFileTypes: true })) {
            if (!child.isDirectory()) continue;
            const name = `${prefix}${child.name}`;
            capabilities.push(name);
            walk(join(at, child.name), `${name}/`);
          }
        };
        if (existsSync(intents)) walk(intents, '');
        out.set(entry.name, capabilities);
      }
      return out;
    },
    read: (path) => readIfExists(join(project, path)),
  };
}

function branchSource(root: string, ref: string): Source {
  return {
    folders() {
      const out = new Map<string, string[]>();
      const listed = git(root, ['ls-tree', '-r', '-z', '--name-only', '--full-name', ref, '--', `./${ARCHIVE}/`]);
      if (listed === null) return out;
      const prefix = git(root, ['rev-parse', '--show-prefix'])?.trim() ?? '';
      for (const path of listed.split('\0').filter(Boolean)) {
        const rest = path.slice(`${prefix}${ARCHIVE}/`.length);
        const [folder, kind, ...parts] = rest.split('/');
        if (!out.has(folder)) out.set(folder, []);
        if (kind === 'intents' && parts.length >= 2) {
          const capability = parts.slice(0, -1).join('/');
          if (!out.get(folder)!.includes(capability)) out.get(folder)!.push(capability);
        }
      }
      return out;
    },
    read: (path) => git(root, ['show', `${ref}:./${path}`]),
  };
}

/** The archives that touched some capabilities, as the trusted source holds them. */
function trustedArchives(change: Change, capabilities: string[]): Trusted[] {
  let source: Source;
  if (change.archives !== undefined) source = folderSource(change.archives);
  else {
    const ref = defaultBranch(change.root)?.commit ?? null;
    if (ref === null) return [];
    source = branchSource(change.root, ref);
  }
  const lines = (source.read(LEDGER) ?? '').split('\n').flatMap((line) => {
    try {
      const data = JSON.parse(line) as Record<string, unknown>;
      return data && data.type === 'archive' ? [data] : [];
    } catch {
      return [];
    }
  });
  const found: Trusted[] = [];
  for (const [folder, touched] of source.folders()) {
    if (!/^\d{4}-\d{2}-\d{2}-/.test(folder) || !touched.some((c) => capabilities.includes(c))) continue;
    const id = folder.slice(11);
    try {
      const yaml = parse(source.read(`${ARCHIVE}/${folder}/change.yaml`) ?? '') as Record<string, unknown> | null;
      const approvals = yaml?.approvals;
      if (yaml?.flow !== 2 || !Array.isArray(approvals) || !approvals.some((a) => (a as { step?: unknown })?.step === 'intent')) continue;
      const before = parse(source.read(`${ARCHIVE}/${folder}/before.yaml`) ?? '') as { capabilities?: unknown } | null;
      const line = lines.filter((l) => l.id === id && l.date === folder.slice(0, 10)).at(-1);
      const content = (line?.content ?? null) as Record<string, { intent?: unknown } | undefined> | null;
      if (!Array.isArray(before?.capabilities) || content === null) continue;
      const trusted: Trusted = { id, folder, before: new Map(), after: new Map() };
      for (const entry of before.capabilities as Array<{ capability?: unknown; files?: Record<string, unknown> }>) {
        const capability = entry?.capability;
        const text = entry?.files?.['intent.md'];
        const hash = typeof capability === 'string' ? content[capability]?.intent : undefined;
        if (typeof capability !== 'string' || !(typeof text === 'string' || text === null)) continue;
        if (!(typeof hash === 'string' || hash === null)) continue;
        trusted.before.set(capability, text);
        trusted.after.set(capability, hash);
      }
      found.push(trusted);
    } catch {
      continue;
    }
  }
  return found;
}

/**
 * The archives that took one capability's canonical intent from `start` to `end`, each
 * with the text before and after it; `null` when no single chain of trusted archives does.
 */
function chainOf(capability: string, start: string, end: string, trusted: Trusted[]): Array<{ id: string; from: string; to: string }> | null {
  const steps: Array<{ id: string; from: string; to: string }> = [];
  const used = new Set<string>();
  let text = start;
  while (text !== end) {
    const next = trusted.filter((t) => !used.has(t.folder) && t.before.get(capability) === text);
    if (next.length !== 1) return null;
    const archive = next[0];
    used.add(archive.folder);
    const hash = archive.after.get(capability);
    if (typeof hash !== 'string') return null;
    const candidates = new Set(
      [...trusted.filter((t) => t !== archive).map((t) => t.before.get(capability)), end].filter(
        (t): t is string => typeof t === 'string' && sha(t) === hash,
      ),
    );
    if (candidates.size !== 1) return null;
    const to = [...candidates][0];
    steps.push({ id: archive.id, from: text, to });
    text = to;
  }
  return steps;
}

const kindOf = (name: string) =>
  INTENT_SCHEMA.sections.find((s) => s.name.toLowerCase() === name.trim().toLowerCase())?.item?.kind ?? name;

/** One archive's step applied to a delta: the new delta text and the edits carried, or null. */
function carryIntoDelta(delta: string, from: string, to: string, id: string, capability: string): { text: string; edits: CarriedEdit[] } | null {
  const lines = delta.split('\n');
  const edits: CarriedEdit[] = [];
  const replacements: Array<{ line: number; endLine: number; text: string }> = [];
  for (const operation of parseSectionDelta(delta, INTENT_SCHEMA).operations) {
    if (operation.kind === 'replace') {
      const body = (text: string) => section(parseSections(text, INTENT_SCHEMA), operation.section)?.body ?? null;
      if (body(from) !== body(to)) return null;
      continue;
    }
    for (const item of operation.items) {
      const was = itemText(from, INTENT_SCHEMA, operation.section, item.name);
      const is = itemText(to, INTENT_SCHEMA, operation.section, item.name);
      if (was === is) continue;
      if (operation.action === 'REMOVED' || was === null || is === null) return null;
      const own = lines.slice(item.line - 1, item.endLine).join('\n');
      const carried = carryEdits(was, own, is);
      if (carried === null) return null;
      const name = `${kindOf(operation.section)} "${item.name}"`;
      edits.push(...carried.edits.map((edit) => ({ from: id, capability, item: name, ...edit })));
      replacements.push({ line: item.line, endLine: item.endLine, text: carried.text });
    }
  }
  for (const r of replacements.sort((a, b) => b.line - a.line)) lines.splice(r.line - 1, r.endLine - r.line + 1, ...r.text.split('\n'));
  return { text: lines.join('\n'), edits };
}

const textOf = (content: DigestContent | null): string | null => (typeof content === 'string' ? content : null);

/**
 * The edits of other archives that a change's intent files carry, beyond what its
 * approval was given on, when that is all they differ by: the facts of `change.yaml`, the
 * capabilities and the kinds of their files are as approved, and every edit was carried
 * word for word. `null` otherwise, or when it cannot be told.
 */
export function carriedSince(change: Change, approval: Approval): CarriedEdit[] | null {
  try {
    const history = change.history ?? change.root;
    const approved = approvedChange(change, approval, history);
    if (approved === null || approvalHash(change, approved.files) !== approval.digest) return null;
    const now = intentFiles(change);
    const sameShape =
      now.length === approved.files.length &&
      now.every((f, i) => {
        const then = approved.files[i];
        return f.capability === then.capability && (f.intent === null) === (then.intent === null) && (f.delta === null) === (then.delta === null);
      });
    if (!sameShape || typeof approval.base !== 'string') return null;
    const capabilities = now.map((f) => f.capability);
    const start = canonicalInHistory(history, approval.base, capabilities);
    if (start === null) return null;
    const trusted = trustedArchives(change, capabilities);
    const edits: CarriedEdit[] = [];
    for (const [i, files] of now.entries()) {
      const { capability } = files;
      const then = approved.files[i];
      const first = textOf(start.get(capability) ?? null);
      const last = textOf(readDigestContent(join(canonicalDir(change.root, capability), 'intent.md')));
      const complete = then.intent !== null;
      let text = textOf(complete ? then.intent : then.delta);
      const target = textOf(complete ? files.intent : files.delta);
      if (text === null || target === null) return null;
      if (first !== last) {
        if (first === null || last === null) return null;
        const steps = chainOf(capability, first, last, trusted);
        if (steps === null) return null;
        for (const step of steps) {
          if (complete) {
            const carried = carryEdits(step.from, text, step.to);
            if (carried === null) return null;
            edits.push(...carried.edits.map((edit) => ({ from: step.id, capability, item: 'intent.md', ...edit })));
            text = carried.text;
          } else {
            const carried = carryIntoDelta(text, step.from, step.to, step.id, capability);
            if (carried === null) return null;
            edits.push(...carried.edits);
            text = carried.text;
          }
        }
      }
      if (text !== target) return null;
    }
    return edits.length > 0 ? edits : null;
  } catch {
    return null;
  }
}
