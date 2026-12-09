// The documentation of this repository: `README.md` and the pages under `docs/`
// outside `docs/superpowers/` (dated history, not documentation).
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

export const REPO = join(import.meta.dirname, '..', '..');

/** A file of this repository, with Windows line endings made plain. */
export function repoFile(path: string): string {
  return readFileSync(join(REPO, path), 'utf8').replace(/\r\n/g, '\n');
}

/** Every documentation page under `docs/`, as repository-relative paths, sorted. */
export function docPages(): string[] {
  const found: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(join(REPO, dir), { withFileTypes: true })) {
      const path = `${dir}/${entry.name}`;
      if (entry.isDirectory()) {
        if (path !== 'docs/superpowers') walk(path);
      } else if (entry.name.endsWith('.md')) found.push(relative(REPO, join(REPO, path)).split('\\').join('/'));
    }
  };
  walk('docs');
  return found.sort();
}

/** The README and every documentation page, joined: the documentation as a whole. */
export function documentation(): string {
  return ['README.md', ...docPages()].map(repoFile).join('\n\n');
}

/** The text under a heading of `markdown`, up to the next heading of the same or a higher level. */
export function section(markdown: string, heading: string): string {
  const start = markdown.indexOf(`${heading}\n`);
  if (start === -1) return '';
  const level = /^#+/.exec(heading)?.[0].length ?? 2;
  const rest = markdown.slice(start + heading.length + 1);
  const next = new RegExp(`^#{1,${level}} `, 'm');
  let fence = false;
  let offset = 0;
  for (const line of rest.split('\n')) {
    if (/^\s*```/.test(line)) fence = !fence;
    else if (!fence && next.test(line)) break;
    offset += line.length + 1;
  }
  return markdown.slice(start, start + heading.length + 1 + offset);
}

/** GitHub's anchor for a heading's text. */
export function slug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/\s/g, '-');
}

/** The anchors of a Markdown file: one per heading outside fenced blocks, numbered as GitHub numbers repeats. */
export function anchors(markdown: string): Set<string> {
  const seen = new Map<string, number>();
  const found = new Set<string>();
  let fence = false;
  for (const line of markdown.split('\n')) {
    if (/^\s*```/.test(line)) {
      fence = !fence;
      continue;
    }
    const heading = fence ? null : /^#{1,6} (.*)$/.exec(line);
    if (!heading) continue;
    const base = slug(heading[1].trim());
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    found.add(n === 0 ? base : `${base}-${n}`);
  }
  return found;
}

/** The link targets of a Markdown file, outside fenced blocks, with the line they are on. */
export function links(markdown: string): { target: string; line: number }[] {
  const found: { target: string; line: number }[] = [];
  let fence = false;
  markdown.split('\n').forEach((line, i) => {
    if (/^\s*```/.test(line)) {
      fence = !fence;
      return;
    }
    if (fence) return;
    for (const m of line.replace(/`[^`]*`/g, '').matchAll(/\]\(([^)\s]+)\)/g)) found.push({ target: m[1], line: i + 1 });
  });
  return found;
}
