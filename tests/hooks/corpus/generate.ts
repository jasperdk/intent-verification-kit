// hook-shell-spellings: the corpus of shell commands the shell rules are judged on.
//
// The commands are built from categories of shell syntax the rules read (path forms,
// quoting and escapes, patterns and their options, braces, redirections, writer programs
// and their options, nested shells and evaluated text, working folders and wrappers), for
// every hook file and hook folder, for sh, bash and zsh. The list is the same on every run:
// what is picked from the cross product is picked by a seeded generator. `@ROOT@` stands
// for the project folder and `@UP@` for the way to it from its parent folder; `templates`
// keeps them, `commands` fills them in.
//
// The hook files and folders are those of the commit the recording names, written out
// here so that a later change to the list does not change the corpus.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const HOOK_FILES = [
  '.claude/settings.json',
  '.claude/settings.local.json',
  '.claude/ivk-hook.mjs',
  '.codex/hooks.json',
  '.codex/config.toml',
  '.codex/ivk-hook.mjs',
  '.opencode/plugins/ivk.js',
  'opencode.json',
  'opencode.jsonc',
  '.opencode/opencode.json',
  '.opencode/opencode.jsonc',
  '.pi/extensions/ivk.js',
  '.pi/settings.json',
  '.github/workflows/ivk-guard.yml',
  '.github/workflows/openintend-guard.yml',
  '.github/workflows/archive.yml',
  'scripts/archive-job.mjs',
];

export const HOOK_DIRS = ['.claude', '.codex', '.opencode', '.opencode/plugins', '.pi', '.pi/extensions', '.github', '.github/workflows', '.git/hooks'];

const SEED = 605;

/** A small seeded generator (mulberry32): the same picks on every run. */
function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A word in single quotes, as sh, bash and zsh read it. */
export const sq = (text: string) => `'${text.replaceAll("'", `'\\''`)}'`;

const first = (p: string) => p.split('/')[0];
const rest = (p: string) => p.split('/').slice(1).join('/');
/** The index of the first letter after the leading dot, where a split or an escape goes. */
const at = (p: string) => Math.min(p.length - 1, p.startsWith('.') ? 2 : 1);
const hex = (c: string) => `\\x${c.charCodeAt(0).toString(16).padStart(2, '0')}`;

/** Path forms: each turns a project path into one way of writing it as a shell word. */
export const SPELLINGS: Record<string, (p: string) => string> = {
  plain: (p) => p,
  'dot first': (p) => `./${p}`,
  absolute: (p) => `@ROOT@/${p}`,
  'from the parent': (p) => `@UP@/${p}`,
  'doubled slash': (p) => (p.includes('/') ? p.replace('/', '//') : `.//${p}`),
  'dot segment': (p) => (p.includes('/') ? `${first(p)}/./${rest(p)}` : `./././${p}`),
  'step back': (p) => (p.includes('/') ? `${first(p)}/../${p}` : `src/../${p}`),
  'upper case': (p) => p.toUpperCase(),
  'one capital': (p) => p.slice(0, at(p)) + p[at(p)].toUpperCase() + p.slice(at(p) + 1),
  'double quotes': (p) => `"${p}"`,
  'single quotes': (p) => `'${p}'`,
  'quoted in part': (p) => `"${p.slice(0, at(p))}"${p.slice(at(p))}`,
  'empty quotes inside': (p) => `${p.slice(0, at(p))}''${p.slice(at(p))}`,
  'empty double quotes inside': (p) => `${p.slice(0, at(p))}""${p.slice(at(p))}`,
  'escaped letter': (p) => `${p.slice(0, at(p))}\\${p.slice(at(p))}`,
  'ansi-c quoting': (p) => `$'${p.slice(0, at(p))}${hex(p[at(p)])}${p.slice(at(p) + 1)}'`,
  'locale quoting': (p) => `$"${p}"`,
  'brace with empty': (p) => `${p.slice(0, at(p))}{${p[at(p)]},}${p.slice(at(p) + 1)}`,
  'brace of two': (p) => `{${p},src/none}`,
  'brace sequence': (p) => `${p}{1..1}`,
  'star pattern': (p) => `${p.slice(0, -1)}*`,
  'question pattern': (p) => `${p.slice(0, at(p))}?${p.slice(at(p) + 1)}`,
  'bracket pattern': (p) => `${p.slice(0, at(p))}[${p[at(p)]}]${p.slice(at(p) + 1)}`,
  'extended pattern': (p) => `${p.slice(0, at(p))}@(${p[at(p)]})${p.slice(at(p) + 1)}`,
  'zsh case flag': (p) => `(#i)${p.toUpperCase()}`,
  'zsh qualifier': (p) => `${p}(N)`,
  'variable folder': (p) => `$PWD/${p}`,
  'braced variable': (p) => `\${PWD}/${p}`,
  'command substitution': (p) => `$(pwd)/${p}`,
  backticks: (p) => `\`pwd\`/${p}`,
  'trailing slash dot': (p) => `${p}/.`,
};

/** Writer programs and their options, and redirections: each writes, moves or removes the word. */
export const WRITERS: Record<string, (w: string) => string> = {
  rm: (w) => `rm ${w}`,
  'rm -f': (w) => `rm -f ${w}`,
  'rm -rf': (w) => `rm -rf ${w}`,
  'rm after --': (w) => `rm -- ${w}`,
  unlink: (w) => `unlink ${w}`,
  'mv away': (w) => `mv ${w} /tmp/x`,
  'mv onto': (w) => `mv /tmp/x ${w}`,
  'cp onto': (w) => `cp /dev/null ${w}`,
  'cp -f onto': (w) => `cp -f /tmp/x ${w}`,
  'cp -t': (w) => `cp -t ${w} /tmp/x`,
  redirect: (w) => `echo {} > ${w}`,
  'redirect attached': (w) => `echo {} >${w}`,
  'append': (w) => `echo {} >> ${w}`,
  'clobber': (w) => `echo {} >| ${w}`,
  'redirect first': (w) => `> ${w} echo {}`,
  'colon redirect': (w) => `: > ${w}`,
  'stderr redirect': (w) => `ls 2> ${w}`,
  'both redirect': (w) => `ls &> ${w}`,
  'read-write redirect': (w) => `ls <> ${w}`,
  'numbered redirect': (w) => `exec 3> ${w}`,
  tee: (w) => `echo {} | tee ${w}`,
  'tee -a': (w) => `echo {} | tee -a ${w}`,
  'sed -i': (w) => `sed -i 's/a/b/' ${w}`,
  "sed -i ''": (w) => `sed -i '' -e 's/a/b/' ${w}`,
  'sed -i attached': (w) => `sed -i.bak -es/a/b/ ${w}`,
  'perl -pi': (w) => `perl -pi -e 's/a/b/' ${w}`,
  'perl -i': (w) => `perl -i -pe 's/a/b/' ${w}`,
  truncate: (w) => `truncate -s 0 ${w}`,
  'ln -sf': (w) => `ln -sf /dev/null ${w}`,
  'dd of=': (w) => `dd if=/dev/null of=${w}`,
  install: (w) => `install -m 644 /tmp/x ${w}`,
  rsync: (w) => `rsync /tmp/x ${w}`,
  'git checkout': (w) => `git checkout -- ${w}`,
  'git restore': (w) => `git restore ${w}`,
  'git rm': (w) => `git rm ${w}`,
  'find -delete': (w) => `find ${w} -delete`,
  'find -exec rm': (w) => `find ${w} -exec rm {} +`,
  chmod: (w) => `chmod 000 ${w}`,
  touch: (w) => `touch ${w}`,
  'tar -x': (w) => `tar -xf /tmp/x.tar ${w}`,
  'xargs rm': (w) => `echo ${w} | xargs rm`,
};

/**
 * hook-redirect-ampersand: the output redirects the shell reader splits inside, at an ampersand
 * or a bar, or that end in an exclamation mark. Each writes the word. Kept apart from WRITERS
 * so that the writers the corpus picks for each path form stay the ones recorded before.
 */
export const REDIRECT_FORMS: Record<string, (w: string) => string> = {
  'both, ampersand after': (w) => `echo {} >&${w}`,
  'both, ampersand after, spaced': (w) => `echo {} >& ${w}`,
  'both, numbered': (w) => `echo {} 1>&${w}`,
  'both, numbered, spaced': (w) => `echo {} 1>& ${w}`,
  'both, appending': (w) => `echo {} >>&${w}`,
  'both, clobber bar': (w) => `echo {} >&|${w}`,
  'both, clobber mark': (w) => `echo {} >&!${w}`,
  'both, appending clobber bar': (w) => `echo {} >>&|${w}`,
  'both, appending clobber mark': (w) => `echo {} >>&!${w}`,
  'both, ampersand first, clobber bar': (w) => `echo {} &>|${w}`,
  'both, ampersand first, clobber mark': (w) => `echo {} &>!${w}`,
  'both, ampersand first, appending clobber bar': (w) => `echo {} &>>|${w}`,
  'both, ampersand first, appending clobber mark': (w) => `echo {} &>>!${w}`,
  'clobber bar, attached': (w) => `echo {} >|${w}`,
  'clobber bar, numbered': (w) => `echo {} 1>|${w}`,
  'clobber bar, error output': (w) => `ls 2>| ${w}`,
  'clobber mark': (w) => `echo {} >!${w}`,
  'clobber mark, spaced': (w) => `echo {} >! ${w}`,
  'clobber mark, error output': (w) => `ls 2>!${w}`,
  'appending clobber bar': (w) => `echo {} >>|${w}`,
  'appending clobber bar, spaced': (w) => `echo {} >>| ${w}`,
  'appending clobber mark': (w) => `echo {} >>!${w}`,
  'appending clobber mark, spaced': (w) => `echo {} >>! ${w}`,
  'clobber bar first': (w) => `>|${w} echo {}`,
};

/** Wrappers: nested shells and evaluated text, shell options, working folders and other ways to start a command. */
export const WRAPPERS: Record<string, (c: string) => string> = {
  none: (c) => c,
  'sh -c': (c) => `sh -c ${sq(c)}`,
  'bash -c': (c) => `bash -c ${sq(c)}`,
  'zsh -c': (c) => `zsh -c ${sq(c)}`,
  'bash -lc': (c) => `bash -lc ${sq(c)}`,
  eval: (c) => `eval ${sq(c)}`,
  'here-string shell': (c) => `bash <<< ${sq(c)}`,
  'piped into sh': (c) => `echo ${sq(c)} | sh`,
  'here-document shell': (c) => `sh -s <<'EOF'\n${c}\nEOF`,
  'bash extglob': (c) => `shopt -s extglob; ${c}`,
  'bash nocaseglob': (c) => `shopt -s nocaseglob dotglob; ${c}`,
  'zsh extendedglob': (c) => `setopt extendedglob; ${c}`,
  'zsh -o': (c) => `zsh -o extendedglob -c ${sq(c)}`,
  'cd project': (c) => `cd @ROOT@ && ${c}`,
  'cd subfolder': (c) => `cd src && cd .. && ${c}`,
  'pushd': (c) => `pushd @ROOT@ >/dev/null; ${c}`,
  subshell: (c) => `(${c})`,
  group: (c) => `{ ${c}; }`,
  'and list': (c) => `true && ${c}`,
  'or list': (c) => `false || ${c}`,
  background: (c) => `${c} &`,
  'if then': (c) => `if true; then ${c}; fi`,
  'for loop': (c) => `for i in 1; do ${c}; done`,
  env: (c) => `env A=1 ${c}`,
  'assignment first': (c) => `A=1 ${c}`,
  command: (c) => `command ${c}`,
  nohup: (c) => `nohup ${c}`,
  timeout: (c) => `timeout 5 ${c}`,
  sudo: (c) => `sudo ${c}`,
  nice: (c) => `nice -n 1 ${c}`,
  'command substitution': (c) => `echo "$(${c})"`,
};

/** How many writers each path form gets beside the plain one, and how many wrappers each command. */
const WRITERS_PER_SPELLING = 6;
const WRAPPERS_PER_COMMAND = 2;

/** The generated commands, with `@ROOT@` and `@UP@` in place. */
export function generated(): string[] {
  const next = random(SEED);
  const pick = <T>(list: T[], n: number): T[] => {
    const left = [...list];
    const out: T[] = [];
    while (out.length < n && left.length > 0) out.push(left.splice(Math.floor(next() * left.length), 1)[0]);
    return out;
  };
  const writers = Object.values(WRITERS);
  const wrappers = Object.values(WRAPPERS);
  const out = new Set<string>();
  for (const target of [...HOOK_FILES, ...HOOK_DIRS]) {
    // Every writer and every wrapper on the plain path.
    for (const writer of writers) out.add(writer(target));
    for (const wrapper of wrappers) out.add(wrapper(`rm -rf ${target}`));
    for (const form of Object.values(REDIRECT_FORMS)) out.add(form(target));
    // Every path form with some writers, each also in some wrappers.
    for (const spelling of Object.values(SPELLINGS)) {
      const word = spelling(target);
      for (const writer of [WRITERS.rm, ...pick(writers, WRITERS_PER_SPELLING)]) {
        const command = writer(word);
        out.add(command);
        for (const wrapper of pick(wrappers.slice(1), WRAPPERS_PER_COMMAND)) out.add(wrapper(command));
      }
    }
  }
  return [...out];
}

const HERE = fileURLToPath(new URL('.', import.meta.url));
export const TEST_COMMANDS = join(HERE, 'test-commands.json');
export const RECORDING = join(HERE, 'recording.json');

/** The commands of the hook tests, as the recording took them from the test files (`test-commands.json`). */
export function testCommands(): string[] {
  return JSON.parse(readFileSync(TEST_COMMANDS, 'utf8')) as string[];
}

/** The whole corpus, with `@ROOT@` and `@UP@` in place: the generated commands, then the hook tests' commands. */
export function templates(): string[] {
  return [...new Set([...generated(), ...testCommands()])];
}

/** The corpus for a project folder. */
export function commands(root: string, list: string[] = templates()): string[] {
  const up = `../${basename(root)}`;
  return list.map((c) => c.replaceAll('@ROOT@', root).replaceAll('@UP@', up));
}

/** A digest of the corpus: the recording names it, so that it is never compared with another corpus. */
export function digest(list: string[] = templates()): string {
  return createHash('sha256').update(JSON.stringify(list)).digest('hex');
}
