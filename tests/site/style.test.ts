// The landing page's colours and layout rules.
import { expect, test } from 'vitest';
import { page, site } from '../helpers/site.js';

const LIMIT = 4.5;

/** The contrast of two `#rrggbb` or `#rgb` colours, as WCAG defines it. */
export function contrast(a: string, b: string): number {
  const light = (hex: string) => {
    const full = hex.length === 4 ? [...hex.slice(1)].map((c) => c + c).join('') : hex.slice(1);
    const [r, g, blue] = [0, 2, 4].map((i) => {
      const c = parseInt(full.slice(i, i + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * blue;
  };
  const [x, y] = [light(a), light(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** Each text colour of the page with the backgrounds it is used on. */
const PAIRS: [string, string[]][] = [
  ['ink', ['paper', 'sheet']],
  ['muted', ['paper', 'sheet']],
  ['you', ['paper', 'sheet']],
  ['agent', ['paper', 'sheet']],
  ['partly', ['sheet']],
  ['on', ['you']],
  ['paper', ['ink']],
  ['band-ink', ['band']],
  ['band-muted', ['band']],
  ['band-link', ['band']],
];

/** The custom properties of every block that sets `--paper`: light, dark by system, dark by choice. */
const themes = () =>
  [...site('public/styles.css').matchAll(/\{([^{}]*--paper:[^{}]*)\}/g)].map((m) =>
    Object.fromEntries([...m[1].matchAll(/--([a-z-]+):\s*(#[0-9a-f]+)/g)].map((p) => [p[1], p[2]])),
  );

test('every text colour has enough contrast in light and in dark', () => {
  const found = themes();
  expect(found).toHaveLength(3);
  const [light, system, chosen] = found;
  expect(chosen).toEqual(system);
  expect(Object.keys(system).sort()).toEqual(Object.keys(light).sort());
  for (const theme of [light, system]) {
    for (const [text, backgrounds] of PAIRS) {
      for (const background of backgrounds) {
        const ratio = contrast(theme[text], theme[background]);
        expect(ratio, `${text} on ${background}`).toBeGreaterThanOrEqual(LIMIT);
      }
    }
  }
  // No colour is written outside the themes, so the pairs above are all there is.
  const rest = site('public/styles.css').replace(/\{[^{}]*--paper:[^{}]*\}/g, '');
  expect(rest).not.toMatch(/#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i);
  for (const [, name] of rest.matchAll(/[;{]color:var\(--([a-z-]+)\)/g)) expect(PAIRS.map(([text]) => text)).toContain(name);
});

test('a contrast of 4.5 to 1 is enough, and just under it is not', () => {
  // The last grey on white that passes, and the next one.
  expect(contrast('#767676', '#ffffff')).toBeGreaterThanOrEqual(LIMIT);
  expect(contrast('#777777', '#ffffff')).toBeLessThan(LIMIT);
  expect(contrast('#000', '#fff')).toBeCloseTo(21, 5);
  expect(themes()).toHaveLength(3);
});

test('the layout follows the width of the screen, and long commands wrap', () => {
  const viewport = /<meta name="viewport" content="([^"]*)">/.exec(page())![1];
  expect(viewport).toContain('width=device-width');
  expect(viewport).not.toMatch(/user-scalable|maximum-scale/);
  const css = site('public/styles.css');
  expect(css).toMatch(/@media \(min-width:/);
  expect(css).toMatch(/@media \(max-width:/);
  // A phone with the text at 200% is under 20rem wide: one column there, so no line leaves the screen.
  expect(css).toMatch(/@media \(max-width:19\.99rem\)\{[^@]*\.lanes\{grid-template-columns:1fr\}/);
  expect(css).toMatch(/pre\{[^}]*white-space:pre-wrap;overflow-wrap:anywhere/);
  expect(css).toContain(':focus-visible{outline:2px');
  expect(css).toContain('@media (prefers-reduced-motion:no-preference)');
  const still = css.replace(/@media \(prefers-reduced-motion:no-preference\)\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\}/g, '');
  expect(still).not.toMatch(/animation:|transition:|scroll-behavior/);
});
