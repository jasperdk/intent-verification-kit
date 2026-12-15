import type { Issue } from '../intent/types.js';
import { patternProblem } from '../guard/zones.js';

/**
 * The context file, `ivk/contexts/<context>/context.md`: what a context is for (Purpose),
 * its terms (Language) and the files of the repository that belong to it (Paths).
 *
 * ```markdown
 * # Context: billing
 * ## Purpose
 * ...
 * ## Language
 * - **Invoice:** a request for payment for one order.
 * ## Paths
 * - `src/billing/**`
 * ```
 *
 * Parsing never throws: what cannot be placed is reported by `contextFileIssues`.
 */

export const CONTEXT_FILE = 'context.md';
export const CONTEXT_SECTIONS = ['Purpose', 'Language', 'Paths'] as const;

export interface Term {
  term: string;
  meaning: string;
  line: number;
}

export interface ContextFile {
  purpose: string;
  terms: Term[];
  paths: Array<{ pattern: string; line: number }>;
  /** Lines under Language or Paths that are neither a term nor a pattern, with their section. */
  stray: Array<{ section: 'Language' | 'Paths'; text: string; line: number }>;
  /** The sections found, by name, with the line of their heading. */
  found: Map<string, { line: number; body: string[] }>;
}

const TERM = /^\s*[-*+]\s+\*\*(.+?):?\*\*:?\s*(.*)$/;
const PATH = /^\s*[-*+]\s+`([^`]+)`\s*$/;
const HEADING = /^##\s+(.+?)\s*#*\s*$/;

export function parseContextFile(text: string): ContextFile {
  const found = new Map<string, { line: number; body: string[]; start: number }>();
  let current: { line: number; body: string[]; start: number } | null = null;
  let fenced = false;
  text.split(/\r?\n/).forEach((raw, index) => {
    if (/^\s*(```|~~~)/.test(raw)) fenced = !fenced;
    const heading = fenced ? null : HEADING.exec(raw);
    if (heading && !raw.startsWith('###')) {
      const name = CONTEXT_SECTIONS.find((s) => s.toLowerCase() === heading[1].trim().toLowerCase()) ?? heading[1].trim();
      current = found.has(name) ? null : { line: index + 1, body: [], start: index + 2 };
      if (current) found.set(name, current);
      return;
    }
    current?.body.push(raw);
  });

  const lines = (name: string) => {
    const s = found.get(name);
    return s === undefined ? [] : s.body.map((text, i) => ({ text, line: s.start + i })).filter((l) => l.text.trim() !== '' && !/^\s*<!--.*-->\s*$/.test(l.text));
  };
  const terms: Term[] = [];
  const paths: ContextFile['paths'] = [];
  const stray: ContextFile['stray'] = [];
  for (const { text: line, line: n } of lines('Language')) {
    const m = TERM.exec(line);
    if (m && m[1].trim() !== '') terms.push({ term: m[1].trim(), meaning: m[2].trim(), line: n });
    else if (/^\s*[-*+]\s/.test(line)) stray.push({ section: 'Language', text: line.trim(), line: n });
  }
  for (const { text: line, line: n } of lines('Paths')) {
    const m = PATH.exec(line);
    if (m) paths.push({ pattern: m[1], line: n });
    else stray.push({ section: 'Paths', text: line.trim(), line: n });
  }
  return {
    purpose: lines('Purpose').map((l) => l.text).join('\n').trim(),
    terms,
    paths,
    stray,
    found: new Map([...found].map(([name, s]) => [name, { line: s.line, body: s.body }])),
  };
}

const invalid = (message: string, line?: number): Issue => ({
  level: 'error',
  code: 'context-file-invalid',
  message,
  ...(line === undefined ? {} : { line }),
});

/** What is missing or malformed in a context file. */
export function contextFileIssues(file: ContextFile): Issue[] {
  const issues: Issue[] = [];
  for (const name of CONTEXT_SECTIONS) {
    const s = file.found.get(name);
    if (s === undefined) issues.push(invalid(`"## ${name}" is required in a context file and is missing.`));
  }
  if (file.found.has('Purpose') && file.purpose === '') issues.push(invalid('"## Purpose" is empty.', file.found.get('Purpose')!.line));
  if (file.found.has('Language') && file.terms.length === 0) {
    issues.push(invalid('"## Language" names no term: write each as "- **<term>:** <meaning>".', file.found.get('Language')!.line));
  }
  if (file.found.has('Paths') && file.paths.length === 0) {
    issues.push(invalid('"## Paths" names no path: write each as "- `<pattern>`".', file.found.get('Paths')!.line));
  }
  for (const s of file.stray) {
    issues.push(
      invalid(
        s.section === 'Language'
          ? `"${s.text}" under "## Language" is not a term: write "- **<term>:** <meaning>".`
          : `"${s.text}" under "## Paths" is not a path: write "- \`<pattern>\`".`,
        s.line,
      ),
    );
  }
  for (const { pattern, line } of file.paths) {
    const problem = patternProblem(pattern);
    if (problem !== null) issues.push(invalid(`${problem}.`, line));
  }
  for (const t of file.terms) if (t.meaning === '') issues.push(invalid(`The term "${t.term}" has no meaning.`, t.line));
  return issues;
}
