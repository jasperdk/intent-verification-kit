import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { canonicalDir, changesDir, isChangeId, loadChange, readIfExists } from '../change/load.js';
import { type MergedIntent, mergedIntents } from '../change/merged.js';
import { parseIntent } from '../intent/parse.js';
import type { Issue } from '../intent/types.js';
import { changeOutline, outline, type OutlineItem } from '../outline.js';
import { type CommandResult, requireProjectRoot, usageGuard, UsageError } from '../project.js';

export interface ShowOptions {
  cwd: string;
  name: string;
  json?: boolean;
}

interface Block {
  capability: string;
  source?: MergedIntent['source'];
  file?: string;
  issues?: Issue[];
  items: OutlineItem[];
}

const SEGMENT = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

/** The canonical intent text of a capability, or `null` when `name` is not one. */
function capabilityText(root: string, name: string): string | null {
  if (!name.split('/').every((segment) => SEGMENT.test(segment))) return null;
  return readIfExists(join(canonicalDir(root, name), 'intent.md'));
}

function isOpenChange(root: string, name: string): boolean {
  return isChangeId(name) && existsSync(join(changesDir(root), name, 'change.yaml'));
}

/**
 * A change's capability: the merged intent marked against the canonical one. When the
 * file has errors there is no merged intent to trust, so the canonical outline is shown
 * unmarked, with the issues.
 */
function changeBlock(merged: MergedIntent): Block {
  const canonical = merged.canonical === null ? null : parseIntent(merged.canonical);
  const broken = merged.issues.some((issue) => issue.level === 'error');
  const items = broken
    ? canonical === null
      ? []
      : outline(canonical)
    : changeOutline(canonical, parseIntent(merged.text));
  return { capability: merged.capability, source: merged.source, file: merged.file, issues: merged.issues, items };
}

function itemLines(items: OutlineItem[]): string[] {
  const column = (marker: string) => (marker === '' ? ' ' : marker);
  return items.flatMap((item) => [
    `${column(item.marker)} ${item.kind === 'criterion' ? 'Criterion' : 'Constraint'}: ${item.name}`,
    ...item.scenarios.map((s) => `${column(s.marker)}   Scenario: ${s.name}`),
  ]);
}

function blockLines(block: Block): string[] {
  const issues = (block.issues ?? []).map((issue) => {
    const where = issue.line === undefined ? block.file : `${block.file}:${issue.line}`;
    return `  ${where} ${issue.level} ${issue.code} ${issue.message}`;
  });
  return [block.capability, ...issues, ...itemLines(block.items)];
}

/**
 * The outline of a change or a capability. An open change wins over a capability of
 * the same name. Reads only: writes nothing.
 */
export function runShow(opts: ShowOptions): CommandResult {
  return usageGuard(() => {
    const root = requireProjectRoot(opts.cwd);
    const name = opts.name;
    const canonical = capabilityText(root, name);
    const lines: string[] = [];
    let value;

    if (isOpenChange(root, name)) {
      if (canonical !== null) lines.push(`"${name}" is both a change and a capability; showing the change.`);
      const blocks = mergedIntents(loadChange(root, name)).map(changeBlock);
      lines.push(...(blocks.length === 0 ? [`${name}: no intents`] : blocks.flatMap(blockLines)));
      value = {
        kind: 'change',
        name,
        capabilities: blocks.map((b) => ({ capability: b.capability, source: b.source, issues: b.issues, items: b.items })),
      };
    } else if (canonical !== null) {
      const block: Block = { capability: name, items: outline(parseIntent(canonical)) };
      lines.push(...blockLines(block));
      value = { kind: 'capability', name, capabilities: [{ capability: name, items: block.items }] };
    } else {
      throw new UsageError(`No open change or capability named "${name}"`);
    }

    return { exitCode: 0, stdout: opts.json ? JSON.stringify(value, null, 2) : lines.join('\n'), stderr: '' };
  });
}
