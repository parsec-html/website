// The main navigation both sites share. Links are absolute so each site
// can point at the other.
export const siteUrl = 'https://parsec.tools';
export const docsUrl = 'https://docs.parsec.tools';
export const repoUrl = 'https://github.com/parsec-html/parsec';
export const getStartedUrl = `${docsUrl}/getting-started/`;

// shortcut: Technologies and Benchmarks point at homepage sections until
// their own pages exist; switch to /technologies/ and /benchmarks/ then.
export const navItems = [
  { label: 'Technologies', href: `${siteUrl}/#technologies` },
  { label: 'Benchmarks', href: `${siteUrl}/#evidence` },
  { label: 'Docs', href: `${docsUrl}/` },
];
