---
title: "Tutorial: read the data a page keeps in its scripts"
description: "Read Nuxt state, Redux stores and other data that pages ship inside <script> tags with Parsec, without running any JavaScript."
sidebar:
  label: "Read data from scripts"
---

About 10 minutes. Plenty of pages draw themselves with JavaScript from data they ship in a `<script>`: Nuxt's `window.__NUXT__`, a store dropped into a variable, Next.js's `__NEXT_DATA__`. You'll read all of those from a page without starting a browser, and see what Parsec does with a script it can't read without running it.

**You need:** Python 3.9 or later, and `pip install parsec-web`.

## The page

Here's a page whose content is all in its scripts. The `<div id=app>` is empty until JavaScript fills it:

```python
from parsec_html import HTMLParser, js

html = """<!doctype html><title>Kettles</title>
<div id=app></div>
<script>window.__NUXT__=(function(a,b){return {layout:a,data:[{title:b,price:24}]}}("default","Steel kettle"));</script>
<script>var config = {currency: 'GBP', items: [1, 2, 3,]};</script>
<script>window.analytics = makeTracker();</script>
<script id="__NEXT_DATA__" type="application/json">{"props":{"pageProps":{"product":{"sku":"K1"}}}}</script>
<script src="/app.js"></script>
"""
page = HTMLParser(html)
page.css_first("#app").text()    # ''
```

## Every piece of state, in one call

`page_state()` reads each inline script a browser would run and gives back every piece of state it recognizes, as Python values:

```python
state = page.page_state()
[piece["name"] for piece in state]    # ['window.__NUXT__', 'config', 'window.analytics']
state[0]["value"]    # {'layout': 'default', 'data': [{'title': 'Steel kettle', 'price': 24}]}
state[1]["value"]    # {'currency': 'GBP', 'items': [1, 2, 3]}
```

Look at what it read. Nuxt wraps its state in a function called on the spot, with the values passed in as arguments; Parsec put each argument in its place, without calling anything. The `config` object has unquoted keys, single quotes and a trailing comma, none of which `json.loads` accepts.

## What it won't read

Nothing runs: no function is called, no property read, no name looked up. So when a value needs code to work it out, you're told why instead of being given a guess:

```python
state[2]    # {'name': 'window.analytics', 'error': {'code': 'not-a-literal', 'source': 'makeTracker()'}}
```

That's the line between reading a page and running it. If you need what `makeTracker()` returns, that's a job for a browser.

## JSON in a script of its own

Some data sits in a script element that isn't JavaScript at all, like Next.js's `<script id="__NEXT_DATA__" type="application/json">`. A browser never runs it, so `page_state()` passes it over. Read its text with Python's JSON parser:

```python
import json

json.loads(page.css_first("#__NEXT_DATA__").text())["props"]["pageProps"]    # {'product': {'sku': 'K1'}}
```

The script with `src` was passed over too: its code isn't in the page.

## One script at a time

When you already have a script's text, `js.page_state()` reads that alone:

```python
js.page_state('window.__S = {user: "Ada"}')    # [{'name': 'window.__S', 'value': {'user': 'Ada'}}]
```

## Where next

- [JavaScript: Data from scripts](/javascript/#data-from-scripts) lists every shape it recognizes, Next.js's streamed payloads among them, and the reason codes it gives.
- [JavaScript](/javascript/) covers the JavaScript parser itself.
- [Tutorial: parse a page and find what you need](/tutorials/parse-and-query/) covers the HTML around the scripts.
