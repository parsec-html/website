// Draws the Parsec logo set: the mark, the wordmark, the two together and
// the favicons. Run `node scripts/make-logos.mjs` from packages/brand after
// changing anything here.
import { Resvg } from '@resvg/resvg-js';
import opentype from 'opentype.js';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { geistDir as geist } from './copy-fonts.mjs';
import { renderSocialCard } from '../src/social.mjs';
import { accent, ink, bg, markSvg } from '../src/mark.mjs';

const out = fileURLToPath(new URL('../logos/', import.meta.url));
mkdirSync(out, { recursive: true });

const markBody = (color) => markSvg(color);
const mark = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" role="img" aria-label="Parsec">
  ${markBody(accent)}
</svg>
`;

// The wordmark: "parsec" set in Geist SemiBold, converted to paths so the
// file renders the same everywhere.
const font = opentype.loadSync(join(geist, 'dist/fonts/geist-sans/Geist-SemiBold.ttf'));
const fontSize = 32;
const text = font.getPath('parsec', 0, 0, fontSize, { kerning: true, letterSpacing: -0.02 });
const box = text.getBoundingBox();
const pad = 2;
const w = +(box.x2 - box.x1 + pad * 2).toFixed(2);
const h = +(box.y2 - box.y1 + pad * 2).toFixed(2);
const d = text.toPathData(2);
const wordBody = (color, x = 0, y = 0) =>
  `<path fill="${color}" transform="translate(${(x - box.x1 + pad).toFixed(2)} ${(y - box.y1 + pad).toFixed(2)})" d="${d}"/>`;
const wordmark = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Parsec">
  ${wordBody(ink)}
</svg>
`;

// Mark and wordmark together: the mark sits on the cap height of the word.
const gap = 10;
const markSize = 32;
const fullH = Math.max(markSize, h);
const fullW = +(markSize + gap + w).toFixed(2);
const wordY = (fullH - h) / 2;
const full = `<svg xmlns="http://www.w3.org/2000/svg" width="${fullW}" height="${fullH}" viewBox="0 0 ${fullW} ${fullH}" role="img" aria-label="Parsec">
  ${markBody(accent)}
  ${wordBody(ink, markSize + gap, wordY)}
</svg>
`;

// Favicons: the mark on a dark rounded tile so it reads on light tabs too.
const tile = (size, radius, inset) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" rx="${radius}" fill="${bg}"/>
  <g transform="translate(${inset} ${inset}) scale(${(size - inset * 2) / 32})">${markBody(accent)}</g>
</svg>
`;
const favicon = tile(32, 7, 3);
const apple = tile(180, 0, 30);

const png = (svg, width) => new Resvg(svg, { fitTo: { mode: 'width', value: width } }).render().asPng();

writeFileSync(join(out, 'logo-mark.svg'), mark);
writeFileSync(join(out, 'logo-wordmark.svg'), wordmark);
writeFileSync(join(out, 'logo-full.svg'), full);
writeFileSync(join(out, 'favicon.svg'), favicon);
writeFileSync(join(out, 'favicon-32.png'), png(favicon, 32));
writeFileSync(join(out, 'apple-touch-icon.png'), png(apple, 180));
const card = {
  title: 'The parsing foundation for the web',
  subtitle: 'HTML, CSS, JavaScript, XML, URLs and encodings, parsed by spec in Rust.',
  host: 'parsec.tools',
};
writeFileSync(join(out, 'social-card.png'), await renderSocialCard(card));
// GitHub's repository social preview is 1280x640.
writeFileSync(join(out, 'github-social-preview.png'), await renderSocialCard({ ...card, width: 1280, height: 640 }));
console.log(`wrote logos to ${out} (wordmark ${w}x${h}, full ${fullW}x${fullH})`);
