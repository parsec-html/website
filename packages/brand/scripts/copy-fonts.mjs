// Builds the font files the sites serve from the geist npm package:
//
// - Geist-Latin.woff2 and GeistMono-Latin.woff2: the variable fonts cut
//   down to the Latin characters the sites use, so each is a fraction of
//   the full file and still covers every weight;
// - the ttf files satori draws social images and logos with;
// - fonts.css: the @font-face rules, including fallback faces whose
//   metrics are adjusted to match Geist so text doesn't shift when the
//   web font arrives.
//
// Run `node scripts/copy-fonts.mjs` from packages/brand after updating
// geist. The fallback metrics are measured against the system's Arial and
// Menlo, so run it on a Mac.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import opentype from 'opentype.js';
import subsetFont from 'subset-font';

export const geistDir = dirname(dirname(fileURLToPath(import.meta.resolve('geist/font'))));

// Latin, Latin-1, general punctuation, the dashes and quotes the copy
// uses, currency, arrows, ticks, and the command key the search button
// shows.
const ranges = [
  [0x0020, 0x007e],
  [0x00a0, 0x00ff],
  [0x0131, 0x0131],
  [0x0152, 0x0153],
  [0x02bb, 0x02bc],
  [0x02c6, 0x02c6],
  [0x02da, 0x02da],
  [0x02dc, 0x02dc],
  [0x2000, 0x206f],
  [0x20ac, 0x20ac],
  [0x2122, 0x2122],
  [0x2190, 0x2199],
  [0x2212, 0x2212],
  [0x2215, 0x2215],
  [0x2318, 0x2318],
  [0x2713, 0x2714],
  [0xfeff, 0xfeff],
  [0xfffd, 0xfffd],
];
const hex = (n) => `U+${n.toString(16).toUpperCase().padStart(4, '0')}`;
const unicodeRange = ranges.map(([a, b]) => (a === b ? hex(a) : `${hex(a)}-${hex(b).slice(2)}`)).join(', ');
const text = ranges.flatMap(([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => String.fromCodePoint(a + i))).join('');

// The average advance of ordinary prose in a font, in em. Used to size
// the fallback face so its lines break where Geist's do.
const sample = 'The quick brown fox jumps over the lazy dog, and a parser turns markup into a tree of nodes, attributes and text.';
function metrics(font) {
  const upm = font.unitsPerEm;
  return {
    width: font.getAdvanceWidth(sample, upm, { kerning: true }) / upm / sample.length,
    ascent: font.tables.hhea.ascender / upm,
    descent: Math.abs(font.tables.hhea.descender) / upm,
    lineGap: font.tables.hhea.lineGap / upm,
  };
}

function fallbackFace(name, locals, target, fallback) {
  const sizeAdjust = target.width / fallback.width;
  const pct = (value) => `${(value * 100).toFixed(2)}%`;
  return `@font-face {
  font-family: '${name}';
  src: ${locals.map((l) => `local('${l}')`).join(', ')};
  size-adjust: ${pct(sizeAdjust)};
  ascent-override: ${pct(target.ascent / sizeAdjust)};
  descent-override: ${pct(target.descent / sizeAdjust)};
  line-gap-override: ${pct(target.lineGap / sizeAdjust)};
}`;
}

function systemFont(candidates) {
  const found = candidates.find((path) => existsSync(path));
  if (!found) throw new Error(`None of these fallback fonts exist here: ${candidates.join(', ')}`);
  return opentype.loadSync(found);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = fileURLToPath(new URL('../fonts/', import.meta.url));
  mkdirSync(out, { recursive: true });

  for (const [from, to] of [
    ['dist/fonts/geist-sans/Geist-Regular.ttf', 'Geist-Regular.ttf'],
    ['dist/fonts/geist-sans/Geist-SemiBold.ttf', 'Geist-SemiBold.ttf'],
    ['dist/fonts/geist-mono/GeistMono-Regular.ttf', 'GeistMono-Regular.ttf'],
    ['LICENSE.txt', 'LICENSE.txt'],
  ]) {
    copyFileSync(join(geistDir, from), join(out, to));
  }

  const faces = [
    ['dist/fonts/geist-sans/Geist-Variable.woff2', 'Geist-Latin.woff2', 'Geist', '100 900'],
    ['dist/fonts/geist-mono/GeistMono-Variable.woff2', 'GeistMono-Latin.woff2', 'Geist Mono', '100 900'],
  ];
  const sizes = [];
  for (const [from, to] of faces) {
    const source = readFileSync(join(geistDir, from));
    const subset = await subsetFont(source, text, { targetFormat: 'woff2' });
    writeFileSync(join(out, to), subset);
    sizes.push(`${to} ${Math.round(source.length / 1024)} KB -> ${Math.round(subset.length / 1024)} KB`);
  }

  const geist = metrics(opentype.loadSync(join(geistDir, 'dist/fonts/geist-sans/Geist-Regular.ttf')));
  const geistMono = metrics(opentype.loadSync(join(geistDir, 'dist/fonts/geist-mono/GeistMono-Regular.ttf')));
  const arial = metrics(systemFont(['/System/Library/Fonts/Supplemental/Arial.ttf', '/Library/Fonts/Arial.ttf', 'C:/Windows/Fonts/arial.ttf']));
  const mono = metrics(systemFont(['/System/Library/Fonts/Supplemental/Courier New.ttf', 'C:/Windows/Fonts/cour.ttf']));

  const css = `/* Geist and Geist Mono, self-hosted from the geist package (SIL OFL),
   cut down to Latin. Written by scripts/copy-fonts.mjs. The fallback faces
   are system fonts sized to Geist's metrics so nothing moves when the web
   font arrives. */
${faces
  .map(
    ([, file, family, weight]) => `@font-face {
  font-family: '${family}';
  src: url('../fonts/${file}') format('woff2');
  font-weight: ${weight};
  font-style: normal;
  font-display: swap;
  unicode-range: ${unicodeRange};
}
`,
  )
  .join('\n')}
${fallbackFace('Geist Fallback', ['Arial', 'Helvetica Neue', 'Helvetica'], geist, arial)}

${fallbackFace('Geist Mono Fallback', ['Courier New', 'Menlo', 'Consolas'], geistMono, mono)}
`;
  writeFileSync(fileURLToPath(new URL('../src/fonts.css', import.meta.url)), css);

  const version = JSON.parse(readFileSync(join(geistDir, 'package.json'), 'utf8')).version;
  console.log(`Geist ${version}: ${sizes.join(', ')}; fonts.css written`);
}
