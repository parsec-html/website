---
title: "Tutorial: parse a page and find what you need"
description: "Parse a shop page with Parsec from Python, find products with CSS selectors and XPath, and read their text and attributes."
sidebar:
  label: "Parse a page and query it"
---

About 10 minutes. You'll parse a page, pick out each product with a CSS selector, read its name, link and price, and ask the same questions in XPath. At the end you'll parse raw bytes and let Parsec find the encoding, as a browser would.

**You need:** Python 3.9 or later, and `pip install parsec-web`. The module you import is `parsec_html`.

## The page

Here's a small shop page, the kind you'd get back from a request. Parse it once; everything after this reads the same tree.

```python
from parsec_html import HTMLParser

html = """<!doctype html>
<title>Kettles | Shop</title>
<main>
  <h1>Kettles</h1>
  <ul class=products>
    <li class=product data-sku=K1>
      <a href=/kettles/steel>Steel kettle</a>
      <span class=price>£24.00</span>
      <span class=stock>In stock</span>
    <li class=product data-sku=K2>
      <a href=/kettles/glass>Glass kettle</a>
      <span class=price>£31.50</span>
      <span class=stock>Sold out</span>
    <li class=product data-sku=K3>
      <a href=/kettles/copper>Copper kettle</a>
      <span class=price>£48.00</span>
      <span class=stock>In stock</span>
  </ul>
</main>
"""
page = HTMLParser(html)
```

Notice the markup leaves out every `</li>`. That's valid HTML, and Parsec closes each item where the standard says a browser does, so you get three items, not one nested inside another.

## Find things with CSS

`css_first()` gives the first element a selector matches, and `css()` gives all of them, in the order they're written:

```python
page.css_first("title").text()     # 'Kettles | Shop'
page.css_first("h1").text()        # 'Kettles'
len(page.css("li.product"))        # 3
```

Each result is a node you can query in turn. Take the products one at a time and read what's inside:

```python
products = [
    {
        "sku": item.attrs["data-sku"],
        "name": item.css_first("a").text(),
        "link": item.css_first("a").attrs["href"],
        "price": item.css_first(".price").text(),
    }
    for item in page.css("li.product")
]
products[0]    # {'sku': 'K1', 'name': 'Steel kettle', 'link': '/kettles/steel', 'price': '£24.00'}
[p["name"] for p in products]    # ['Steel kettle', 'Glass kettle', 'Copper kettle']
```

`attrs` reads attributes (`attrs["href"]`), and `text()` reads the text. Selectors can go straight to one item, too:

```python
page.css_first("li[data-sku=K2] .price").text()    # '£31.50'
```

When nothing matches, `css_first()` gives `None`, or the `default` you pass, so a missing product doesn't raise:

```python
page.css_first("li[data-sku=K9]") is None          # True
page.css_first("li[data-sku=K9]", default="none")  # 'none'
```

## Filter by what you read

Python does the rest. Here are the products in stock:

```python
in_stock = [item.attrs["data-sku"] for item in page.css("li.product")
            if item.css_first(".stock").text() == "In stock"]
in_stock    # ['K1', 'K3']
```

## The same questions in XPath

If you know XPath from lxml or Scrapy, `xpath()` answers the way lxml does. A comparison like `span[@class='stock']='In stock'` can say in one line what the loop above did:

```python
page.xpath("//li[span[@class='stock']='In stock']/@data-sku")    # ['K1', 'K3']
page.xpath("count(//li[@class='product'])")                      # 3.0
```

## Bytes, in whatever encoding

Pages arrive as bytes, and not always UTF-8. Hand Parsec the bytes and it decodes them as a browser does: from a byte order mark, a `<meta charset>`, or a guess when neither is there. `encoding` says which it used:

```python
raw = "<meta charset=shift_jis><p>カフェ</p>".encode("shift_jis")
page = HTMLParser(raw)
page.css_first("p").text()    # 'カフェ'
page.encoding                 # 'Shift_JIS'
```

If the response's `Content-Type` named a charset, pass it as `transport_encoding="..."`, and it wins, as it does in a browser.

## Where next

- [Tutorial: edit a page and write it back out](/tutorials/edit-and-serialize/) changes the tree you just read.
- [Python](/python/) lists every method on `HTMLParser` and `Node`.
- [Selectors](/html/selectors/) covers every selector Parsec runs, `:has()` and `:lang()` among them.
- [XPath](/xpath/) covers XPath 1.0 in full.
