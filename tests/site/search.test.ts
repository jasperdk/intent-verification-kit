// The landing page and search engines, and the notes for the owner.
import { expect, test } from 'vitest';
import { repoFile } from '../helpers/docs.js';
import { generator, page, settings, site } from '../helpers/site.js';

const NOINDEX = '<meta name="robots" content="noindex">\n';

test('before it is announced the page says noindex and crawlers may read it', async () => {
  const { render } = await generator();
  const head = (html: string) => html.slice(0, html.indexOf('</head>'));
  expect(head(render({ ...settings(), announced: false }))).toContain(NOINDEX);
  // The served page follows the setting, which the owner's announcement switches.
  expect(head(page()).includes(NOINDEX)).toBe(!settings().announced);
  // Announced, the page sends visitors to its command, so the package has to install it.
  const { bin } = JSON.parse(repoFile('package.json')) as { bin: Record<string, string> };
  if (settings().announced) expect(Object.keys(bin)).toContain(settings().command);
  const robots = site('public/robots.txt');
  expect(robots).toMatch(/^User-agent: \*$/m);
  expect(robots).not.toMatch(/^\s*disallow:\s*\S/im);
});

test('once it is announced only the noindex line is gone', async () => {
  const { render } = await generator();
  const before = render({ ...settings(), announced: false });
  const after = render({ ...settings(), announced: true });
  expect(before).toContain(NOINDEX);
  expect(after).toBe(before.replace(NOINDEX, ''));
  expect(after).not.toContain('noindex');
});

test('the notes say how to preview, regenerate, deploy, redirect www and announce', () => {
  const notes = site('README.md');
  expect(notes).toContain('python3 -m http.server -d site/public');
  expect(notes).toContain('node site/generate.mjs');
  expect(notes).toContain('RECORD_SITE_EXCERPTS=1 npx vitest run tests/site/excerpts.test.ts');
  expect(notes).toContain('npx wrangler deploy');
  expect(notes).toMatch(/www\.intentverification\.dev[\s\S]*301/);
  expect(notes).toContain('"announced": true');
  // What has to be true first comes before the switch.
  const announce = notes.slice(notes.indexOf('## Announce the page'), notes.indexOf('"announced": true'));
  expect(announce).toMatch(/repository is public/);
  expect(announce).toMatch(/installs the command `ivk`/);
  expect(announce).toContain('RECORD_SITE_EXCERPTS=1');
  const wrangler = site('wrangler.jsonc');
  expect(wrangler).toContain('"directory": "./public"');
  expect(wrangler).toContain('"not_found_handling": "404-page"');
});
