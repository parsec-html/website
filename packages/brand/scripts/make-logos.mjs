// Draws the Parsec logo set: the mark, the wordmark, the two together, the
// favicons, the org avatar, the social cards and the animated header the
// repository's README shows. Run `node scripts/make-logos.mjs` from
// packages/brand after changing anything here.
import { Resvg } from '@resvg/resvg-js';
import opentype from 'opentype.js';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { geistDir as geist } from './copy-fonts.mjs';
import { renderSocialCard } from '../src/social.mjs';
import { accent, ink, bg, markSvg, strokes, nodes, strokeWidth } from '../src/mark.mjs';

const out = fileURLToPath(new URL('../logos/', import.meta.url));
mkdirSync(out, { recursive: true });

const fontFile = (name) => opentype.loadSync(join(geist, `dist/fonts/geist-sans/${name}`));
const bold = fontFile('Geist-Bold.ttf');
const regular = fontFile('Geist-Regular.ttf');

/** Text as one outlined path, with its top-left corner at (0, 0). */
function outline(font, text, size, tracking) {
  const box = font.getPath(text, 0, 0, size, { kerning: true, letterSpacing: tracking }).getBoundingBox();
  const path = font.getPath(text, -box.x1, -box.y1, size, { kerning: true, letterSpacing: tracking });
  return { d: path.toPathData(2), width: +(box.x2 - box.x1).toFixed(2), height: +(box.y2 - box.y1).toFixed(2) };
}

// The wordmark: "Parsec" in Geist Bold, tracked in a little, as paths so it
// renders the same everywhere and needs no font.
const word = outline(bold, 'Parsec', 32, -0.03);

// Mark and wordmark together, the word centred on the mark.
const gap = 9;
const wordX = 32 + gap;
const wordY = +((32 - word.height) / 2).toFixed(2);
const fullWidth = +(wordX + word.width).toFixed(2);

// Logo.astro draws the same thing inline, from this.
writeFileSync(
  fileURLToPath(new URL('../src/wordmark.mjs', import.meta.url)),
  `// Written by scripts/make-logos.mjs; don't edit.\nexport const word = ${JSON.stringify({ ...word, x: wordX, y: wordY, fullWidth })};\n`,
);

const wordPath = (color, x, y) => `<path fill="${color}" transform="translate(${x} ${y})" d="${word.d}"/>`;
const svg = (w, h, body, label = 'Parsec') =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">\n  ${body}\n</svg>\n`;

const mark = svg(32, 32, markSvg(accent));
const wordmark = svg(word.width, word.height, wordPath(ink, 0, 0));
const full = svg(fullWidth, 32, `${markSvg(accent)}\n  ${wordPath(ink, wordX, wordY)}`);

// Favicons and the org avatar: the mark on a dark tile so it reads on light
// tabs and pages too.
const tile = (size, radius, inset) =>
  svg(
    size,
    size,
    `<rect width="${size}" height="${size}" rx="${radius}" fill="${bg}"/>
  <g transform="translate(${inset} ${inset}) scale(${(size - inset * 2) / 32})">${markSvg(accent)}</g>`,
  );
const favicon = tile(32, 7, 3);
const apple = tile(180, 0, 30);
const avatar = tile(500, 0, 90);

// The README header: the mark assembling itself, the wordmark and the
// tagline, and a faint parse tree on the right growing node by node, then
// breathing. CSS animation runs in an SVG shown through <img>, which is how
// GitHub and crates.io show it; scripts don't.
const tagline = outline(regular, 'The parsing foundation for the web', 30, 0);
const treeNodes = [
  [1040, 70],
  [960, 150],
  [1120, 150],
  [1060, 230],
  [1180, 230],
];
const treeEdges = [
  [0, 1],
  [0, 2],
  [2, 3],
  [2, 4],
];
function header(theme) {
  const dark = theme === 'dark';
  const page = dark ? bg : '#F5F7F9';
  const text = dark ? '#FFFFFF' : '#17191C';
  const muted = dark ? '#A19D93' : '#5B6068';
  const markScale = 3.5;
  const markX = 96;
  const markY = 160 - 16 * markScale;
  const wScale = 2.6;
  const wX = markX + 32 * markScale + 36;
  // The word and the tagline under it, centred as one block on the mark.
  const wY = 160 - (word.height * wScale + 22 + tagline.height) / 2;
  const edges = treeEdges
    .map(([a, b], i) => {
      const [x1, y1] = treeNodes[a];
      const [x2, y2] = treeNodes[b];
      return `<path class="t-edge t-e${i}" pathLength="1" d="M${x1} ${y1}L${x2} ${y2}"/>`;
    })
    .join('');
  const dots = treeNodes
    .map(([cx, cy], i) => `<circle class="t-node t-n${i}" cx="${cx}" cy="${cy}" r="${i === 0 ? 13 : 10}"/>`)
    .join('');
  const style = `<style>
    .t-edge { stroke: ${accent}; stroke-width: 4; stroke-linecap: round; opacity: .35; stroke-dasharray: 1; animation: draw .5s ease-out both; }
    .t-node { fill: ${accent}; opacity: .6; transform-box: fill-box; transform-origin: center; animation: pop .35s cubic-bezier(.3,1.6,.5,1) both, breathe 3.2s ease-in-out 2s infinite; }
    .t-n0 { animation-delay: .5s, 2s; } .t-e0, .t-e1 { animation-delay: .7s; }
    .t-n1 { animation-delay: 1.1s, 2.4s; } .t-n2 { animation-delay: 1.1s, 2.8s; }
    .t-e2, .t-e3 { animation-delay: 1.3s; }
    .t-n3 { animation-delay: 1.7s, 3.2s; } .t-n4 { animation-delay: 1.7s, 3.6s; }
    .m-l { animation: open-l .5s cubic-bezier(.2,.8,.2,1) both; }
    .m-r { animation: open-r .5s cubic-bezier(.2,.8,.2,1) both; }
    .m-e { stroke-dasharray: 1; animation: draw .4s .35s ease-out both; }
    .m-n { transform-box: fill-box; transform-origin: center; animation: pop .35s cubic-bezier(.3,1.6,.5,1) both; }
    .m-n0 { animation-delay: .25s; } .m-n1 { animation-delay: .6s; } .m-n2 { animation-delay: .68s; }
    .word { animation: rise .6s .35s cubic-bezier(.2,.8,.2,1) both; }
    .tag { animation: rise .6s .6s cubic-bezier(.2,.8,.2,1) both; }
    @keyframes open-l { from { transform: translateX(6px); opacity: 0; } }
    @keyframes open-r { from { transform: translateX(-6px); opacity: 0; } }
    @keyframes draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
    @keyframes pop { from { transform: scale(0); opacity: 0; } }
    @keyframes rise { from { transform: translateY(10px); opacity: 0; } }
    @keyframes breathe { 50% { opacity: .95; } }
    @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }
  </style>`;
  const markBody = `<g stroke="${accent}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" fill="none"><path class="m-l" d="${strokes[0]}"/><path class="m-r" d="${strokes[1]}"/><path class="m-e" pathLength="1" d="${strokes[2]}"/></g><g fill="${accent}">${nodes
    .map(([cx, cy, r], i) => `<circle class="m-n m-n${i}" cx="${cx}" cy="${cy}" r="${r}"/>`)
    .join('')}</g>`;
  return svg(
    1280,
    320,
    `${style}
  <rect width="1280" height="320" fill="${page}"/>
  <g>${edges}${dots}</g>
  <g transform="translate(${markX} ${markY}) scale(${markScale})">${markBody}</g>
  <g class="word"><path fill="${text}" transform="translate(${wX} ${wY.toFixed(2)}) scale(${wScale})" d="${word.d}"/></g>
  <g class="tag"><path fill="${muted}" transform="translate(${wX + 2} ${(wY + word.height * wScale + 22).toFixed(2)})" d="${tagline.d}"/></g>`,
    'Parsec: the parsing foundation for the web',
  );
}

const png = (s, width) => new Resvg(s, { fitTo: { mode: 'width', value: width } }).render().asPng();

writeFileSync(join(out, 'logo-mark.svg'), mark);
writeFileSync(join(out, 'logo-wordmark.svg'), wordmark);
writeFileSync(join(out, 'logo-full.svg'), full);
writeFileSync(join(out, 'favicon.svg'), favicon);
writeFileSync(join(out, 'favicon-32.png'), png(favicon, 32));
writeFileSync(join(out, 'apple-touch-icon.png'), png(apple, 180));
writeFileSync(join(out, 'avatar.svg'), avatar);
writeFileSync(join(out, 'avatar.png'), png(avatar, 500));
writeFileSync(join(out, 'readme-header-dark.svg'), header('dark'));
writeFileSync(join(out, 'readme-header-light.svg'), header('light'));
const card = {
  title: 'The parsing foundation for the web',
  subtitle: 'HTML, CSS, JavaScript, XML, URLs and encodings, parsed by spec in Rust.',
  host: 'parsec.tools',
};
writeFileSync(join(out, 'social-card.png'), await renderSocialCard(card));
// GitHub's repository social preview is 1280x640.
writeFileSync(join(out, 'github-social-preview.png'), await renderSocialCard({ ...card, width: 1280, height: 640 }));
console.log(`wrote logos to ${out} (wordmark ${word.width}x${word.height}, full ${fullWidth}x32)`);
