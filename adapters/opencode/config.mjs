// @ts-check
// Whether a project's opencode config turns Intent Verification Kit's plugin off. opencode 2
// reads `opencode.json(c)` and then `.opencode/opencode.json(c)`, and processes each file's
// `plugins` entries in order: `-<id>` turns a plugin off, `*` stands for every plugin,
// `<prefix>.*` for a prefix of the id, and a later entry turns it on again.

/** The project's config files, in the order opencode applies them. */
export const CONFIG_FILES = ['opencode.json', 'opencode.jsonc', '.opencode/opencode.json', '.opencode/opencode.jsonc'];

/**
 * JSON with comments and trailing commas, as opencode's config allows; undefined when the
 * text does not parse.
 * @param {string} text
 * @returns {unknown}
 */
export function parseJsonc(text) {
  let out = '';
  let i = 0;
  const source = text.startsWith('﻿') ? text.slice(1) : text;
  while (i < source.length) {
    const c = source[i];
    if (c === '"') {
      let j = i + 1;
      while (j < source.length && source[j] !== '"') j += source[j] === '\\' ? 2 : 1;
      out += source.slice(i, j + 1);
      i = j + 1;
    } else if (c === '/' && source[i + 1] === '/') {
      while (i < source.length && source[i] !== '\n') i++;
    } else if (c === '/' && source[i + 1] === '*') {
      const close = source.indexOf('*/', i + 2);
      if (close === -1) return undefined;
      i = close + 2;
    } else {
      out += c;
      i++;
    }
  }
  try {
    return JSON.parse(out.replace(/,(\s*[}\]])/g, '$1'));
  } catch {
    return undefined;
  }
}

/** @param {string} pattern @param {string} id */
function matches(pattern, id) {
  if (pattern === '*' || pattern === id) return true;
  // `<prefix>.*` (and, a little wider than opencode, `<prefix>*`) covers ids that start with the prefix.
  const prefix = pattern.endsWith('.*') ? pattern.slice(0, -2) : pattern.endsWith('*') ? pattern.slice(0, -1) : null;
  return prefix !== null && id.startsWith(prefix);
}

/**
 * Whether these config texts (project path to text, null or absent when there is no file)
 * leave the plugin with this id off. A file that does not parse counts as turning it off:
 * what it does cannot be told.
 * @param {Record<string, string | null | undefined>} texts @param {string} id
 */
export function turnedOff(texts, id) {
  let off = false;
  for (const file of CONFIG_FILES) {
    const text = texts[file];
    if (text == null) continue;
    const config = parseJsonc(text);
    if (typeof config !== 'object' || config === null || Array.isArray(config)) return true;
    const plugins = /** @type {Record<string, unknown>} */ (config).plugins;
    if (plugins === undefined) continue;
    if (!Array.isArray(plugins)) return true;
    for (const entry of plugins) {
      if (typeof entry !== 'string') continue;
      if (entry.startsWith('-')) {
        if (matches(entry.slice(1), id)) off = true;
      } else if (matches(entry, id)) off = false;
    }
  }
  return off;
}
