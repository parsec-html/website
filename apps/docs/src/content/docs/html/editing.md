---
title: Editing
description: "Every edit is a method on Document that takes &mut self."
---

Every edit is a method on `Document` that takes `&mut self`. You create nodes, which start detached, then put them where you want them; you move, detach and remove nodes; and you set, add, rename and remove attributes. The code is in `crates/parsec/src/edit.rs`.

Two things hold for everything on this page:

- Every method that takes a `NodeId` panics on an id that's `doc.len()` or more.
- Edits work on the tree. They don't rerun the parser, so nothing gets fixed up for you: if you put a `<tr>` straight into a `<div>`, that's where it stays, and that's what the serializer writes.

## Creating nodes

Each of these adds a new node to the [arena](/glossary/#arena) and returns its id. The node has no parent until you insert it.

| Method | Makes |
|---|---|
| `create_element(&mut self, ns: Ns, name: &str) -> Result<NodeId, EditError>` | An element with no attributes, or `EditError::InvalidName` for a name `createElement` refuses. See [Names and namespaces](#names-and-namespaces). |
| `create_element_as_parsed(&mut self, ns: Ns, name: &str) -> NodeId` | The same, with the name taken as given: for copying an element from another document, as `importNode` does. |
| `create_text(&mut self, text: &str) -> NodeId` | A text node. |
| `create_comment(&mut self, text: &str) -> NodeId` | A comment. |
| `create_cdata(&mut self, text: &str) -> NodeId` | A [CDATA section](/glossary/#cdata-section). The HTML parser never makes these; they're for XML trees. |
| `create_processing_instruction(&mut self, target: &str, data: &str) -> NodeId` | A processing instruction, written `<?target data?>`. |
| `create_doctype(&mut self, name: &str, public_id: &str, system_id: &str) -> NodeId` | A doctype. |

Element and attribute names are checked, as the DOM checks them: a name that's empty, or has whitespace, `/`, `>`, `=`, a quote, NUL or another control character in it, is `EditError::InvalidName`, because written out it would make markup that parses as something else. The parser makes such names (`<a"b>` is an element named `a"b`), so the `_as_parsed` functions take a name as given, for copying one from another document. Text is never checked: a comment containing `-->` or a processing instruction containing `?>` is created as given, and serializes into markup that won't parse back the same way. The strings are copied into the document.

```rust
use parsec::{Document, Kind, Ns};

let mut doc = Document::empty();
let p = doc.create_element(Ns::Html, "P").unwrap();
let t = doc.create_text("fish & chips");
let c = doc.create_comment(" note ");

assert_eq!(doc.kind(p), Kind::Element { ns: Ns::Html, name: "p" });
assert_eq!(doc.parent(t), None);

doc.append(doc.root(), p).unwrap();
doc.append(p, t).unwrap();
doc.append(p, c).unwrap();
assert_eq!(doc.inner_html(0), "<p>fish &amp; chips<!-- note --></p>");
```

### Names and namespaces

`create_element` treats the name by namespace:

- `Ns::Html`: lowercased, as `document.createElement` does. `"DIV"` makes `div`. An HTML `template` gets its own contents node, as a parsed one does.
- `Ns::Svg` and `Ns::MathMl`: kept as you wrote it. `"linearGradient"` stays `linearGradient`. Write the case the element should serialize with.
- `Ns::Xml`: kept exactly, prefix and all (`"dc:creator"`), and never treated as an HTML element whatever the name.

The namespace is what makes an element SVG; the name doesn't. `create_element(Ns::Html, "svg")` makes an HTML element that happens to be called `svg`. It serializes the same, but selectors and the tree builder's rules treat it as HTML, and you can't change an element's namespace later. When you build SVG or MathML by hand, give every element in it `Ns::Svg` or `Ns::MathMl`.

```rust
use parsec::css::SelectorList;
use parsec::Ns;

let mut doc = parsec::parse_fragment("", Ns::Html, "div", false);
let svg = doc.create_element(Ns::Svg, "svg").unwrap();
let grad = doc.create_element(Ns::Svg, "linearGradient").unwrap();
doc.set_attr(grad, "gradientUnits", "userSpaceOnUse").unwrap();
doc.append(svg, grad).unwrap();
doc.append(0, svg).unwrap();

assert_eq!(
    doc.inner_html(0),
    r#"<svg><linearGradient gradientUnits="userSpaceOnUse"></linearGradient></svg>"#
);
// SVG type selectors keep their case, as in a browser.
assert_eq!(SelectorList::parse("linearGradient").unwrap().select(&doc, 0).len(), 1);
assert!(SelectorList::parse("lineargradient").unwrap().select(&doc, 0).is_empty());
```

## Moving nodes

### `insert_before`

```text
pub fn insert_before(&mut self, parent: NodeId, child: NodeId, before: Option<NodeId>)
    -> Result<(), EditError>
```

Moves `child` into `parent`, just before `before`, or at the end when `before` is `None`. If `child` is somewhere else in the tree, it's taken out of there first; nodes move, they're never copied.

It checks, in this order, and changes nothing if a check fails:

1. None of `parent`, `child` and `before` was removed. Otherwise `Err(EditError::Removed)`.
2. `parent` is an element, a document or a fragment. Otherwise `Err(EditError::NotAParent)`.
3. `child` isn't a document or a fragment: not the root, and not a template's contents node. Otherwise `Err(EditError::NotInsertable)`. Move their children instead.
4. `before`, if given, is a child of `parent`. Otherwise `Err(EditError::NotAChild)`.
5. `child` isn't `parent` or one of its ancestors. Otherwise `Err(EditError::Cycle)`.

If `before` is `child` itself, there's nothing to do and it returns `Ok(())`.

### `append`

```text
pub fn append(&mut self, parent: NodeId, child: NodeId) -> Result<(), EditError>
```

The same as `insert_before(parent, child, None)`: `child` becomes `parent`'s last child.

```rust
use parsec::{EditError, Ns};

let mut doc = parsec::parse_fragment("<ol><li>b</li></ol>", Ns::Html, "div", false);
let ol = doc.first_child(0).unwrap();
let b = doc.first_child(ol).unwrap();

let a = doc.create_element(Ns::Html, "li").unwrap();
let text = doc.create_text("a");
doc.append(a, text).unwrap();
doc.insert_before(ol, a, Some(b)).unwrap();
assert_eq!(doc.inner_html(0), "<ol><li>a</li><li>b</li></ol>");

// Moving b to the front takes it out of its old place.
doc.insert_before(ol, b, doc.first_child(ol)).unwrap();
assert_eq!(doc.inner_html(0), "<ol><li>b</li><li>a</li></ol>");

// The four refusals.
assert_eq!(doc.append(b, ol), Err(EditError::Cycle));
assert_eq!(doc.append(text, b), Err(EditError::NotAParent));
assert_eq!(doc.insert_before(b, a, Some(ol)), Err(EditError::NotAChild));
assert_eq!(doc.append(a, 0), Err(EditError::NotInsertable));
```

### What isn't checked

The DOM refuses more than Parsec does today. Apart from refusing document and fragment nodes, `insert_before` doesn't check what kind of node `child` is, so it will let you:

- put a second element, or text, directly under a `Document` node;
- put a doctype inside an element.

Neither breaks memory safety or panics, but the tree stops meaning what the HTML Standard says it means.

:::caution
Keep to elements, text, comments and processing instructions as children, and leave the root and contents nodes where the parser put them.
:::

## Removing nodes

There are two ways to take a node out, and the one you want depends on whether you'll use it again.

```text
pub fn detach(&mut self, id: NodeId)
pub fn remove(&mut self, id: NodeId)
pub fn is_removed(&self, id: NodeId) -> bool
```

`detach` takes `id` out of the tree to move it. It keeps its whole subtree, and you insert it again with `append` or `insert_before`. It does nothing if `id` has no parent.

`remove` takes `id`, and everything in it, out for good: its descendants, a template's contents and a shadow host's shadow tree. It does nothing to the root, to a template's contents or a shadow root on its own (they're never anyone's child), or to a node that's already removed.

`is_removed` says whether `remove` took the node out, or a node it was inside.

### What removal means

A removed node reads as nothing, so an id you kept for it can't quietly give you the old node's text after some other code removed it. That's Lexbor's longest-open issue ([lexbor#132](https://github.com/lexbor/lexbor/issues/132)), where a pointer you kept reads freed memory.

- The readers that return an `Option` give `None`: `parent`, `first_child`, `last_child`, `prev_sibling`, `next_sibling`, `template_contents`, `lower_name`, `known_tag`, `span`, `end_span`, `attr_span`, `shadow_root` and `shadow_host`.
- `children`, `attrs` and `attrs_written` yield nothing; `outer_html`, `inner_html`, `serialize_with`, `inner_html_with`, `html_alone` and `text` give `""`.
- It matches no selector, and `select` from it finds nothing.
- `kind` keeps the node's kind, and an element its name, so you can tell what it was; a text node's, comment's, CDATA section's or processing instruction's data read as `""`.
- `append`, `insert_before` and `attach_shadow` return `EditError::Removed` when any node they're given was removed. The attribute setters (`set_attr`, `add_attr`, `set_attrs`, `rename`, `rename_attr`) leave it alone, and `remove_attr` and `remove_attr_at` return `false`.

Nothing is freed early: the node stays in the arena, and the memory goes when the `Document` is dropped. A bit per node marks it, allocated on the first `remove`, so a document you never remove from pays nothing, and the parser and selector matching on live nodes cost the same as before.

```rust
use parsec::{EditError, Ns};

let mut doc = parsec::parse_fragment("<p>a</p><p>b <em>c</em></p>", Ns::Html, "div", false);
let second = doc.last_child(0).unwrap();
let em = doc.last_child(second).unwrap();

// Detached, it's still itself, subtree and all, and it can go back in.
doc.detach(second);
assert_eq!(doc.inner_html(0), "<p>a</p>");
assert_eq!(doc.text(second), "b c");
doc.insert_before(0, second, doc.first_child(0)).unwrap();
assert_eq!(doc.inner_html(0), "<p>b <em>c</em></p><p>a</p>");

// Removed, it and everything in it read as nothing.
doc.remove(second);
assert_eq!(doc.inner_html(0), "<p>a</p>");
assert!(doc.is_removed(second) && doc.is_removed(em));
assert_eq!(doc.text(second), "");
assert_eq!(doc.parent(em), None);
assert_eq!(doc.append(0, second), Err(EditError::Removed));
```

Because ids aren't reused, an id you kept still names the same node after any number of edits, and `is_removed` tells you when that node is gone. Whether a live node is in the tree is `parent`'s answer.

## `adopt_template_contents`

```text
pub fn adopt_template_contents(&mut self)
```

Moves every HTML `<template>`'s contents in under the template element itself, at the end of its children, and leaves each contents node empty. It covers every template in the arena, including templates nested inside other templates' contents and templates you've detached.

The HTML Standard keeps [template contents](/glossary/#template-contents) out of the tree (see [The document tree](/html/document-tree/#template-contents)). lxml and Beautiful Soup don't, and scrapers usually want them visible. After this call, `children`, `text` and selectors see what was in each template. Serialization doesn't change, because the serializer writes a template's contents and then its children.

```rust
use parsec::css::SelectorList;
use parsec::Ns;

let mut doc = parsec::parse_fragment("<template><b>x</b></template>", Ns::Html, "div", false);
let find_b = SelectorList::parse("template > b").unwrap();
assert!(find_b.select(&doc, 0).is_empty());

doc.adopt_template_contents();
assert_eq!(find_b.select(&doc, 0).len(), 1);
assert_eq!(doc.inner_html(0), "<template><b>x</b></template>");
```

## Attributes

### `set_attr`

```text
pub fn set_attr(&mut self, id: NodeId, name: &str, value: &str) -> Result<(), EditError>
```

Sets an attribute, as `setAttribute` does: if the element already has an attribute with that name, its value is replaced; otherwise the attribute is added at the end, with no namespace.

- On an HTML element, the name is ASCII-lowercased, as the DOM does. On SVG, MathML and `Ns::Xml` elements it keeps the case you give: `set_attr(svg, "viewBox", ..)` and `set_attr(el, "fooBar", ..)` write `viewBox` and `fooBar`.
- The name is matched in any namespace, by the name as written, so on an SVG `<use>` with `xlink:href`, `set_attr(id, "xlink:href", ..)` changes that attribute and it keeps its XLink namespace. On SVG and MathML elements a parsed `viewBox` is found as `viewBox`, so no element ends up with two attributes written alike.
- A name `setAttribute` refuses is `Err(EditError::InvalidName)`, and nothing changes.
- Does nothing if `id` isn't an element.

### `remove_attr`

```text
pub fn remove_attr(&mut self, id: NodeId, name: &str) -> bool
```

Removes the attribute called `name` and returns `true`, or returns `false` if there wasn't one or `id` isn't an element. The name is treated as for `set_attr`. It compares with the stored name in any namespace, and a namespaced attribute's stored name has its prefix (`xlink:href`), so `remove_attr(id, "xlink:href")` removes the XLink one while `remove_attr(id, "href")` doesn't.

```rust
use parsec::Ns;

let mut doc = parsec::parse_fragment(r#"<a href="x">a</a>"#, Ns::Html, "div", false);
let a = doc.first_child(0).unwrap();

doc.set_attr(a, "HREF", "y").unwrap();      // replaces, name lowercased
doc.set_attr(a, "title", "t").unwrap();     // adds at the end
assert_eq!(doc.outer_html(a), r#"<a href="y" title="t">a</a>"#);

assert!(doc.remove_attr(a, "href"));
assert!(!doc.remove_attr(a, "href"));
assert_eq!(doc.outer_html(a), r#"<a title="t">a</a>"#);
```

### `add_attr`

```text
pub fn add_attr(&mut self, id: NodeId, ns: AttrNs, name: &str, value: &str) -> Result<(), EditError>
```

Appends an attribute exactly as given, without lowercasing the name and without replacing one of the same name. It's meant for building XML, where you've already checked names; one no attribute may have is still `EditError::InvalidName`. `add_attr_as_parsed`, with the same arguments and no `Result`, takes any name, for copying an attribute from another document. Adding a duplicate is your responsibility, and both copies will be written out. For a namespaced attribute, give the written name with its prefix (`xlink:href` with `AttrNs::XLink`); `attrs` then reports `href`. Does nothing if `id` isn't an element.

### `set_attrs`

```text
pub fn set_attrs(&mut self, id: NodeId, attrs: &[(AttrNs, &str, &str)]) -> Result<(), EditError>
```

Replaces all of the element's attributes with `attrs`, in that order, names exactly as given. Nothing is lowercased or deduplicated: on an HTML element, pass lowercase names, or selectors and `set_attr` won't find them. Passing an empty slice removes every attribute. If any name is `EditError::InvalidName`, none of them is set. Does nothing if `id` isn't an element.

### `rename_attr`

```text
pub fn rename_attr(&mut self, id: NodeId, index: usize, ns: AttrNs, name: &str) -> Result<(), EditError>
```

Renames the element's `index`th attribute (counting from 0, in the order `attrs` gives) to `name`, exactly as given, and sets its namespace to `ns`. A name no attribute may have is `EditError::InvalidName`. Does nothing if there's no such attribute or `id` isn't an element.

### `remove_attr_at`

```text
pub fn remove_attr_at(&mut self, id: NodeId, index: usize) -> bool
```

Removes the element's `index`th attribute and returns `true`, or returns `false` if there's no such attribute or `id` isn't an element.

```rust
use parsec::{AttrNs, Document, Ns};

let mut doc = Document::empty();
let entry = doc.create_element(Ns::Xml, "dc:Creator").unwrap();
doc.append(0, entry).unwrap();
doc.add_attr(entry, AttrNs::None, "ID", "up").unwrap();
doc.add_attr(entry, AttrNs::None, "id", "lo").unwrap();
doc.add_attr(entry, AttrNs::Host(3), "x:href", "/p").unwrap();
assert_eq!(doc.outer_html(entry), r#"<dc:Creator ID="up" id="lo" x:href="/p"></dc:Creator>"#);

doc.rename(entry, "Creator").unwrap();
doc.rename_attr(entry, 2, AttrNs::None, "href").unwrap();
assert!(doc.remove_attr_at(entry, 0));
assert_eq!(doc.outer_html(entry), r#"<Creator id="lo" href="/p"></Creator>"#);

doc.set_attrs(entry, &[(AttrNs::None, "a", "1"), (AttrNs::None, "b", "2")]).unwrap();
assert_eq!(doc.html_alone(entry), r#"<Creator a="1" b="2">"#);
```

## `rename`

```text
pub fn rename(&mut self, id: NodeId, name: &str) -> Result<(), EditError>
```

Renames an element, keeping its namespace, attributes and children. The name is lowercased for `Ns::Html` and kept as given for the rest, as in `create_element`, and the element's tag number follows the new name. A name `createElement` refuses is `Err(EditError::InvalidName)`, and the element keeps its old one. Does nothing if `id` isn't an element.

Renaming to or from `template` keeps [template contents](/glossary/#template-contents) right. An element renamed to `template` gets an empty contents node, as a new one does. A `template` renamed to anything else gives its contents up as ordinary children, ahead of any children it has, so its markup is the same before and after and nothing in the contents is lost.

```rust
use parsec::Ns;

let mut doc = parsec::parse_fragment("<b class=x>bold</b>", Ns::Html, "div", false);
let b = doc.first_child(0).unwrap();
doc.rename(b, "STRONG").unwrap();
assert_eq!(doc.inner_html(0), r#"<strong class="x">bold</strong>"#);
assert_eq!(doc.known_tag(b), parsec::tag_number("strong"));

let mut doc = parsec::parse_fragment("<template><i>x</i></template>", Ns::Html, "div", false);
let t = doc.first_child(0).unwrap();
doc.rename(t, "section").unwrap();
assert_eq!(doc.inner_html(0), "<section><i>x</i></section>");
assert_eq!(doc.template_contents(t), None);
```

## `EditError`

```text
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum EditError { Cycle, NotAParent, NotAChild, NotInsertable, Removed, NotAShadowHost, InvalidName }
```

Why an edit refused: `insert_before`, `append` and `attach_shadow` for where a node would go, and `create_element`, `rename` and the attribute setters for a name. It implements `std::error::Error` and `Display`:

| Variant | `Display` |
|---|---|
| `Cycle` | `a node can't be inserted into itself or its descendants` |
| `NotAParent` | `only an element, a document or a fragment can have children` |
| `NotAChild` | `the node to insert before isn't a child of the parent` |
| `NotInsertable` | `a document, fragment or shadow root can't be inserted, only its children` |
| `Removed` | `the node was removed from its document, so it can't be used again` |
| `NotAShadowHost` | `the element can't have a shadow root, or has one` |
| `InvalidName` | `a name can't be empty or hold whitespace, '/', '>', '=', a quote or a control character` |

## The rules edits keep

- No cycles. `insert_before` and `append` never make a node its own ancestor.
- Removed stays removed. A removed node is never put back in the tree, and nothing is ever inserted into one, so a removed node's parent is none or removed too.
- The root stays the root. A document or fragment node, including a template's contents, is never inserted anywhere.
- Template contents stay separate, unless you call `adopt_template_contents` or move nodes in yourself. A template's contents node has no parent.
- Shared attributes stay shared only until you change them. When the parser rebuilds formatting elements (the `<b>` in `<p><b>a</p>t` is opened again around `t`), the copies share their original's attribute list. Every attribute edit writes a fresh copy of the list for the one element you changed, so the others are left alone.
- Strings don't move. A string an edit adds gets its own allocation, and nothing an edit does moves a string the document already holds. Within Rust's borrow rules you can't observe the difference, but code that keeps raw pointers to strings across edits, as a binding to another language might, can rely on it.

## The cost of editing

Edits are cheap but not free, and none of them gives memory back:

- Creating a node appends to the arena.
- Inserting, appending and removing relink a handful of indexes, except that `insert_before` walks up from `parent` to the root to check for a cycle, so it costs the depth of the tree.
- Every attribute edit copies the element's whole attribute list to the end of the document's attribute vector, and stores the new strings separately. Setting many attributes one at a time on an element with many attributes costs more than one `set_attrs` call.
- Removed nodes and replaced attribute lists stay allocated until the `Document` is dropped. A long-running process that edits one document heavily will see it grow; parse a fresh one, or serialize and reparse, when that matters.

## See also

- [The document tree](/html/document-tree/), for reading what you've changed.
- [Serialization](/html/serialization/), for writing it back out.
- [Moving from Lexbor](/moving-from-lexbor/#inserting-and-removing-nodes), for Lexbor's insert calls next to these.
