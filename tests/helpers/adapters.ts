import { cpSync, mkdtempSync, realpathSync, symlinkSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { REPO } from './build.js';
import { write } from './project.js';

export interface FakeAdapter {
  /** Where it reads a skill: `<place>/<skill name>.md`; no place for skills when absent. */
  skill?: string;
  /** A JSON list file its one hook lives in: install adds the adapter's name to the list, keeping what is there. */
  hookFile?: string;
  /** Chosen when a project names no harness. */
  byDefault?: boolean;
  /** A text to put before the skill's, so that two adapters can disagree on one file. */
  skillPrefix?: string;
}

/**
 * The source of an adapter module for tests. Its one hook (`<name> hook`) is current when
 * its name is in the list in `hookFile`; `install` appends the name to the list it is given,
 * so two adapters that share the file show whether each sees the other's text.
 */
export function adapterSource(name: string, opts: FakeAdapter | string = {}): string {
  const o: FakeAdapter = typeof opts === 'string' ? { skill: opts } : opts;
  const lines = [
    `export const name = ${JSON.stringify(name)};`,
    'export const events = {};',
    `export const files = ${JSON.stringify(o.hookFile === undefined ? [] : [o.hookFile])};`,
    'export const dirs = [];',
  ];
  if (o.byDefault) lines.push('export const byDefault = true;');
  if (o.hookFile === undefined) {
    lines.push('export const seen = () => [];', 'export const install = () => ({ writes: {}, lines: [], notes: [], refused: [] });');
  } else {
    const file = JSON.stringify(o.hookFile);
    const id = JSON.stringify(`${name} hook`);
    lines.push(
      `const list = (t) => { try { const v = JSON.parse(t ?? '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };`,
      `export const seen = (texts) => { const t = texts[${file}] ?? null; const has = list(t).includes(${JSON.stringify(name)});` +
        ` return [{ id: ${id}, file: ${file}, state: has ? 'current' : 'missing', text: t ?? '', prefix: has ? 'x' : null }]; };`,
      `export const install = (texts) => { const l = list(texts[${file}]); if (l.includes(${JSON.stringify(name)}))` +
        ` return { writes: {}, lines: [{ id: ${id}, file: ${file}, action: 'unchanged' }], notes: [], refused: [] };` +
        ` return { writes: { [${file}]: JSON.stringify([...l, ${JSON.stringify(name)}]) }, lines: [{ id: ${id}, file: ${file}, action: 'added' }], notes: [], refused: [] }; };`,
    );
  }
  if (o.skill !== undefined) {
    const prefix = JSON.stringify(o.skillPrefix ?? '');
    lines.push(
      `export const skillFile = (skill, mark) => ({ path: \`${o.skill}/\${skill.name}.md\`, text: ${prefix} + \`\${mark}\\n\${skill.description}\\n\${skill.body}\` });`,
    );
  }
  return `${lines.join('\n')}\n`;
}

/** The CLI of a copy of the package whose `adapters/` holds only these (name to module source). */
export function packageWith(adapters: Record<string, string>, temp?: string[]) {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'openintend-package-')));
  temp?.push(dir);
  for (const path of ['bin', 'dist', 'package.json']) cpSync(join(REPO, path), join(dir, path), { recursive: true });
  symlinkSync(join(REPO, 'node_modules'), join(dir, 'node_modules'), 'dir');
  for (const [name, text] of Object.entries(adapters)) write(dir, { [`adapters/${name}/index.mjs`]: text });
  return (cwd: string, args: string[]) => {
    const r = spawnSync('node', [join(dir, 'bin/ivk.js'), ...args], { cwd, encoding: 'utf8' });
    return { exitCode: r.status, stdout: r.stdout, stderr: r.stderr };
  };
}
