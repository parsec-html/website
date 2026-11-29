---
title: Serialization
description: "Four methods turn a node back into a string."
---

Four methods turn a node back into a string. Three of them write markup following the HTML fragment serialization algorithm, section 13.3 of the HTML Standard, which is what a browser's `innerHTML` and `outerHTML` getters run. The fourth gives the text. The code is in `crates/parsec/src/serialize.rs`.

| Method | Gives |
|---|---|
| `inner_html(&self, id: NodeId) -> String` | The markup for `id`'s children, as `innerHTML` returns it. |
| `outer_html(&self, id: NodeId) -> String` | The markup for `id` and its children, as `outerHTML` returns it. |
| `html_alone(&self, id: NodeId) -> String` | The node without its children: an element's start tag alone, or a text node, comment or doctype as `outer_html` writes it. A document or fragment gives an empty string. |
| `text(&self, id: NodeId) -> String` | The text of `id` and everything under it, in tree order, close to `textContent`. |

All four panic on an id that's `doc.len()` or more, and all four allocate a new `String` each call. None of them recurses, so a tree tens of thousands of levels deep serializes on a small thread stack.

## `inner_html`

Writes each child of `id` in order.

- For a `Document` or `Fragment` node, that's the whole tree: `doc.inner_html(doc.root())` is how you write out a page.
- For an HTML `<template>`, it writes the template's contents (and then any children it has, which it only has if you added them or called `adopt_template_contents`).
- For a [void HTML element](/glossary/#void-elements) (`area`, `base`, `basefont`, `bgsound`, `br`, `col`, `embed`, `frame`, `hr`, `img`, `input`, `keygen`, `link`, `meta`, `param`, `source`, `track`, `wbr`), it's always `""`, even if an edit gave it children.
- For text, comments, doctypes and processing instructions, it's `""`.

## `outer_html`

Writes the node itself, then its children, then its end tag:

| Node | Written as |
|---|---|
| HTML element | `<name attr="value" ...>`, children, `</name>`. Void elements get no end tag and no children. |
| SVG or MathML element | Start tag, children, end tag, always: an empty `<clipPath/>` comes out as `<clipPath></clipPath>`. |
| Text | The text, escaped (see below), or as it is inside [raw text elements](/glossary/#raw-text-elements). |
| Comment | `<!--text-->` |
| Processing instruction | `<?target data?>` |
| [CDATA section](/glossary/#cdata-section) | `<![CDATA[text]]>` |
| Doctype | `<!DOCTYPE name>`. The public and system identifiers aren't written, as the spec says. |
| `Document` or `Fragment` | Its children, the same as `inner_html`. |

Element and attribute names come out as written: SVG's `clipPath` and `viewBox`, MathML's `definitionURL`, and prefixed names such as `xlink:href` and `xml:lang` (see [`attrs_written`](/html/document-tree/#attributes)). Attribute values are always in double quotes. Comments and processing instructions are written as they are, without escaping.

```rust
let doc = parsec::parse(
    r#"<body><svg viewBox="0 0 1 1"><clipPath/></svg><br><!--c--><?t d?>"#,
    false,
);
assert_eq!(
    doc.inner_html(doc.root()),
    r#"<html><head></head><body><svg viewBox="0 0 1 1"><clipPath></clipPath></svg><br><!--c--><?t d?></body></html>"#
);
```

## Escaping

Text and attribute values are escaped as the spec's "escaping a string" says:

- In text: `&` becomes `&amp;`, U+00A0 NO-BREAK SPACE becomes `&nbsp;`, `<` becomes `&lt;` and `>` becomes `&gt;`.
- In attribute values: the same four, plus `"` becomes `&quot;`.

Nothing else is escaped. Non-ASCII text is written as UTF-8, not as references.

Text whose parent is a raw text element is written as it is, because the parser never decoded it in the first place. Those parents are the HTML elements `style`, `script`, `xmp`, `iframe`, `noembed`, `noframes` and `plaintext`, and `noscript` when the document was parsed with scripting on.

```rust
let doc = parsec::parse(
    "<p title='a\"b<c>&d'>1 &lt; 2 &amp; 3&nbsp;!</p><script>if (a < b && c) {}</script>",
    false,
);
assert_eq!(
    doc.inner_html(doc.root()),
    "<html><head></head><body>\
     <p title=\"a&quot;b&lt;c&gt;&amp;d\">1 &lt; 2 &amp; 3&nbsp;!</p>\
     <script>if (a < b && c) {}</script></body></html>"
);
```

:::caution
A text node you created and put inside a `<script>` is written unescaped too. If you put `</script>` in it, the output won't parse back the same way; that's true in a browser as well.
:::

## `html_alone`

The node without its children. For an element, that's the start tag and nothing else: name and attributes, escaped as above. A text node, comment, doctype or processing instruction comes out as `outer_html` writes it. A document or fragment node, the root or a template's contents, is nothing but its children, so it gives an empty string.

```rust
use parsec::css::SelectorList;

let doc = parsec::parse(r#"<p title="a&b">x &amp; y</p>"#, false);
let p = SelectorList::parse("p").unwrap().select(&doc, doc.root())[0];
assert_eq!(doc.html_alone(p), r#"<p title="a&amp;b">"#);
assert_eq!(doc.outer_html(p), r#"<p title="a&amp;b">x &amp; y</p>"#);
let text = doc.first_child(p).unwrap();
assert_eq!(doc.html_alone(text), "x &amp; y");
assert_eq!(doc.html_alone(doc.root()), "");
```

## `text`

Every text node at or under `id`, joined in tree order. Character references are decoded, nothing is escaped, and whitespace is kept exactly as parsed.

Where it differs from the DOM's `textContent`:

- Text inside `<script>` and `<style>` is included, as `textContent` includes it. If you want visible text only, skip those elements yourself.
- [Template contents](/glossary/#template-contents) aren't included, as in the DOM; they aren't under the template.
- CDATA sections aren't included. The HTML parser never makes them, so this only matters for trees you built.
- On a comment or processing instruction it gives `""`, where `textContent` gives the comment's data.
- On the document it gives the whole page's text, where `textContent` gives null.

```rust
let doc = parsec::parse("<p>a<b>b</b>c<!--no--></p><script>x=1</script>", false);
assert_eq!(doc.text(doc.root()), "abcx=1");
```

## Options

`SerializeOptions` changes how a node is written. `Document::serialize_with(id, &options)` writes the node and everything in it, `inner_html_with` only its children. `SerializeOptions::default()` gives exactly what `outer_html` and `inner_html` give, byte for byte, and they're the same code.

```rust
use parsec::SerializeOptions;

let doc = parsec::parse("<ul><li>one<li>two</ul>", false);
let pretty = SerializeOptions { pretty: true, ..SerializeOptions::default() };
println!("{}", doc.serialize_with(doc.root(), &pretty));
```

- `pretty` puts an element's children one to a line, indented, but only where that can't change the page: every child is a block, an element that's never rendered (`head`, `meta`, `script`, `template`), a comment, a doctype or whitespace. Inline content, custom and foreign elements, and everything inside `pre`, `textarea`, `title`, `script`, `style` and the other raw-text elements are written exactly as they are. Whatever you pretty-print parses back to the same tree, apart from whitespace-only text. Lexbor's pretty output is a debugging view that quotes text and pads comments, so it doesn't parse back to the page.
- `html5test` writes the `| <html>` dump that the tree-construction tests use, with namespaces, sorted attributes and template contents.
- The rest are html5lib's serializer options, and the html5lib serializer suite runs against them in `cargo test` (229 passed, 1 skipped): `quote_char`, `quote_attr_values`, `use_best_quote_char`, `minimize_boolean_attributes`, `use_trailing_solidus`, `escape_rcdata`, `omit_optional_tags` (the HTML Standard's optional-tag rules; a start tag with attributes is never dropped), `strip_whitespace`, `inject_meta_charset` and `full_doctype`.

## What's not here yet

- Serializing straight to a `Write` or a `fmt::Formatter` without building a `String`.
- XML serialization. An `Ns::Xml` tree is written with the HTML rules above.

## See also

- [The document tree](/html/document-tree/), for the nodes being written.
- [Editing](/html/editing/), for changing the tree first.
- [Parsing](/html/parsing/#what-scripting-changes), for why the [scripting flag](/glossary/#scripting-flag) matters to `<noscript>`.
