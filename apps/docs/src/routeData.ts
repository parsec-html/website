// Adds to every docs page's <head>: the brand favicons, the page's social
// image, and JSON-LD (a TechArticle and its breadcrumbs). Starlight renders
// the entries it finds in `head`, so nothing here overrides its own tags.
import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import favicon from '@parsec/brand/logos/favicon.svg?url';
import favicon32 from '@parsec/brand/logos/favicon-32.png?url';
import appleTouch from '@parsec/brand/logos/apple-touch-icon.png?url';

const site = 'https://docs.parsec.tools';

export const onRequest = defineRouteMiddleware((context) => {
  const route = context.locals.starlightRoute;
  const { entry, head } = route;
  const path = context.url.pathname;
  const url = new URL(path, site).href;
  const title = entry.data.title;
  const description = entry.data.description ?? '';
  const slug = entry.id === '' || entry.id === 'index' ? 'index' : entry.id;
  const image = new URL(`/og/${slug}.png`, site).href;

  // Starlight's own favicon entry points at /favicon.svg; swap in the
  // brand's files.
  for (let i = head.length - 1; i >= 0; i--) {
    const item = head[i];
    const rel = item.attrs?.rel;
    if (item.tag === 'link' && (rel === 'icon' || rel === 'shortcut icon')) head.splice(i, 1);
  }

  head.push(
    { tag: 'link', attrs: { rel: 'icon', href: favicon, type: 'image/svg+xml' } },
    { tag: 'link', attrs: { rel: 'icon', href: favicon32, type: 'image/png', sizes: '32x32' } },
    { tag: 'link', attrs: { rel: 'apple-touch-icon', href: appleTouch, sizes: '180x180' } },
    { tag: 'meta', attrs: { name: 'theme-color', content: '#15171a', media: '(prefers-color-scheme: dark)' } },
    { tag: 'meta', attrs: { name: 'theme-color', content: '#f5f7f9', media: '(prefers-color-scheme: light)' } },
    { tag: 'meta', attrs: { name: 'color-scheme', content: 'dark light' } },
    { tag: 'meta', attrs: { property: 'og:image', content: image } },
    { tag: 'meta', attrs: { property: 'og:image:width', content: '1200' } },
    { tag: 'meta', attrs: { property: 'og:image:height', content: '630' } },
    { tag: 'meta', attrs: { property: 'og:image:alt', content: title } },
    { tag: 'meta', attrs: { name: 'twitter:image', content: image } },
    { tag: 'meta', attrs: { name: 'twitter:image:alt', content: title } },
    {
      tag: 'script',
      attrs: { type: 'application/ld+json' },
      content: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'TechArticle',
        headline: title,
        description,
        url,
        image,
        inLanguage: 'en',
        author: { '@type': 'Person', name: 'James Conway' },
        publisher: { '@type': 'Organization', name: 'Parsec', url: 'https://parsec.tools/' },
        about: { '@type': 'SoftwareSourceCode', name: 'Parsec', url: 'https://parsec.tools/', codeRepository: 'https://github.com/parsec-html/parsec' },
      }),
    },
    {
      tag: 'script',
      attrs: { type: 'application/ld+json' },
      content: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://parsec.tools/' },
          { '@type': 'ListItem', position: 2, name: 'Docs', item: `${site}/` },
          ...(path === '/' ? [] : [{ '@type': 'ListItem', position: 3, name: title, item: url }]),
        ],
      }),
    },
  );
});
