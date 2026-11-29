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
