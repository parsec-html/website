// The six technologies, one page each at /<slug>/. The words are written
// here; every count comes from CI's baseline and every example from the
// crate's own documentation at the released tag, both at build time.

export interface Technology {
  slug: string;
  name: string;
  /** The crate to depend on, and the library name Rust code uses. */
  crate: string;
  lib: string;
  /** Folder under crates/ whose first doc example the page shows. */
  dir: string;
  title: string;
  description: string;
  lead: string;
  /** What it does, one claim per line. */
  does: string[];
  /** Where it stops, said plainly. */
  limits: string[];
  /** Python, JavaScript and C, or why not. */
  bindings: string;
  /** Baseline suite names, with how a reader would say them. */
  suites: [string, string][];
  /** The wiki page that goes deeper, until the docs site has one. */
  wiki: string;
}

export const technologies: Technology[] = [
  {
    slug: 'html',
    name: 'HTML',
    crate: 'parsec-web',
    lib: 'parsec',
    dir: 'parsec-web',
    title: 'HTML parsing in Rust, by the HTML Standard | Parsec',
    description:
      'Parsec parses HTML the way the WHATWG HTML Standard says a browser does, with CSS selectors, XPath 1.0, source positions, parse errors and a tree you can edit and write back out.',
    lead: 'The HTML Standard says exactly how to recover from every mistake a page can make. Parsec follows it, so the tree you get is the tree a browser would build.',
    does: [
      'The HTML Standard’s tokenizer and tree builder, for whole documents and fragments, with the scripting flag on or off.',
      'Input whole, in chunks, or as bytes with the encoding sniffed. Any split builds the same tree.',
      'Parse errors by the spec’s own names, each with a byte offset, line and column.',
      'A span on every node and attribute, so you can point back at the source.',
      'CSS selectors, Level 4, matched as a browser would on a static page, `:scope` and the form pseudo-classes included.',
      'XPath 1.0 over the same tree.',
      'Edits: create, insert, move, detach and remove nodes, change attributes, then write it back as `innerHTML` or `outerHTML`.',
      'Declarative shadow DOM, as the parser attaches it.',
      'A time budget, a size cap and a depth limit for input you don’t trust.',
    ],
    limits: [
      'It parses. It doesn’t run scripts or lay anything out, so nothing a script would add to the page is in the tree.',
      'The DOM is narrower than a browser’s: there’s no `textContent` setter, no cloning or importing between documents, no lookup by id other than a selector, and no mutation callbacks or events.',
    ],
    bindings:
      'Parsing, selectors, XPath, positions and parse errors all work from Python (`pip install parsec-web`), JavaScript (`npm install parsec-web`) and C.',
    suites: [
      ['html5lib-tokenizer', 'html5lib tokenizer'],
      ['html5lib-tree-construction', 'html5lib tree construction'],
      ['html5lib-tree-construction-error-counts', 'html5lib tree construction, error counts'],
      ['html5lib-serializer', 'html5lib serializer'],
      ['wpt-dom-selectors', 'web-platform-tests DOM selectors'],
      ['wpt-css-selectors', 'web-platform-tests CSS selectors'],
      ['wpt-declarative-shadow-dom', 'web-platform-tests declarative shadow DOM'],
    ],
    wiki: 'https://github.com/parsec-html/parsec/wiki/Parsing',
  },
  {
    slug: 'css',
    name: 'CSS',
    crate: 'parsec-web-css',
    lib: 'parsec_css',
    dir: 'parsec-css',
    title: 'CSS parsing and the cascade in Rust | Parsec',
    description:
      'Parsec tokenizes and parses CSS by the current CSS Syntax draft, nesting included, types every property value in the specs, and computes the cascade against a page.',
    lead: 'From a stylesheet’s first token to an element’s computed values: the syntax, the values of every property the specs define, and the cascade that decides which one wins.',
    does: [
      'CSS Syntax by the current editor’s draft, nesting included, with a span on every rule, declaration, block and token.',
      'Typed values for all 822 properties in the specs, generated from w3c/webref, with `calc()` and the other math functions, CSS Color 4 and 5, shorthands, custom properties and `var()`.',
      'The cascade: origins, layers, `!important`, `style=""`, inheritance, `revert`, and media queries checked against an environment you describe.',
      'Serialization back to CSS.',
      'With its default features off, it’s syntax and values alone, and never compiles the HTML parser.',
    ],
    limits: [
      'There are no boxes, so values that need layout, such as grid tracks as sizes or a percentage width in pixels, don’t compute. That’s most of what fails in the web-platform-tests computed-value cases.',
      'Linked stylesheets aren’t fetched. It styles what you hand it.',
      'css-parsing-tests was written for an older draft; the cases where the current draft changed are counted and explained rather than hidden.',
    ],
    bindings: 'Rust only for now. The Python, JavaScript and C bindings use the selector engine, not stylesheets or the cascade.',
    suites: [
      ['css-tokenizer-tests', 'CSS tokenizer tests'],
      ['css-parsing-tests', 'css-parsing-tests'],
      ['css-parsing-tests-urange', 'css-parsing-tests, unicode ranges'],
      ['wpt-css-parsing', 'web-platform-tests CSS parsing'],
      ['wpt-media-queries', 'web-platform-tests media queries'],
      ['wpt-computed-values', 'web-platform-tests computed values'],
      ['wpt-cascade', 'web-platform-tests cascade'],
    ],
    wiki: 'https://github.com/parsec-html/parsec/wiki/CSS',
  },
  {
    slug: 'javascript',
    name: 'JavaScript',
    crate: 'parsec-js',
    lib: 'parsec_js',
    dir: 'parsec-js',
    title: 'A JavaScript parser in Rust that never runs code | Parsec',
    description:
      'parsec-js parses ECMAScript 2025 scripts and modules to a tree with spans and ESTree JSON, works out scopes and early errors, and reads the state a page keeps in its scripts without running anything.',
    lead: 'A parser, not an engine. It reads a script, tells you what’s in it and where, and never runs a line of it.',
    does: [
      'ECMAScript 2025 scripts and modules, with a span on every node.',
      'ESTree JSON out, the same trees acorn gives on every source in the benchmark.',
      'Scopes, bindings, free variables, imports and exports, and the early errors the spec requires.',
      'Diagnostics with codes, labels and code frames, and every error in one parse.',
      'Incremental parsing: after an edit, it reparses what the edit touched.',
      'Page state read straight from the literals in a page’s scripts, Next.js payloads and JSON in a script included.',
      'A depth limit, a step budget and an input cap, so a hostile script fails fast instead of overflowing the stack.',
    ],
    limits: [
      'It never runs code, and never will. State a script builds at run time isn’t there to read.',
      'On the smallest inline scripts it’s still behind oxc_parser, by about a quarter of a microsecond a script. Closing that changes the public `Token` type, so it waits for 0.4.0.',
    ],
    bindings: 'Parsing and page state work from Python, JavaScript and C as well.',
    suites: [['test262-parse', 'test262, parsing']],
    wiki: 'https://github.com/parsec-html/parsec/wiki/JavaScript',
  },
  {
    slug: 'xml',
    name: 'XML',
    crate: 'parsec-xml',
    lib: 'parsec_xml',
    dir: 'parsec-xml',
    title: 'An XML parser in Rust with namespaces and XPath | Parsec',
    description:
      'parsec-xml parses XML 1.0 with namespaces, not validating, never fetches anything, caps entity expansion, and runs XPath 1.0 over the result.',
    lead: 'XML’s rules, not HTML’s recovery. A well-formedness error stops the parse, a name is its namespace and local part, and entities expand only as far as you allow.',
    does: [
      'XML 1.0 (Fifth Edition) and Namespaces in XML 1.0, not validating, with its own tokenizer and tree.',
      'A span on every node, and errors with a line and column.',
      'Bytes in, decoded as XML says: from the byte order mark and the XML declaration.',
      'XPath 1.0 over the tree, behind the `xpath` feature.',
      'Writing the document back out.',
      'Limits on depth, entity nesting and entity expansion, so a billion laughs stops in milliseconds.',
    ],
    limits: [
      'It doesn’t validate against a DTD or a schema.',
      'It never fetches a URL or opens a file. External DTDs and entities are left unread, and it tells you which ones.',
    ],
    bindings: 'Parsing works from Python, JavaScript and C as well. XPath over XML is Rust only for now.',
    suites: [
      ['xmlconf', 'W3C XML conformance'],
      ['libxml2-xpath-documents', 'libxml2 XPath over documents'],
    ],
    wiki: 'https://github.com/parsec-html/parsec/wiki/XML',
  },
  {
    slug: 'url',
    name: 'URL',
    crate: 'parsec-url',
    lib: 'parsec_url',
    dir: 'parsec-url',
    title: 'A WHATWG URL parser in Rust | Parsec',
    description:
      'parsec-url is a WHATWG URL Standard parser written from the standard: every getter and setter, URLSearchParams, IDNA and Punycode, passing every web-platform-tests URL case.',
    lead: 'Links resolved the way a browser resolves them, from the standard’s current text, with the same shape as the JavaScript `URL` API.',
    does: [
      'The WHATWG URL Standard: parsing against a base, every getter and setter the `URL` interface has, and origins.',
      '`URLSearchParams`.',
      'Hosts, IDNA (UTS #46) and Punycode, with Unicode 18.0’s tables and normalization built in.',
      'An API shaped like JavaScript’s, so `url.pathname()` here is `url.pathname` there.',
    ],
    limits: [
      'web-platform-tests has one file of URL cases only JavaScript can express, every one a lone surrogate. A Rust string can’t hold one, so they don’t run.',
    ],
    bindings: 'Rust only. The other bindings resolve links through the HTML parser, not this API.',
    suites: [
      ['wpt-url-parsing', 'web-platform-tests URL parsing'],
      ['wpt-url-origin', 'web-platform-tests URL origins'],
      ['wpt-url-setters', 'web-platform-tests URL setters'],
      ['wpt-url-toascii', 'web-platform-tests ToASCII'],
      ['wpt-url-idna', 'web-platform-tests IDNA'],
      ['wpt-url-idna-removed', 'web-platform-tests IDNA, removed cases'],
      ['unicode-normalization', 'Unicode normalization'],
    ],
    wiki: 'https://github.com/parsec-html/parsec/wiki/URL',
  },
  {
    slug: 'encoding',
    name: 'Encoding',
    crate: 'parsec-web-encoding',
    lib: 'parsec_encoding',
    dir: 'parsec-encoding',
    title: 'Encoding sniffing and decoding for HTML in Rust | Parsec',
    description:
      'Parsec finds a page’s encoding the way the HTML Standard says a browser does, decodes it with encoding_rs, and parses it, whole or as the bytes arrive.',
    lead: 'A page in Shift_JIS whose `<meta>` says UTF-8 is a normal day for a crawler. Parsec picks the encoding the way a browser does and tells you how sure it is.',
    does: [
      'The browser’s algorithm: byte order mark, the transport’s charset, the `<meta>` prescan, a UTF-8 check and a locale default.',
      'A second parse when a `<meta>` turns up late and changes the answer, as browsers do.',
      '`ByteParser`, for bytes as they arrive, which gives the same document as parsing them whole, for any split.',
      '`Offsets`, to turn a position in the decoded text back into a position in the bytes.',
      'With its default features off, sniffing and decoding alone, without the HTML parser.',
    ],
    limits: [
      'The decoders themselves are encoding_rs, Firefox’s implementation of the Encoding Standard, re-exported. Parsec’s part is choosing the encoding and parsing what it decodes.',
    ],
    bindings: 'Bytes in, the encoding found and streaming all work from Python, JavaScript and C as well.',
    suites: [
      ['html5lib-encoding', 'html5lib encoding'],
      ['wpt-encoding-labels', 'web-platform-tests encoding labels'],
      ['wpt-encoding-single-byte', 'web-platform-tests single-byte decoders'],
      ['wpt-encoding-legacy-multi-byte', 'web-platform-tests legacy multi-byte pages'],
      ['wpt-encoding-gb18030', 'web-platform-tests GB18030 and GBK'],
      ['wpt-encoding-iso-2022-jp', 'web-platform-tests ISO-2022-JP'],
      ['encoding-legacy-multi-byte-encoder', 'encoder round trips'],
      ['streaming-html5lib-encoding', 'streamed in pieces, html5lib pages'],
      ['streaming-wpt-legacy-multi-byte', 'streamed in pieces, web-platform-tests pages'],
    ],
    wiki: 'https://github.com/parsec-html/parsec/wiki/Encoding',
  },
];
