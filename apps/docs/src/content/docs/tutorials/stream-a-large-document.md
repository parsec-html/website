---
title: "Tutorial: parse a large document as it arrives"
description: "Feed a page to Parsec's StreamParser in chunks as it downloads, and get the same tree as parsing it whole, however the bytes were cut."
sidebar:
  label: "Parse as it arrives"
---

About 10 minutes. You'll parse a 700 KB catalogue in 64 KB chunks, the way it would come off the network, and check you get exactly the tree you'd get from the whole thing at once. On the way you'll see what happens when a chunk boundary cuts a character in half.

**You need:** Python 3.9 or later, and `pip install parsec-web`. [Tutorial: parse a page and find what you need](/tutorials/parse-and-query/) covers the querying.

## Why stream

When a page comes from the network, the bytes arrive a piece at a time. Waiting for the last one before you start parsing means holding the whole response first, then parsing it. `StreamParser` parses as the pieces come, so the work overlaps the download.

## A big document

Make a catalogue of 20,000 rows, as bytes, the way a response gives them:

```python
from parsec_html import HTMLParser, StreamParser

rows = "".join(f"<tr><td>{n}<td>Item {n}<td>£{n % 97}.00" for n in range(1, 20001))
doc = f"<!doctype html><meta charset=utf-8><title>Catalogue</title><table>{rows}</table>".encode()
len(doc)    # 735793
```

## Feed it in pieces

`feed()` each chunk as it arrives, then `close()` gives you the parsed page, an `HTMLParser` like any other:

```python
stream = StreamParser()
for start in range(0, len(doc), 65536):
    stream.feed(doc[start:start + 65536])
page = stream.close()

len(page.css("tr"))                     # 20000
page.css("tr")[-1].css("td")[2].text()  # '£18.00'
page.encoding                           # 'UTF-8'
```

With a real response, the loop reads from it instead: `while chunk := response.read(65536): stream.feed(chunk)`.

## The same tree, however it was cut

Streaming isn't an approximation. The tree is the one you'd get from parsing the whole document in one go:

```python
page.html == HTMLParser(doc).html    # True
```

That holds wherever the chunks break, even in the middle of a character. `£` is two bytes in UTF-8. Cut between them:

```python
data = "<p>£5 and £6</p>".encode()
cut = data.index("£".encode()) + 1
stream = StreamParser()
stream.feed(data[:cut])
stream.feed(data[cut:])
stream.close().css_first("p").text()    # '£5 and £6'
```

The parser holds back the half character until the rest of it arrives.

## Tell it the encoding when you know it

Until it knows the encoding, the parser can't be sure what the bytes mean, so it waits: for a byte order mark, a `<meta charset>`, or 1,024 bytes to guess from. If the response's `Content-Type` named a charset, pass it, and parsing starts at once:

```python
stream = StreamParser(transport_encoding="windows-1252")
stream.feed("<p>café</p>".encode("windows-1252"))
stream.close().css_first("p").text()    # 'café'
```

With `urllib`, that's `transport_encoding=response.headers.get_content_charset()`.

## Once closed, it's done

After `close()`, the stream refuses more bytes rather than starting a second, quietly separate page:

```python
try:
    stream.feed(b"more")
except ValueError as error:
    str(error)    # 'the StreamParser is closed'
```

## Where next

- [Python: Streaming](/python/#streaming) lists `StreamParser`'s keywords.
- [Encoding](/encoding/) covers how the encoding is found.
- [Limits and hostile input](/limits/) covers `budget` and `max_depth`, for documents you don't trust.
