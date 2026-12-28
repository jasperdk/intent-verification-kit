// hook-remote-refs: a git command that edits the local view of the default branch. `gate` reads
// the risk policy from `origin/HEAD` and the branch it names, by their short names, so the view
// is every ref under refs/remotes/origin/ and every ref git resolves before one of them: a local
// branch or tag named `origin/…` (or `remotes/origin/…`). Fetching from origin is how the view is
// brought up to date and is never refused; neither is reading it.
import { basename } from 'node:path';
import { commandWords, type Words } from './shell.js';

/** A ref name, full or short, that is or shadows a ref of the default branch's local view. */
const VIEW = /^(?:refs\/)?(?:(?:heads|tags)\/)?(?:remotes\/)?origin\//i;

/** git's global options that take the next word as their value. */
const GIT_VALUED = ['-c', '-C', '--git-dir', '--work-tree', '--namespace', '--config-env', '--attr-source', '--super-prefix'];

/** An unquoted word the shell reads as a redirection: its operator, and its target when attached. */
const REDIRECT = /^(?:\d+|&)?(?:>>?|<<?<?|>&|<&|<>|>\|)(.*)$/;

/**
 * The words the program gets: the shell takes every redirection out (`2>/dev/null`, `2> x`,
 * `>&2`), wherever it stands, before the command runs. A quoted or escaped word is never one.
 */
function withoutRedirections(words: Words): string[] {
  const quoted = new Set(words.quoted ?? []);
  const out: string[] = [];
  for (let i = 0; i < words.length; i++) {
    const m = quoted.has(i) ? null : REDIRECT.exec(words[i]);
    if (m === null) out.push(words[i]);
    else if (m[1] === '') i++;
  }
  return out;
}

/** The subcommand of a git command line and the words after it, or null when it is not git. */
function gitCall(words: Words): { sub: string; args: string[] } | null {
  const w = commandWords(withoutRedirections(words));
  if (basename(w[0] ?? '').replace(/\.exe$/i, '') !== 'git') return null;
  for (let i = 1; i < w.length; i++) {
    const a = w[i];
    if (GIT_VALUED.includes(a)) {
      i++;
      continue;
    }
    if (a.startsWith('-')) continue;
    return { sub: a, args: w.slice(i + 1) };
  }
  return null;
}

interface Parsed {
  /** Each option, a short cluster split into its letters (`-rd` is `-r`, `-d`). */
  flags: Set<string>;
  /** Values of options that take one, by option. */
  values: Map<string, string>;
  positionals: string[];
}

/**
 * The options and positionals of a subcommand's words. `valued` are the options that take the
 * next word (or the rest of a short cluster, or `=value`) as their value.
 */
function parse(args: string[], valued: string[]): Parsed {
  const flags = new Set<string>();
  const values = new Map<string, string>();
  const positionals: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--') {
      positionals.push(...args.slice(i + 1));
      break;
    }
    if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      const name = eq === -1 ? a : a.slice(0, eq);
      flags.add(name);
      if (eq !== -1) values.set(name, a.slice(eq + 1));
      else if (valued.includes(name)) values.set(name, args[++i] ?? '');
      continue;
    }
    if (a.startsWith('-') && a.length > 1) {
      for (let j = 1; j < a.length; j++) {
        const name = `-${a[j]}`;
        flags.add(name);
        if (valued.includes(name)) {
          values.set(name, j + 1 < a.length ? a.slice(j + 1) : (args[++i] ?? ''));
          break;
        }
      }
      continue;
    }
    positionals.push(a);
  }
  return { flags, values, positionals };
}

const has = (p: Parsed, ...names: string[]) => names.some((n) => p.flags.has(n));

/** What a simple command does to the default branch's local view, or null when it leaves it alone. */
export function refEdit(words: Words): string | null {
  const call = gitCall(words);
  if (call === null) return null;
  const { sub, args } = call;
  const said = (what: string) => `"git ${sub}" ${what}`;
  switch (sub) {
    case 'remote': {
      const rest = args.filter((a) => a !== '-v' && a !== '--verbose');
      if (rest[0] !== 'set-head') return null;
      const p = parse(rest.slice(1), []);
      if (p.positionals[0] !== 'origin') return null;
      if (has(p, '-d', '--delete') || p.positionals.length >= 2) return said("sets or deletes origin's default-branch pointer (origin/HEAD)");
      return null;
    }
    case 'symbolic-ref': {
      const p = parse(args, ['-m']);
      const name = p.positionals[0] ?? '';
      if (!VIEW.test(name)) return null;
      if (has(p, '-d', '--delete')) return said(`deletes ${name}`);
      if (p.positionals.length >= 2) return said(`writes ${name}`);
      return null;
    }
    case 'update-ref': {
      const p = parse(args, ['-m']);
      if (has(p, '--stdin')) return said('--stdin writes refs the hook cannot read');
      const name = p.positionals[0] ?? '';
      return VIEW.test(name) ? said(`${has(p, '-d') ? 'deletes' : 'writes'} ${name}`) : null;
    }
    case 'branch': {
      const p = parse(args, ['-u', '--set-upstream-to', '--contains', '--no-contains', '--merged', '--no-merged', '--points-at', '--sort', '--format']);
      if (has(p, '-d', '-D', '--delete')) {
        const remote = p.positionals.find((name) => /^origin\//i.test(name));
        return has(p, '-r', '--remotes') && remote !== undefined ? said(`deletes the remote-tracking branch ${remote}`) : null;
      }
      const listing = ['-r', '--remotes', '-a', '--all', '-l', '--list', '-u', '--set-upstream-to', '--unset-upstream', '--edit-description',
        '--contains', '--no-contains', '--merged', '--no-merged', '--points-at', '--show-current'];
      if (has(p, ...listing)) return null;
      const moving = has(p, '-m', '-M', '--move', '-c', '-C', '--copy');
      const name = moving ? p.positionals.at(-1) : p.positionals[0];
      return name !== undefined && VIEW.test(name) ? said(`${moving ? 'names' : 'creates or moves'} the local branch ${name}, which git reads before the remote-tracking ref`) : null;
    }
    case 'tag': {
      const p = parse(args, ['-m', '-F', '-u', '--message', '--file', '--local-user', '--contains', '--no-contains', '--merged', '--no-merged', '--points-at', '--sort', '--format']);
      if (has(p, '-l', '--list', '-d', '--delete', '-v', '--verify', '--contains', '--no-contains', '--merged', '--no-merged', '--points-at')) return null;
      if ([...p.flags].some((f) => /^-n\d*$/.test(f))) return null;
      const name = p.positionals[0];
      return name !== undefined && VIEW.test(name) ? said(`creates or moves the tag ${name}, which git reads before the remote-tracking ref`) : null;
    }
    case 'checkout':
    case 'switch':
    case 'worktree': {
      const rest = sub === 'worktree' ? (args[0] === 'add' ? args.slice(1) : null) : args;
      if (rest === null) return null;
      const creating = sub === 'switch' ? ['-c', '-C', '--create', '--force-create', '--orphan'] : sub === 'checkout' ? ['-b', '-B', '--orphan'] : ['-b', '-B'];
      const p = parse(rest, creating);
      const name = creating.map((o) => p.values.get(o)).find((v) => v !== undefined && VIEW.test(v));
      return name !== undefined ? said(`creates the local branch ${name}, which git reads before the remote-tracking ref`) : null;
    }
    default:
      return null;
  }
}

/**
 * A piece the reader split at the `&` of `&>` (`git &>/dev/null branch origin/x`), joined to the
 * command before it as bash reads it: there `&>` redirects both outputs, where sh ends the command
 * at the `&`. The reader joins it only where both shells agree; a ref edit is judged both ways.
 */
export function bashJoin(last: Words, piece: Words): Words {
  return Object.assign([...last, `&${piece[0]}`, ...piece.slice(1)], {
    quoted: [...(last.quoted ?? []), ...(piece.quoted ?? []).filter((k) => k > 0).map((k) => last.length + k)],
  });
}
