// What the shared header says that is this site's own. Each site that
// uses packages/brand keeps its own copy of this file (and of nav.ts and
// Logo.astro); Header.astro, which both sites share, reads them.
import { docsUrl, repoUrl, siteUrl } from './nav';

export interface Site {
  /** The site's name, as the logo's label reads it. */
  name: string;
  /** Where the logo goes. */
  home: string;
  /** The project's repository. */
  github: string;
  /** The header's call to action, and its longer label in the phone menu. */
  install: { label: string; long: string; href: string };
  /** A link beside GitHub, if the site has one, with its phone-menu label. */
  extra?: { label: string; long: string; href: string };
  /** Hosts that are one section, whose home link stays current on every page. */
  sectionHosts?: string[];
}

export const site: Site = {
  name: 'Parsec',
  home: `${siteUrl}/`,
  github: repoUrl,
  install: { label: 'Install', long: 'Install Parsec', href: `${docsUrl}/install/` },
};
