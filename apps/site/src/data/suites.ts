// What each conformance suite in Parsec's baseline is, where its data
// comes from, and why its failures and skips are what they are. The counts
// themselves come from the baseline at build time; a suite the baseline
// has and this list doesn't fails the build, so a new one can't go
// unexplained.

export interface SuiteInfo {
  component: 'HTML' | 'Selectors' | 'XPath' | 'CSS' | 'JavaScript' | 'XML' | 'URL' | 'Encoding';
  label: string;
  /** Where the test data comes from. */
  source: string;
  sourceUrl: string;
  /** Why some cases fail or are skipped, when any do. */
  note?: string;
}

const wpt = 'https://github.com/web-platform-tests/wpt';
const html5lib = 'https://github.com/html5lib/html5lib-tests';

export const suiteInfo: Record<string, SuiteInfo> = {
  'html5lib-tokenizer': {
    component: 'HTML',
    label: 'Tokenizer',
    source: 'html5lib-tests',
    sourceUrl: html5lib,
    note: 'The 4 skipped cases are lone surrogates, which a Rust string can’t hold.',
  },
  'html5lib-tokenizer-errors': {
    component: 'HTML',
    label: 'Tokenizer, parse errors',
    source: 'html5lib-tests',
    sourceUrl: html5lib,
    note: 'The same 4 lone surrogates.',
  },
  'html5lib-tree-construction': {
    component: 'HTML',
    label: 'Tree construction',
    source: 'web-platform-tests, html/syntax/parsing',
    sourceUrl: `${wpt}/tree/master/html/syntax/parsing`,
    note: 'The 6 skipped cases run script during the parse, with document.write, which needs a JavaScript engine. Parsec doesn’t run scripts.',
  },
  'html5lib-tree-construction-error-counts': {
    component: 'HTML',
    label: 'Tree construction, number of parse errors',
    source: 'web-platform-tests, html/syntax/parsing',
    sourceUrl: `${wpt}/tree/master/html/syntax/parsing`,
    note: 'Each case’s error list was written for whichever older parser it came from, in that parser’s names, so only the number of errors is compared. In 165 cases the number differs.',
  },
  'html5lib-tree-construction-new-errors': {
    component: 'HTML',
    label: 'Tree construction, errors by the spec’s names and position',
    source: 'web-platform-tests, html/syntax/parsing',
    sourceUrl: `${wpt}/tree/master/html/syntax/parsing`,
    note: 'The same 6 scripted cases are skipped.',
  },
  'html5lib-serializer': { component: 'HTML', label: 'Serializer', source: 'html5lib-tests', sourceUrl: html5lib },
  'html5lib-encoding': { component: 'Encoding', label: 'Encoding sniffing', source: 'html5lib-tests', sourceUrl: html5lib },
  'wpt-declarative-shadow-dom': {
    component: 'HTML',
    label: 'Declarative shadow DOM',
    source: 'web-platform-tests, shadow-dom',
    sourceUrl: `${wpt}/tree/master/shadow-dom`,
  },
  'wpt-dom-selectors': {
    component: 'Selectors',
    label: 'querySelectorAll, matches and closest',
    source: 'web-platform-tests, dom/nodes',
    sourceUrl: `${wpt}/tree/master/dom/nodes`,
  },
  'wpt-css-selectors': {
    component: 'Selectors',
    label: 'CSS selectors, static cases',
    source: 'web-platform-tests, css/selectors',
    sourceUrl: `${wpt}/tree/master/css/selectors`,
    note: 'The skipped cases need a browser to run. Only the ones a static page can decide are run here.',
  },
  'libxml2-xpath-documents': {
    component: 'XPath',
    label: 'XPath over documents',
    source: 'libxml2’s XPath tests',
    sourceUrl: 'https://gitlab.gnome.org/GNOME/libxml2/-/tree/master/test/XPath',
  },
  'css-tokenizer-tests': {
    component: 'CSS',
    label: 'Tokenizer',
    source: 'romainmenke/css-tokenizer-tests',
    sourceUrl: 'https://github.com/romainmenke/css-tokenizer-tests',
  },
  'css-parsing-tests': {
    component: 'CSS',
    label: 'Syntax and colours',
    source: 'CourtBouillon/css-parsing-tests',
    sourceUrl: 'https://github.com/CourtBouillon/css-parsing-tests',
    note: 'The suite was written for older drafts. Nearly every failure is a colour case where CSS Color has changed since, most of them the current draft clamping lightness and chroma when it parses them. The runner sorts each failure into one of the known changes, and any other failure fails the run.',
  },
  'css-parsing-tests-urange': {
    component: 'CSS',
    label: 'Unicode ranges',
    source: 'servo/rust-cssparser',
    sourceUrl: 'https://github.com/servo/rust-cssparser',
  },
  'wpt-css-parsing': {
    component: 'CSS',
    label: 'Property values',
    source: 'web-platform-tests, css/*/parsing',
    sourceUrl: `${wpt}/tree/master/css`,
    note: 'Every failure is listed, with its reason, and the run fails if anything else fails. Most are shorthands, and values the current drafts don’t have or rule out. The skipped ones need a DOM or computed values.',
  },
  'wpt-media-queries': {
    component: 'CSS',
    label: 'Media queries',
    source: 'web-platform-tests, css/mediaqueries',
    sourceUrl: `${wpt}/tree/master/css/mediaqueries`,
  },
  'wpt-computed-values': {
    component: 'CSS',
    label: 'Computed values',
    source: 'web-platform-tests, css/*/parsing and inheritance',
    sourceUrl: `${wpt}/tree/master/css`,
    note: 'Most failures need layout, which Parsec doesn’t do: grid tracks as sizes, origins and percentages as pixels. The rest are properties whose computed form isn’t written yet, and colour edge cases.',
  },
  'wpt-cascade': {
    component: 'CSS',
    label: 'Cascade, at-rules and pseudo-elements',
    source: 'web-platform-tests, css/css-cascade and others',
    sourceUrl: `${wpt}/tree/master/css/css-cascade`,
    note: 'Most failures are style() container queries, shadow DOM and container query units.',
  },
  'test262-parse': {
    component: 'JavaScript',
    label: 'Parsing, early errors included',
    source: 'tc39/test262',
    sourceUrl: 'https://github.com/tc39/test262',
    note: 'The skipped files are module fixtures, which aren’t tests on their own, and files using syntax newer than ECMAScript 2025.',
  },
  xmlconf: {
    component: 'XML',
    label: 'W3C XML Conformance Test Suite',
    source: 'W3C',
    sourceUrl: 'https://www.w3.org/XML/Test/',
    note: 'Skipped: XML 1.1 and Namespaces 1.1 cases, cases for editions before XML 1.0’s fifth, error cases a processor may report or not, and malformed documents whose fault is in an external entity, which Parsec never reads.',
  },
  'wpt-url-parsing': { component: 'URL', label: 'Parsing', source: 'web-platform-tests, url', sourceUrl: `${wpt}/tree/master/url` },
  'wpt-url-origin': { component: 'URL', label: 'Origins', source: 'web-platform-tests, url', sourceUrl: `${wpt}/tree/master/url` },
  'wpt-url-setters': { component: 'URL', label: 'Setters', source: 'web-platform-tests, url', sourceUrl: `${wpt}/tree/master/url` },
  'wpt-url-toascii': {
    component: 'URL',
    label: 'ToASCII',
    source: 'web-platform-tests, url',
    sourceUrl: `${wpt}/tree/master/url`,
    note: 'The skipped halves test the <a> and <area> elements, not URL parsing.',
  },
  'wpt-url-idna': {
    component: 'URL',
    label: 'IDNA',
    source: 'web-platform-tests, url',
    sourceUrl: `${wpt}/tree/master/url`,
    note: 'The one skipped case is an empty input, which can’t go through the URL constructor.',
  },
  'wpt-url-idna-removed': { component: 'URL', label: 'IDNA, removed cases', source: 'web-platform-tests, url', sourceUrl: `${wpt}/tree/master/url` },
  'unicode-normalization': {
    component: 'URL',
    label: 'Unicode normalization',
    source: 'Unicode 18.0 NormalizationTest.txt',
    sourceUrl: 'https://www.unicode.org/Public/',
  },
  'wpt-encoding-labels': { component: 'Encoding', label: 'Encoding labels', source: 'web-platform-tests, encoding', sourceUrl: `${wpt}/tree/master/encoding` },
  'wpt-encoding-single-byte': { component: 'Encoding', label: 'Single-byte decoders', source: 'web-platform-tests, encoding', sourceUrl: `${wpt}/tree/master/encoding` },
  'wpt-encoding-iso-2022-jp': { component: 'Encoding', label: 'ISO-2022-JP', source: 'web-platform-tests, encoding', sourceUrl: `${wpt}/tree/master/encoding` },
  'wpt-encoding-gb18030': { component: 'Encoding', label: 'GB18030 and GBK', source: 'web-platform-tests, encoding', sourceUrl: `${wpt}/tree/master/encoding` },
  'wpt-encoding-legacy-multi-byte': { component: 'Encoding', label: 'Legacy multi-byte pages', source: 'web-platform-tests, encoding', sourceUrl: `${wpt}/tree/master/encoding` },
  'encoding-legacy-multi-byte-encoder': {
    component: 'Encoding',
    label: 'Encoder round trips over the same pages',
    source: 'web-platform-tests, encoding',
    sourceUrl: `${wpt}/tree/master/encoding`,
  },
  'streaming-html5lib-encoding': {
    component: 'Encoding',
    label: 'html5lib pages cut into pieces',
    source: 'html5lib-tests',
    sourceUrl: html5lib,
  },
  'streaming-wpt-legacy-multi-byte': {
    component: 'Encoding',
    label: 'web-platform-tests pages cut into pieces',
    source: 'web-platform-tests, encoding',
    sourceUrl: `${wpt}/tree/master/encoding`,
  },
};
