---
title: XPath
description: "XPath 1.0 over a Parsec document or an XML tree: when to pick it over CSS, a tour of axes, predicates and functions, variables, errors, limits, and what passes libxml2's tests."
---

`parsec-xpath` is XPath 1.0 over Parsec's document tree. Lexbor has no XPath at all, which is why nokolexbor ported libxml2's to get one ([lexbor#23](https://github.com/lexbor/lexbor/issues/23)). Like the parser core, it started in Netweir as `crates/netweir-xpath` and is now written here ([Contributing](/contributing/#where-a-change-goes)).

```rust
use parsec_xpath::{Doc, Index, NoExtensions, Value, XPath};

let doc = parsec::parse("<ul><li>a<li class=x>b<li>c</ul>", false);
let index = Index::build(&doc, &[doc.root()]);
let query = XPath::new("count(//li[@class='x']/following-sibling::li)").unwrap();
let n = query.evaluate(Doc::html(&doc, &index), doc.root(), &[], &[], &NoExtensions).unwrap();
assert!(matches!(n, Value::Num(1.0)));
```

## XPath or CSS selectors?

Both run over the same tree, and for "every link in the list" they're the same length. Reach for XPath when CSS can't say it:

- **Text.** `//a[normalize-space()='Next']` finds a link by what it says. CSS has no way to match text.
- **Going up or sideways.** `ancestor::`, `preceding-sibling::` and `following::` go anywhere from where you are. CSS only goes down and to later siblings.
- **A value, not elements.** `count(//li)`, `string(//h1)` and `//a/@href` give a number, a string or the attribute values themselves.
- **Code written for lxml or parsel.** Parsec's results match theirs, so those queries move over unchanged.

For everything else, CSS is usually shorter, and it's what you'd test in a browser's developer tools. [Selectors](/html/selectors/) covers it.

## A short tour

The examples here are Python, where a query is one call, and they run as written against `parsec-web` 0.4.0. Rust, C and JavaScript take the same expressions. They all read this page:

```python
from parsec_html import HTMLParser, XPathError

page = HTMLParser("""<h1>Steel kettle</h1>
<dl class=specs><dt>Capacity</dt><dd>1.7 L</dd><dt>Power</dt><dd> 3 kW </dd></dl>
<ul><li><a href=/a>Blue</a></li><li class="item sale"><a href=/b>  Red  kettle </a></li><li><a href=/c>Green</a></li></ul>
<p>Price: <b>£24</b></p><!-- updated daily -->""")
```

### Paths and axes

A path is steps separated by `/`. Each step moves along an axis (`child::` unless you say otherwise) and keeps the nodes whose name matches. `//` is short for "any depth below".

| Axis | Goes to | Short form |
|---|---|---|
| `child::` | the children | `a` |
| `descendant-or-self::` | itself and everything below | `//` |
| `parent::` | the parent | `..` |
| `ancestor::` | every node above, up to the document | |
| `following-sibling::`, `preceding-sibling::` | later or earlier siblings | |
| `following::`, `preceding::` | everything after or before, in document order, outside itself | |
| `attribute::` | the attributes | `@` |
| `self::` | itself | `.` |

```python
page.xpath("//b/ancestor::p")  # [<Node p>]
page.xpath("//p/b/preceding-sibling::text()")  # ['Price: ']
page.xpath("name(//dl/*[1])")  # 'dt'
```

### Predicates and position

A predicate in square brackets keeps the nodes it's true for. A number in one is a position, counted from 1 along the axis.

```python
page.xpath("//li[last()]/a/text()")  # ['Green']
page.xpath("//li[position() > 1]/a/@href")  # ['/b', '/c']
page.xpath("count(//li[not(@class)])")  # 2.0
```

The pattern scrapers use most is a label and its value: find the label, step to the sibling after it.

```python
page.xpath("//dt[.='Power']/following-sibling::dd[1]/text()")  # [' 3 kW ']
page.xpath("normalize-space(//dt[.='Power']/following-sibling::dd[1])")  # '3 kW'
```

`text()` gives the text nodes as written, spaces and all. `normalize-space()` gives the string value with the spaces trimmed and runs of them made one.

### Matching on text and attributes

XPath 1.0 has `contains()`, `starts-with()`, `normalize-space()`, `translate()` and `string-length()`, and no regular expressions or case folding. Two idioms cover most of the gap:

```python
page.xpath("//a[normalize-space()='Red kettle']/@href")  # ['/b']
page.xpath("//a[contains(translate(., 'BLUE', 'blue'), 'blue')]/@href")  # ['/a']
```

The second lowercases only the letters you list, so list the ones in the word you're looking for.

A class is one word in a space-separated list, so `@class='sale'` misses `class="item sale"`, and `contains(@class, 'sale')` would also match `presale`. This is the exact test, and what `.sale` does in CSS:

```python
page.xpath("//li[contains(concat(' ', normalize-space(@class), ' '), ' sale ')]/a/@href")  # ['/b']
```

### Unions, comments and the rest

`|` joins two node sets, in document order. `comment()` and `text()` match those nodes, and `node()` matches any.

```python
page.xpath("//h1/text() | //b/text()")  # ['Steel kettle', '£24']
len(page.xpath("//comment()"))  # 1
page.xpath("string-length(normalize-space(//h1))")  # 12.0
```

### Starting from a node

`node.xpath()` starts from that node, but a path that begins with `/` or `//` still starts from the top of its tree. Begin with `.` to stay inside:

```python
item = page.xpath("//li")[1]
item.xpath("//h1/text()")  # ['Steel kettle']
item.xpath(".//text()")  # ['  Red  kettle ']
```

## Variables, not string formatting

Pass values as variables, rather than formatting them into the query. A value with a quote in it breaks a formatted query, and one from a page or a user could change what it asks.

```python
page.xpath("//dt[.=$label]/following-sibling::dd[1]/text()", label="Capacity")  # ['1.7 L']
```

In Python they're keyword arguments. In JavaScript they're an object, `doc.xpath("//dt[.=$label]", { label })`, and in C an array of `parsec_xpath_variable` given to `parsec_xpath_evaluate_with`, both since 0.4.1. In Rust they're `(name, XValue)` pairs.

## When a query is wrong

An expression that doesn't parse, uses a variable you didn't pass, or calls a function that doesn't exist fails before it runs, with the expression and what's wrong. In Python that's `XPathError`, a `ValueError`:

```python
try:
    page.xpath("//li[@x=$y]")
except XPathError as error:
    message = str(error)
message  # 'invalid XPath "//li[@x=$y]": no value given for $y'
```

A query that's valid but finds nothing isn't an error: you get an empty list, an empty string, `0.0` or `False`, as XPath says.

## The pieces in Rust

- **`XPath::new(source)`** compiles an expression once. Keep it and run it as often as you like; `source()` gives the text back.
- **`Index::build(&doc, roots)`** puts the tree in document order, once. Pass the document's root, and any subtrees you've detached and still want to query. Build it again after you edit the tree, since a query reads positions from it.
- **`Doc::html(&doc, &index)`** is what a query runs over. `Doc::xml` is for an XML tree whose namespaces a host keeps, through the `Namespaces` trait.
- **`evaluate(doc, context, variables, namespaces, extensions)`** runs it from a context node. Variables are `(name, XValue)` pairs, namespaces `(prefix, uri)` pairs, and `NoExtensions` means only the core function library. The result is a `Value`: a node set of `Item`s (a node, or an attribute with its owner), a string, a number or a boolean.
- **`Extensions`** adds functions of your own. Netweir registers `has-class()`, `re:test()` and `re:replace()` this way; none of them are in `parsec-xpath`, which stays standard XPath 1.0.

## How HTML reads

Names are matched as lxml matches them on HTML: the parser lowercases HTML element and attribute names, and a name test compares exactly, in no namespace. So `//div` finds the page's `<DIV>`s and `<div>`s alike, `//DIV` finds nothing, and a prefixed name matches nothing. That's not the HTML Standard's reading, which puts HTML elements in the XHTML namespace for XPath; a mode for that could come later, but changing it now would change every Netweir result.

A query doesn't go into a shadow tree either, just as `document.evaluate` doesn't ([Shadow DOM](/html/shadow-dom/#xpath-and-editing)).

A `<template>`'s contents are a separate fragment in Parsec's tree, so a query doesn't see inside one. Call `doc.adopt_template_contents()` before building the index to make them its children, as lxml has them.

## Limits

- Expressions nest at most 256 levels, and walking the tree never recurses, so neither a deep expression nor a deep page can run a thread out of stack.
- A step from many context nodes, like the second step of `//div//div` or `//p/following::p`, is worked out once for the whole set rather than once per node. Over 8,000 nested `div`s, `//div//div` takes 0.2 ms; the engine before it took 1.7 s.
- Some queries stay quadratic however they're run, like `//p[following::p]`, which asks a question of every `p` about every later one. Those stop with an error once they've done `WORK_LIMIT` units of work (2^30). `evaluate_within` takes a limit of your own. The most any of the benchmark queries used is 1.7 million units.

## Conformance

libxml2's `test/XPath/expr` suite runs in `cargo test`: 231 passed, 0 failed, 12 skipped. The skipped ones test libxml2's own extensions, number literals with an exponent, which XPath 1.0 doesn't have. The suite is vendored in `crates/parsec-xpath/tests/libxml2` with its MIT licence and the commit it came from. libxml2's document tests (`test/XPath/tests`) need XML documents, so they run over [parsec-xml](/xml/#xpath): all 84 queries pass.

## From Python, C and JavaScript

Each binding keeps the index for you: it's built by the first query after a change and reused until the next. Every node without a parent is a root of it, so a query can start in a removed subtree too.

- Python: `page.xpath(query, **variables)` and `node.xpath(...)`, which answer as lxml's do. See [Python](/python/#xpath).
- C: `parsec_xpath_compile`, `parsec_xpath_evaluate` (or `parsec_xpath_evaluate_with` for variables) and a result object. See [C API](/c/#xpath).
- JavaScript: `doc.xpath(expr, variables?)` and `node.xpath(expr, variables?)`. See [WASM](/wasm/#xpath).

## See also

- [Selectors](/html/selectors/), for CSS selectors over the same tree.
- [The document tree](/html/document-tree/), for `NodeId` and what a node holds.
- [XML](/xml/#xpath), for XPath over XML with namespaces.
