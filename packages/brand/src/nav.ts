// The main navigation both sites share. Links are absolute so each site
// can point at the other.
export const siteUrl = 'https://parsec.tools';
export const docsUrl = 'https://docs.parsec.tools';
export const repoUrl = 'https://github.com/parsec-html/parsec';
export const getStartedUrl = `${docsUrl}/getting-started/`;

export const navItems = [
  { label: 'Technologies', href: `${siteUrl}/technologies/` },
  { label: 'Benchmarks', href: `${siteUrl}/benchmarks/` },
  { label: 'Docs', href: `${docsUrl}/` },
  { label: 'Blog', href: `${siteUrl}/blog/` },
];
