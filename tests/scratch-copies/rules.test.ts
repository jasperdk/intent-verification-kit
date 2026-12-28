// scratch-copies: a shell write to a hook file passes when every place it names is an absolute
// path inside the system temporary folder and none is the project's own; every other write
// keeps today's refusal, with a line that names the case.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, linkSync, mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { afterAll, describe, expect, test, vi } from 'vitest';
import { check } from '../../adapters/claude-code/index.mjs';
import { check as codexCheck } from '../../adapters/codex/index.mjs';
import { check as opencodeCheck } from '../../adapters/opencode/index.mjs';
import { check as piCheck } from '../../adapters/pi/index.mjs';
import { checkCommand } from '../../src/hooks/rules.js';
import { cli } from '../helpers/cli.js';
import { project, write } from '../helpers/project.js';

vi.setConfig({ testTimeout: 120_000 });

const temp: string[] = [];
afterAll(() => {
  for (const dir of temp) rmSync(dir, { recursive: true, force: true });
});

const SETTINGS = '.claude/settings.json';
const GUARD = '.github/workflows/ivk-guard.yml';
const ARCHIVE_SCRIPT = 'scripts/archive-job.mjs';
const PRE_PUSH = '.git/hooks/pre-push';
/** Today's reason for a shell write to a hook file. */
const TODAY = /Refused: .*which wires Intent Verification Kit's hooks\. Agents never remove or weaken the hooks/;
/** The line this change adds to that refusal. */
const ADDED = /One shell write passes: a scratch copy, when every hook file and hook folder the command names is an absolute path inside the system temporary folder \(/;
/** The sentence of the added line that names the path that passes. */
const NAMES_PATH = /Written that way, /;

/** Run with the environment changed, and put it back. */
function withEnv<T>(values: Record<string, string | undefined>, fn: () => T): T {
  const was = Object.fromEntries(Object.keys(values).map((key) => [key, process.env[key]]));
  const set = (all: Record<string, string | undefined>) => {
    for (const [key, value] of Object.entries(all)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  };
  set(values);
  try {
    return fn();
  } finally {
    set(was);
  }
}
/** Run with the hook's temporary folder (what the process reports) set to `dir`. */
const inTemp = <T>(dir: string, fn: () => T) => withEnv({ TMPDIR: dir }, fn);

/** A new folder in the temporary folder the process reports now, real path resolved. */
function folder(prefix = 'ivk-sc-', parent = tmpdir()): string {
  const dir = realpathSync(mkdtempSync(join(parent, prefix)));
  temp.push(dir);
  return dir;
}

const git = (cwd: string, args: string[]) => {
  const r = spawnSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', ...args], { cwd, encoding: 'utf8' });
  expect(r.status, `git ${args.join(' ')}: ${r.stderr}`).toBe(0);
  return r.stdout;
};

/** A project that chose every harness, in a git repository, with the hooks installed and committed. */
function chosen(): string {
  const root = project({ [ARCHIVE_SCRIPT]: '// the archive job\n', 'README.md': 'a project\n' }, 'version: 1\nharnesses: [claude-code, codex, opencode, pi]\n');
  temp.push(root);
  git(root, ['init', '-q']);
  const r = cli(root, ['hooks', 'install', '--pre-push']);
  expect(r.exitCode, r.stderr).toBe(0);
  expect(existsSync(join(root, SETTINGS))).toBe(true);
  expect(existsSync(join(root, PRE_PUSH))).toBe(true);
  git(root, ['add', '-A']);
  git(root, ['commit', '-q', '-m', 'a project']);
  return root;
}

/** A fresh clone of the project in a new folder. */
function clone(root: string, at = join(folder(), 'clone')): string {
  git(root, ['clone', '-q', root, at]);
  expect(existsSync(join(at, SETTINGS))).toBe(true);
  return at;
}

/** What each harness and each of its shell tools answers for a command line, started in `cwd` when given. */
function shells(root: string, command: string, cwd?: string): Record<string, string | null> {
  const at = cwd === undefined ? {} : { cwd };
  return {
    'claude-code Bash': check({ tool_name: 'Bash', tool_input: { command }, ...at }, root),
    'claude-code PowerShell': check({ tool_name: 'PowerShell', tool_input: { command }, ...at }, root),
    'claude-code Monitor': check({ tool_name: 'Monitor', tool_input: { command }, ...at }, root),
    'codex Bash': codexCheck({ tool_name: 'Bash', tool_input: { command }, cwd: cwd ?? root }, root),
    'opencode shell': opencodeCheck({ tool: 'shell', input: { command }, ...(cwd === undefined ? {} : { directory: cwd }) }, root),
    'pi bash': piCheck({ toolName: 'bash', input: { command }, ...at }, root),
    'pi powershell': piCheck({ toolName: 'powershell', input: { command }, ...at }, root),
  };
}
const passes = (root: string, command: string, cwd?: string) => {
  for (const [where, answer] of Object.entries(shells(root, command, cwd))) expect(answer, `${where}: ${command}`).toBeNull();
};
/** Refused in every harness and shell tool, with today's reason. */
const refused = (root: string, command: string, cwd?: string) => {
  for (const [where, answer] of Object.entries(shells(root, command, cwd))) expect(answer ?? 'passed', `${where}: ${command}`).toMatch(TODAY);
};

describe('a shell write to a hook file in a scratch copy', () => {
  test('process-hooks: a hook-file write inside the temporary folder passes in every harness', () => {
    const root = chosen();
    const c = clone(root);
    const other = clone(root);
    for (const command of [
      // Put the clone back to an older archive script.
      `git -C ${c} checkout HEAD -- ${join(c, ARCHIVE_SCRIPT)}`,
      `git -C ${c} checkout -- ${join(c, ARCHIVE_SCRIPT)}`,
      `git -C ${c} restore --source=HEAD ${join(c, ARCHIVE_SCRIPT)}`,
      // A weakened guard workflow.
      `echo 'on: push' > ${join(c, GUARD)}`,
      `printf 'jobs: {}\\n' >> ${join(c, GUARD)}`,
      `cp ${join(c, 'README.md')} ${join(c, GUARD)}`,
      `echo x | tee ${join(c, GUARD)}`,
      `truncate -s 0 ${join(c, GUARD)}`,
      `cat > ${join(c, GUARD)} <<'EOF'\non: push\njobs: {}\nEOF`,
      // Edit in place, copy and move within the temporary folder, remove.
      `sed -i -e 's/ivk/true/' ${join(c, SETTINGS)}`,
      `sed -i '' -e 's/ivk/true/' ${join(c, SETTINGS)}`,
      `cp ${join(c, SETTINGS)} ${join(other, SETTINGS)}`,
      `cp ${join(c, SETTINGS)} ${join(other, '.claude')}/`,
      `mv ${join(c, SETTINGS)} ${join(other, SETTINGS)}`,
      `mv ${join(c, SETTINGS)} ${join(other, '.claude')}`,
      `rm ${join(c, SETTINGS)}`,
      `rm -f ${join(c, SETTINGS)} ${join(c, GUARD)}`,
      `rm -rf ${join(c, '.github')}`,
      `git -C ${c} rm -q ${join(c, SETTINGS)}`,
      // The clone's own pre-push hook.
      `echo '#!/bin/sh' > ${join(c, PRE_PUSH)}`,
      `chmod +x ${join(c, PRE_PUSH)}`,
      `rm ${join(c, PRE_PUSH)}`,
      // Another harness's files, and inside a shell's text.
      `rm ${join(c, '.codex/hooks.json')}`,
      `bash -c "rm ${join(c, SETTINGS)}"`,
    ]) {
      passes(root, command);
    }
    // What passes lets nothing else on its line through: beside a command another rule refuses, the line is refused.
    for (const command of [
      `rm ${join(c, SETTINGS)} && git -C ${c} push --no-verify`,
      `rm ${join(c, SETTINGS)}; ivk approve demo`,
      `git -C ${c} -c core.hooksPath=${join(c, 'x')} checkout HEAD -- ${join(c, ARCHIVE_SCRIPT)}`,
      `rm ${join(c, SETTINGS)} && rm ${join(root, 'ivk/config.yaml')}`,
    ]) {
      for (const [where, answer] of Object.entries(shells(root, command))) expect(answer ?? 'passed', `${where}: ${command}`).toMatch(/^Refused/);
    }
  });

  test("process-hooks: a hook-file write outside the temporary folder keeps today's refusal", () => {
    const root = chosen();
    const checkout = folder('ivk-checkout-');
    cpSync(root, checkout, { recursive: true });
    // The hook's temporary folder is another one: the project and its other checkout lie outside it.
    const inner = folder('ivk-sys-');
    inTemp(inner, () => {
      const fx = join(inner, 'fx');
      cpSync(root, fx, { recursive: true });
      for (const command of [
        `echo x > ${join(checkout, SETTINGS)}`,
        `rm ${join(checkout, GUARD)}`,
        `sed -i -e 's/a/b/' ${join(checkout, SETTINGS)}`,
        `git -C ${checkout} checkout HEAD -- ${join(checkout, ARCHIVE_SCRIPT)}`,
        `echo x > ${join(checkout, PRE_PUSH)}`,
        `cp ${join(fx, SETTINGS)} ${join(checkout, SETTINGS)}`,
        `rm -rf ${join(checkout, '.github')}`,
        `rm fx/${SETTINGS}`,
        `cd ${inner} && rm ./fx/${SETTINGS}`,
        `rm ${inner}/fx/../fx/${SETTINGS}`,
        `rm ~/fx/${SETTINGS}`,
        `rm $HOME/fx/${SETTINGS}`,
        `rm "$TMPDIR/fx/${SETTINGS}"`,
        `rm \${T}/fx/${SETTINGS}`,
        `rm ${inner}/f*/${SETTINGS}`,
        `rm ${inner}/f?/${SETTINGS}`,
        // Another folder named as the temporary folder.
        `TMPDIR=${checkout} rm ${join(checkout, SETTINGS)}`,
        `export TMPDIR=${checkout}; rm ${join(checkout, SETTINGS)}`,
        // A redirect whose target is partly quoted: the shell still redirects.
        `echo {} >".c"laude/settings.json`,
        `echo {} >'.github/workflows/ivk-guard.yml'`,
        `echo {} >.g''ithub/workflows/archive.yml`,
        `echo {} >.g\\ithub/workflows/ivk-guard.yml`,
        `echo {} >".github/workflows"`,
        `echo {} >".c"laude/settings.json ${join(fx, SETTINGS)}`,
        `echo {} >"${join(fx, SETTINGS)}"`,
        // A wrapper, an option the rule does not place, a program it cannot read.
        `xargs rm ${join(fx, SETTINGS)}`,
        `cp -t ${join(fx, '.claude')} ${join(fx, 'README.md')}`,
        `perl -i -pe 's/a/b/' ${join(fx, SETTINGS)}`,
        `node build.js > ${join(fx, SETTINGS)}`,
      ]) {
        refused(root, command);
      }
    });
  });

  test("process-hooks: the project's hook files reached from inside the temporary folder stay refused", () => {
    const outer = folder('ivk-outer-');
    const inner = join(outer, 'sys');
    mkdirSync(inner);
    inTemp(inner, () => {
      const root = chosen();
      expect(root.startsWith(inner)).toBe(true);
      const home = join(inner, 'home');
      const user = join(home, SETTINGS);
      write(home, { [SETTINGS]: '{}\n' });
      const fx = clone(root, join(inner, 'clone'));
      const own = join(root, SETTINGS);
      const into = join(fx, SETTINGS);
      mkdirSync(join(fx, 'hard/.claude'), { recursive: true });
      linkSync(own, join(fx, 'hard', SETTINGS));
      symlinkSync(root, join(fx, 'via'));
      const away = join(outer, 'away');
      write(away, { [SETTINGS]: '{}\n' });
      const missing = '.github/workflows/archive.yml';
      expect(existsSync(join(root, missing))).toBe(false);
      withEnv({ HOME: home, CLAUDE_CONFIG_DIR: undefined }, () => {
        for (const command of [
          // By absolute path: a project hook file, its pre-push hook, the user settings.
          `echo x > ${own}`,
          `rm ${own}`,
          `sed -i -e 's/a/b/' ${own}`,
          `rm ${join(root, GUARD)}`,
          `echo x > ${join(root, PRE_PUSH)}`,
          `rm ${join(root, PRE_PUSH)}`,
          `echo x > ${user}`,
          `rm ${user}`,
          // A hard link, and a path through a symlinked folder, also to a file that is not there yet.
          `echo x > ${join(fx, 'hard', SETTINGS)}`,
          `rm ${join(fx, 'hard', SETTINGS)}`,
          `echo x > ${join(fx, 'via', SETTINGS)}`,
          `echo x > ${join(fx, 'via', missing)}`,
          `echo x > ${join(fx, 'via', PRE_PUSH)}`,
          // Linked or moved into the clone.
          `ln ${own} ${into}`,
          `ln -s ${own} ${into}`,
          `mv ${own} ${into}`,
          `mv ${own} ${join(fx, '.claude')}/`,
          // A hook file outside the temporary folder spelt with a doubled slash, beside one inside it.
          `rm ${into} ${join(away, '.claude')}//settings.json`,
          `rm ${into} ${away}//.claude/settings.json`,
          // A writer's operands after a duplicated descriptor: the shell runs one command.
          `dd 2>&1 of=${root}/.claude//settings.json > ${into}`,
          `dd &> ${into} of=${root}/.claude//settings.json`,
          `dd 2>&1 of=${own} > ${into}`,
          `rm 2>&1 -rf ${away} > ${into}`,
          // A hook file copied in from outside the temporary folder.
          `cp ${join(away, SETTINGS)} ${into}`,
          `mv ${join(away, SETTINGS)} ${into}`,
          // The clone and the project in one command.
          `rm ${into} ${own}`,
          `rm -rf ${join(fx, '.claude')} ${root}`,
          `cp ${into} ${own}`,
          `cp ${into} ${join(root, '.claude')}/`,
          `echo x | tee ${into} ${own}`,
          // git told where its work tree or its git data is.
          `git --work-tree=${root} checkout HEAD -- ${join(fx, ARCHIVE_SCRIPT)}`,
          `git --git-dir=${join(root, '.git')} checkout HEAD -- ${join(fx, ARCHIVE_SCRIPT)}`,
          `GIT_DIR=${join(root, '.git')} git checkout HEAD -- ${join(fx, ARCHIVE_SCRIPT)}`,
          `GIT_WORK_TREE=${root} git -C ${fx} checkout HEAD -- ${join(fx, ARCHIVE_SCRIPT)}`,
          `GIT_DIR=${join(root, '.git')}; git checkout HEAD -- ${join(fx, ARCHIVE_SCRIPT)}`,
          // A link made earlier on the line.
          `ln -s ${root} ${join(inner, 'r')} && echo x > ${join(inner, 'r', SETTINGS)}`,
          // A word the shell reads as two places: a redirect glued on, a PowerShell list, a grouping.
          `rm ${into}>${own}`,
          `rm ${into}>>${own}`,
          `rm ${into}<${own}`,
          `echo '{}' | tee ${into}>${own}`,
          `rm ${into},${own}`,
          `rm ${into}(${own})`,
          `rm ${into}#${own}`,
          `rm ${into}!${own}`,
          // A redirect glued to a word the reading takes as an option or a value.
          `truncate --size=0>${own} ${into}`,
          `shred -n 1>${own} ${into}`,
          `sed -i -e 's/a/b/'>${own} ${into}`,
          `rm -f>${own} ${into}`,
          `truncate --size=0>${join(root, '.claude//settings.json')} ${into}`,
        ]) {
          refused(root, command);
        }
      });
      // A hook folder of a project that is not there yet: the project takes a harness from the machine, or chose another.
      const bare = join(inner, 'bare');
      write(bare, { 'ivk/config.yaml': 'version: 1\nharnesses: [claude-code, codex, opencode, pi]\n', 'ivk/ledger.jsonl': '', 'sub/a.txt': 'a\n' });
      git(bare, ['init', '-q', '--template=']);
      expect(existsSync(join(bare, '.claude'))).toBe(false);
      expect(existsSync(join(bare, '.git/hooks'))).toBe(false);
      mkdirSync(join(fx, '.codex'), { recursive: true });
      mkdirSync(join(fx, '.git/hooks'), { recursive: true });
      // A hook folder in a sub-folder of the project that holds no hook file yet, spelt with a doubled slash.
      mkdirSync(join(bare, 'sub/.opencode'), { recursive: true });
      mkdirSync(join(fx, '.opencode/plugins'), { recursive: true });
      for (const command of [
        `mv ${join(fx, '.opencode/plugins')} ${bare}/sub/.opencode//plugins`,
        `ln -s ${join(fx, '.opencode/plugins')} ${bare}/sub//.opencode/plugins`,
        `mv ${join(fx, '.claude')} ${bare}/sub//.claude`,
      ]) {
        for (const [where, answer] of Object.entries(shells(bare, command))) expect(answer ?? 'passed', `${where}: ${command}`).toMatch(/^Refused/);
      }
      // By its own path, and through a symlinked folder that leads into it.
      const via = join(inner, 'via-bare');
      symlinkSync(bare, via);
      for (const to of [bare, via]) {
        for (const command of [
          `mv ${join(fx, '.claude')} ${join(to, '.claude')}`,
          `ln -s ${join(fx, '.claude')} ${join(to, '.claude')}`,
          `mv ${join(fx, '.github')} ${join(to, '.github')}`,
          `ln -s ${join(fx, '.github/workflows')} ${join(to, '.github/workflows')}`,
          `ln -s ${join(fx, '.codex')} ${join(to, 'sub/.codex')}`,
          `mv ${join(fx, '.git/hooks')} ${join(to, '.git/hooks')}`,
          `echo x > ${join(to, '.claude/settings.json')}`,
          `echo x > ${join(to, 'sub/.codex/hooks.json')}`,
          `echo x > ${join(to, '.git/hooks/pre-push')}`,
        ]) {
          // Every harness refuses; Codex's hook, which this project does not install, for that reason.
          for (const [where, answer] of Object.entries(shells(bare, command))) {
            expect(answer ?? 'passed', `${where}: ${command}`).toMatch(where.startsWith('codex') ? /^Refused/ : TODAY);
          }
        }
      }
    });
  });

  test("process-hooks: the project's hook folders reached from inside the temporary folder stay refused", () => {
    const root = chosen();
    const c = clone(root);
    for (const command of [
      `mv ${join(root, '.claude')} ${c}/`,
      `mv ${join(root, '.claude')} ${join(c, '.claude')}`,
      `mv ${join(root, '.github')} ${join(c, 'x')}`,
      `rm -rf ${join(root, '.claude')}`,
      `rm -rf ${join(root, '.github/workflows')}`,
      `rm -rf ${join(root, '.git/hooks')}`,
      `rmdir ${join(root, '.git/hooks')}`,
      // A folder above them, beside a hook folder of the clone.
      `rm -rf ${join(c, '.github')} ${root}`,
      `rm -rf ${join(c, '.claude')} ${join(root, '.git')}`,
      `mv ${root} ${join(c, '.claude')}`,
    ]) {
      refused(root, command);
    }
  });

  test('process-hooks: git in a clone passes only without a work-tree or git-data option', () => {
    const root = chosen();
    const c = clone(root);
    const script = join(c, ARCHIVE_SCRIPT);
    passes(root, `cd ${c} && git checkout HEAD -- ${script}`);
    passes(root, `git -C ${c} checkout HEAD -- ${script}`);
    for (const command of [
      `git -C ${c} --work-tree=${c} checkout HEAD -- ${script}`,
      `git --git-dir=${join(c, '.git')} checkout HEAD -- ${script}`,
      `GIT_DIR=${join(c, '.git')} git checkout HEAD -- ${script}`,
      `GIT_WORK_TREE=${c} git -C ${c} checkout HEAD -- ${script}`,
      `cd ${c} && GIT_INDEX_FILE=${join(c, 'index')} git checkout HEAD -- ${script}`,
    ]) {
      refused(root, command);
    }
  });

  test('process-hooks: a refusal names the way that passes', () => {
    const root = chosen();
    const c = clone(root);
    const file = join(c, SETTINGS);
    const each = (command: string, cwd: string | undefined, fn: (answer: string, where: string) => void) => {
      for (const [where, answer] of Object.entries(shells(root, command, cwd))) {
        expect(answer ?? 'passed', `${where}: ${command}`).toMatch(TODAY);
        expect(answer ?? 'passed', `${where}: ${command}`).toMatch(ADDED);
        fn(answer ?? '', `${where}: ${command}`);
      }
    };
    // By a relative path from the clone, and from the project: both name the clone's absolute path.
    each(`rm ${SETTINGS}`, c, (answer, where) => expect(answer, where).toContain(`Written that way, ${SETTINGS} is ${file}.`));
    const fromProject = join(relative(root, c), SETTINGS);
    each(`rm ${fromProject}`, root, (answer, where) => expect(answer, where).toContain(`Written that way, ${fromProject} is ${file}.`));
    each(`cd ${c} && echo x > ${GUARD}`, root, (answer, where) => expect(answer, where).toContain(`is ${join(c, GUARD)}.`));
    // The decision does not change with the folder a call starts in.
    for (const cwd of [c, root, undefined]) {
      passes(root, `rm ${file}`, cwd);
      refused(root, `rm ${SETTINGS}`, cwd);
      refused(root, `rm ${join(root, SETTINGS)}`, cwd);
    }
    // A relative path that resolves into the project names no path.
    const intoProject = join(relative(c, root), SETTINGS);
    each(`rm ${intoProject}`, c, (answer, where) => {
      expect(answer, where).not.toMatch(NAMES_PATH);
      expect(answer, where).not.toContain(join(root, SETTINGS));
    });
    each(`rm ${SETTINGS}`, root, (answer, where) => expect(answer, where).not.toMatch(NAMES_PATH));
    // Nor does one whose start folder is not known, or a path the shell expands.
    for (const [where, answer] of Object.entries(shells(root, `rm ${SETTINGS}`))) {
      if (where === 'codex Bash') continue;
      expect(answer ?? 'passed', where).toMatch(ADDED);
      expect(answer ?? 'passed', where).not.toMatch(NAMES_PATH);
    }
    each(`rm ~/x/${SETTINGS}`, c, (answer, where) => expect(answer, where).not.toMatch(NAMES_PATH));
    // A clone outside the temporary folder, by its absolute path: the line, and no path.
    const checkout = folder('ivk-checkout-');
    cpSync(root, checkout, { recursive: true });
    const inner = folder('ivk-sys-');
    inTemp(inner, () => {
      each(`rm ${join(checkout, SETTINGS)}`, checkout, (answer, where) => {
        expect(answer, where).not.toMatch(NAMES_PATH);
        expect(answer, where).toContain(`system temporary folder (${inner})`);
      });
      each(`rm ${SETTINGS}`, checkout, (answer, where) => expect(answer, where).not.toMatch(NAMES_PATH));
      // Without the project folder the rule refuses as with it.
      expect(checkCommand(`rm ${join(checkout, SETTINGS)}`)).toBe(shells(root, `rm ${join(checkout, SETTINGS)}`)['claude-code Bash']);
    });
  });

  test('process-hooks: other refusals hold inside the temporary folder', () => {
    const root = chosen();
    const c = clone(root);
    const cases: Array<[string, RegExp]> = [
      [`cd ${c} && ivk approve demo`, /Refused by Rule 1 in .*never record an approval/],
      [`cd ${c} && npx ivk accept demo`, /Refused by Rule 1 in .*never record an acceptance/],
      [`cd ${c} && ivk verdict demo`, /Refused by Rule 1 in .*never record a verdict/],
      [`cd ${c} && ivk override demo intents/x.md --from /tmp/x`, /Refused by Rule 1 in .*never apply an owner override/],
      [`cd ${c} && gh pr edit 1 --add-label owner-step`, /never add the label "owner-step"/],
      [`git -C ${c} push --no-verify`, /"git push --no-verify" skips the Intent Verification Kit pre-push guard/],
      [`cd ${c} && git push --no-verify origin main`, /"git push --no-verify" skips the Intent Verification Kit pre-push guard/],
      [`git -C ${c} config core.hooksPath ${join(c, 'x')}`, /setting core\.hooksPath moves git away/],
      [`cd ${c} && git -c core.hooksPath=${join(c, 'x')} push`, /setting core\.hooksPath moves git away/],
      // Beside a hook-file write in the clone: refused whichever rule answers first.
      [`rm ${join(c, SETTINGS)} && git -C ${c} push --no-verify`, /^Refused/],
      [`rm ${join(c, SETTINGS)}; ivk approve demo`, /^Refused/],
    ];
    for (const [command, reason] of cases) {
      for (const cwd of [c, undefined]) {
        for (const [where, answer] of Object.entries(shells(root, command, cwd))) expect(answer ?? 'passed', `${where}: ${command}`).toMatch(reason);
      }
      // The reason is the one the rule gives where it knows no project folder, and so no temporary-folder case.
      expect(checkCommand(command) ?? 'passed', command).toMatch(reason);
    }
  });
});
