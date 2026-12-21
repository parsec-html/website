---
title: Parsec documentation
description: How to use Parsec, the parsing foundation for the web, from Rust, Python, JavaScript and C, and how it's built and tested.
---

Parsec is the parsing foundation for the web, in Rust: HTML, CSS, JavaScript and XML, one crate at a time, so you build on exactly the parsers you need. HTML came first, then CSS with the cascade, XPath, and the WHATWG Encoding and URL standards; then a JavaScript parser and an XML parser, each with its own tree, in 0.3.0 ([Architecture](/architecture/#the-crates-and-how-they-fit) says how they fit, and the [Roadmap](/roadmap/) says when).

The HTML parser reads a page the way a browser does, following the WHATWG HTML Standard, gives you a tree you can walk and change, finds what you're after with CSS selectors from Selectors Level 4, and writes the tree back out as HTML.

The HTML parser is built for the people who use [Lexbor](https://github.com/lexbor/lexbor) today, directly or through selectolax, PHP's `Dom\HTMLDocument`, nokolexbor or lazy_html. Lexbor is fast and follows the spec. What Parsec adds, or plans to, is the list Lexbor's users keep asking for: positions on nodes, a worst case that doesn't blow up, documents you can share across threads, XPath, selectors that match everything a static page can decide, and memory safety.

Parsec is also the engine under [Netweir](https://github.com/netweir/netweir), a crawling and extraction framework, and the place the HTML parser was first written. Since [netweir#477](https://github.com/netweir/netweir/pull/477), Netweir takes `parsec-web-core` and `parsec-xpath` 0.3 from crates.io instead of a copy of its own. Netweir 0.12.0 is the first release to ship on them. Netweir gives back the third layer of [Testing](/testing/#the-real-web). Every Monday its CI parses 300 pages from a pinned list of 2,709 production URLs with Parsec and with html5ever, a different slice each week, and fails if Parsec panics, hangs or builds a different tree.

These pages describe `main`. The reference pages list every public item, taken from the source.

If you're new, [getting started](/getting-started/) takes you from an empty project to a parsed, queried page in a few minutes, in whichever language you use. [Install](/install/) has every package and what each one needs.

:::note
Parsec 0.3.1 is out, on crates.io, PyPI and npm as `parsec-web`, with the C library on the [GitHub release](https://github.com/parsec-html/parsec/releases/tag/v0.3.1). Up to 0.2 the packages were `parsec-html`; what you import stays the same. Until 1.0, a minor release can change the API and a patch release won't.
:::

For the Rust API itself, every type and function is on [docs.rs](https://docs.rs/parsec-web). The source, the issues and the release notes are on [GitHub](https://github.com/parsec-html/parsec).

## What works today, and what's next

Everything marked ✅ is in 0.3.1, and `cargo test` checks it. The rest has an issue and a milestone, and [Roadmap](/roadmap/) has the order.

| | Area | Where it stands |
|---|---|---|
| ✅ | Whole documents | The HTML Standard's tokenizer and tree builder, scripting on or off. Passes the html5lib tokenizer suite and every web-platform-tests tree-construction case that doesn't need JavaScript; [Conformance](/conformance/) has the counts. |
| ✅ | Fragments | Parsed in the context of any element as `innerHTML` does, SVG and MathML included. See [Parsing](/html/parsing/). |
| ✅ | A tree you can walk | Nodes in one [arena](/glossary/#arena), addressed by `NodeId`, with parent, child and sibling links. See [The document tree](/html/document-tree/). |
| ✅ | Editing | Create, insert, move and remove nodes; set, add, rename and remove attributes; rename elements. See [Editing](/html/editing/). |
| ✅ | Serialization | `innerHTML`, `outerHTML`, a start tag alone, or text. See [Serialization](/html/serialization/). |
| ✅ | CSS selectors from Level 4 | `:has()`, `:is()`, `:where()`, `:not()` with lists, `:nth-child(An+B of S)`, `:scope`, `:lang()`, `:dir()`, attribute case flags, the form states and validity (`:valid`, `:in-range`, `:default` and the rest); `:target` and `:local-link` given the page's URL; queries that stop at the first match, and specificity. See [Selectors](/html/selectors/). |
| ✅ | The tokenizer on its own | Feeding a `Sink` you write. See [Tokenizer](/html/tokenizer/). |
| ✅ | Bytes in, encoding sniffed | `parse_bytes` finds the encoding from the BOM, the HTTP charset, the `<meta>` prescan or a fallback, and reparses once if a later `<meta>` disagrees with a guess. Passes the html5lib `encoding/` cases. See [Encoding](/encoding/). |
| ✅ | Every encoding the web uses | Decoding and encoding through encoding_rs, Firefox's implementation, passing the web-platform-tests encoding data. See [Encoding](/encoding/#decoding-and-encoding-text-yourself). |
| ✅ | WHATWG URL | `parsec-url`: every getter and setter of `URL`, `URLSearchParams`, IDNA, Punycode and Unicode normalization, in a parser of its own that passes all 4,565 web-platform-tests URL cases and beats Ada on real links. See [URL](/url/). |
| ✅ | A C API | Shared and static libraries, `parsec.h`, pkg-config and CMake files, with prebuilt packages for Linux, macOS and Windows, x86-64 and ARM, built for each release. Opaque handles, node numbers that can't dangle, and error codes. See [C API](/c/). |
| ✅ | Limits you choose | A time budget per parse, a maximum tree depth, and a fixed cap on input size. See [Limits and hostile input](/limits/). |
| ✅ | Declarative shadow DOM | `<template shadowrootmode>` attaches a shadow root as browsers do, with slots, the flat tree, `:host` and `::slotted()`; all 7,590 WPT declarative shadow DOM cases pass. See [Shadow DOM](/html/shadow-dom/). |
| ✅ | Chunked input | `Parser::feed` and `finish` build exactly the tree the whole page would, tested at every cut of every test input. See [Parsing](/html/parsing/#chunked-input). |
| ✅ | Parse errors | With the HTML Standard's names, byte offset, line and column. See [Parsing](/html/parsing/#parse-errors). |
| ✅ | Source positions | A byte range for every node and attribute, with line and column. See [Parsing](/html/parsing/#source-positions). |
| ✅ | A Python package | selectolax's API, documents shared across threads, free-threaded Python with the GIL off, plus XPath that answers as lxml's does, positions and parse errors; pytest checks it in CI. `parsec_html.js` and `parsec_html.xml` for JavaScript and XML. See [Python](/python/). |
| ✅ | WebAssembly | The npm package `parsec-web`, with TypeScript types, XPath, spans and parse errors; tested in Node and Firefox; `parseJs`, `pageState` and `parseXml` for JavaScript and XML. See [WASM](/wasm/). |
| ✅ | Native Node.js | The same package loads a native build on Linux, macOS and Windows, x86-64 and ARM: about 1.5 times as fast, with `parseAsync`. See [Node.js](/node/). |
| ✅ | XPath | XPath 1.0 in `parsec-xpath`, which Netweir uses too, passing libxml2's expression tests; a work limit stops queries that stay quadratic. See [XPath](/xpath/). |
| ✅ | JavaScript | `parsec-js`: ECMAScript 2025 scripts and modules, and `using` declarations, to a tree and ESTree JSON, scopes, module records, diagnostics with code frames and incremental reparsing; all 48,852 test262 files that should parse do and all 4,435 that shouldn't fail, at 1.05 times oxc's speed. See [JavaScript](/javascript/). |
| ✅ | State from a page's scripts | `parsec_js::data`: `window.X = …`, `JSON.parse("…")`, Nuxt's and Next.js's shapes, to JSON, without running anything. See [JavaScript](/javascript/). |
| ✅ | XML | `parsec-xml`: XML 1.0 and Namespaces, not validating, with every W3C conformance case that applies passing, entity expansion capped and nothing fetched; XPath over it with the `xpath` feature. See [XML](/xml/). |
| ✅ | CSS Syntax | `parsec-web-css`: the tokenizer, every parser entry point of the current draft with nesting, An+B, `<urange>` and serialization, with a byte span on every rule, declaration and token. Passes css-parsing-tests but for 12 cases that predate the draft, and every CSS tokenizer test. See [CSS](/css/). |
| ✅ | Typed CSS values | Every property in the specs (822, generated from w3c/webref), each value parsed against its grammar; units, math functions, CSS Color 4 and most of 5; shorthands into longhands; custom properties and `var()`. Each value written in the shortest form CSSOM gives it. 14,758 of WPT's 15,022 static CSS parsing cases pass, with 129 skipped that need computed values, layout or a DOM. See [CSS values](/css/values/). |
| ✅ | The cascade, media queries, computed values | Origins, layers, specificity, `!important` and `style=""` on a Parsec document; `@media` and `@supports` against an environment you give; `@scope`, `@container` against sizes you give, with `style()` ranges and container query units, `@import` through your fetch, `@property`; `@keyframes` and `@counter-style` parsed; computed values as `getComputedStyle()` writes them, for pseudo-elements too (`::before`, `::after`, `::marker`, `::first-line` and the rest). All 1,370 of WPT's media query cases pass, and 11,356 of its 12,111 computed-value cases. See [Cascade](/css/cascade/). |

The marks mean the same on every page of these docs:

- ✅ shipped, and `cargo test` checks it;
- 🚧 in progress;
- 📋 planned, with an issue.

Parsec has one dependency (`memchr`) and one `unsafe` block. That's a fact about the code rather than something a test checks, so it gets no mark; [Thread safety and memory safety](/thread-safety/) explains both. [Comparison with Lexbor](/comparison-with-lexbor/) lays the whole picture out module by module.
