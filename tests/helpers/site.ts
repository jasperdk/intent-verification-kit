// The landing page in `site/`, read for its tests. Everything is read when a test asks
// for it, so a missing file fails that test and not the loading of the test file.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { REPO } from './docs.js';

export interface Settings {
  command: string;
  repository: string;
  address: string;
  announced: boolean;
}

/** One recorded command of the handover example: what was typed, what was printed, the exit code. */
export interface Excerpt {
  command: string;
  output: string;
  exit: number;
  /** True when the output goes on after the lines shown. */
  cut?: boolean;
}
export type Excerpts = Record<string, Excerpt>;

interface Generator {
  render(settings?: Settings): string;
}

export const site = (path: string): string => readFileSync(join(REPO, 'site', path), 'utf8').replace(/\r\n/g, '\n');
export const siteHas = (path: string): boolean => existsSync(join(REPO, 'site', path));
export const settings = (): Settings => JSON.parse(site('settings.json')) as Settings;
export const page = (): string => site('public/index.html');

export async function generator(): Promise<Generator> {
  return (await import(pathToFileURL(join(REPO, 'site/generate.mjs')).href)) as Generator;
}

/** The text of a piece of HTML: no tags, plain characters, single spaces. */
export function textOf(html: string): string {
  return html
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

/** The inner HTML of every `<tag>` in `html` (tags that do not nest in themselves). */
export const elements = (html: string, tag: string): string[] =>
  [...html.matchAll(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, 'g'))].map((m) => m[1]);

/** The section with this id. */
export function sectionOf(html: string, id: string): string {
  const found = new RegExp(`<section id="${id}"[\\s\\S]*?</section>`).exec(html);
  if (!found) throw new Error(`no section "${id}" on the page`);
  return found[0];
}

/** `text` with the tool's command, under either of its names, written as `command`. */
export const named = (text: string, command: string): string =>
  text.replace(/\b(?:openintend|ivk)(?= (?:--|[a-z]))/g, command);
