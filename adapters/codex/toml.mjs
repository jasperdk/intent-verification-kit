// @ts-check
// Whether a Codex `config.toml` turns hooks off. Codex reads `[features] hooks = false`
// (`codex_hooks` is its deprecated alias), in every form TOML gives the same key: a table
// header, a dotted key, an inline table (also over several lines), quoted keys and headers
// with escapes, after strings that run over several lines. A small tokenizer reads those
// forms, with no parser dependency.
//
// The answer has three values. A text the tokenizer cannot read exactly as Codex does (an
// unknown escape, an unclosed string or table, a value of a form it does not read, a
// multi-line string with a line-ending backslash, a lone carriage return, a hooks setting that
// is not a boolean) is "unreadable", and every caller counts it as off: a text misread as off
// costs a rewrite in a plain form; a text misread as on would let the hooks be turned off
// unseen.

/** @typedef {'on' | 'off' | 'unreadable'} HooksReading */

const KEYS = ['hooks', 'codex_hooks'];
const TABLE = 'features';

/** Thrown inside the reader where the text cannot be read exactly; caught by `readHooks`. */
class Unread extends Error {}
const fail = () => {
  throw new Unread();
};

/** A value's kind, as far as the reading needs it. @typedef {{ kind: 'bool', value: boolean } | { kind: 'table' } | { kind: 'other' }} Value */

/**
 * Read a `config.toml` text: whether it turns Codex's hooks off, leaves them on, or cannot be
 * read exactly. No text, or an empty one, leaves them on.
 * @param {string | null | undefined} text
 * @returns {HooksReading}
 */
export function readHooks(text) {
  if (text == null) return 'on';
  try {
    return new Reader(text).read();
  } catch (error) {
    if (error instanceof Unread) return 'unreadable';
    throw error;
  }
}

/** True when the text turns Codex's hooks off, or cannot be read exactly (which counts as off). @param {string | null | undefined} text */
export function hooksOff(text) {
  return readHooks(text) !== 'on';
}

class Reader {
  /** @param {string} text */
  constructor(text) {
    let t = text.startsWith('﻿') ? text.slice(1) : text;
    // A carriage return only as part of CRLF; other control characters are not read.
    if (/\r(?!\n)/.test(t)) fail();
    t = t.replace(/\r\n/g, '\n');
    if (/[\x00-\x08\x0B-\x1F\x7F]/.test(t)) fail();
    this.s = t;
    this.i = 0;
    /** @type {Map<string, boolean>} the hooks keys under the features table, as read */
    this.seen = new Map();
  }

  /** @returns {HooksReading} */
  read() {
    /** @type {string[] | null} the open table's path; null inside an array of tables */
    let table = [];
    while (this.i < this.s.length) {
      this.spaces();
      const c = this.s[this.i];
      if (c === undefined) break;
      if (c === '\n') {
        this.i++;
        continue;
      }
      if (c === '#') {
        this.comment();
        continue;
      }
      if (this.s.startsWith('[[', this.i)) {
        this.i += 2;
        this.spaces();
        const path = this.key();
        this.spaces();
        if (!this.s.startsWith(']]', this.i)) fail();
        this.i += 2;
        // An array of tables named features is not the features table Codex reads.
        if (path[0] === TABLE) fail();
        table = null;
      } else if (c === '[') {
        this.i++;
        this.spaces();
        const path = this.key();
        this.spaces();
        if (this.s[this.i] !== ']') fail();
        this.i++;
        if (path[0] === TABLE && path.length > 1 && KEYS.includes(path[1])) fail();
        table = path;
      } else {
        const path = this.key();
        this.spaces();
        if (this.s[this.i] !== '=') fail();
        this.i++;
        this.spaces();
        const full = table === null ? null : [...table, ...path];
        this.place(full, this.value(full));
      }
      this.lineEnd();
    }
    if ([...this.seen.values()].some((on) => !on)) return 'off';
    return 'on';
  }

  /**
   * Note a value at a path: a hooks key under the features table must be a boolean, set once.
   * @param {string[] | null} path @param {Value} value
   */
  place(path, value) {
    if (path === null || path[0] !== TABLE) return;
    if (path.length === 1) {
      if (value.kind !== 'table') fail();
      return;
    }
    if (!KEYS.includes(path[1])) return;
    if (path.length > 2 || value.kind !== 'bool' || this.seen.has(path[1])) fail();
    this.seen.set(path[1], /** @type {{ value: boolean }} */ (value).value);
  }

  spaces() {
    while (this.s[this.i] === ' ' || this.s[this.i] === '\t') this.i++;
  }

  comment() {
    while (this.i < this.s.length && this.s[this.i] !== '\n') this.i++;
  }

  /** Spaces, comments and line ends, as inside an array or an inline table. */
  blank() {
    for (;;) {
      this.spaces();
      const c = this.s[this.i];
      if (c === '\n') this.i++;
      else if (c === '#') this.comment();
      else return;
    }
  }

  /** The rest of a line after a header or a key's value: spaces and a comment only. */
  lineEnd() {
    this.spaces();
    if (this.s[this.i] === '#') this.comment();
    if (this.i < this.s.length && this.s[this.i] !== '\n') fail();
  }

  /** A dotted key, each part decoded. @returns {string[]} */
  key() {
    const parts = [this.simpleKey()];
    for (;;) {
      const at = this.i;
      this.spaces();
      if (this.s[this.i] !== '.') {
        this.i = at;
        return parts;
      }
      this.i++;
      this.spaces();
      parts.push(this.simpleKey());
    }
  }

  simpleKey() {
    const c = this.s[this.i];
    if (c === '"') {
      if (this.s.startsWith('"""', this.i)) fail();
      return this.basic();
    }
    if (c === "'") {
      if (this.s.startsWith("'''", this.i)) fail();
      return this.literal();
    }
    const m = /^[A-Za-z0-9_-]+/.exec(this.s.slice(this.i, this.i + 256));
    if (!m) fail();
    this.i += /** @type {RegExpExecArray} */ (m)[0].length;
    return /** @type {RegExpExecArray} */ (m)[0];
  }

  /** One escape after a backslash, decoded. @returns {string} */
  escape() {
    const c = this.s[this.i++];
    /** @type {Record<string, string>} */
    const simple = { b: '\b', t: '\t', n: '\n', f: '\f', r: '\r', e: '\x1b', '"': '"', '\\': '\\' };
    if (c !== undefined && Object.hasOwn(simple, c)) return simple[c];
    const digits = c === 'x' ? 2 : c === 'u' ? 4 : c === 'U' ? 8 : 0;
    if (digits === 0) fail();
    const hex = this.s.slice(this.i, this.i + digits);
    if (!new RegExp(`^[0-9A-Fa-f]{${digits}}$`).test(hex)) fail();
    this.i += digits;
    const code = parseInt(hex, 16);
    if (code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff)) fail();
    return String.fromCodePoint(code);
  }

  /** A basic string on one line, from its opening quote. */
  basic() {
    this.i++;
    let out = '';
    for (;;) {
      const c = this.s[this.i];
      if (c === undefined || c === '\n') fail();
      this.i++;
      if (c === '"') return out;
      out += c === '\\' ? this.escape() : c;
    }
  }

  /** A literal string on one line, from its opening quote. */
  literal() {
    const end = this.s.indexOf("'", this.i + 1);
    const line = this.s.indexOf('\n', this.i + 1);
    if (end === -1 || (line !== -1 && line < end)) fail();
    const out = this.s.slice(this.i + 1, end);
    this.i = end + 1;
    return out;
  }

  /** A multi-line string, from its opening quotes: escapes in a basic one, none in a literal one. @param {'"' | "'"} quote */
  multiLine(quote) {
    const fence = quote.repeat(3);
    this.i += 3;
    for (;;) {
      if (this.i >= this.s.length) fail();
      if (this.s.startsWith(fence, this.i)) {
        // Up to two more quotes before the closing ones belong to the text.
        let run = 0;
        while (this.s[this.i + run] === quote) run++;
        if (run > 5) fail();
        this.i += run;
        return;
      }
      const c = this.s[this.i++];
      if (quote === '"' && c === '\\') {
        // A line-ending backslash is not read.
        if (/^[ \t]*\n/.test(this.s.slice(this.i, this.i + 256))) fail();
        this.escape();
      }
    }
  }

  /** A value, skipped; its kind where the reading needs it. @param {string[] | null} path @returns {Value} */
  value(path) {
    const c = this.s[this.i];
    if (c === '"') {
      if (this.s.startsWith('"""', this.i)) this.multiLine('"');
      else this.basic();
      return { kind: 'other' };
    }
    if (c === "'") {
      if (this.s.startsWith("'''", this.i)) this.multiLine("'");
      else this.literal();
      return { kind: 'other' };
    }
    if (c === '[') {
      this.i++;
      for (;;) {
        this.blank();
        if (this.s[this.i] === ']') break;
        this.value(null);
        this.blank();
        if (this.s[this.i] === ',') this.i++;
        else if (this.s[this.i] !== ']') fail();
      }
      this.i++;
      return { kind: 'other' };
    }
    if (c === '{') {
      this.i++;
      for (;;) {
        this.blank();
        if (this.s[this.i] === '}') break;
        const key = this.key();
        this.spaces();
        if (this.s[this.i] !== '=') fail();
        this.i++;
        this.spaces();
        const full = path === null ? null : [...path, ...key];
        this.place(full, this.value(full));
        this.blank();
        if (this.s[this.i] === ',') this.i++;
        else if (this.s[this.i] !== '}') fail();
      }
      this.i++;
      return { kind: 'table' };
    }
    const rest = this.s.slice(this.i, this.i + 256);
    const word = /^(?:true|false)(?![A-Za-z0-9_-])/.exec(rest);
    if (word) {
      this.i += word[0].length;
      return { kind: 'bool', value: word[0] === 'true' };
    }
    const scalar = SCALAR.exec(rest);
    if (!scalar || !/^(?:[ \t\n#,\]}]|$)/.test(rest.slice(scalar[0].length))) fail();
    this.i += /** @type {RegExpExecArray} */ (scalar)[0].length;
    return { kind: 'other' };
  }
}

/** Numbers, dates and times, as TOML writes them. */
const SCALAR = new RegExp(
  '^(?:' +
    [
      '[+-]?(?:inf|nan)',
      '0x[0-9A-Fa-f](?:_?[0-9A-Fa-f])*',
      '0o[0-7](?:_?[0-7])*',
      '0b[01](?:_?[01])*',
      '\\d{4}-\\d{2}-\\d{2}(?:[Tt ]\\d{2}:\\d{2}(?::\\d{2}(?:\\.\\d+)?)?(?:[Zz]|[+-]\\d{2}:\\d{2})?)?',
      '\\d{2}:\\d{2}(?::\\d{2}(?:\\.\\d+)?)?',
      '[+-]?\\d(?:_?\\d)*(?:\\.\\d(?:_?\\d)*)?(?:[eE][+-]?\\d(?:_?\\d)*)?',
    ].join('|') +
    ')',
);
