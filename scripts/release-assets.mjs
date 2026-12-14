#!/usr/bin/env node
// The files of a GitHub release, written into a folder: the npm package as `npm pack`
// makes it, the landing page as committed under site/public/, and their SHA-256 sums.
// CI runs it on main for a version that has no tag yet (the job `release` of
// .github/workflows/ci.yml), after scripts/prepublish.mjs has built and checked the package.
// It publishes nothing. Exit 0: the names of the files, one a line. Exit 1: a step failed.
// Exit 2: no folder was given.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = process.cwd();
const WINDOWS = process.platform === 'win32';

function stop(code, message) {
  process.stderr.write(`${message}\n`);
  process.exit(code);
}

function run(command, args, cwd, shell = false) {
  const r = spawnSync(command, args, { cwd, encoding: 'utf8', shell });
  if (r.error) stop(1, `"${command} ${args.join(' ')}" could not start: ${r.error.message}`);
  if (r.status !== 0) stop(1, `"${command} ${args.join(' ')}" exited ${r.status}:\n${r.stdout ?? ''}${r.stderr ?? ''}`);
  return r.stdout ?? '';
}

const [folder] = process.argv.slice(2);
if (!folder) stop(2, 'Usage: node scripts/release-assets.mjs <folder>');
const out = resolve(folder);
mkdirSync(out, { recursive: true });

const { version } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));

// 1. The CLI: what `npm publish` would send, installable with `npm install <file>`.
const [packed] = JSON.parse(run('npm', ['pack', '--json', '--ignore-scripts', '--dry-run=false', '--pack-destination', out], ROOT, WINDOWS));
const cli = packed.filename;

// 2. The page: the committed files of site/public/, at the top of the archive. A file that
// is only on this disk is left out, and tests/site/ has checked the page is the generated one.
const site = `ivk-site-${version}.tar.gz`;
const pageDir = join(ROOT, 'site', 'public');
const pageFiles = run('git', ['ls-files'], pageDir).split('\n').filter(Boolean);
if (!pageFiles.includes('index.html')) stop(1, 'site/public/index.html is not committed; run node site/generate.mjs and commit the page.');
run('tar', ['-czf', join(out, site), '-C', pageDir, ...pageFiles], ROOT);

// 3. The sums, in the format `sha256sum --check` reads.
const sum = (file) => `${createHash('sha256').update(readFileSync(join(out, file))).digest('hex')}  ${file}\n`;
writeFileSync(join(out, 'SHA256SUMS'), sum(cli) + sum(site));

process.stdout.write(`${[cli, site, 'SHA256SUMS'].join('\n')}\n`);
