---
title: Shadow DOM
description: "Declarative shadow DOM in Parsec: how a page's web components come out of the parser, and how to read their shadow trees, slots, the flat tree, :host and ::slotted(), and write them back out."
---

A page can carry shadow trees in its HTML: a `<template shadowrootmode="open">` inside an element becomes that element's shadow root as the page is parsed, the way every major browser now does. Parsec attaches them the same way, so a web component's markup, its slots and the styles scoped to it are in the tree you get back, not lost in an inert template.

```rust
use parsec::css::SelectorList;

let html = r#"<user-card><template shadowrootmode="open"><style>:host { display: block }</style><b><slot name="who"></slot></b></template><span slot="who">Ada</span></user-card>"#;
let doc = parsec::parse(html, false);
let host = SelectorList::parse("user-card").unwrap().select_first(&doc, doc.root()).unwrap();
let root = doc.shadow_root(host).unwrap();

// The document's own queries don't enter the shadow tree; the root's do.
assert!(SelectorList::parse("b").unwrap().select_first(&doc, doc.root()).is_none());
let slot = SelectorList::parse("slot").unwrap().select_first(&doc, root).unwrap();

// The light-DOM <span> is assigned to the slot by name.
let span = doc.assigned_nodes(slot)[0];
assert_eq!(doc.text(span), "Ada");
```

## Where you'll meet it

Shadow trees used to exist only once a page's JavaScript ran. Declarative shadow DOM puts them in the HTML itself, so a server can send a web component already drawn. You'll find it in pages server-rendered by web-component frameworks such as Lit, and in design systems built from custom elements. The content a person sees, a product's title and price say, can sit entirely inside a shadow tree.

A browser keeps that content out of `querySelector` and `innerHTML`, and so does Parsec: a query from the document won't find it. Everything below is how you get to it.

## Reading a component

Here's one component, the way such a page might send it. The rest of the page uses the same markup.

```rust
use parsec::css::SelectorList;
use parsec::{Kind, ShadowRootMode};

let html = r#"<product-card><template shadowrootmode="open" shadowrootserializable><style>:host { display: block }</style><h2><slot name="title">Untitled</slot></h2><p class="price">£24</p><slot></slot></template><span slot="title">Steel kettle</span><span>In stock</span></product-card>"#;
let doc = parsec::parse(html, false);
let host = SelectorList::parse("product-card").unwrap().select_first(&doc, doc.root()).unwrap();

// From the document, the price isn't there.
let price = SelectorList::parse(".price").unwrap();
assert!(price.select_first(&doc, doc.root()).is_none());

// From the host's shadow root, it is.
let root = doc.shadow_root(host).unwrap();
assert_eq!(doc.text(price.select_first(&doc, root).unwrap()), "£24");
assert_eq!(doc.shadow_host(root), Some(host));

// The root is a node of its own kind, with the settings it was declared with.
let Kind::ShadowRoot(settings) = doc.kind(root) else { panic!() };
assert_eq!(settings.mode, ShadowRootMode::Open);
assert!(settings.serializable && settings.declarative);
```

A page often nests components inside components. Each host has its own root, so go one level at a time: select the inner host from the outer root, then take its `shadow_root`.

## Slots

The host's own children, its light DOM, stay its children. A `<slot>` in the shadow tree says where they show: a slot with a `name` takes the children with a matching `slot` attribute, and the slot without one takes the rest. A slot nothing is assigned to shows its own contents instead.

```rust
use parsec::css::SelectorList;

let html = r#"<product-card><template shadowrootmode="open" shadowrootserializable><style>:host { display: block }</style><h2><slot name="title">Untitled</slot></h2><p class="price">£24</p><slot></slot></template><span slot="title">Steel kettle</span><span>In stock</span></product-card>"#;
let doc = parsec::parse(html, false);
let host = SelectorList::parse("product-card").unwrap().select_first(&doc, doc.root()).unwrap();
let root = doc.shadow_root(host).unwrap();
let slots = SelectorList::parse("slot").unwrap().select(&doc, root);
let texts = |nodes: Vec<parsec::NodeId>| nodes.iter().map(|&n| doc.text(n)).collect::<Vec<_>>();

assert_eq!(texts(doc.assigned_nodes(slots[0])), ["Steel kettle"]); // name="title"
assert_eq!(texts(doc.assigned_nodes(slots[1])), ["In stock"]); // the default slot

// And back, from a light-DOM node to the slot that shows it.
let span = SelectorList::parse("span").unwrap().select_first(&doc, doc.root()).unwrap();
assert_eq!(doc.assigned_slot(span), Some(slots[0]));

// Fallback: with nothing assigned, a slot shows what's inside it.
let empty = parsec::parse(r#"<x-card><template shadowrootmode="open"><slot name="title">Untitled</slot></template></x-card>"#, false);
let x = SelectorList::parse("x-card").unwrap().select_first(&empty, empty.root()).unwrap();
let slot = SelectorList::parse("slot").unwrap().select_first(&empty, empty.shadow_root(x).unwrap()).unwrap();
assert!(empty.assigned_nodes(slot).is_empty());
let shown: Vec<String> = empty.flattened_assigned_nodes(slot).iter().map(|&n| empty.text(n)).collect();
assert_eq!(shown, ["Untitled"]);
```

`flattened_assigned_nodes` also follows a slot assigned to another slot, through nested components. Assignments are worked out when you ask, from the `slot` and `name` attributes as they are then, so an edit never leaves one stale. A root declared with `shadowrootslotassignment="manual"` assigns nothing by name; `assign(slot, &nodes)` does it by hand, as the DOM's `slot.assign()` does.

## The flat tree

The flat tree is what a browser renders: a host's shadow root takes the place of its children, and each slot shows what's assigned to it. `flat_tree(node)` walks it in order, and `flat_children` and `flat_parent` take it a step at a time. To get a component's text as a person would read it, walk the flat tree and keep the text:

```rust
use parsec::css::SelectorList;
use parsec::Kind;

let html = r#"<product-card><template shadowrootmode="open" shadowrootserializable><style>:host { display: block }</style><h2><slot name="title">Untitled</slot></h2><p class="price">£24</p><slot></slot></template><span slot="title">Steel kettle</span><span>In stock</span></product-card>"#;
let doc = parsec::parse(html, false);
let host = SelectorList::parse("product-card").unwrap().select_first(&doc, doc.root()).unwrap();
let shown: Vec<&str> = doc
    .flat_tree(host)
    .filter_map(|n| match doc.kind(n) { Kind::Text(t) => Some(t), _ => None })
    .collect();
assert_eq!(shown, [":host { display: block }", "Steel kettle", "£24", "In stock"]);
```

The `<style>`'s text is in there too, since it is a text node. Skip text under `style` and `script` if you want only what's on screen.

## Selectors inside a shadow tree

`:host`, `:host(<compound>)`, `:host-context(<compound>)` and `::slotted(<compound>)` work, from CSS Scoping. They match only in a shadow tree's own scope: run `select` from a shadow root, or `matches` with the root as scope. There the host stands in for the root, with no features of its own. The arguments are compound selectors only, so `:host(:not(.a .b))` is refused.

```rust
use parsec::css::SelectorList;

let html = r#"<product-card><template shadowrootmode="open" shadowrootserializable><style>:host { display: block }</style><h2><slot name="title">Untitled</slot></h2><p class="price">£24</p><slot></slot></template><span slot="title">Steel kettle</span><span>In stock</span></product-card>"#;
let doc = parsec::parse(html, false);
let host = SelectorList::parse("product-card").unwrap().select_first(&doc, doc.root()).unwrap();
let root = doc.shadow_root(host).unwrap();

// :host stands in for the root, so it works as context.
assert_eq!(SelectorList::parse(":host > h2").unwrap().select(&doc, root).len(), 1);

// ::slotted() is a pseudo-element, so it never comes out of select; ask matches.
let title = SelectorList::parse("span").unwrap().select_first(&doc, doc.root()).unwrap();
let slotted = SelectorList::parse("::slotted(span)").unwrap();
assert!(slotted.matches(&doc, title, Some(root)));
assert!(!slotted.matches(&doc, title, None));
```

## Writing it back out

`outer_html` and `inner_html` leave shadow roots out, as `innerHTML` does. `SerializeOptions { serializable_shadow_roots: true, .. }` writes the ones marked serializable, and `shadow_roots` lists any others to include, which is `getHTML()`. See [Serialization](/html/serialization/#options).

```rust
use parsec::css::SelectorList;
use parsec::SerializeOptions;

let html = r#"<product-card><template shadowrootmode="open" shadowrootserializable><style>:host { display: block }</style><h2><slot name="title">Untitled</slot></h2><p class="price">£24</p><slot></slot></template><span slot="title">Steel kettle</span><span>In stock</span></product-card>"#;
let doc = parsec::parse(html, false);
let host = SelectorList::parse("product-card").unwrap().select_first(&doc, doc.root()).unwrap();

// As innerHTML would: the light DOM only.
assert_eq!(doc.outer_html(host), r#"<product-card><span slot="title">Steel kettle</span><span>In stock</span></product-card>"#);

// As getHTML({ serializableShadowRoots: true }) would: the template comes back.
let options = SerializeOptions { serializable_shadow_roots: true, ..Default::default() };
assert!(doc.serialize_with(host, &options).starts_with(r#"<product-card><template shadowrootmode="open" shadowrootserializable="">"#));
```

## Attaching one yourself

`attach_shadow(host, init)` does what `attachShadow()` does, with the DOM's rules: only certain HTML elements (`div`, `span`, `section`, `article`, the headings and a few more) and custom elements can host one, and only one each.

```rust
use parsec::css::SelectorList;
use parsec::{EditError, Ns, ShadowRoot};

let mut doc = parsec::parse("<div id=card>light</div><table id=grid></table>", false);
let card = SelectorList::parse("#card").unwrap().select_first(&doc, doc.root()).unwrap();
let grid = SelectorList::parse("#grid").unwrap().select_first(&doc, doc.root()).unwrap();

let root = doc.attach_shadow(card, ShadowRoot::open()).unwrap();
let bold = doc.create_element(Ns::Html, "b").unwrap();
doc.append(root, bold).unwrap();
assert_eq!(doc.shadow_root(card), Some(root));

assert_eq!(doc.attach_shadow(grid, ShadowRoot::open()), Err(EditError::NotAShadowHost));
```

`ShadowRoot::open()` and `ShadowRoot::closed()` start with every flag off and named slot assignment; set the fields for the rest. As in the DOM, a root the parser made is handed back once, emptied, to a call that asks for the same mode, which is how a component's script takes over its server-rendered root.

## Open and closed

In a browser, a closed root hides from the page's own scripts: `element.shadowRoot` is `null`. That's about which code on the page may reach it, and Parsec has no page scripts, so `shadow_root` gives you a root either way. The mode is still there in `Kind::ShadowRoot` if you need to tell them apart.

## How the parser attaches one

It follows the HTML Standard's steps for a `template` start tag in the "in head" insertion mode. A `<template>` with a valid `shadowrootmode` (`open` or `closed`) becomes the parent element's shadow root, with `shadowrootdelegatesfocus`, `shadowrootclonable`, `shadowrootserializable` and `shadowrootslotassignment` read as the standard says. It stays an ordinary template when the parent can't be a shadow host (only certain elements and custom elements can), already has a shadow root, or is the `<html>` element, or when the mode isn't valid.

`Options::declarative_shadow_roots` controls it. Left as `None` it does what the standard does: on for a whole document, off for a fragment, the way `innerHTML` ignores them. `Some(true)` turns them on for a fragment too, as `setHTMLUnsafe` does. One difference for fragments: the context element is never made a host, since it isn't part of the result.

```rust
use parsec::css::SelectorList;
use parsec::{Ns, Options};

let html = r#"<x-card><template shadowrootmode="open"><b>inside</b></template></x-card>"#;
let host = SelectorList::parse("x-card").unwrap();

// As innerHTML does: a fragment ignores declarative shadow roots.
let plain = parsec::parse_fragment(html, Ns::Html, "div", false);
assert!(plain.shadow_root(host.select_first(&plain, plain.root()).unwrap()).is_none());

// As setHTMLUnsafe does: asked for, they're attached.
let options = Options { declarative_shadow_roots: Some(true), ..Default::default() };
let with = parsec::parse_fragment_with(html, Ns::Html, "div", options).unwrap();
assert!(with.shadow_root(host.select_first(&with, with.root()).unwrap()).is_some());
```

## XPath and editing

XPath leaves shadow trees out, like `document.evaluate`; index a shadow root as a root of its own to query inside it ([XPath](/xpath/)). A shadow root can't be inserted anywhere, a host can't be moved into its own shadow tree, and a host keeps its shadow root when it's moved or renamed.

## From Python, Node and C

Since 0.4.1, the bindings read shadow trees too. They parse declarative shadow DOM the same way, so the document's `css()`, `xpath()` and `.html` stay out of a component's shadow content, and you go in from the host:

```python
from parsec_html import HTMLParser

page = HTMLParser('<product-card><template shadowrootmode="open" shadowrootserializable><h2><slot name="title">Untitled</slot></h2><p class="price">£24</p></template><span slot="title">Steel kettle</span></product-card>')
host = page.css_first("product-card")
root = host.shadow_root
root.css_first(".price").text()  # '£24'
root.host == host  # True
[n.text() for n in root.css_first("slot").assigned_nodes()]  # ['Steel kettle']
host.get_html(serializable_shadow_roots=True)[:43]  # '<template shadowrootmode="open" shadowroots'
```

| | Python | JavaScript | C |
|---|---|---|---|
| host to root | `shadow_root` | `shadowRoot` | `parsec_shadow_root` |
| root to host | `host` | `host` | `parsec_shadow_host` |
| what a slot shows | `assigned_nodes(flatten=False)` | `assignedNodes({ flatten })` | `parsec_assigned_nodes(doc, slot, flatten, out, cap)` |
| a node's slot | `assigned_slot` | `assignedSlot` | `parsec_assigned_slot` |
| contents as markup | `get_html(serializable_shadow_roots=False, shadow_roots=())` | `getHTML({ serializableShadowRoots })` | `parsec_get_html(doc, node, flags, len)` with `PARSEC_SERIALIZABLE_SHADOW_ROOTS` |

`get_html` and `getHTML` write the contents, as the DOM's `getHTML()` does, so with no options they're `inner_html`. As in Rust, closed roots are read like open ones.

## Conformance

The static cases of web-platform-tests' `shadow-dom/declarative` suite run in `cargo test`: 7,590 passed, 0 failed. They cover the tree cases, attaching to every element, `getHTML` with every combination of options, slot-assignment serialization and attribute order. WPT's `:host` selector cases now run too ([Conformance](/conformance/)). Lexbor has a shadow root node type, but its parser never attaches one.
