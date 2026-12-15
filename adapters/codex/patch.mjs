// @ts-check
// Reads the text of a Codex `apply_patch` call: which files it adds, updates, moves and
// deletes, and the text each update leaves. The grammar is Codex's:
//
//   *** Begin Patch
//   *** Add File: <path>        then lines "+<text>"
//   *** Delete File: <path>
//   *** Update File: <path>
//   *** Move to: <path>         optional, right after Update File
//   @@ [<context>]              then lines " <text>", "-<text>", "+<text>"
//   *** End of File             optional, after a hunk
//   *** End Patch
//
// Around the patch only Codex's wrapper may stand: nothing, or a here-document
// (`<<'EOF'`, `apply_patch <<'EOF'`, `cd <dir> && apply_patch <<'EOF'`) closed by its
// delimiter. A `cd` moves the folder the patch's paths are relative to, as Codex reads
// them; any other text around the patch is not read as a patch. Nothing here knows a
// rule: the adapter asks the rules about each file.

/** @typedef {{ context: string | null, old: string[], new: string[], eof: boolean }} Hunk */
/**
 * @typedef {{ op: 'add', path: string, text: string }
 *   | { op: 'delete', path: string }
 *   | { op: 'update', path: string, moveTo: string | null, hunks: Hunk[] }} PatchFile
 */

const BEGIN = '*** Begin Patch';
const END = '*** End Patch';
const ADD = '*** Add File: ';
const DELETE = '*** Delete File: ';
const UPDATE = '*** Update File: ';
const MOVE = '*** Move to: ';
const EOF_MARK = '*** End of File';

/**
 * Codex's wrapper before the patch: an optional `cd <dir> &&`, an optional `apply_patch`,
 * and a here-document's start. The folder is one word, or one quoted string.
 */
const WRAPPER = /^(?:cd\s+(?:'([^']*)'|"([^"]*)"|([^\s'"&;|<>]+))\s*&&\s*)?(?:(?:apply_patch|applypatch)\s*)?<<-?\s*(['"]?)([A-Za-z_]\w*)\4$/;

/**
 * The folder a wrapper's `cd` names, or null without one; an error when the text around the
 * patch is not Codex's wrapper.
 * @param {string} before @param {string} after
 * @returns {{ dir: string | null } | { error: string }}
 */
function wrapper(before, after) {
  if (before === '') return after === '' ? { dir: null } : { error: 'text follows the patch' };
  const m = WRAPPER.exec(before);
  if (!m) return { error: 'the text before the patch is not "apply_patch <<EOF" or "cd <dir> && apply_patch <<EOF"' };
  if (after !== m[5]) return { error: `the here-document is not closed by "${m[5]}" right after the patch` };
  const dir = m[1] ?? m[2] ?? m[3] ?? null;
  if (dir === '') return { error: 'the cd before the patch names no folder' };
  return { dir };
}

/**
 * The files a patch touches, and the folder a `cd` before it names; or why it is not a patch.
 * @param {string} text
 * @returns {{ files: PatchFile[], dir?: string } | { error: string }}
 */
export function parsePatch(text) {
  const all = text.replace(/\r\n/g, '\n').split('\n');
  const begin = all.findIndex((line) => line.trim() === BEGIN);
  if (begin === -1) return { error: `it has no "${BEGIN}" line` };
  const end = all.findIndex((line, i) => i > begin && line.trim() === END);
  if (end === -1) return { error: `it has no "${END}" line` };
  const around = wrapper(all.slice(0, begin).join('\n').trim(), all.slice(end + 1).join('\n').trim());
  if ('error' in around) return around;
  const lines = all.slice(begin + 1, end);
  /** @type {PatchFile[]} */
  const files = [];
  /** @param {string} line @param {string} head */
  const pathOf = (line, head) => line.slice(head.length).trim();
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.startsWith(ADD.trimEnd())) {
      const path = pathOf(line, ADD.trimEnd());
      if (path === '') return { error: 'an added file has no path' };
      const added = [];
      for (i++; i < lines.length && !lines[i].startsWith('*** '); i++) {
        if (!lines[i].startsWith('+')) return { error: `a line of the added file ${path} does not start with "+"` };
        added.push(lines[i].slice(1));
      }
      files.push({ op: 'add', path, text: added.length === 0 ? '' : `${added.join('\n')}\n` });
      continue;
    }
    if (line.startsWith(DELETE.trimEnd())) {
      const path = pathOf(line, DELETE.trimEnd());
      if (path === '') return { error: 'a deleted file has no path' };
      files.push({ op: 'delete', path });
      i++;
      continue;
    }
    if (line.startsWith(UPDATE.trimEnd())) {
      const path = pathOf(line, UPDATE.trimEnd());
      if (path === '') return { error: 'an updated file has no path' };
      i++;
      /** @type {string | null} */
      let moveTo = null;
      if (i < lines.length && lines[i].startsWith(MOVE.trimEnd())) {
        moveTo = pathOf(lines[i], MOVE.trimEnd());
        if (moveTo === '') return { error: `the move of ${path} has no path` };
        i++;
      }
      /** @type {Hunk[]} */
      const hunks = [];
      /** @type {Hunk | null} */
      let hunk = null;
      for (; i < lines.length; i++) {
        const l = lines[i];
        if (l === EOF_MARK) {
          if (hunk === null) return { error: `"${EOF_MARK}" in ${path} follows no hunk` };
          hunk.eof = true;
          continue;
        }
        if (l.startsWith('*** ')) break;
        if (l === '@@' || l.startsWith('@@ ')) {
          hunk = { context: l === '@@' ? null : l.slice(3), old: [], new: [], eof: false };
          hunks.push(hunk);
          continue;
        }
        // The first hunk may leave out its "@@" line.
        if (hunk === null) {
          hunk = { context: null, old: [], new: [], eof: false };
          hunks.push(hunk);
        }
        // A blank line is a context line whose text is empty.
        if (l === '') {
          hunk.old.push('');
          hunk.new.push('');
          continue;
        }
        const rest = l.slice(1);
        if (l[0] === ' ') {
          hunk.old.push(rest);
          hunk.new.push(rest);
        } else if (l[0] === '-') hunk.old.push(rest);
        else if (l[0] === '+') hunk.new.push(rest);
        else return { error: `a line of the update of ${path} starts with neither " ", "-" nor "+"` };
      }
      if (hunks.length === 0 && moveTo === null) return { error: `the update of ${path} has no hunk` };
      files.push({ op: 'update', path, moveTo, hunks });
      continue;
    }
    if (line.trim() === '') {
      i++;
      continue;
    }
    return { error: `the line "${line.slice(0, 60)}" is not a patch line` };
  }
  return around.dir === null ? { files } : { files, dir: around.dir };
}

/**
 * Where `pattern` starts in `lines` at or after `from`, as Codex's `seek_sequence` looks for
 * it: exactly, then ignoring trailing whitespace, then ignoring surrounding whitespace. With
 * `eof` every pass looks at the end only, whatever `from` is. -1 when it is not there.
 * Codex has a last pass that also treats look-alike punctuation as equal; without it a hunk
 * only that pass places does not fit here, which refuses where the text is needed.
 * @param {string[]} lines @param {string[]} pattern @param {number} from @param {boolean} eof
 */
function seek(lines, pattern, from, eof) {
  if (pattern.length === 0) return from;
  if (pattern.length > lines.length) return -1;
  /** @type {Array<(s: string) => string>} */
  const ways = [(s) => s, (s) => s.trimEnd(), (s) => s.trim()];
  const last = lines.length - pattern.length;
  const start = eof ? last : from;
  for (const norm of ways) {
    for (let at = start; at <= last; at++) if (pattern.every((p, k) => norm(lines[at + k]) === norm(p))) return at;
  }
  return -1;
}

/**
 * The text an update's hunks leave in a file, or null when a hunk does not fit it (Codex
 * would fail the patch).
 * @param {string} text @param {Hunk[]} hunks
 * @returns {string | null}
 */
export function applyHunks(text, hunks) {
  const lines = text === '' ? [] : text.replace(/\r\n/g, '\n').replace(/\n$/, '').split('\n');
  /** @type {Array<[number, number, string[]]>} */
  const edits = [];
  let at = 0;
  for (const hunk of hunks) {
    if (hunk.context !== null) {
      const found = seek(lines, [hunk.context], at, false);
      if (found === -1) return null;
      at = found + 1;
    }
    if (hunk.old.length === 0) {
      edits.push([lines.length, 0, hunk.new]);
      continue;
    }
    let old = hunk.old;
    let next = hunk.new;
    let found = seek(lines, old, at, hunk.eof);
    // Codex tries again without a trailing empty line, which a patch often carries.
    if (found === -1 && old.at(-1) === '') {
      old = old.slice(0, -1);
      if (next.at(-1) === '') next = next.slice(0, -1);
      found = seek(lines, old, at, hunk.eof);
    }
    if (found === -1) return null;
    edits.push([found, old.length, next]);
    at = found + old.length;
  }
  // Applied from the end, so the earlier positions stay right.
  const out = [...lines];
  for (const [start, count, replacement] of [...edits].sort((a, b) => b[0] - a[0])) out.splice(start, count, ...replacement);
  return out.length === 0 ? '' : `${out.join('\n')}\n`;
}
