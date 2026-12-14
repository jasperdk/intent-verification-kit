// What the landing page says and how it is built up. See the spec of `landing-page`.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { cli } from '../helpers/cli.js';
import { REPO, repoFile, section } from '../helpers/docs.js';
import { elements, generator, named, page, sectionOf, settings, site, textOf } from '../helpers/site.js';

/** The page's content, between `<main>` and `</main>`. */
const main = () => elements(page(), 'main')[0];

test('the first screen says what it is and links to the install steps and the repository', () => {
  const first = /<section class="hero[\s\S]*?<\/section>/.exec(main())![0];
  expect(main().indexOf('<section')).toBe(main().indexOf(first));
  expect(elements(first, 'h1')).toHaveLength(1);
  const text = textOf(first);
  expect(text).toMatch(/You say in a short file what must be true/);
  expect(text).toMatch(/agent writes the checks and does the work/);
  expect(text).toContain(`The ${settings().command} command runs the checks`);
  expect(text).toMatch(/you judge the result in use/);
  expect(first).toContain('href="#start"');
  expect(first).toContain(`href="${settings().repository}"`);
  expect(textOf(elements(page(), 'header')[0])).toContain('Intent Verification Kit');
});

test('the steps run from the approval to the verdict, each with who takes it', () => {
  const how = sectionOf(page(), 'how');
  const lanes = elements(/<ol class="lanes">[\s\S]*?<\/ol>/.exec(how)![0], 'li').map(textOf);
  const expected = [/^You\s*Approve/, /^Agent\s*Writes the spec/, /^Agent\s*Verifies/, /^You\s*Accept/, /^Agent\s*Archives/, /^You\s*Give a verdict/];
  expect(lanes).toHaveLength(expected.length);
  lanes.forEach((lane, i) => expect(lane).toMatch(expected[i]));
  expect(lanes[3]).toContain('only at high risk and only if something is unchecked');
  const who = elements(how, 'p').map(textOf).filter((text) => text === 'You' || text === 'Agent');
  expect(who).toEqual(['You', 'Agent', 'Agent', 'You']);
  expect(elements(how, 'h3')).toHaveLength(who.length);
});

/** The commands of every `sh` block of a piece of Markdown. */
const shell = (markdown: string) =>
  [...markdown.matchAll(/```sh\n([\s\S]*?)```/g)].flatMap((m) => m[1].trim().split('\n'));

test("the install steps are the README's, with the page's names and no comments", () => {
  const { command, repository } = settings();
  const readme = shell(section(repoFile('README.md'), '## Install')).map((line) =>
    named(line, command)
      .replace(/^git clone \S+$/, `git clone ${repository}.git`)
      .replace(/^cd \S+$/, `cd ${repository.split('/').at(-1)}`),
  );
  const shown = [...sectionOf(page(), 'start').matchAll(/<pre[^>]*>([\s\S]*?)<\/pre>/g)].flatMap((m) =>
    m[1].split('\n').map(textOf),
  );
  expect(readme.length).toBeGreaterThan(5);
  expect(shown).toEqual(readme);
  for (const line of shown) expect(line).not.toContain('#');
});

test("every command and option on the page is in the CLI's help", () => {
  const { command } = settings();
  const commands = new Set(
    [...cli(REPO, ['--help']).stdout.matchAll(/^ {2}([a-z]+)(?= |$)/gm)].map((m) => m[1]),
  );
  // A command name is only ever written as code or in a block.
  const code = [...elements(page(), 'code'), ...elements(page(), 'pre')].flatMap((html) => html.split('\n')).map(textOf);
  const shown = code.flatMap((line) => [...line.matchAll(new RegExp(`(?:^|[$:] )${command} ([a-z]+)((?: [^\\s]+)*)`, 'g'))]);
  expect(shown.length).toBeGreaterThan(12);
  for (const [, name, rest] of shown) {
    expect([...commands], name).toContain(name);
    const help = cli(REPO, [name, '--help']).stdout;
    for (const [option] of rest.matchAll(/--[a-z-]+/g)) expect(help, `${name} ${option}`).toContain(option);
    if (name === 'hooks') expect(help).toMatch(/^ {2}install/m);
  }
  const prose = textOf(page().replace(/<(code|pre)\b[\s\S]*?<\/\1>/g, ' '));
  expect(prose).not.toMatch(new RegExp(`\\b${command}\\b`));
}, 60_000);

test('the served page is the one its source and the recorded output give', async () => {
  const { render } = await generator();
  expect(page()).toBe(render());
  expect(page()).not.toContain('{{');
});

test('the limits section states the four limits and the verdict', () => {
  const limits = textOf(sectionOf(page(), 'limits'));
  expect(limits).toContain('A passing check proves only what it tests');
  expect(limits).toContain('passing checks cannot show that the intent was met. That is what your verdict is for.');
  expect(limits).toContain('Approvals are records, not proof');
  expect(limits).toContain('Hooks are not a security boundary');
  expect(limits).toContain('A spec is a script');
  expect(limits).toContain('Read a spec before you run it.');
  expect(elements(page(), 'nav')[0]).toContain('href="#limits"');
});

test('the page has a structure a screen reader and a keyboard can follow', () => {
  const html = page();
  expect(html).toMatch(/<html lang="en">/);
  const levels = [...html.matchAll(/<h([1-6])\b/g)].map((m) => Number(m[1]));
  expect(levels.filter((level) => level === 1)).toHaveLength(1);
  levels.forEach((level, i) => expect(level - (levels[i - 1] ?? 0)).toBeLessThanOrEqual(1));
  for (const landmark of ['header', 'main', 'footer']) expect(elements(html, landmark)).toHaveLength(1);
  expect(html).toMatch(/<nav aria-label="[^"]+">/);
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  expect(new Set(ids).size).toBe(ids.length);
  for (const [tag] of html.matchAll(/<section [^>]*>/g)) {
    if (tag.includes('hero')) continue;
    const label = /aria-labelledby="([^"]+)"/.exec(tag)?.[1];
    expect(ids, tag).toContain(label);
  }
  const body = html.slice(html.indexOf('<body>'));
  expect(body.indexOf('href="#main"')).toBe(body.indexOf('href="'));
  for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) expect(ids).toContain(id);
  const tables = elements(html, 'table');
  expect(tables.length).toBeGreaterThan(0);
  for (const table of tables) {
    expect(table).toMatch(/<caption>/);
    for (const [tag] of table.matchAll(/<th\b[^>]*>/g)) expect(tag).toMatch(/scope="(col|row)"/);
  }
  for (const [tag] of html.matchAll(/<svg\b[^>]*>/g)) expect(tag).toMatch(/aria-hidden="true"|role="img"/);
  for (const [tag] of html.matchAll(/<pre class="[^>]*>/g)) expect(tag).toContain('aria-label="');
  const { repository } = settings();
  for (const [, path] of html.matchAll(new RegExp(`href="${repository}/(?:blob|tree)/main/([^"#]+)"`, 'g'))) {
    expect(existsSync(join(REPO, path)), path).toBe(true);
  }
});

test('without JavaScript the content is there and no dead control shows', () => {
  const html = page();
  const buttons = [...html.matchAll(/<button\b[^>]*>/g)].map((m) => m[0]);
  expect(buttons).toHaveLength(1);
  expect(buttons[0]).toContain(' hidden');
  expect(html).not.toMatch(/<template|<noscript|<iframe/);
  for (const id of ['how', 'parts', 'limits', 'start']) expect(textOf(sectionOf(html, id)).length).toBeGreaterThan(200);
  // The scripts add a class of text to nothing but their own buttons and the live region.
  const script = site('public/main.js');
  expect(script).not.toMatch(/innerHTML|insertAdjacentHTML|document\.write/);
  expect(script).toContain('hidden = false');
});

test('the command name and the address come from the settings alone', async () => {
  const { render } = await generator();
  const now = settings();
  expect(now.repository).toBe('https://github.com/jasperdk/intent-verification-kit');
  const other = render({ ...now, command: 'zqx', repository: 'https://example.org/team/other-place' });
  // The project folder has the command's name (full-rename); it comes from the tool, not from the settings.
  expect(other).not.toMatch(new RegExp(`\\b${now.command}\\b(?!/)`));
  expect(other).not.toContain(now.repository);
  expect(other).not.toContain('cd intent-verification-kit');
  expect(other).toContain('zqx approve shift-handover');
  expect(other).toContain('git clone https://example.org/team/other-place.git\ncd other-place');
  for (const source of ['page.html', 'generate.mjs', 'public/404.html', 'public/main.js', 'public/theme-init.js', 'public/styles.css']) {
    expect(site(source), source).not.toContain(now.repository);
    expect(site(source), source).not.toMatch(new RegExp(`\\b${now.command} [a-z]`));
  }
});
