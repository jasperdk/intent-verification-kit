// @ts-check
// A path as Pi 1.10 reads it: `normalizePath` and `resolvePath` of Pi's `utils/paths.js`, which
// its `edit` and `write` tools call through `resolveToCwd`, and its package manager calls on each
// `extensions` entry of the settings. Copied step by step, in Pi's order, so that a protected
// file is found whichever form names it. The platform is a parameter: Pi converts Git Bash,
// MSYS, Cygwin and WSL drive paths only on Windows, and the tests give the platform to resolve
// as there. A form Pi cannot read either (a file URL Node refuses) throws; callers refuse it.

import { homedir } from 'node:os';
import { posix, win32 } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Unicode spaces Pi's tools turn into plain ones in a path. */
const UNICODE_SPACES = /[\u00A0\u2000-\u200A\u202F\u205F\u3000]/g;

/** @typedef {{ platform?: NodeJS.Platform, home?: string }} PathOptions */

/** Pi's `normalizeWindowsShellPath`: `/c/…`, `/mnt/c/…` or `/cygdrive/c/…` as `C:\…`. @param {string} path */
function windowsShellPath(path) {
  if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\')) return path;
  const m = /^\/(?:mnt\/|cygdrive\/)?([a-z])(?:\/(.*))?$/i.exec(path);
  if (!m) return path;
  return `${m[1].toUpperCase()}:\\${m[2]?.replaceAll('/', '\\') ?? ''}`;
}

/**
 * Pi's `normalizePath`. `tool` adds what its tools ask for: Unicode spaces made plain and a
 * leading `@` dropped. Throws where Pi's does (a file URL Node cannot turn into a path).
 * @param {string} input @param {PathOptions & { tool?: boolean }} [opts]
 */
export function normalizePiPath(input, opts = {}) {
  const windows = (opts.platform ?? process.platform) === 'win32';
  let p = input;
  if (opts.tool) {
    p = p.replace(UNICODE_SPACES, ' ');
    if (p.startsWith('@')) p = p.slice(1);
  }
  if (windows) p = windowsShellPath(p);
  const home = opts.home ?? homedir();
  if (p === '~') return home;
  if (p.startsWith('~/') || (windows && p.startsWith('~\\'))) return (windows ? win32 : posix).join(home, p.slice(2));
  if (/^file:\/\//.test(p)) return fileURLToPath(p, { windows });
  return p;
}

/**
 * The file a Pi `edit` or `write` call names: Pi's `resolveToCwd(path, cwd)`.
 * @param {string} path @param {string} base the working folder @param {PathOptions} [opts]
 */
export function resolvePiPath(path, base, opts = {}) {
  const api = (opts.platform ?? process.platform) === 'win32' ? win32 : posix;
  const p = normalizePiPath(path, { ...opts, tool: true });
  return api.isAbsolute(p) ? api.resolve(p) : api.resolve(normalizePiPath(base, opts), p);
}
