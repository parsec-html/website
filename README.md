# parsec.tools

The website at [parsec.tools](https://parsec.tools) and the documentation
at [docs.parsec.tools](https://docs.parsec.tools), for
[Parsec](https://github.com/parsec-html/parsec), the parsing foundation for
the web. Both are Astro sites, deployed to Cloudflare Pages from this one
repository.

```
packages/brand   design tokens, fonts, the logo and social cards, and the
                 header, footer, SEO head and analytics both sites share
apps/site        parsec.tools (Astro)
apps/docs        docs.parsec.tools (Astro + Starlight)
scripts/         screenshots, Lighthouse and the header check, for review
```

## Running it locally

You need Node 22.12 or later and pnpm 11 (`corepack enable` gives you the
version pinned in `package.json`).

```
pnpm install
pnpm dev:site      # http://localhost:4321
pnpm dev:docs      # http://localhost:4322
```

`pnpm build` builds both apps and `pnpm check` runs `astro check` on both.
`pnpm preview:site` and `pnpm preview:docs` serve the built output, which
is what the review scripts below expect.

## Where the numbers come from

Nothing on the site that can be measured is typed in by hand, with one
exception, and that one says where it's from.

| What | From | When |
| --- | --- | --- |
| Package versions | the crates.io, PyPI and npm APIs | every build (`apps/site/src/lib/data.ts`) |
| Conformance counts | `conformance/baseline.json` on Parsec's `main`, the counts CI requires | every build (`apps/site/src/lib/data.ts`) |
| The homepage's parse tree and errors | the published `parsec-web` package, parsing the example | every build (`apps/site/scripts/hero.mjs`) |
| Benchmark figures | Parsec's [Benchmarks](https://github.com/parsec-html/parsec/wiki/Benchmarks) page, with date and machine | copied by hand into `apps/site/src/data/benchmarks.ts` |

A fetch that fails fails the build, so a deploy never shows a number
nobody checked. `hero.mjs` also fails the build if the parser stops
building the tree the page's words describe.

## Adding pages

- **Site:** a page is a file in `apps/site/src/pages/`. Give it an entry in
  `pages` in `apps/site/src/lib/site.ts`; that entry's title and
  description go in its head, and `src/pages/og/[...slug].png.ts` draws its
  social card from it. Data a page needs goes in `src/lib/data.ts` (fetched
  at build) or `src/data/`. When the Technologies and Benchmarks pages
  exist, point their entries in `packages/brand/src/nav.ts` at them.
- **Docs:** a page is a Markdown or MDX file in
  `apps/docs/src/content/docs/`, with a `title` and `description` in its
  frontmatter. Add its slug to `sidebar` in `apps/docs/astro.config.mjs`.
  Every page gets a social card and JSON-LD from `src/routeData.ts`.

## Checks

```
pnpm check            # astro check, both apps
pnpm check:headers    # headers and CSP on every built page, both apps
pnpm screenshots      # every page at four widths, into plans/screenshots
pnpm lighthouse       # Lighthouse, mobile and desktop, into plans/lighthouse
```

`check:headers` needs a build first. It parses each app's `dist/_headers`,
hashes every inline script and style on every page and confirms each is
in the policy, then serves the build with `wrangler pages dev` and loads
every page in Chromium, failing on any missing header, CSP violation or
console error.

## Environment variables

| Variable | Where | Does |
| --- | --- | --- |
| `PUBLIC_CF_ANALYTICS_TOKEN` | build, both apps | Cloudflare Web Analytics token, for a host where Cloudflare doesn't inject the beacon itself. Empty leaves the beacon out; the policy allows its hosts either way. |
| `NODE_VERSION` | build, both apps | `22.23.3`, set in each app's `wrangler.toml` and `.node-version`. |

## Cloudflare Pages

Two Pages projects: **parsec-site** for parsec.tools and **parsec-docs**
for docs.parsec.tools. Each project's name matches `name` in its app's
`wrangler.toml`, which also sets its variables.

| Setting | parsec.tools | docs.parsec.tools |
| --- | --- | --- |
| Project name | `parsec-site` | `parsec-docs` |
| Root directory | `apps/site` | `apps/docs` |
| Build command | `npm run build` | `npm run build` |
| Output directory | `dist` | `dist` |
| Custom domain | `parsec.tools` (and `www.parsec.tools` redirecting to it) | `docs.parsec.tools` |
