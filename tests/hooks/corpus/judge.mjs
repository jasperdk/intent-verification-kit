// hook-shell-spellings: judge a list of shell commands by each harness's hook, as the
// adapters of one build read them (the present one or a build of the recorded commit).
//
//   node tests/hooks/corpus/judge.mjs <adapters folder> <project folder> <commands.json> <answers.json> [<harness>,...]
//
// Without the last argument every harness is judged; with it only those named, so that the
// harnesses can be judged side by side (judging.ts puts their answers together).
//
// Each command goes to each adapter's `check` as its shell tool's call, from the project
// folder, from a subfolder (`src`) and with no working folder named. A refusal, or a check
// that throws (which the hook answers with a refusal), counts as refused. The answers are one
// bit per command for each harness and folder, and the slowest check in milliseconds.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const HARNESSES = ['claude-code', 'codex', 'opencode', 'pi'];
export const FOLDERS = ['project', 'subfolder', 'none'];

/** The shell tool's call for each harness, from a working folder (undefined: none named). */
const CALLS = {
  'claude-code': (command, cwd) => ({ tool_name: 'Bash', tool_input: { command, description: 'd' }, ...(cwd ? { cwd } : {}) }),
  codex: (command, cwd) => ({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command }, ...(cwd ? { cwd } : {}) }),
  opencode: (command, cwd) => ({ tool: 'shell', input: { command }, ...(cwd ? { directory: cwd } : {}) }),
  pi: (command, cwd) => ({ toolName: 'bash', input: { command }, ...(cwd ? { cwd } : {}) }),
};

const [dir, root, commandsFile, out, only] = process.argv.slice(2);
const names = only === undefined ? HARNESSES : only.split(',');
for (const name of names) {
  if (!HARNESSES.includes(name)) {
    console.error(`judge: "${name}" is not a harness the judge knows (${HARNESSES.join(', ')})`);
    process.exit(2);
  }
}
const list = JSON.parse(readFileSync(commandsFile, 'utf8'));
process.env.IVK_PROJECT_DIR = root;
process.env.CLAUDE_PROJECT_DIR = root;
const refused = {};
const counts = {};
let slowest = 0;
for (const name of names) {
  const { check } = await import(pathToFileURL(join(dir, name, 'index.mjs')).href);
  for (const folder of FOLDERS) {
    const cwd = folder === 'project' ? root : folder === 'subfolder' ? join(root, 'src') : undefined;
    const bits = new Uint8Array(Math.ceil(list.length / 8));
    let n = 0;
    list.forEach((command, i) => {
      const start = performance.now();
      let no;
      try {
        no = check(CALLS[name](command, cwd), root) !== null;
      } catch {
        no = true;
      }
      slowest = Math.max(slowest, performance.now() - start);
      if (no) {
        bits[i >> 3] |= 1 << (i & 7);
        n++;
      }
    });
    refused[`${name}/${folder}`] = Buffer.from(bits).toString('base64');
    counts[`${name}/${folder}`] = n;
  }
}
writeFileSync(out, JSON.stringify({ commands: list.length, refused, counts, slowest }));
