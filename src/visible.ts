/**
 * Text a person reads in a terminal or a CI log, with every character that could act on the
 * screen or hide from the reader shown as a visible mark (untrusted-pull-requests): control
 * characters other than a line feed and a tab, DEL, the soft hyphen, zero-width and
 * direction characters, and the byte order mark. A mark names the character: `‹U+202E›`.
 * The joiners U+200C and U+200D stay as they are: emoji and some scripts need them.
 */

const MARKED = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u00ad\u200b\u200e\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g;

/** The mark that names one character. */
export const markOf = (char: string): string => `‹U+${char.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')}›`;

/** The text with each such character as its mark. */
export function visible(text: string): string {
  return text.replace(MARKED, markOf);
}

/** The text as one line: also each line feed and tab becomes its mark. */
export function oneLine(text: string): string {
  return visible(text).replace(/[\n\t]/g, markOf);
}
