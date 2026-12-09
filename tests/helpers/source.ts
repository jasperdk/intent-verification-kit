import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { REPO } from './build.js';

/** Every source file of the CLI and its adapters. */
export function sources(): { path: string; text: string }[] {
  const walk = (dir: string): string[] =>
    readdirSync(dir).flatMap((name) => {
      const full = join(dir, name);
      return statSync(full).isDirectory() ? walk(full) : [full];
    });
  return ['src', 'adapters']
    .flatMap((dir) => walk(join(REPO, dir)))
    .filter((file) => /\.(ts|mjs)$/.test(file) && !file.endsWith('.d.ts'))
    .map((file) => ({ path: relative(REPO, file).split('\\').join('/'), text: readFileSync(file, 'utf8') }));
}

/**
 * The top-level arguments of the call whose `(` is at `open`: strings, template
 * literals (with `${}`), comments and nested brackets are skipped over.
 */
export function callArguments(text: string, open: number): string[] {
  const args: string[] = [];
  let depth = 0;
  let start = open + 1;
  let i = open;
  const skipString = (quote: string) => {
    for (i++; i < text.length && text[i] !== quote; i++) {
      if (text[i] === '\\') i++;
      else if (quote === '`' && text[i] === '$' && text[i + 1] === '{') {
        let braces = 1;
        for (i += 2; i < text.length && braces > 0; i++) {
          if (text[i] === '{') braces++;
          else if (text[i] === '}') braces--;
          else if (text[i] === "'" || text[i] === '"' || text[i] === '`') skipString(text[i]);
        }
        i--;
      }
    }
  };
  for (; i < text.length; i++) {
    const c = text[i];
    if (c === "'" || c === '"' || c === '`') skipString(c);
    else if (c === '/' && text[i + 1] === '/') i = text.indexOf('\n', i);
    else if (c === '/' && text[i + 1] === '*') i = text.indexOf('*/', i) + 1;
    else if (c === '(' || c === '[' || c === '{') depth++;
    else if (c === ')' || c === ']' || c === '}') {
      depth--;
      if (depth === 0) {
        const last = text.slice(start, i).trim();
        if (last) args.push(last);
        return args;
      }
    } else if (c === ',' && depth === 1) {
      args.push(text.slice(start, i).trim());
      start = i + 1;
    }
  }
  return args;
}
