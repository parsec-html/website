// Social cards, one per page in lib/site.ts, drawn at build time.
import type { APIRoute, GetStaticPaths } from 'astro';
import { renderSocialCard } from '@parsec/brand/social';
import { pages } from '../../lib/site';

export const getStaticPaths: GetStaticPaths = () =>
  Object.entries(pages).map(([key, page]) => ({
    params: { slug: key === 'notFound' ? '404' : key },
    props: { title: page.cardTitle, subtitle: page.cardSubtitle },
  }));

export const GET: APIRoute = async ({ props }) => {
  const png = await renderSocialCard({ title: props.title, subtitle: props.subtitle, host: 'parsec.tools' });
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
