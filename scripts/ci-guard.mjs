#!/usr/bin/env node
// CI guard for the rules in CLAUDE.md that are "never broken".
//
// It compares a pull request (head) with the commit it branched from (base) and
// refuses when the pull request
//   A. closes a gate that was open (an approved file of an open change was edited).
//      For a change with `flow: 2` only the `intent` gate counts: its spec, design
//      and tasks are the agent's to edit, and later gates move with verify runs;
//   B. changes the approvals or reviews (for `flow: 2`, acceptances) of an
//      open change, or
//   C. changes the ledger, a canonical intent or spec, or the archive other than by
//      `openintend archive`. A verdict line in the ledger is always a finding: only
//      the owner records one, with `openintend verdict`; or
//   D. removes or alters an event in the `loop.yaml` of an open change. Appending
//      events is what `openintend loop` and `openintend block` do, and passes.
//
// Usage: node scripts/ci-guard.mjs <base-ref>     (after `npm run build`)
// GUARD_ALLOW_OWNER_STEP=1 reports the findings as notices and exits 0: for a
// pull request that carries the owner's own approval, acceptance or review.

import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const STEPS = ['intent', 'design', 'tasks', 'fidelity', 'archive'];
/** The gate of a `flow: 2` change that an edit must not close. */
const FLOW2_STEPS = ['intent'];
const CHANGES = 'openintend/changes';
const ARCHIVE = `${CHANGES}/archive`;
const INTENTS = 'openintend/intents';
const LEDGER = 'openintend/ledger.jsonl';

/** Every file under root/rel with its content, keyed by project-relative path. */
function files(root, rel) {
  const out = new Map();
  const walk = (path) => {
    const abs = join(root, path);
    if (!existsSync(abs)) return;
    for (const entry of readdirSync(abs, { withFileTypes: true })) {
      const child = `${path}/${entry.name}`;
      if (entry.isDirectory()) walk(child);
      else if (entry.isFile()) out.set(child, readFileSync(join(root, child), 'utf8'));
    }
  };
  walk(rel);
  return out;
}

/** Paths that were added, removed or changed between two file maps. */
function changed(before, after) {
  const paths = new Set([...before.keys(), ...after.keys()]);
  return [...paths].filter((p) => before.get(p) !== after.get(p)).sort();
}

function read(root, path) {
  const abs = join(root, path);
  return existsSync(abs) ? readFileSync(abs, 'utf8') : '';
}

function openChanges(root) {
  const dir = join(root, CHANGES);
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && e.name !== 'archive')
    .map((e) => e.name)
    .filter((id) => existsSync(join(dir, id, 'change.yaml')))
    .sort();
}

function gate(bin, root, id, step) {
  const r = spawnSync('node', [bin, 'gate', id, step, '--json'], { cwd: root, encoding: 'utf8' });
  try {
    const out = JSON.parse(r.stdout);
    return { open: out.open === true, reason: out.reason ?? '' };
  } catch {
    return { open: false, reason: (r.stderr || r.stdout || 'gate could not be read').trim() };
  }
}

/** The `approvals` or `reviews` list of a change.yaml, as comparable text. */
function recorded(root, id, key) {
  const text = read(root, `${CHANGES}/${id}/change.yaml`);
  if (!text) return '[]';
  try {
    const value = parse(text)?.[key];
    return JSON.stringify(Array.isArray(value) ? value : value == null ? [] : value);
  } catch {
    return `unreadable: ${text}`;
  }
}

/** True when a change.yaml says `flow: 2`, read as src/change/load.ts reads it. */
function isFlow2(root, id) {
  try {
    return parse(read(root, `${CHANGES}/${id}/change.yaml`))?.flow === 2;
  } catch {
    return false;
  }
}

/** The events of a loop.yaml, each as comparable text: [] without the file, null when it does not read. */
function loopEvents(root, path) {
  const text = read(root, path);
  if (!text.trim()) return [];
  try {
    const events = parse(text)?.events;
    if (events == null) return [];
    return Array.isArray(events) ? events.map((event) => JSON.stringify(event)) : null;
  } catch {
    return null;
  }
}

/** The change ID of a ledger line and whether it is a verdict. */
function ledgerLine(line) {
  try {
    const entry = JSON.parse(line);
    return { id: String(entry.id ?? entry.change ?? ''), verdict: entry?.type === 'verdict' };
  } catch {
    return { id: '', verdict: false };
  }
}

/**
 * Compare two project folders.
 * @param {{ base: string, head: string, bin: string, allowOwnerStep?: boolean }} opts
 * @returns {{ violations: string[], notices: string[] }}
 */
export function guard({ base, head, bin, allowOwnerStep = false }) {
  const found = [];
  const baseOpen = openChanges(base);
  const headOpen = openChanges(head);

  // A. A gate that was open stays open.
  for (const id of baseOpen.filter((c) => headOpen.includes(c))) {
    for (const step of isFlow2(base, id) ? FLOW2_STEPS : STEPS) {
      if (!gate(bin, base, id, step).open) continue;
      const now = gate(bin, head, id, step);
      if (!now.open) {
        found.push(
          `${id}: the "${step}" gate was open and is now closed (${now.reason}). ` +
            'Approved files of an open change are never edited; say what looks wrong instead.',
        );
      }
    }
  }

  // B. Approvals, acceptances and reviews are recorded by the owner only.
  for (const id of headOpen) {
    for (const key of ['approvals', 'reviews']) {
      if (recorded(base, id, key) !== recorded(head, id, key)) {
        found.push(
          `${CHANGES}/${id}/change.yaml: ${key} changed. ` +
            'Only the repository owner records an approval, an acceptance or a review.',
        );
      }
    }
    const dir = `${CHANGES}/${id}/reviews`;
    for (const path of changed(files(base, dir), files(head, dir))) {
      const what = isFlow2(head, id) ? 'acceptance records are written only by "openintend accept"' : 'review records are written only by "openintend fidelity --review"';
      found.push(`${path}: ${what}.`);
    }
  }

  // D. The loop record of an open change only grows: the events it had stay as they were.
  for (const id of baseOpen.filter((c) => headOpen.includes(c))) {
    const path = `${CHANGES}/${id}/loop.yaml`;
    const was = loopEvents(base, path);
    // A base file that does not read is not this pull request's doing.
    if (was === null || was.length === 0) continue;
    const now = loopEvents(head, path);
    const kept = now !== null && was.every((event, i) => now[i] === event);
    if (!kept) {
      found.push(
        `${path}: an event recorded earlier was removed or changed. The loop record is written only by ` +
          '"openintend loop" and "openintend block", which append to it.',
      );
    }
  }

  // C. The ledger, canonical intents and the archive change only through `openintend archive`.
  const archiveDirs = (root) =>
    existsSync(join(root, ARCHIVE))
      ? readdirSync(join(root, ARCHIVE), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name)
      : [];
  const baseArchive = archiveDirs(base);
  /** Changes this pull request archived: change ID -> its new archive folder. */
  const archived = new Map();
  for (const id of baseOpen.filter((c) => !headOpen.includes(c))) {
    const folder = archiveDirs(head).find(
      (name) => !baseArchive.includes(name) && /^\d{4}-\d{2}-\d{2}-/.test(name) && name.slice(11) === id,
    );
    if (folder) archived.set(id, `${ARCHIVE}/${folder}`);
  }

  const before = read(base, LEDGER);
  const after = read(head, LEDGER);
  const added = [];
  if (after !== before) {
    if (!after.startsWith(before)) {
      found.push(`${LEDGER}: earlier lines were changed. The ledger is append-only and never edited by hand.`);
    } else {
      for (const line of after.slice(before.length).split('\n').filter((l) => l.trim())) {
        const { id, verdict } = ledgerLine(line);
        if (verdict) {
          found.push(`${LEDGER}: a verdict on "${id}" was added. Only the repository owner records a verdict, with "openintend verdict".`);
          continue;
        }
        added.push(id);
        if (!archived.has(id)) {
          found.push(`${LEDGER}: line for "${id}" was added without archiving that change in this pull request.`);
        }
      }
    }
  }
  for (const id of archived.keys()) {
    if (added.filter((a) => a === id).length !== 1) {
      found.push(`${LEDGER}: "${id}" was moved to the archive without exactly one new ledger line.`);
    }
  }

  const newFolders = [...archived.values()];
  for (const path of changed(files(base, ARCHIVE), files(head, ARCHIVE))) {
    if (!newFolders.some((folder) => path.startsWith(`${folder}/`))) {
      found.push(`${path}: changed outside an archive. Archived changes are never edited by hand.`);
    }
  }

  for (const path of changed(files(base, INTENTS), files(head, INTENTS))) {
    // `archive` writes <capability>/intent.md and <capability>/capability.yaml, and for
    // a `flow: 2` change <capability>/spec.md, from the change's intents/ and specs/.
    const name = path.slice(path.lastIndexOf('/') + 1);
    const capability = ['intent.md', 'spec.md', 'capability.yaml'].includes(name)
      ? path.slice(INTENTS.length + 1, -(name.length + 1))
      : null;
    const sources = { 'intent.md': ['intents'], 'spec.md': ['specs'], 'capability.yaml': ['intents', 'specs'] }[name];
    const published =
      capability !== null &&
      newFolders.some((folder) =>
        sources.some((dir) =>
          [dir === 'specs' ? 'spec.md' : 'intent.md', 'delta.md'].some((file) =>
            existsSync(join(head, folder, dir, capability, file)),
          ),
        ),
      );
    if (!published) {
      found.push(
        `${path}: changed outside an archive. Canonical intents and specs are written only by "openintend archive".`,
      );
    }
  }

  return allowOwnerStep ? { violations: [], notices: found } : { violations: found, notices: [] };
}

function main(argv) {
  const ref = argv[0];
  if (!ref) {
    console.error('Usage: node scripts/ci-guard.mjs <base-ref>');
    return 2;
  }
  const head = fileURLToPath(new URL('..', import.meta.url));
  const git = (...args) => execFileSync('git', args, { cwd: head, encoding: 'utf8' }).trim();
  let base;
  try {
    const sha = git('merge-base', ref, 'HEAD');
    base = join(realpathSync(mkdtempSync(join(tmpdir(), 'openintend-guard-'))), 'base');
    git('worktree', 'add', '--detach', '--quiet', base, sha);
  } catch (error) {
    console.error(`Cannot check out the base "${ref}": ${error.message}`);
    return 2;
  }
  try {
    const { violations, notices } = guard({
      base,
      head,
      bin: join(head, 'bin/openintend.js'),
      allowOwnerStep: process.env.GUARD_ALLOW_OWNER_STEP === '1',
    });
    const inActions = process.env.GITHUB_ACTIONS === 'true';
    for (const line of notices) console.log(inActions ? `::notice::${line}` : `notice: ${line}`);
    for (const line of violations) console.log(inActions ? `::error::${line}` : `error: ${line}`);
    if (notices.length > 0) console.log(`${notices.length} finding(s) allowed as an owner step.`);
    if (violations.length > 0) {
      console.log(
        `${violations.length} workflow rule violation(s). See "Rules that are never broken" in CLAUDE.md. ` +
          'If this pull request carries the owner\'s own approval, acceptance or review, the owner adds the label "owner-step".',
      );
      return 1;
    }
    console.log('Workflow guard: ok');
    return 0;
  } finally {
    try {
      git('worktree', 'remove', '--force', base);
    } catch {
      rmSync(base, { recursive: true, force: true });
    }
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
