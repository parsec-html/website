// Benchmark figures the homepage quotes. They come from runs published on
// Parsec's Benchmarks page, which has the commands, the corpus and every
// per-page row; each figure here keeps its date, machine and source.
// shortcut: copied by hand from the Benchmarks page, not generated; when the
// bench writes machine-readable results, load them instead.
export const benchmarksSource = 'https://github.com/parsec-html/parsec/wiki/Benchmarks';

export const machine = 'an Apple M2 Max (12 cores, 32 GB), macOS 26.7';

export const htmlParse = {
  date: '15 November 2026',
  pages: 13,
  megabytes: 24.36,
  /** MB a second over all 13 pages. */
  parsec: 370,
  lexbor: 242,
  html5ever: 82,
};

export const selectors = {
  date: '15 November 2026',
  count: 32,
  /** Total milliseconds for all 32 selectors over the 13 pages. */
  parsec: 226,
  lexbor: 728,
};

export const javascript = {
  date: '28 November 2026',
  megabytes: 11.58,
  /** MB a second over the bench's bundles and inline scripts. */
  parsec: 380,
  oxc: 363,
  swc: 147,
};

// The figures below feed /benchmarks/ and /parsec-vs-lexbor/. Same caveat:
// shortcut: copied by hand from the Benchmarks and Real-world benchmarks
// pages on the wiki, each with the date of its run; replace with the
// bench's own output once it writes machine-readable results.
export const realWorldSource = 'https://github.com/parsec-html/parsec/wiki/Real-world-benchmarks';

export const realWorld = {
  date: '21 November 2026',
  machine: 'an Apple M2 Max (12 cores, 32 GB), macOS 26.7.2',
  pages: 1731,
  megabytes: 558.6,
  parsec: { mbs: 933, p50: '0.20 ms', peak: '101 MB' },
  lexbor: { mbs: 523, p50: '0.35 ms', peak: '123 MB' },
  /** Pages where Lexbor was faster, nearly all small. */
  lexborFaster: 13,
};

export const finalBoss = {
  date: '20 November 2026',
  pages: 1000,
  rows: [
    { parser: 'Parsec', seconds: 1.02, slowest: '0.163 s', peak: '516 MB' },
    { parser: 'Lexbor 3.0.1', seconds: 1.94, slowest: '0.247 s', peak: '952 MB' },
    { parser: 'html5ever 0.40.1', seconds: 5.99, slowest: '0.804 s', peak: '708 MB' },
  ],
};

export const hostile = {
  date: '15 November 2026',
  /** 80,000 unclosed divs: Parsec in MB/s, the others in seconds per parse. */
  unclosedDivs: { parsec: '131 MB/s', lexbor: '5.2 s', html5ever: '8.8 s' },
  inputs: 8,
};

export const urls = {
  date: '18 November 2026',
  links: 83113,
  /** Nanoseconds per URL on the real pages' links. */
  parsec: 107,
  lexbor: 243,
  ada: 142,
};

export const css = {
  /** MB/s over ten stylesheets, 1.87 MB. */
  tokenizing: { parsec: 389, lexbor: 210, cssparser: 318 },
  parsing: { parsec: 211, lexbor: 112, cssparser: 196 },
};

export const decoding = {
  /** GB/s for Parsec and MB/s for Lexbor on real pages transcoded to legacy encodings. */
  parsec: '8 to 10 GB/s',
  lexbor: '240 to 377 MB/s',
};

export const jsLexer = {
  date: '22 November 2026',
  /** MB/s over the same 11.58 MB. */
  parsec: 347,
  oxc: 568,
  swc: 328,
};

/** The inline scripts where oxc is still ahead of Parsec's parser, as a fraction of its speed. */
export const jsSmallScripts = [
  { source: 'mdn-html, 0.3 KB', ratio: 0.79 },
  { source: 'python-stdtypes', ratio: 0.81 },
  { source: 'whatwg-parsing, 0.2 KB', ratio: 0.84 },
];
