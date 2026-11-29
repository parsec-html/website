---
title: FAQ
description: "Short answers to what people ask first about Parsec, each pointing at the page with the long one."
---

Short answers to what people ask first about Parsec, each pointing at the page with the long one.

<details>
<summary>All 24 questions</summary>

- [Can I use Parsec today?](#can-i-use-parsec-today)
- [When was the first release?](#when-was-the-first-release)
- [Is it a fork of Lexbor, or html5ever?](#is-it-a-fork-of-lexbor-or-html5ever)
- [Is it faster than Lexbor?](#is-it-faster-than-lexbor)
- [How correct is it?](#how-correct-is-it)
- [Does it run JavaScript?](#does-it-run-javascript)
- [Which `scripting` value should I use?](#which-scripting-value-should-i-use)
- [Can I parse bytes, or pages in other encodings?](#can-i-parse-bytes-or-pages-in-other-encodings)
- [Why did my page parse in quirks mode?](#why-did-my-page-parse-in-quirks-mode)
- [Why doesn't `.Foo` match `class="foo"`?](#why-doesnt-foo-match-classfoo)
- [Why doesn't `[href]` find SVG's `xlink:href`?](#why-doesnt-href-find-svgs-xlinkhref)
- [Why can't my selector see what's inside a `<template>`?](#why-cant-my-selector-see-whats-inside-a-template)
- [Why is `:fullscreen` (or `:host`) an error?](#why-is-fullscreen-or-host-an-error)
- [How do I read one attribute?](#how-do-i-read-one-attribute)
- [How do I set `innerHTML`?](#how-do-i-set-innerhtml)
- [What happens to a node I remove?](#what-happens-to-a-node-i-remove)
- [Can I share a `Document` between threads?](#can-i-share-a-document-between-threads)
- [How do I protect a crawler from hostile pages?](#how-do-i-protect-a-crawler-from-hostile-pages)
- [Can I get line and column numbers?](#can-i-get-line-and-column-numbers)
- [Can I stream a page in as it downloads?](#can-i-stream-a-page-in-as-it-downloads)
- [Is there XPath?](#is-there-xpath)
- [Can I use it from C, Python or JavaScript?](#can-i-use-it-from-c-python-or-javascript)
- [Why does it need a CLA if it's Apache-2.0?](#why-does-it-need-a-cla-if-its-apache-20)
- [Where do I ask something that isn't here?](#where-do-i-ask-something-that-isnt-here)

</details>

## Can I use Parsec today?

Yes. 0.3.1 is on crates.io, PyPI and npm as `parsec-web`: `cargo add parsec-web` and `use parsec`. Up to 0.2 it was `parsec-html`. Until 1.0, a minor release can change the API and a patch release won't. [Getting started](/rust/) has the details.

## When was the first release?

0.1.0 came out on 20 November 2026, once milestones M1 to M4 were done and the benchmarks showed Parsec ahead of Lexbor on every page in the corpus ([#32](https://github.com/parsec-html/parsec/issues/32)). 0.2.0 followed the next day with security fixes. 0.3.0, on 25 November 2026, is the first with the JavaScript and XML parsers, and the first as `parsec-web`. [Roadmap](/roadmap/) has what's in each milestone.

## Is it a fork of Lexbor, or html5ever?

Neither. It's its own parser, written in Rust from the HTML Standard. It started inside [Netweir](https://github.com/netweir/netweir) as `crates/netweir-html` and is now written here; [Contributing](/contributing/#where-a-change-goes) explains.

## Is it faster than Lexbor?

On real pages, yes. Against Lexbor 3.0.1's own C in one process, Parsec is 1.5 times as fast across 13 real pages and ahead on every one of them, with less memory. It's ahead on all eight hostile inputs as well. [Benchmarks](/benchmarks/) has the numbers and how to rerun them on your machine.

## How correct is it?

It passes all 7,042 html5lib tokenizer runs it can be given and all 3,898 runs of the WPT tree-construction cases that don't need JavaScript. [Conformance](/conformance/) says exactly what's counted and skipped.

## Does it run JavaScript?

No. The `scripting` flag only changes how `<noscript>` is parsed, as a browser with JavaScript on or off would parse it. See [Parsing](/html/parsing/#what-scripting-changes).

## Which `scripting` value should I use?

`false`, usually. Then `<noscript>` fallbacks become ordinary elements your selectors can find. Use `true` if you want the tree a JavaScript-enabled browser builds.

## Can I parse bytes, or pages in other encodings?

Yes. `parsec_encoding::parse_bytes` takes bytes and finds the encoding the way a browser does: byte order mark, the HTTP `charset` if you pass it, `<meta charset>`, then a fallback. Every encoding in the WHATWG Encoding Standard decodes, through encoding_rs. See [Encoding](/encoding/).

## Why did my page parse in quirks mode?

Either it has no doctype, or it has an old one, or a tag or text other than whitespace comes before it. A [byte order mark](/glossary/#byte-order-mark) at the very start doesn't count: `parse` drops it, as a browser does. [Quirks mode](/html/parsing/#quirks-mode) has the rules.

## Why doesn't `.Foo` match `class="foo"`?

Class names and ids compare exactly, as in a browser, except in [quirks-mode](/glossary/#quirks-mode) documents. A page with no doctype is in quirks mode, so there `.foo` would match. See [Selectors](/html/selectors/#simple-selectors).

## Why doesn't `[href]` find SVG's `xlink:href`?

Because `xlink:href` is in the XLink namespace and `[href]` means no namespace, as in a browser. Use `[*|href]`.

## Why can't my selector see what's inside a `<template>`?

The HTML Standard keeps [template contents](/glossary/#template-contents) out of the tree, and Parsec follows it. Run the selector on `doc.template_contents(id)`, or call `doc.adopt_template_contents()` once to move all contents into the tree, as lxml and Beautiful Soup show them. See [The document tree](/html/document-tree/#template-contents).

## Why is `:fullscreen` (or `:host`) an error?

Parsec refuses pseudo-classes it doesn't match, rather than parse them and silently match nothing. `:blank` used to be one of them; it matches now. Pseudo-elements such as `::before` parse, as `querySelector` has them, and match nothing, since they select parts of elements, not elements. [Selectors](/html/selectors/#whats-refused) has the list.

## How do I read one attribute?

```rust
let doc = parsec::parse("<a href=/x>x</a>", false);
let a = parsec::css::SelectorList::parse("a").unwrap().select(&doc, doc.root())[0];
let href = doc.attrs(a).find(|&(_, name, _)| name == "href").map(|(_, _, v)| v);
assert_eq!(href, Some("/x"));
```

There's no single-call getter yet.

## How do I set `innerHTML`?

There's no setter. Parse the markup with `parse_fragment` in the element's context and copy the nodes in; [Moving from Lexbor](/moving-from-lexbor/#fragments) has a helper that does it.

## What happens to a node I remove?

That depends on how you took it out. `remove` is for good: the node and everything in it stay in the document's memory until it's dropped, but their ids read as nothing (no parent, children, attributes, text or markup), and inserting one is `EditError::Removed`. `detach` is for moving: the node leaves the tree with its subtree and you can insert it again. In C they're `parsec_remove` and `parsec_detach`. See [Editing](/html/editing/#what-removal-means).

## Can I share a `Document` between threads?

Yes. It's `Send` and `Sync` today, so you can read it from many threads and move it between them; edits need `&mut`. That isn't a promise yet: [#11](https://github.com/parsec-html/parsec/issues/11) makes it one. See [Thread safety and memory safety](/thread-safety/).

## How do I protect a crawler from hostile pages?

Use `parse_with` with a `budget`, and check sizes before you parse. [Limits and hostile input](/limits/) explains what the budget covers and where Parsec is and isn't linear.

## Can I get line and column numbers?

Yes, for nodes, attributes and parse errors. Parse with `Options { spans: true, .. }` and `Document::span`, `end_span`, `attr_span` and `line_col` say where each was written; with `errors: true`, `Document::errors()` lists the parse errors with line and column. [Parsing](/html/parsing/) has both. They're in the [Python](/python/#positions), [C](/c/#source-positions) and [WASM](/wasm/#spans) bindings too.

## Can I stream a page in as it downloads?

Yes. For text, `parsec::Parser::new(options)`, then `feed(&str)` as each piece arrives and `finish()`. For bytes straight off the network, `parsec_encoding::ByteParser` does the same and finds the encoding too: it waits only until it knows it (a byte order mark, your HTTP `charset`, a whole `<meta>`, or 1,024 bytes), then decodes and parses each piece as it comes. Either way you get the tree the whole page would give, however it was cut. See [Encoding](/encoding/#byteparser-bytes-as-they-arrive).

## Is there XPath?

Yes, XPath 1.0, in `parsec-xpath` ([XPath](/xpath/)), and from Python (`page.xpath("//a/@href")`, answering as lxml does), C (`parsec_xpath_evaluate`) and JavaScript (`doc.xpath()`). For XML documents, `parsec-xml` has it behind its `xpath` feature ([XML](/xml/#xpath)).

## Can I use it from C, Python or JavaScript?

Yes, all three. [C API](/c/) has the header, the libraries on each GitHub release and how to link them, and [Moving from Lexbor](/moving-from-lexbor/) maps Lexbor's calls to it. For Python, `pip install parsec-web` gets a package with selectolax's API; [Python](/python/) has it all. For JavaScript, `npm install parsec-web` gets WebAssembly with TypeScript types, for Node and browsers ([WASM](/wasm/)), and in Node a native build where there's one for the machine ([Node.js](/node/)).

## Why does it need a CLA if it's Apache-2.0?

Because Netweir, which is AGPL-3.0 and also sold under a commercial licence, is built on Parsec's crates, so contributions here go there too. You keep your copyright. [Contributing](/contributing/#the-cla) has the details.

## Where do I ask something that isn't here?

[Discussions](https://github.com/parsec-html/parsec/discussions). Bugs go to [Issues](https://github.com/parsec-html/parsec/issues), and security problems to the private form in [SECURITY.md](https://github.com/parsec-html/parsec/blob/main/SECURITY.md).

## See also

- [Getting started](/rust/), for a first program.
- [Glossary](/glossary/), for the terms these answers use.
- [Roadmap](/roadmap/), for anything that says "not yet".
