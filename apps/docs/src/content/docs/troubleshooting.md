---
title: Troubleshooting
description: "When Parsec gives you something you didn't expect: the symptom, why it happens, and what to do, with examples in Python."
---

Each entry starts with what you see, says why, then what to do. Most of them come down to one fact: Parsec builds the tree a browser builds, so it does what a browser does with broken markup, not what the markup seems to say. The examples are Python and run against `parsec-web` 0.4.0.

```python
from parsec_html import HTMLParser, SelectorError
```

## An element isn't where the markup put it

**Symptom.** A `<div>` you wrote inside a `<p>` comes out after it, or something you put inside a `<table>` turns up before the table.

**Cause.** The HTML Standard says a `<p>` can't hold a `<div>`, so the parser closes the paragraph first. Text and inline elements inside a table but outside a cell are moved out in front of the table ("foster-parented"). Browsers do the same, which is why the page looks right in one.

```python
HTMLParser("<table><b>x</b><tr><td>1</td></tr></table>").body.html  # '<body><b>x</b><table><tbody><tr><td>1</td></tr></tbody></table></body>'
```

**Fix.** Select against the tree as it is, which is the tree the page's own JavaScript and CSS see. To find out why something moved, parse with `errors=True`: each recovery is a parse error with a line and column.

```python
[(e.code, e.line, e.column) for e in HTMLParser("<p>\n<div>x</p>", errors=True).errors]  # [('expected-doctype-but-got-start-tag', 1, 1), ('unexpected-end-tag', 2, 7), ('expected-closing-tag-but-got-eof', 2, 11)]
```

[Parse errors](/python/#parse-errors) says more about them.

## A fragment of table rows comes back as text

**Symptom.** `HTMLParser("<tr><td>1", is_fragment=True)` gives a text node, not a row.

**Cause.** A fragment is parsed as the contents of `fragment_tag`, a `<div>` unless you say otherwise, and a `<tr>` isn't allowed in a `<div>`, so its tags are dropped and only the text is left. That's what `innerHTML` does.

```python
HTMLParser("<tr><td>1", is_fragment=True).root.is_text_node  # True
```

**Fix.** Name the element the fragment belongs in.

```python
HTMLParser("<tr><td>1", is_fragment=True, fragment_tag="tbody").root.html  # '<tr><td>1</td></tr>'
```

## A selector raises SelectorError

**Symptom.** A selector that works in jQuery or in another library raises `SelectorError`.

**Cause.** Parsec takes the selectors CSS defines. `:contains()`, `:eq()` and `:first` were jQuery's, never CSS's.

```python
try:
    HTMLParser("<p>a").css("p:contains(a)")
except SelectorError as error:
    message = str(error)
message  # '"p:contains(a)": :contains() isn\'t supported'
```

**Fix.** For text, use XPath: `tree.xpath("//p[contains(., 'a')]")`. For position, use `:nth-child()`, `:nth-of-type()` or a Python slice of `css()`. [Selectors](/html/selectors/) lists what's supported.

## Words run together, or the text is full of spaces

**Symptom.** `text()` gives `"Ourbestkettle."`, or with a separator, gaps and newlines between blocks.

**Cause.** `text()` joins the text nodes as written, with nothing between them unless you give a `separator`. The whitespace between block elements is text nodes too.

**Fix.** Give a separator, strip each piece, and skip the pieces that are only whitespace.

```python
para = HTMLParser("<div>\n  <p>Our</p>\n  <p>best kettle.</p>\n</div>").css_first("div")
para.text(separator=" ", strip=True, skip_empty=True)  # 'Our best kettle.'
```

## Accented letters come out as Ã© and the like

**Symptom.** "café" comes out as "cafÃ©".

**Cause.** UTF-8 bytes were decoded as Latin-1 or windows-1252 before Parsec saw them, often by a `str` your HTTP library made from a missing or wrong `charset`.

```python
HTMLParser("café".encode().decode("latin-1")).body.text()  # 'cafÃ©'
```

**Fix.** Pass the bytes, and the response's charset if it has one. Parsec decodes them as a browser would.

```python
HTMLParser("<p>café</p>".encode()).css_first("p").text()  # 'café'
```

With `requests`, that's `HTMLParser(response.content, transport_encoding=response.encoding)` rather than `response.text`. See [Encoding](/encoding/).

## What's inside a web component isn't there

**Symptom.** `css()` finds nothing inside a custom element, and its `.html` leaves part of it out.

**Cause.** The page uses declarative shadow DOM, a `<template shadowrootmode>`, which the parser attaches as the element's shadow root, as browsers do. Queries and serialization from the document don't go into shadow trees, just as `querySelector` and `innerHTML` don't.

```python
card = HTMLParser("<user-card><template shadowrootmode=open><b>in</b></template><span>light</span></user-card>")
card.css("b")  # []
card.css_first("user-card").html  # '<user-card><span>light</span></user-card>'
```

**Fix.** Go in from the host: its `shadow_root` is a node you can query from.

```python
card.css_first("user-card").shadow_root.css_first("b").text()  # 'in'
```

In JavaScript that's `host.shadowRoot`, and in C `parsec_shadow_root`, all since 0.4.1; [Shadow DOM](/html/shadow-dom/#from-python-node-and-c) has slots and serialization too.

## What's in a noscript is text, or isn't

**Symptom.** The markup inside `<noscript>` is elements in one parse and a string in another.

**Cause.** The HTML Standard parses `<noscript>` two ways: as elements when scripting is off, which is Parsec's default, and as raw text when it's on, as in a browser with JavaScript.

```python
html = "<body><noscript><p>hi</p></noscript>"
len(HTMLParser(html).css("noscript p"))  # 1
HTMLParser(html, scripting=True).css_first("noscript").text()  # '<p>hi</p>'
```

**Fix.** Pick the one that matches what you're comparing against: `scripting=True` gives the tree a browser with JavaScript on built.

## XPath gives strings, not nodes

**Symptom.** `tree.xpath(...)` returns `['/x']` where you expected an element, or a float.

**Cause.** XPath returns what the expression selects, as lxml does: elements for element steps, strings for `text()` and `@attribute`, a number for `count()`.

```python
links = HTMLParser("<a href=/x>X</a>")
links.xpath("//a/@href")  # ['/x']
links.xpath("count(//a)")  # 1.0
```

**Fix.** End the expression on the elements (`//a`) and read their attributes and text in Python, or keep the strings if that's all you need. See [XPath](/xpath/).

## css_first raises ValueError

**Symptom.** `css_first(query, strict=True)` raises `ValueError: Expected 1 match, but found 2 matches`.

**Cause.** `strict=True` asks for exactly one match, and there's more than one.

**Fix.** Make the selector narrower, or leave `strict` off to take the first.

## A parse or a query raises TimeoutError

**Symptom.** `HTMLParser(...)` or `css()` raises `TimeoutError`.

**Cause.** You set `budget` (seconds) or `max_steps`, and the input went past it. Nothing has a limit unless you set one.

**Fix.** That's the limit working. Raise it if the input is one you trust, or skip that input. [Limits and hostile input](/limits/) gives sizes that hold for real pages.

## Line and column numbers are off

**Symptom.** `line_col(offset)` gives a place a little before or after the one you meant.

**Cause.** Without `positions=True` or `errors=True` there's no copy of the input to count against, so `line_col` reads the offset as a UTF-8 byte offset into the parsed text. For a `str` with any character outside ASCII, or bytes in another encoding, that isn't the index you have.

**Fix.** Parse with `positions=True`. Then offsets count into what you passed, a `str`'s characters or the bytes, as `source_range` does, and `position` gives the line and column directly.
