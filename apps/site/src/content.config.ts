// Parsec's own ROADMAP.md and CHANGELOG.md, fetched from its main branch at
// build time and rendered here, so the site never keeps a copy that drifts.
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { getRepoMarkdown } from './lib/data';

const repo = defineCollection({
  loader: {
    name: 'parsec-repo-markdown',
    load: async ({ store, renderMarkdown }) => {
      store.clear();
      for (const [id, path] of [
        ['roadmap', 'ROADMAP.md'],
        ['changelog', 'CHANGELOG.md'],
      ]) {
        const body = await getRepoMarkdown(path);
        const rendered = await renderMarkdown(body);
        // Raw HTML in these files goes onto the page as markup. A tag meant as
        // text, like <template shadowrootmode>, must be in backticks, or it
        // becomes a live element: fail the build rather than ship that.
        const live = rendered.html.match(/<(template|script|iframe|object|embed)\b[^>]*>/i);
        if (live) throw new Error(`${path} renders a live ${live[0]}; put it in backticks`);
        // Wide tables scroll sideways on a phone, and can be scrolled from the keyboard.
        rendered.html = rendered.html
          .replaceAll('<table>', '<div class="table-scroll" role="region" aria-label="Table" tabindex="0"><table>')
          .replaceAll('</table>', '</table></div>');
        store.set({ id, data: { path }, body, rendered });
      }
    },
  },
});

const blog = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    author: z.string().default('James Conway'),
  }),
});

export const collections = { repo, blog };
