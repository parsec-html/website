# Shared with netweir.com

parsec.tools and netweir.com are made by the same team and share part of
one brand system. The files listed in `shared.lock.json` are copies of
Netweir's, kept in step by a sync script on Netweir's side, which also
checks that nothing here has drifted.

**Don't edit those files here.** A change made here is refused by the next
sync, which names the file, so it can't be overwritten unnoticed. Open an
issue on this repository describing the change, and it goes into
Netweir's copy and comes back with the next sync.

Everything else in `packages/brand` is Parsec's own: its marigold accent,
mark and Grove, its logos and its navigation. Those are edited here as
usual.

Shared today: the Geist fonts and their licence, `src/Fonts.astro`,
`src/fonts.css`, `src/code-theme.d.mts`, `src/base.css`,
`src/tokens.css` (type, radii, widths and motion; Parsec's colours are
in its own `src/theme.css`, which `tokens.css` imports), and the header:
`src/Header.astro`, `src/MenuScript.astro` and `src/ThemeScript.astro`,
and the footer, `src/Footer.astro`. The header reads Parsec's own name
and links from `src/site.ts` and `src/nav.ts`, the footer its content
from `src/footer.ts`, and both the logo from `src/Logo.astro`; those
stay Parsec's.
