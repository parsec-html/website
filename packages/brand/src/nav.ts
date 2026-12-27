// The main navigation parsec.tools and docs.parsec.tools share, in the
// order netweir.com's follows (what it is, then the docs). Links are
// absolute so each site can point at the other. An item is a link, or a
// group of links.
export const siteUrl = 'https://parsec.tools';
export const docsUrl = 'https://docs.parsec.tools';
export const repoUrl = 'https://github.com/parsec-html/parsec';
export const getStartedUrl = `${docsUrl}/getting-started/`;

export interface NavLink {
  label: string;
  href: string;
  /** A line under the label, in the open group. */
  note?: string;
}
export interface NavItem {
  label: string;
  href?: string;
  children?: NavLink[];
}

export const navItems: NavItem[] = [
  { label: 'Technologies', href: `${siteUrl}/technologies/` },
  { label: 'Docs', href: `${docsUrl}/` },
  { label: 'Benchmarks', href: `${siteUrl}/benchmarks/` },
  { label: 'Blog', href: `${siteUrl}/blog/` },
];
