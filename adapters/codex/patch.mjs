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
// The reader fails closed instead of copying every case of Codex's own parser, and it
// changes no text before it compares it:
// - The lines that shape the patch are read exactly: `*** Begin Patch`, `*** End Patch` and
//   each file line as written, with a single space after the colon, no space or carriage
//   return around the path. Around the patch only the plain here-document may stand
//   (`<<'EOF'` or `apply_patch <<'EOF'`, closed by its delimiter); a `cd`, `&&`, `;`, `env`
//   or any other command is not read. Anything else is not a patch.
// - Where the text a file is left with depends on a case Codex resolves by its own rules, it
//   is left unknown (null), and the adapter refuses it where the rules need the text: a hunk
//   that is not exactly in the file (Codex would also ignore whitespace, a trailing empty line
//   or look-alike punctuation), a hunk whose old lines or context line occur more than once in
//   the file, or whose one exact copy lies before where Codex looks for it, a hunk whose "@@"
//   line is "@@ " followed by nothing or only whitespace (Codex reads a hunk with no context),
//   a carriage return in the file or in the patch's lines, a blank line in a hunk, a hunk with
//   no old lines in a file that is not empty, and a file without a final newline.
// Nothing here knows a rule: the adapter asks the rules about each file.

/** @typedef {{ context: string | null, old: string[], new: string[], eof: boolean, loose?: true }} Hunk */
/**
 * `text` of an added file is null when it cannot be told (a line holds a carriage return);
 * `loose` marks a hunk with a blank line, which is not placed.
 * @typedef {{ op: 'add', path: string, text: string | null }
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

/** The plain here-document before a patch: `<<EOF`, `<<'EOF'` or `<<"EOF"`, optionally after `apply_patch`. */
const PLAIN = /^(?:(?:apply_patch|applypatch)[ \t]*)?<<-?[ \t]*(['"]?)([A-Za-z_]\w*)\1$/;

const NOT_PLAIN =
  "only the plain here-document (apply_patch <<'EOF' ... EOF) is read around a patch; a cd, &&, ;, env or any other command before or after it is not";

/**
 * Whether the text around the patch is nothing or the plain here-document closed by its delimiter.
 * @param {string} before @param {string} after
 * @returns {{ ok: true } | { error: string }}
 */
function wrapper(before, after) {
  if (before === '' && after === '') return { ok: true };
  const m = PLAIN.exec(before);
  return m && after === m[2] ? { ok: true } : { error: NOT_PLAIN };
}

/**
 * The files a patch touches, or why it is not a patch.
 * @param {string} text
 * @returns {{ files: PatchFile[] } | { error: string }}
 */
export function parsePatch(text) {
  // Split on newlines only: a carriage return stays in its line and is never taken away.
  const all = text.split('\n');
  const begin = all.findIndex((line) => line === BEGIN);
  if (begin === -1) return { error: `it has no "${BEGIN}" line, exactly so` };
  const end = all.findIndex((line, i) => i > begin && line === END);
  if (end === -1) return { error: `it has no "${END}" line, exactly so` };
  // Only the empty lines that end a text are dropped around the patch.
  const outside = (/** @type {string[]} */ part) => part.join('\n').replace(/^\n+|\n+$/g, '');
  const around = wrapper(outside(all.slice(0, begin)), outside(all.slice(end + 1)));
  if ('error' in around) return around;
  const lines = all.slice(begin + 1, end);
  /** @type {PatchFile[]} */
  const files = [];
  /**
   * The path of a file line, as written: none when it is empty or has space or a carriage
   * return around it.
   * @param {string} line @param {string} head
   */
  const pathOf = (line, head) => {
    const path = line.slice(head.length);
    return path !== '' && path === path.trim() ? path : null;
  };
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.startsWith(ADD)) {
      const path = pathOf(line, ADD);
      if (path === null) return { error: `the file line "${line.slice(0, 60)}" has no path written exactly` };
      const added = [];
      for (i++; i < lines.length && !lines[i].startsWith('*** '); i++) {
        if (!lines[i].startsWith('+')) return { error: `a line of the added file ${path} does not start with "+"` };
        added.push(lines[i].slice(1));
      }
      const text = added.length === 0 ? '' : `${added.join('\n')}\n`;
      files.push({ op: 'add', path, text: text.includes('\r') ? null : text });
      continue;
    }
    if (line.startsWith(DELETE)) {
      const path = pathOf(line, DELETE);
      if (path === null) return { error: `the file line "${line.slice(0, 60)}" has no path written exactly` };
      files.push({ op: 'delete', path });
      i++;
      continue;
    }
    if (line.startsWith(UPDATE)) {
      const path = pathOf(line, UPDATE);
      if (path === null) return { error: `the file line "${line.slice(0, 60)}" has no path written exactly` };
      i++;
      /** @type {string | null} */
      let moveTo = null;
      if (i < lines.length && lines[i].startsWith(MOVE.trimEnd())) {
        moveTo = lines[i].startsWith(MOVE) ? pathOf(lines[i], MOVE) : null;
        if (moveTo === null) return { error: `the line "${lines[i].slice(0, 60)}" has no path written exactly` };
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
        // A blank line: Codex may read it as an empty context line; the hunk is not placed.
        if (l === '') {
          hunk.loose = true;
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
    if (line === '') {
      i++;
      continue;
    }
    return { error: `the line "${line.slice(0, 60)}" is not a patch line` };
  }
  return { files };
}

/**
 * Where `pattern` starts in `lines`: only where it occurs exactly once in the whole file, at
 * or after `from`, and with `eof` at the end. -1 otherwise. Codex searches from `from` (the end
 * of the hunk before, or its context line), exactly first and then ignoring whitespace or
 * look-alike punctuation; a unique exact copy where it looks is the one place all of those
 * agree on, so its order and its leniency need not be copied. Any other hunk is not placed
 * here: its text cannot be told and the adapter refuses it where the rules need the text.
 * @param {string[]} lines @param {string[]} pattern @param {number} from @param {boolean} eof
 */
function seek(lines, pattern, from, eof) {
  if (pattern.length === 0) return from;
  const last = lines.length - pattern.length;
  /** @type {number[]} */
  const copies = [];
  for (let at = 0; at <= last; at++) if (pattern.every((p, k) => lines[at + k] === p)) copies.push(at);
  if (copies.length !== 1) return -1;
  const [at] = copies;
  // Before where Codex looks, it would edit another, lenient copy or fail; with eof it looks at the end.
  if (at < from || (eof && at !== last)) return -1;
  return at;
}

/**
 * The text an update's hunks leave in a file, or null when it cannot be told: a hunk is not
 * exactly once in the file where Codex looks for it (Codex would fail the patch, or place it by
 * rules of its own), a hunk has an empty context, the file
 * or a hunk holds a carriage return, a hunk holds a blank line, a hunk with no old lines meets
 * a file that is not empty, or the file does not end in a newline.
 * @param {string} text @param {Hunk[]} hunks
 * @returns {string | null}
 */
export function applyHunks(text, hunks) {
  if (text.includes('\r') || (text !== '' && !text.endsWith('\n'))) return null;
  const inHunk = (/** @type {Hunk} */ h) => [h.context ?? '', ...h.old, ...h.new].some((line) => line.includes('\r'));
  if (hunks.some((h) => h.loose || inHunk(h))) return null;
  const lines = text === '' ? [] : text.slice(0, -1).split('\n');
  /** @type {Array<[number, number, string[]]>} */
  const edits = [];
  let at = 0;
  for (const hunk of hunks) {
    // "@@ " and nothing else: Codex reads a hunk with no context, not an empty context line.
    if (hunk.context !== null && hunk.context.trim() === '') return null;
    if (hunk.context !== null) {
      const found = seek(lines, [hunk.context], at, false);
      if (found === -1) return null;
      at = found + 1;
    }
    // No old lines: only one such hunk, into an empty file, goes in a place that can be told.
    if (hunk.old.length === 0) {
      if (lines.length > 0 || hunks.length > 1) return null;
      edits.push([0, 0, hunk.new]);
      continue;
    }
    // Codex also tries again without a trailing empty line; that hunk is not placed here.
    const found = seek(lines, hunk.old, at, hunk.eof);
    if (found === -1) return null;
    edits.push([found, hunk.old.length, hunk.new]);
    at = found + hunk.old.length;
  }
  // Applied from the end, so the earlier positions stay right.
  const out = [...lines];
  for (const [start, count, replacement] of [...edits].sort((a, b) => b[0] - a[0])) out.splice(start, count, ...replacement);
  return out.length === 0 ? '' : `${out.join('\n')}\n`;
}

// --- The patch tool run from the shell ----------------------------------------------

/** Codex's patch tool under each name Codex runs it by: its two names, and its binary with the apply-patch flag. */
const TOOL = '(?:apply_patch|applypatch|codex[ \\t]+--codex-run-as-apply-patch)';
const TOOL_NAMES = ['apply_patch', 'applypatch'];
/** The tool with its patch in a here-document: the line that opens it. */
const HEREDOC_HEAD = new RegExp(`^${TOOL}[ \\t]*<<(-?)[ \\t]*(?:'([A-Za-z_]\\w*)'|"([A-Za-z_]\\w*)"|([A-Za-z_]\\w*))[ \\t]*$`);
/** The tool with its patch as one argument in single or double quotes (nothing the shell expands). */
const ARGUMENT = new RegExp(`^${TOOL}[ \\t]+(?:'([^']*)'|"((?:[^"\\\\$\`]|\\\\[\\s\\S])*)")$`);

const ONLY_EXACT =
  "it may run Codex's patch tool in a way the hook does not read: only the patch tool alone, with its patch in one " +
  "here-document (apply_patch <<'EOF' ... EOF) or one quoted argument and nothing before or after it, is judged as a patch";

/** A double-quoted argument as the shell reads it: `\\`, `\"`, `\$` and a backquote lose their backslash; a backslash-newline goes. @param {string} text */
const unquoted = (text) => text.replace(/\\([\\"$`\n])/g, (_, c) => (c === '\n' ? '' : c));

/**
 * The patch of a command that is exactly the patch tool with its patch, or why it cannot be
 * taken out; null when the command is not of that form.
 * @param {string} command
 * @returns {{ patch: string } | { error: string } | null}
 */
function exactPatch(command) {
  const text = command.replace(/^\s+|\s+$/g, '');
  const lines = text.split('\n');
  const head = HEREDOC_HEAD.exec(lines[0]);
  if (head) {
    const strip = head[1] === '-';
    const delimiter = head[2] ?? head[3] ?? head[4];
    const literal = head[2] !== undefined || head[3] !== undefined;
    const end = lines.findIndex((line, i) => i > 0 && (strip ? line.replace(/^\t+/, '') : line) === delimiter);
    if (end === -1) return { error: 'its here-document is not closed by its delimiter' };
    if (end !== lines.length - 1) return { error: `${ONLY_EXACT}; something follows its here-document` };
    const body = lines.slice(1, end);
    if (strip && body.some((line) => line.startsWith('\t'))) return { error: 'its here-document strips tabs, so the patch the tool reads cannot be told' };
    if (!literal && body.some((line) => /[$`\\]/.test(line))) {
      return { error: 'the shell expands its unquoted here-document, so the patch the tool reads cannot be told' };
    }
    return { patch: body.join('\n') };
  }
  const argument = ARGUMENT.exec(text);
  if (argument) return { patch: argument[1] ?? unquoted(argument[2]) };
  return null;
}

/**
 * Helpers that read a shell command, from the harness-neutral rules.
 * @typedef {{
 *   commands: (command: string) => Array<string[] & { heredocs?: string[], substitutions?: string[] }>,
 *   program: (words: string[]) => string[],
 *   shells: readonly string[],
 * }} Shell
 */

/**
 * Whether a command may run the patch tool: a simple command whose program is one of its
 * names, or a word the hook cannot tell (a variable, a glob, a brace), or the apply-patch flag
 * anywhere; looking also inside what a shell's `-c`, here-documents and here-strings, `eval`
 * and command substitutions run.
 * @param {string} command @param {Shell} shell @param {number} depth
 * @returns {boolean}
 */
function mayRunTool(command, shell, depth) {
  for (const words of shell.commands(command)) {
    const program = shell.program(words);
    const first = program[0] ?? '';
    const name = (first.split('/').pop() ?? '').toLowerCase();
    if (TOOL_NAMES.includes(name)) return true;
    // A program word the shell expands: what it runs cannot be told.
    if (/[$`*?]/.test(first) || (first.includes('[') && first !== '[' && first !== '[[') || /\{[^}]*,[^}]*\}/.test(first)) return true;
    if (words.some((word) => /run-as-apply-patch/i.test(word))) return true;
    if (depth >= 3) continue;
    /** @type {string[]} */
    const texts = [...(words.substitutions ?? [])];
    if (name === 'eval') texts.push(program.slice(1).join(' '));
    if (shell.shells.includes(name)) {
      const flag = program.findIndex((word) => /^-[a-z]*c[a-z]*$/.test(word));
      if (flag !== -1 && program[flag + 1] !== undefined) texts.push(program[flag + 1]);
      texts.push(...(words.heredocs ?? []));
    }
    words.forEach((word, i) => {
      if (word === '<<<' && words[i + 1] !== undefined) texts.push(words[i + 1]);
    });
    if (texts.some((text) => mayRunTool(text, shell, depth + 1))) return true;
  }
  return false;
}

/**
 * The patch a shell command hands Codex's patch tool, for the hook to judge as an `apply_patch`
 * call: the command must be exactly the tool with its patch, in one here-document or one quoted
 * argument. A command that may run the tool any other way (after a `cd`, in a subshell, behind
 * `env`, with a redirection or a pipe, after another command, under a name the hook cannot
 * tell) gives why it cannot be judged. Null when the command does not run the tool.
 * @param {string} command @param {Shell} shell
 * @returns {{ patch: string } | { error: string } | null}
 */
export function shellPatch(command, shell) {
  const exact = exactPatch(command);
  if (exact !== null) return exact;
  return mayRunTool(command, shell, 0) ? { error: ONLY_EXACT } : null;
}
