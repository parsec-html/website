// A social card for every docs page, drawn at build time.
import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection } from 'astro:content';
import { renderSocialCard } from '@parsec/brand/social';

type Card = {
  title: string;
  subtitle?: string;
};

export const getStaticPaths: GetStaticPaths = async () => {
  const docs = await getCollection('docs');
  return docs.map((doc) => ({
    params: { slug: doc.id === '' ? 'index' : doc.id },
    props:
      doc.id === '' || doc.id === 'index'
        ? { title: 'Documentation', subtitle: 'How to use Parsec from Rust, Python, JavaScript and C.' }
        : { title: doc.data.title, subtitle: doc.data.description },
  }));
};

export const GET: APIRoute = async ({ props }) => {
  const card = props as Card;
  const png = await renderSocialCard({ title: card.title, subtitle: card.subtitle, host: 'docs.parsec.tools' });
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
