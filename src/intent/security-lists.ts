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
/** An item's text that ends open: "etc." (also without the full stop), "and so on", "…" or "...", before closing punctuation. */
const OPEN_END = /(?:\betc\b\.?|\band so on\b|…|\.\.\.)[\s.,;:!?)\]"'’”]*$/i;

/** True for the text of a list item that ends open. */
export const endsOpen = (text: string) => OPEN_END.test(text);

/**
 * What is wrong with the form of the two lists, at `level`: one list without the other, a
 * list with no text, a line that is not a list item, and an item that ends open. Nothing
 * for an intent that holds neither list. Only called at risk `high`.
 */
export function securityListIssues(doc: SectionDoc, level: Issue['level']): Issue[] {
  const found = SECURITY_LISTS.map((name) => ({ name, section: section(doc, name) }));
  if (found.every((list) => list.section === undefined)) return [];
  const issues: Issue[] = [];
  const add = (code: string, message: string, line: number) => issues.push({ level, code, message, line });

  for (const list of found) {
    if (list.section !== undefined) continue;
    const other = found.find((o) => o.section !== undefined)!;
    add(
      'security-list-missing',
      `"## ${other.name}" is written without "## ${list.name}": at risk "high" an intent that makes a security promise holds both lists, and one that makes none holds neither.`,
      other.section!.line,
    );
  }

  for (const { name, section: list } of found) {
    // A heading written twice is reported as such, and its lines cannot be told apart here.
    if (list === undefined || doc.duplicates.includes(name)) continue;
    // Comments do not count; their lines are kept, so every line keeps its number.
    const lines = list.body.replace(/<!--[\s\S]*?-->/g, (comment) => comment.replace(/[^\n]/g, '')).split('\n');
    if (lines.every((line) => line.trim() === '')) {
      add(
        'security-list-empty',
        `"## ${name}" holds no list line: name at least one, or delete both lists when the intent makes no security promise.`,
        list.line,
      );
      continue;
    }
    // The body ends at the section's last non-blank line.
    const first = list.endLine - lines.length + 1;
    lines.forEach((raw, index) => {
      if (raw.trim() === '') return;
      const item = LIST_ITEM.exec(raw);
      if (!item) {
        add('security-list-not-a-list', `"## ${name}" holds a line that is not a list item: write one thing per list line, starting with "- ".`, first + index);
      } else if (endsOpen(item[1])) {
        add(
          'security-list-open',
          `An item of "## ${name}" ends open (${OPEN_ENDINGS}): a list here is closed, so name each thing on a line of its own.`,
          first + index,
        );
      }
    });
  }
  return issues;
}
