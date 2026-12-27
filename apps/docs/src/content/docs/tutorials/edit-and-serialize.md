---
title: "Tutorial: edit a page and write it back out"
description: "Clean a parsed page with Parsec from Python: strip scripts and ads, fix links, unwrap tags, add an element, and serialize the result."
sidebar:
  label: "Edit a page and write it out"
---

About 10 minutes. You'll take an article, strip out its script and its ad, make its links safe, add a note, and write the cleaned page back out as HTML. That's a common job: tidying a page before you store it, or before you hand it to a language model.

**You need:** Python 3.9 or later, and `pip install parsec-web`. [Tutorial: parse a page and find what you need](/tutorials/parse-and-query/) covers the reading half.

## The article

Parse it as a fragment, the way `innerHTML` would: there's no `<html>` or `<body>` to add, and `root` is the `<article>` itself.

```python
from parsec_html import HTMLParser

page = HTMLParser("""<article>
  <h1>Kettles we tested</h1>
  <p class=lead>Three kettles, one week.</p>
  <script>track("view")</script>
  <p>The <b>steel</b> one boiled fastest.</p>
  <div class=ad>Buy now!</div>
  <p>The <a href="/glass" target=_blank>glass</a> one looked best.</p>
</article>""", is_fragment=True)
article = page.root
article.tag    # 'article'
```

## Strip what you don't want

`strip_tags()` takes out every element a selector matches, contents and all. One call removes the script and the ad:

```python
page.strip_tags(["script", ".ad"])
page.css("script, .ad")    # []
len(page.css("p"))         # 3
```

## Change attributes

`attrs` writes as well as reads. Give each link `rel="noopener"` and drop its `target`:

```python
for link in page.css("a"):
    link.attrs["rel"] = "noopener"
    del link.attrs["target"]
page.css_first("a").html    # '<a href="/glass" rel="noopener">glass</a>'
```

## Unwrap tags, keep their text

`unwrap_tags()` replaces each match with what it held. The bold goes; the word stays:

```python
page.unwrap_tags(["b"])
page.css("p")[1].html    # '<p>The steel one boiled fastest.</p>'
```

## Add an element

`create_node()` makes an element that isn't in the page yet. Fill it in, then put it where it belongs:

```python
note = page.create_node("p")
note.attrs["class"] = "note"
note.insert_child("Prices checked in December.")
page.css_first("h1").insert_after(note, move=True)
page.css_first("p.note").html    # '<p class="note">Prices checked in December.</p>'
```

`move=True` puts in `note` itself. Without it, Parsec inserts a copy, as it does for a node from another page, and `note` stays outside the page, so later edits to it wouldn't show.

A string you insert is always text, never parsed, so text from somewhere else can't sneak markup into your page:

```python
note.insert_child(" <b>not bold</b>")
note.html    # '<p class="note">Prices checked in December. &lt;b&gt;not bold&lt;/b&gt;</p>'
```

To insert markup on purpose, parse it and insert the node, or set `inner_html`, which parses in the element's own context:

```python
lead = page.css_first("p.lead")
lead.inner_html = "Three kettles, <em>one</em> week."
lead.html    # '<p class="lead">Three kettles, <em>one</em> week.</p>'
```

## Write it out

`html` serializes a node and everything in it; on the page, it's the whole thing. `text()` gives the words without the markup, which is what you'd hand a search index or a model:

```python
words = article.text(separator=" ", strip=True, skip_empty=True)
words    # 'Kettles we tested Prices checked in December. <b>not bold</b> Three kettles, one week. The steel one boiled fastest. The glass one looked best.'
"<script" in article.html    # False
article.html.startswith('<article>\n  <h1>Kettles we tested</h1><p class="note">')    # True
```

The serializer writes what the HTML Standard says a browser writes for the same tree: attribute values quoted, `&lt;` and `&amp;` escaped in text, and nothing reordered.

## Where next

- [Editing](/html/editing/) covers every edit: `remove()` against `decompose()`, moving nodes between pages, and what each edit does to handles you kept.
- [Serialization](/html/serialization/) covers what the serializer writes and why.
- [Python](/python/) lists every method.
