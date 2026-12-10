// What the landing page serves and loads, and what the npm package holds.
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { REPO } from '../helpers/docs.js';
import { page, settings, site, siteHas } from '../helpers/site.js';

test('the page loads only its own files, sets no cookie and sends no request', () => {
  const html = page();
  const { address, repository } = settings();
  const loaded = [
    ...[...html.matchAll(/\ssrc="([^"]+)"/g)].map((m) => m[1]),
    ...[...html.matchAll(/<link [^>]*rel="(?!canonical)[^"]*"[^>]*href="([^"]+)"/g)].map((m) => m[1]),
  ];
  expect(loaded.length).toBeGreaterThan(3);
  for (const path of loaded) expect(siteHas(`public${path}`), path).toBe(true);
  const card = /<meta property="og:image" content="([^"]+)">/.exec(html)![1];
  expect(card.startsWith(`${address}/`)).toBe(true);
  expect(siteHas(`public${card.slice(address.length)}`)).toBe(true);
  expect(html).toContain(`<link rel="canonical" href="${address}/">`);
  expect(address).toBe('https://intentverification.dev');
  for (const [, url] of html.matchAll(/<a [^>]*href="(https?:[^"]+)"/g)) {
    expect(url === repository || url.startsWith(`${repository}/`) || url === 'https://intentdrivendevelopment.org', url).toBe(true);
  }
  // Scripts and styles are files, so the headers can refuse any other.
  expect(html).not.toMatch(/<script(?![^>]*\ssrc=)|<style|\sstyle="|\son[a-z]+="/);
  const css = site('public/styles.css');
  expect(css).not.toMatch(/@import|url\(/);
  for (const name of readdirSync(join(REPO, 'site/public')).filter((file) => file.endsWith('.js'))) {
    expect(site(`public/${name}`), name).not.toMatch(/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|cookie|import\b|https?:/);
  }
  const policy = /Content-Security-Policy: (.*)/.exec(site('public/_headers'))![1];
  expect(policy).toContain("default-src 'none'");
  expect(policy).toContain("script-src 'self'");
  expect(policy).toContain("style-src 'self'");
  expect(policy).not.toMatch(/unsafe|https?:|\*/);
});

test('an unknown address gets a page that links home', () => {
  const missing = site('public/404.html');
  expect(missing).toContain('<html lang="en">');
  expect(missing).toMatch(/<h1>[^<]+<\/h1>/);
  expect(missing).toContain('href="/"');
  expect(missing).toContain('<meta name="robots" content="noindex">');
  expect(missing).not.toMatch(/<style|\sstyle="|<script(?![^>]*\ssrc=)/);
});

test('the npm package holds nothing from the site and no new dependency', () => {
  const manifest = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8')) as {
    files: string[];
    dependencies: Record<string, string>;
  };
  expect(Object.keys(manifest.dependencies).sort()).toEqual(['commander', 'yaml']);
  const packed = spawnSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], { cwd: REPO, encoding: 'utf8', shell: process.platform === 'win32' });
  expect(packed.status, packed.stderr).toBe(0);
  const paths = [...packed.stdout.matchAll(/"path":\s*"([^"]+)"/g)].map((m) => m[1]);
  expect(paths).toContain('package.json');
  expect(paths.filter((path) => path.startsWith('site/') || path.startsWith('tests/'))).toEqual([]);
}, 60_000);
