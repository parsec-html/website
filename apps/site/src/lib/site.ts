// Facts about the site and the project that several pages share.
import { siteUrl, docsUrl, repoUrl } from '@parsec/brand/nav';
import { technologies } from '../data/technologies';

export const site = new URL(siteUrl);
export const docs = new URL(docsUrl);
export const repo = repoUrl;

export const organization = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Parsec',
  url: site.href,
  logo: new URL('/logo-mark.svg', site).href,
  sameAs: ['https://github.com/parsec-html', repo, 'https://crates.io/crates/parsec-web'],
};

export const website = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'Parsec',
  url: site.href,
};

/** SoftwareSourceCode for the homepage, with the version the registries report. */
export function softwareSourceCode(version: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareSourceCode',
    name: 'Parsec',
    description: 'A modular parsing toolkit for the web in Rust: HTML, CSS, JavaScript, XML, URLs and encodings.',
    url: site.href,
    codeRepository: repo,
    programmingLanguage: 'Rust',
    license: 'https://www.apache.org/licenses/LICENSE-2.0',
    version,
    author: { '@type': 'Person', name: 'James Conway' },
  };
}

/** BreadcrumbList for an inner page. `trail` is [name, path] pairs after Home. */
export function breadcrumbs(trail: [string, string][]) {
  const items = [['Home', '/'], ...trail] as [string, string][];
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, path], index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name,
      item: new URL(path, site).href,
    })),
  };
}

/**
 * Static pages, with the titles and descriptions their heads and social
 * cards use. A new page adds an entry here; src/pages/og/[...slug].png.ts
 * draws its card from it.
 */
export const pages = {
  home: {
    path: '/',
    title: 'Parsec: the parsing foundation for the web, in Rust',
    cardTitle: 'The parsing foundation for the web',
    cardSubtitle: 'HTML, CSS, JavaScript, XML, URLs and encodings, parsed by spec in Rust.',
    description:
      'Parsec parses HTML, CSS, JavaScript, XML, URLs and encodings the way the standards say, in Rust, with bindings for Python, JavaScript and C. Each piece is its own crate, tested against the specs and against real pages.',
  },
  notFound: {
    path: '/404/',
    title: 'Page not found | Parsec',
    cardTitle: 'Page not found',
    cardSubtitle: undefined,
    description: 'That page is not here.',
  },
  technologies: {
    path: '/technologies/',
    title: 'What Parsec parses: HTML, CSS, JavaScript, XML, URLs and encodings | Parsec',
    cardTitle: 'Six parsers, one crate each',
    cardSubtitle: 'HTML, CSS, JavaScript, XML, URLs and encodings, in Rust.',
    description:
      'The six parsers in Parsec, what each one does, which crate to add, which bindings have it, and what the standards suites say about it today.',
  },
  benchmarks: {
    path: '/benchmarks/',
    title: 'Benchmarks: Parsec against Lexbor, html5ever, oxc and more | Parsec',
    cardTitle: 'Benchmarks',
    cardSubtitle: 'Measured on one machine, published with the commands to run them on yours.',
    description:
      'How fast Parsec parses real pages, hostile input, selectors, URLs, CSS and JavaScript against Lexbor, html5ever, Ada, cssparser, oxc and swc, including where it loses.',
  },
  benchmarksMethodology: {
    path: '/benchmarks/methodology/',
    title: 'How Parsec is benchmarked | Parsec',
    cardTitle: 'How the benchmarks are run',
    cardSubtitle: 'The corpus, the machine, the timing and how to run it yourself.',
    description:
      'The corpus, versions, timing and memory method behind Parsec’s benchmarks, and the commands to reproduce every table on your own machine.',
  },
  vsLexbor: {
    path: '/parsec-vs-lexbor/',
    title: 'Parsec vs Lexbor: features, correctness and speed | Parsec',
    cardTitle: 'Parsec and Lexbor',
    cardSubtitle: 'What each has, where each is ahead, and how it was measured.',
    description:
      'A fair comparison of Parsec and Lexbor 3.0.1: what each library has, where Lexbor is still ahead, and how the speed and memory figures were measured.',
  },
  migration: {
    path: '/migration/',
    title: 'Moving to Parsec from selectolax, Beautiful Soup, lxml or html5ever | Parsec',
    cardTitle: 'Moving to Parsec',
    cardSubtitle: 'From selectolax, Beautiful Soup, lxml, html5ever, scraper, kuchikiki or Lexbor.',
    description:
      'Guides for moving to Parsec from selectolax, Beautiful Soup, lxml, html5ever, scraper, kuchikiki and Lexbor: what maps to what, what changes, and where the other library is still the better pick.',
  },
  standards: {
    path: '/standards/',
    title: 'Standards and conformance: every suite Parsec runs | Parsec',
    cardTitle: 'Tested against the standards',
    cardSubtitle: 'Every conformance suite, and the counts each release must match.',
    description:
      'Every conformance suite Parsec runs, from html5lib and test262 to the web-platform-tests, with the pass, fail and skip counts each release must match or beat.',
  },
  architecture: {
    path: '/architecture/',
    title: 'Architecture: separate trees, shared plumbing | Parsec',
    cardTitle: 'Separate trees, shared plumbing',
    cardSubtitle: 'How Parsec’s crates fit together, and what CI holds them to.',
    description:
      'How Parsec is put together: a crate per language, each with its own tree, over a small shared crate, with the dependency rules CI enforces.',
  },
  security: {
    path: '/security/',
    title: 'Security: parsing input you don’t trust | Parsec',
    cardTitle: 'Built for input you don’t trust',
    cardSubtitle: 'Limits, budgets, fuzzing, and how to report a problem.',
    description:
      'What Parsec does about hostile input: time budgets, depth and size limits, entity expansion caps, fuzzing and a security review, and how to report a vulnerability.',
  },
  netweir: {
    path: '/netweir/',
    title: 'Netweir: Parsec tested against the real web | Parsec',
    cardTitle: 'Tested against the real web',
    cardSubtitle: 'Netweir crawls real pages on Parsec’s crates every week.',
    description:
      'Netweir, a crawling and extraction framework, ships on Parsec’s crates and parses real production pages with them every week, which is how Parsec meets the web the specs don’t cover.',
  },
  roadmap: {
    path: '/roadmap/',
    title: 'Roadmap | Parsec',
    cardTitle: 'Roadmap',
    cardSubtitle: 'What’s done, what’s next, and what isn’t planned.',
    description: 'Parsec’s roadmap, milestone by milestone, from its ROADMAP.md: what’s released, what’s next, and what isn’t planned.',
  },
  changelog: {
    path: '/changelog/',
    title: 'Changelog | Parsec',
    cardTitle: 'Changelog',
    cardSubtitle: 'Every change people using Parsec would notice.',
    description: 'Every release of Parsec and what changed in it, from its CHANGELOG.md.',
  },
  blog: {
    path: '/blog/',
    title: 'Blog | Parsec',
    cardTitle: 'Blog',
    cardSubtitle: 'Releases, benchmarks and what parsing the real web teaches.',
    description: 'Posts about Parsec: releases, benchmarks, the standards, and what the pages people actually send teach a parser.',
  },
  contributing: {
    path: '/contributing/',
    title: 'Contributing to Parsec | Parsec',
    cardTitle: 'Help build Parsec',
    cardSubtitle: 'Pages it gets wrong, fixes, benchmarks and docs.',
    description:
      'How to contribute to Parsec: reporting a page it gets wrong, sending a fix, running the benchmarks, the CLA, and how review works.',
  },
  ...Object.fromEntries(
    technologies.map((t) => [
      t.slug,
      { path: `/${t.slug}/`, title: t.title, cardTitle: `${t.name} in Parsec`, cardSubtitle: t.lead, description: t.description },
    ]),
  ),
} as Record<string, { path: string; title: string; cardTitle: string; cardSubtitle: string | undefined; description: string }>;

export type PageKey = keyof typeof pages;
