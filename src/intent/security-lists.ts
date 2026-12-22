import { section, type SectionDoc } from './sections.js';
import type { Issue } from './types.js';

/*
 * The two lists of a security promise (security-promise-lists): what an intent promises
 * to protect, and what it does not. Writing either one marks the intent as making such a
 * promise. Their form is checked, never their content: whether a line names a real asset
 * is for the person who approves the intent.
 */

export const PROTECTED = 'What Is Protected';
export const NOT_PROTECTED = 'What Is Not Protected';
export const SECURITY_LISTS = [PROTECTED, NOT_PROTECTED] as const;

/** How an open ending is written, as the messages and the guidance name it. */
export const OPEN_ENDINGS = '"etc.", "and so on" or "…"';

/** A Markdown list item on one line, indented or not, with text after its marker. */
const LIST_ITEM = /^[ \t]*(?:[-*+]|\d+[.)])[ \t]+(\S.*)$/;
/**
 * An item's text that ends open: "etc." (also without the full stop), "and so on", "…" or "...", before closing
 * punctuation. "etc" counts only as a word of its own: after "/", "\\", ".", "-", "_" or "~" it names a path, such as "/etc".
 */
const OPEN_END = /(?:(?<![/\\._~-])\betc\b\.?|\band so on\b|…|\.\.\.)[\s.,;:!?)\]"'’”]*$/i;

/** True for the text of a list item that ends open. */
export const endsOpen = (text: string) => OPEN_END.test(text);

/** Where a list's text comes from: a section of an intent, or a REPLACED operation of a delta. No line when it has none to give. */
export interface ListSource {
  line?: number;
  /** The last non-blank line of the list; with `line`. */
  endLine?: number;
  body: string;
  /** Written twice: reported as such, and its lines cannot be told apart. */
  duplicate?: boolean;
}

/**
 * What is wrong with the form of the two lists, at `level`: one list without the other, a
 * list with no text, a line that is not a list item, and an item that ends open. Nothing
 * for an intent that holds neither list. Only called at risk `high`.
 */
export function securityListIssues(doc: SectionDoc, level: Issue['level']): Issue[] {
  return listIssues(
    SECURITY_LISTS.map((name) => {
      const found = section(doc, name);
      return { name, source: found && { ...found, duplicate: doc.duplicates.includes(found.name) } };
    }),
    level,
  );
}

/**
 * The same issues for the merged intent of a delta (review of #771): a list the delta replaces is
 * judged on its REPLACED operation, so each issue names its line in delta.md; a list the canonical
 * intent gives has no line there, and its issues say they are in the merged intent.
 */
export function deltaSecurityListIssues(
  mergedDoc: SectionDoc,
  replaced: ReadonlyMap<string, { line: number; endLine: number; body: string }>,
  level: Issue['level'],
  suffix: string,
): Issue[] {
  const key = (name: string) => name.toLowerCase();
  return listIssues(
    SECURITY_LISTS.map((name) => {
      const own = replaced.get(key(name));
      if (own) return { name, source: own };
      const found = section(mergedDoc, name);
      return { name, source: found && { body: found.body, duplicate: mergedDoc.duplicates.includes(found.name) } };
    }),
    level,
  ).map((issue) => (issue.line === undefined ? { ...issue, message: issue.message + suffix } : issue));
}

function listIssues(found: Array<{ name: string; source: ListSource | undefined }>, level: Issue['level']): Issue[] {
  if (found.every((list) => list.source === undefined)) return [];
  const issues: Issue[] = [];
  const add = (code: string, message: string, line: number | undefined) =>
    issues.push({ level, code, message, ...(line === undefined ? {} : { line }) });

  for (const list of found) {
    if (list.source !== undefined) continue;
    const other = found.find((o) => o.source !== undefined)!;
    add(
      'security-list-missing',
      `"## ${other.name}" is written without "## ${list.name}": at risk "high" an intent that makes a security promise holds both lists, and one that makes none holds neither.`,
      other.source!.line,
    );
  }

  for (const { name, source } of found) {
    if (source === undefined || source.duplicate) continue;
    // Comments do not count; their lines are kept, so every line keeps its number.
    const lines = source.body.replace(/<!--[\s\S]*?-->/g, (comment) => comment.replace(/[^\n]/g, '')).split('\n');
    if (lines.every((line) => line.trim() === '')) {
      add(
        'security-list-empty',
        `"## ${name}" holds no list line: name at least one, or delete both lists when the intent makes no security promise.`,
        source.line,
      );
      continue;
    }
    // The body ends at the list's last non-blank line.
    const first = source.endLine === undefined ? undefined : source.endLine - lines.length + 1;
    lines.forEach((raw, index) => {
      if (raw.trim() === '') return;
      const at = first === undefined ? undefined : first + index;
      const item = LIST_ITEM.exec(raw);
      if (!item) {
        add('security-list-not-a-list', `"## ${name}" holds a line that is not a list item: write one thing per list line, starting with "- ".`, at);
      } else if (endsOpen(item[1])) {
        add(
          'security-list-open',
          `An item of "## ${name}" ends open (${OPEN_ENDINGS}): a list here is closed, so name each thing on a line of its own.`,
          at,
        );
      }
    });
  }
  return issues;
}
