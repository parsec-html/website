// Parsec's own ROADMAP.md and CHANGELOG.md, fetched from its main branch at
// build time and rendered here, so the site never keeps a copy that drifts.
import { defineCollection } from 'astro:content';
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
        // Wide tables scroll sideways on a phone, and can be scrolled from the keyboard.
        rendered.html = rendered.html
          .replaceAll('<table>', '<div class="table-scroll" role="region" aria-label="Table" tabindex="0"><table>')
          .replaceAll('</table>', '</table></div>');
        store.set({ id, data: { path }, body, rendered });
      }
    },
  },
});

export const collections = { repo };
