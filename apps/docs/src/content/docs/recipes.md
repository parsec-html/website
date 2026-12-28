---
title: Recipes
description: "Short answers in Python for the jobs people bring to an HTML parser: links, tables, clean text, JSON-LD, page state, encodings, positions, and cleaning a page before you store it."
---

Each recipe is one job, in Python, and runs as written against `parsec-web` 0.4.0. Every one is short, because Parsec's API is selectolax's. You can use these recipes from Node and C too: the same calls are on [Node.js](/node/) and [C API](/c/) under their own names.

They all start from this page:

```python
from parsec_html import HTMLParser

page = """<html><head><title>Kettles</title>
<script type="application/ld+json">{"@type": "Product", "name": "Kettle", "offers": {"price": "24.00"}}</script>
<script>window.__STATE__ = {"cart": {"items": 2}};</script>
<style>p { color: red }</style></head>
<body><nav><a href="/">Home</a></nav>
<p>Our <b>best</b> kettle.</p>
<p><a href="kettles/blue?ref=nav" onclick="track()">Blue</a></p>
<table><tr><th>Size</th><th>Price</th></tr><tr><td>1 L</td><td>£24</td></tr><tr><td>1.7 L</td><td>£31</td></tr></table>
</body></html>"""
tree = HTMLParser(page)
```

## Every link, as a full URL

A link's `href` is written relative to the page, so resolve it against the page's address with the standard library's `urljoin`.

```python
from urllib.parse import urljoin

base = "https://shop.example/en/"
links = [urljoin(base, a.attributes["href"]) for a in tree.css("a[href]")]
links  # ['https://shop.example/', 'https://shop.example/en/kettles/blue?ref=nav']
```

A page with a `<base href>` changes the base; read it first with `tree.css_first("base[href]")` and join against that.

## A table as rows of dicts

Take the header cells for keys, then zip each row's cells against them.

```python
rows = tree.css("table tr")
keys = [th.text(strip=True) for th in rows[0].css("th")]
table = [dict(zip(keys, (td.text(strip=True) for td in row.css("td")))) for row in rows[1:]]
table  # [{'Size': '1 L', 'Price': '£24'}, {'Size': '1.7 L', 'Price': '£31'}]
```

You don't need to write `tbody` into the selector, and you don't need to leave it out either: the parser adds a `<tbody>` as a browser does, so `table tr` and `table > tbody > tr` both find the rows.

## The readable text, without scripts and menus

`strip_tags` removes elements with everything in them. Do it on a parse of its own if you still need the original. `skip_empty` drops the whitespace between blocks, so the separator only goes between words.

```python
clean = HTMLParser(page)
clean.strip_tags(["script", "style", "nav"])
clean.body.text(separator=" ", strip=True, skip_empty=True)  # 'Our best kettle. Blue Size Price 1 L £24 1.7 L £31'
```

## Structured data from JSON-LD

The text of a `<script>` is kept as written, so it goes straight to `json.loads`.

```python
import json

ld = [json.loads(s.text()) for s in tree.css('script[type="application/ld+json"]')]
ld[0]["offers"]["price"]  # '24.00'
```

## Data a page keeps in its scripts

Many pages ship their data as a JavaScript assignment: `window.__STATE__ = {...}`, or Nuxt's `window.__NUXT__`. `page_state()` reads the values out of every inline script a browser would run, without running any code. Next.js's `__NEXT_DATA__` is JSON, not JavaScript, so read it as the JSON-LD above. [Read data from scripts](/tutorials/page-state/) goes further.

```python
tree.page_state()  # [{'name': 'window.__STATE__', 'value': {'cart': {'items': 2}}}]
```

## Elements by their text

CSS can't match on text, and `:contains()` isn't CSS (it was jQuery's). XPath can:

```python
[a.text() for a in tree.xpath("//a[contains(., 'Blu')]")]  # ['Blue']
```

## Bytes in an unknown encoding

Pass the bytes you downloaded, not a `str` you decoded yourself. Parsec picks the encoding as a browser would: a byte order mark, then the HTTP `charset` if you give it, then a `<meta>`, then UTF-8 if the bytes are valid UTF-8, then windows-1252.

```python
body = "<meta charset=shift_jis><p>日本語</p>".encode("shift_jis")
japanese = HTMLParser(body)
japanese.encoding  # 'Shift_JIS'
japanese.css_first("p").text()  # '日本語'
```

With an HTTP response, pass its charset too: `HTMLParser(response.content, transport_encoding="Shift_JIS")`. See [Encoding](/encoding/).

## Where an element is in the source

With `positions=True` each node knows where it was written: `source_range` is the start tag's offsets into the input, and `position` is its line and column, from 1.

```python
placed = HTMLParser("<p>a</p>\n<table id=t><tr><td>1</td></tr></table>", positions=True)
table_node = placed.css_first("table")
table_node.position  # (2, 1)
table_node.source_range  # (9, 21)
```

That's how a linter or an editor plugin points at a line. `errors=True` gives the parse errors with the same lines and columns; see [Parse errors](/python/#parse-errors).

## A page cleaned before you store it

Edit the tree, then write it out. Here inline event handlers go, and tracking parameters come off each link:

```python
from urllib.parse import urlsplit, urlunsplit, parse_qsl, urlencode

for el in tree.css("[onclick]"):
    del el.attrs["onclick"]
for a in tree.css("a[href]"):
    parts = urlsplit(a.attributes["href"])
    kept = [(k, v) for k, v in parse_qsl(parts.query) if k != "ref"]
    a.attrs["href"] = urlunsplit(parts._replace(query=urlencode(kept)))
tree.css_first("p a").html  # '<a href="kettles/blue">Blue</a>'
```

This isn't a sanitizer for HTML you'll show to other people. For that, keep a list of the elements and attributes you allow and drop everything else, rather than removing what you know is bad.

## A file too large to hold twice

`StreamParser` takes the bytes as they arrive, so you never hold the whole file and its tree at once. [Parse as it arrives](/tutorials/stream-a-large-document/) shows it on a real download.

```python
from parsec_html import StreamParser

stream = StreamParser()
for chunk in (b"<ul><li>first", b"<li>second</ul>"):
    stream.feed(chunk)
[li.text() for li in stream.close().css("li")]  # ['first', 'second']
```
