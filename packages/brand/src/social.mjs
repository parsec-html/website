// Draws a social card (1200x630 by default) in the brand style at build time: the mark
// and wordmark, the page title, an optional line under it, and the site's
// host in the corner. satori lays it out, resvg rasterises it.
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import satori from 'satori';

// resvg is a native module; loading it with require keeps it out of the
// site bundles, which only need it while the build runs.
const require = createRequire(import.meta.url);
/** @type {typeof import('@resvg/resvg-js')} */
const { Resvg } = require('@resvg/resvg-js');

// The fonts are resolved through the package's exports map rather than
// relative to this file, because the sites bundle this module into their
// build output before running it.
const fontFile = (name) => readFile(require.resolve(`@parsec/brand/fonts/${name}`));

/** @type {Promise<import('satori').Font[]> | undefined} */
let fonts;

async function loadFonts() {
  const [regular, semibold, mono] = await Promise.all([
    fontFile('Geist-Regular.ttf'),
    fontFile('Geist-SemiBold.ttf'),
    fontFile('GeistMono-Regular.ttf'),
  ]);
  return [
    { name: 'Geist', data: regular, weight: 400, style: 'normal' },
    { name: 'Geist', data: semibold, weight: 600, style: 'normal' },
    { name: 'Geist Mono', data: mono, weight: 400, style: 'normal' },
  ];
}

import { accent, bg, ink, strokes, nodes, strokeWidth } from './mark.mjs';

// satori takes a React-style element tree; this builds one without React.
/** @param {string} type @param {Record<string, unknown>} props @param {unknown[]} children */
const h = (type, props, ...children) => ({
  type,
  props: { ...props, children: children.length === 1 ? children[0] : children },
});

/** @param {number} size */
function mark(size) {
  return h(
    'svg',
    { width: size, height: size, viewBox: '0 0 32 32' },
    ...strokes.map((d) => h('path', { d, stroke: accent, strokeWidth, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' })),
    ...nodes.map(([cx, cy, r]) => h('circle', { cx, cy, r, fill: accent })),
  );
}

/** The wordmark, outlined. @param {{ d: string, width: number, height: number }} word @param {number} scale */
function wordmark(word, scale) {
  return h(
    'svg',
    { width: word.width * scale, height: word.height * scale, viewBox: `0 0 ${word.width} ${word.height}` },
    h('path', { d: word.d, fill: '#FFFFFF' }),
  );
}

/** A parse tree drawn large and faint: a document, its head and body, a
 * paragraph with text and a bold child, the shape of `<p>Hello <b>world`. */
function tree() {
  const n = [
    [150, 30],
    [70, 120],
    [230, 120],
    [170, 210],
    [290, 210],
    [230, 300],
    [330, 300],
  ];
  const edges = [
    [0, 1],
    [0, 2],
    [2, 3],
    [2, 4],
    [4, 5],
    [4, 6],
  ];
  return h(
    'svg',
    { width: 380, height: 340, viewBox: '0 0 380 340' },
    ...edges.map(([a, b]) =>
      h('path', { d: `M${n[a][0]} ${n[a][1]}L${n[b][0]} ${n[b][1]}`, stroke: accent, strokeWidth: 5, strokeLinecap: 'round', strokeOpacity: 0.35 }),
    ),
    ...n.map(([cx, cy], i) => h('circle', { cx, cy, r: i === 0 ? 16 : 12, fill: accent, fillOpacity: i === 0 ? 0.9 : 0.55 })),
  );
}

/** Cuts a subtitle at a word boundary so it fits in two lines. @param {string} text */
function shorten(text, max = 118) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return cut.slice(0, Math.max(cut.lastIndexOf(' '), 60)).replace(/[,.;:]$/, '') + '…';
}

/** @param {string} title */
function titleSize(title) {
  if (title.length <= 24) return 76;
  if (title.length <= 40) return 64;
  if (title.length <= 60) return 54;
  return 44;
}

/**
 * @param {{ title: string, subtitle?: string, host: string, width?: number, height?: number }} card
 * @returns {Promise<Buffer>}
 */
export async function renderSocialCard(card) {
  fonts ??= loadFonts();
  // make-logos.mjs writes this before it draws the cards.
  const { word } = await import('./wordmark.mjs');
  const width = card.width ?? 1200;
  const height = card.height ?? 630;
  const layout = h(
    'div',
    {
      style: {
        width,
        height,
        display: 'flex',
        padding: 72,
        background: bg,
        color: ink,
        fontFamily: 'Geist',
        position: 'relative',
      },
    },
    h('div', { style: { position: 'absolute', left: width - 72 - 380, top: (height - 340) / 2, display: 'flex' } }, tree()),
    h(
      'div',
      { style: { position: 'absolute', left: 72, top: 72, display: 'flex', alignItems: 'center', gap: 16 } },
      mark(48),
      wordmark(word, 1.3),
    ),
    h(
      'div',
      { style: { position: 'absolute', left: 72, top: 196, width: width - 560, display: 'flex', flexDirection: 'column', gap: 20 } },
      h(
        'div',
        {
          style: {
            fontSize: titleSize(card.title),
            fontWeight: 600,
            letterSpacing: -0.035 * titleSize(card.title),
            lineHeight: 1.05,
            color: '#FFFFFF',
          },
        },
        card.title,
      ),
      card.subtitle
        ? h('div', { style: { fontSize: 28, lineHeight: 1.35, color: '#A19D93' } }, shorten(card.subtitle))
        : h('div', { style: { display: 'flex' } }),
    ),
    h('div', { style: { position: 'absolute', left: 72, top: height - 104, fontFamily: 'Geist Mono', fontSize: 24, color: '#A19D93' } }, card.host),
  );

  const svg = await satori(/** @type {any} */ (layout), { width, height, fonts: await fonts });
  return new Resvg(svg, { fitTo: { mode: 'width', value: width } }).render().asPng();
}
