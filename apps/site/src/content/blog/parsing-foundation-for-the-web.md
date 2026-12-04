---
title: "Parsec: the parsing foundation for the web"
description: "Parsec started as the HTML parser inside a crawler. Now it parses HTML, CSS, JavaScript, XML, URLs and encodings the way the standards say, one Rust crate each, and you can call it from Rust, Python, JavaScript or C."
date: 2026-12-04
author: James Conway
---

Every tool that reads the web starts the same way. Something has to turn bytes into a tree, and it has to do it the way a browser would, or your tool sees a different page from the one you're looking at.

Parsec is that something. It parses HTML, CSS, JavaScript, XML, URLs and text encodings the way their standards say a browser should, in Rust, and you can call it from Rust, Python, JavaScript or C. Version 0.3.1 is out. Here's why it exists.

## It started inside a crawler

I build [Netweir](https://github.com/netweir/netweir), a crawling and extraction framework for Python. Until October, Netweir parsed pages with Lexbor, the C library selectolax uses. Lexbor is a good parser. But parsing was about 80% of the time Netweir spent reading a page, and none of that time was mine to cut.

So I wrote Netweir an HTML parser of its own, from the WHATWG HTML Standard. Pages parsed in about half the time, and it passed every html5lib tree-construction test that doesn't need a script engine. Then one question wouldn't go away: why should only a crawler get to use it?

That's Parsec. The parser moved out into a project of its own, and since Netweir 0.12.0, Netweir installs it from crates.io the same way you would.

## Why stop at HTML?

A page is never only HTML. The styles decide what's hidden. The scripts hold the prices, the state and half the links. The sitemap is XML, every link is a URL, and the bytes arrive in whatever encoding the server felt like declaring, which isn't always the one it used.

Each of those has a standard, and each standard has a test suite. So Parsec has a parser for each, in a crate of its own with a tree of its own:

| | What you get | Checked against |
|---|---|---|
| [HTML](/html/) | The tokenizer and tree builder, CSS selectors Level 4, declarative shadow DOM | html5lib tree construction: 3,898 pass, none fail |
| [CSS](/css/) | Syntax Level 3, a typed value for all 822 properties, the cascade through to computed values | WPT CSS parsing: 14,758 pass, 135 don't yet |
| [JavaScript](/javascript/) | ECMAScript 2025 to a tree with scopes and module records, without running a line | test262: 52,782 pass, none fail |
| [XML](/xml/) | XML 1.0 with namespaces, and XPath 1.0 over it | W3C XML conformance: 1,915 pass, none fail |
| [URL](/url/) | The WHATWG URL Standard, IDNA included | WPT URL: 4,565 pass, none fail |
| [Encoding](/encoding/) | A page's encoding found the way a browser finds it | WPT legacy multi-byte: 62,352 pass, none fail |

Want only CSS? Then you never compile an HTML tokenizer. Most people want `parsec-web`, which brings HTML, CSS, encodings, URLs and XPath together. Across the 35 suites Parsec runs, 679,730 tests pass, and [the standards page](/standards/) lists every one, with what each skips and why.

## How fast, and where it loses

Speed is why the HTML parser was written, so here are the numbers. On 13 real pages, 24 MB of Wikipedia, MDN, GitHub, the BBC, the HTML spec and others, Parsec parses 362 MB a second. Lexbor manages 242, html5ever 83. Over 1,746 production pages it's 1,007 MB a second to Lexbor's 543, and its selectors run 2.9 times as fast as Lexbor's.

That's one machine, an Apple M2 Max, on 29 November. You shouldn't have to take my word for it, so every figure is committed with the command that made it, and [the method](/benchmarks/methodology/) takes about five minutes to run on yours.

It doesn't win everything. oxc still parses the smallest inline scripts faster, by about a quarter of a microsecond each ([#190](https://github.com/parsec-html/parsec/issues/190)). Lexbor is still ahead on a few things too, and [Parsec and Lexbor](/parsec-vs-lexbor/) says which. I'd rather you read that from me than find it yourself.

## The pages the specs don't cover

Passing the suites means Parsec is right by the standard. What it doesn't prove is that Parsec survives a 30 MB table, or a `<meta>` that lies about the encoding. That's Netweir's job now. Every Monday its CI fetches 300 of 2,709 pinned production URLs, a different slice each week, and parses each page with Parsec and with html5ever. A panic, a hang, or a tree the two disagree on fails the run, and the page that broke it becomes a test.

Then there's input written to hurt. You set a time budget, a size cap and a depth limit. The XML parser stops billion laughs with an error and never fetches anything, and eight fuzz targets run every night. [Security](/security/) has the rest.

## Try it

If you write Python, this is the whole switch:

```sh
pip install parsec-web
```

```python
from parsec_html import HTMLParser

page = HTMLParser('<ul><li class="book"><a href="/p/1">Dune</a></li></ul>')
for a in page.css("li.book a"):
    print(a.text(), a.attributes["href"])
```

The API is selectolax's, so moving over is mostly a change of import. Rust is `cargo add parsec-web`, JavaScript is `npm install parsec-web`, and the C library ships with every [release](https://github.com/parsec-html/parsec/releases). [Getting started](https://docs.parsec.tools/getting-started/) goes from there, and if you're coming from selectolax, Beautiful Soup, lxml, html5ever or Lexbor, [there's a guide](/migration/) for that.

One last thing. The most useful thing you can send me is a page Parsec gets wrong. [Open an issue](https://github.com/parsec-html/parsec/issues) with the URL, and it'll end up as a test.
