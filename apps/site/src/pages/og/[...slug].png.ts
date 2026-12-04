// Social cards, one per page in lib/site.ts and one per blog post, drawn at build time.
import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection } from 'astro:content';
import { renderSocialCard } from '@parsec/brand/social';
import { pages } from '../../lib/site';

export const getStaticPaths: GetStaticPaths = async () => [
  ...Object.entries(pages).map(([key, page]) => ({
    params: { slug: key === 'notFound' ? '404' : key },
    props: { title: page.cardTitle, subtitle: page.cardSubtitle },
  })),
  ...(await getCollection('blog')).map((post) => ({
    params: { slug: `blog/${post.id}` },
    props: { title: post.data.title, subtitle: post.data.description },
  })),
];

export const GET: APIRoute = async ({ props }) => {
  const png = await renderSocialCard({ title: props.title, subtitle: props.subtitle, host: 'parsec.tools' });
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
