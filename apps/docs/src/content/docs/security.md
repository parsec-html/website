---
title: Security
description: "This page is Parsec's assurance case: what an attacker can control, what Parsec promises in return, and the argument, defence by defence, for why those promises hold."
---

This page is Parsec's assurance case: what an attacker can control, what Parsec promises in return, and the argument, defence by defence, for why those promises hold. If you're deciding whether to put Parsec in front of pages you didn't write, start here.

:::note
Found a way to break one of these promises? Please report it privately, as [SECURITY.md](https://github.com/parsec-html/parsec/blob/main/SECURITY.md) explains, not in a public issue.
:::

## The threat model

Parsec's job is to read HTML that someone else wrote. Assume that someone is hostile. They've read Parsec's source and built a page to make it crash, hang, eat memory or touch memory it shouldn't, in the program that embeds it.

They can't run code inside that program, because Parsec runs no scripts ([Roadmap: not planned](https://github.com/parsec-html/parsec/blob/main/ROADMAP.md#not-planned)). And they don't control the program's own calls into Parsec: which selectors it runs or which edits it makes, unless the program passes their input straight through.

## Trust boundaries

<picture>
  <source srcset="/diagrams/security-1-light.svg" media="(prefers-color-scheme: light)">
  <img src="/diagrams/security-1-dark.svg" alt="What reaches Parsec from outside: untrusted page text through parse, parse_with and parse_fragment; selector text through SelectorList::parse; and the program's own edits. Parsec returns a document of owned data with no unsafe access from outside." loading="lazy">
</picture>

1. **The HTML string.** Anything at all: any length up to `MAX_INPUT`, any bytes the caller decoded, any nesting, any tag soup.
2. **A selector string.** Trusted when it's the program's own, untrusted when the program passes a user's query through.
3. **The editing API.** The program's own calls, with any node ids and names, including ids it kept from before an edit.

## What Parsec promises

For any input across those boundaries:

- **No memory unsafety.** No out-of-bounds read or write, no use after free, no data race.
- **No unbounded time** where you ask for a bound. `parse_with` with a budget returns `ParseError::Timeout` instead of running on.
- **No crash from depth.** The page decides how deep the tree is (up to `Options::max_depth`, if you set one), never how deep Parsec's call stack goes.
- **No panic on malformed input.** Every string parses to a tree, as the HTML Standard requires. The panics that remain are documented ones on calls the program makes (oversize input to `parse`), and `parse_with` is the form that returns an error instead.

## How each weakness is countered

| Weakness | What an attacker would try | Defence | Evidence |
|---|---|---|---|
| Use after free, dangling pointers | Keep a node, remove it, use it | Nodes are ids into an arena that never frees or reuses a slot, and a removed node's id reads as nothing; no node pointer is ever handed out | [Thread safety and memory safety](/thread-safety/#node-handles-cant-dangle) |
| Out-of-bounds access, buffer overflow | Lengths and offsets the parser doesn't expect | Safe Rust with bounds checks everywhere, and one `unsafe` block with its reasoning written beside it | [The one `unsafe` block](/thread-safety/#the-one-unsafe-block) |
| Data races | Share a document across threads | `Document` is plain owned data: `Send` and `Sync` by construction, edits need `&mut` | [Threads](/thread-safety/#threads) |
| Stack exhaustion | Nesting tens of thousands deep | Tree walks, `select`, serialization and copying keep their own stacks or follow the tree's links. Selector parsing and matching recurse with the selector's own nesting, which is capped at 32 | A test copies 20,000 levels of nesting on a 256 KB stack ([Limits](/limits/)) |
| Quadratic or worse time | Patterns that make each tag rescan the stack | Counts of open elements by tag and by name, a flag per node for "is open", and the spec's own bounds on the adoption agency | [Limits and hostile input](/limits/), plus tests that fail if four times the input takes over eight times as long |
| Unbounded memory | Inputs that grow buffers faster than the input | A cap on input size, and text that's moved once instead of copied on every append | [Limits and hostile input](/limits/) |
| Hangs | Anything slow that's been missed | The per-parse time budget turns it into an error | [Parsing](/html/parsing/) |
| Malicious dependencies | A compromised crate | Two runtime dependencies (`memchr` and `url`), pinned in `Cargo.lock`, checked by cargo-deny and Dependabot | [Cargo.toml](https://github.com/parsec-html/parsec/blob/main/crates/parsec/Cargo.toml) |

On top of the design, three checks keep looking for what the design missed:

- **Fuzzing,** nightly, of document and fragment parsing in 13 contexts, with AddressSanitizer and the tree's invariants checked after every input.
- **CodeQL,** with the extended query suite, on every pull request and weekly.
- **Hostile-input tests,** each added with the fix for an input found to be slow or crashing. They run in every build.

## How the project itself is protected

- `main` changes only through pull requests that pass CI on Linux, macOS and Windows. Force pushes and deletion are blocked, and release tags can't be moved.
- The organization requires two-factor authentication. Secret scanning with push protection is on.
- Every GitHub Action is pinned to a full commit hash. Workflows run with read-only tokens unless a job needs more, and say so.
- Releases are tags signed by a maintainer's key in [`.github/allowed_signers`](https://github.com/parsec-html/parsec/blob/main/.github/allowed_signers), and the release workflow refuses any other. The crates rebuild byte for byte, the crates and C libraries carry GitHub attestations, and PyPI and npm get theirs through trusted publishing ([#57](https://github.com/parsec-html/parsec/issues/57)). [SECURITY.md](https://github.com/parsec-html/parsec/blob/main/SECURITY.md#verifying-a-release) shows how to check each.
- The parser's recorded security review is [Security review](/security-review/) ([#58](https://github.com/parsec-html/parsec/issues/58)).
- Vulnerabilities are reported privately and answered within a week, as [SECURITY.md](https://github.com/parsec-html/parsec/blob/main/SECURITY.md) explains.

## What isn't covered yet

Honest gaps, each with its issue:

- Linear time proven for every input, rather than for the patterns tested so far. Until then, set a budget. A depth limit (`Options::max_depth`) keeps the tree shallow, but it doesn't bound the time, since the parse runs the same steps ([Limits and hostile input](/limits/#a-depth-limit)).

See also: [Thread safety and memory safety](/thread-safety/) · [Limits and hostile input](/limits/) · [SECURITY.md](https://github.com/parsec-html/parsec/blob/main/SECURITY.md)
