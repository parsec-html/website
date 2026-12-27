// What the shared footer says that is this site's own. Each site that uses
// packages/brand keeps its own copy of this file; Footer.astro, which both
// sites share, reads it.
import { docsUrl, getStartedUrl, repoUrl, siteUrl } from './nav';

export interface FooterLink {
  label: string;
  href: string;
  /** Read by screen readers in place of the label. */
  aria?: string;
  rel?: string;
}

export interface FooterContent {
  name: string;
  home: string;
  /** A sentence or two under the logo. */
  blurb: string;
  /** The install command shown under it. */
  install: string;
  /** "Parsec and Netweir, by the same team.": before the link, the link, after it. */
  family?: { before: string; link: FooterLink; after: string };
  social?: FooterLink[];
  columns: { heading: string; links: FooterLink[] }[];
  /** The bottom line, after "© year ". */
  notice: string;
  /** Links on the bottom line. */
  bottom?: FooterLink[];
}

export const footer: FooterContent = {
  name: 'Parsec',
  home: `${siteUrl}/`,
  blurb: 'The parsing foundation for the web: HTML, CSS, JavaScript, XML, URLs and encodings, in Rust.',
  install: 'cargo add parsec-web',
  family: { before: 'Parsec and ', link: { label: 'Netweir', href: 'https://netweir.com/' }, after: ', by the same team.' },
  social: [{ label: 'GitHub', href: 'https://github.com/parsec-html', aria: 'Parsec on GitHub' }],
  columns: [
    {
      heading: 'Use it',
      links: [
        { label: 'Getting started', href: getStartedUrl },
        { label: 'Documentation', href: `${docsUrl}/` },
        { label: 'Rust API on docs.rs', href: 'https://docs.rs/parsec-web' },
        { label: 'Moving to Parsec', href: `${siteUrl}/migration/` },
        { label: 'Changelog', href: `${siteUrl}/changelog/` },
        { label: 'Blog', href: `${siteUrl}/blog/` },
      ],
    },
    {
      heading: 'Get it',
      links: [
        { label: 'crates.io', href: 'https://crates.io/crates/parsec-web' },
        { label: 'PyPI', href: 'https://pypi.org/project/parsec-web/' },
        { label: 'npm', href: 'https://www.npmjs.com/package/parsec-web' },
        { label: 'C library', href: `${repoUrl}/releases/latest` },
      ],
    },
    {
      heading: 'Work on it',
      links: [
        { label: 'GitHub', href: repoUrl },
        { label: 'Issues', href: `${repoUrl}/issues` },
        { label: 'Discussions', href: `${repoUrl}/discussions` },
        { label: 'Contributing', href: `${siteUrl}/contributing/` },
        { label: 'Roadmap', href: `${siteUrl}/roadmap/` },
      ],
    },
    {
      heading: 'Policies',
      links: [
        { label: 'Security', href: `${siteUrl}/security/` },
        { label: 'Code of conduct', href: `${repoUrl}/blob/main/CODE_OF_CONDUCT.md` },
        { label: 'Apache-2.0 licence', href: `${repoUrl}/blob/main/LICENSE` },
        { label: 'Sponsor', href: 'https://github.com/sponsors/jamesconwaydev' },
      ],
    },
  ],
  notice: 'James Conway. Parsec is open source under the Apache-2.0 licence.',
};
