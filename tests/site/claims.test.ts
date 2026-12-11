// What the landing page claims, and where this repository says the same.
// `site/claims.json` lists every paragraph of the page with its source.
import { expect, test } from 'vitest';
import { repoFile } from '../helpers/docs.js';
import { elements, named, page, settings, site, textOf } from '../helpers/site.js';

interface Claims {
  claims: { page: string; source: string; says: string }[];
  /** Text that says nothing about the tool, with the reason it needs no source. */
  plain: { page: string; why: string }[];
}
const list = (): Claims => JSON.parse(site('claims.json')) as Claims;

/** Text as it reads: no Markdown marks, plain quotes, single spaces, the product's and the command's present names. */
function plainText(text: string): string {
  return named(text, settings().command)
    .replace(/\bIntent Verification Kit\b/g, 'Intent Verification Kit')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*`]/g, '')
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, ' ');
}

/** The page's paragraphs, quotes, descriptions, step texts, headings and tables. */
function statements(html: string): string[] {
  const main = elements(html, 'main')[0].replace(/<pre\b[\s\S]*?<\/pre>/g, ' ');
  return ['p', 'q', 'dd', 'span', 'caption', 'th', 'td', 'h2', 'h3']
    .flatMap((tag) => elements(main, tag))
    .map((text) => plainText(textOf(text)))
    .filter((text) => text !== '');
}

/** The statements that are not in the list in full. */
export function unsourced(html: string, { claims, plain }: Claims): string[] {
  const known = new Set([...claims, ...plain].map((entry) => plainText(entry.page)));
  return statements(html).filter((text) => !known.has(text));
}

test('every listed claim is on the page and its source still says it', () => {
  const { claims, plain } = list();
  const text = plainText(textOf(page()));
  expect(claims.length).toBeGreaterThan(20);
  for (const claim of claims) {
    expect(text, 'on the page').toContain(plainText(claim.page));
    expect(plainText(repoFile(claim.source)), claim.source).toContain(plainText(claim.says));
    expect(claim.says.length).toBeGreaterThan(10);
  }
  for (const entry of plain) {
    expect(text, 'on the page').toContain(plainText(entry.page));
    expect(entry.why).not.toBe('');
  }
});

test('a paragraph without a source is reported, and the page has none', () => {
  expect(unsourced(page(), list())).toEqual([]);
  // A new paragraph is reported, also when it holds words that are listed on their own.
  const more = page().replace('</main>', '<p>It partly makes the coffee.</p></main>');
  expect(unsourced(more, list())).toEqual(['It partly makes the coffee.']);
});

/** Everything a visitor or a share card reads: the text, the title and the descriptions. */
const everything = () =>
  [textOf(page()), ...[...page().matchAll(/<meta [^>]*content="([^"]*)"/g)].map((m) => m[1])].join('\n');

test('the page uses words of proof only to deny them, and names nothing unbuilt', () => {
  const denied = everything()
    .replace('A passing check proves only what it tests', '')
    .replace('Approvals are records, not proof', '')
    .replace('They do not make the files tamper-proof', '');
  expect(denied).not.toMatch(/\bpro(ve|ves|ven|of)\b|guarantee|certif|\bensure|tamper|bulletproof|\d%/i);
  expect(denied).not.toMatch(/Risk\sDial|Maturity\sModel|Intent\s(?:Hierarchy|Promotion|Specification)|inherited\sintent/i);
  expect(denied).not.toMatch(/npm (install|i) (?!.*ci)|npx /);
  expect(everything()).toContain('passing checks cannot show that the intent was met');
});

test('the method is written one way and the framework is linked', () => {
  const written = ['public/index.html', 'public/404.html', 'page.html', 'README.md', 'claims.json'].map(site).join('\n');
  expect(written).not.toMatch(new RegExp(`\\b${['ID', 'D'].join('')}\\b`));
  expect(written).not.toMatch(new RegExp(`intent-?${'first'}`, 'i'));
  const html = page();
  const link = `<a href="https://intentdrivendevelopment.org">${['Intent-Driven', 'Development'].join(' ')}</a>`;
  expect(html).toContain(link);
  const rest = textOf(html.replaceAll(link, ''));
  const spellings = [...rest.matchAll(/intent[- ]?driven[- ]?development/gi)].map((m) => m[0]);
  expect(spellings.length).toBeGreaterThan(0);
  expect(new Set(spellings)).toEqual(new Set(['intent-driven development']));
});
