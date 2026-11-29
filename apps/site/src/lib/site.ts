// Facts about the site and the project that several pages share.
import { siteUrl, docsUrl, repoUrl } from '@parsec/brand/nav';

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
} as const;

export type PageKey = keyof typeof pages;
