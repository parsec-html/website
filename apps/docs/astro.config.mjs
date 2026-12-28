import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import { codeTheme } from '@parsec/brand/code-theme';
import { satteri } from '@astrojs/markdown-satteri';
import stackWideTables from './src/stack-wide-tables.mjs';

export default defineConfig({
  site: 'https://docs.parsec.tools',
  trailingSlash: 'always',
  // Starlight turns on link prefetching, a script on every page; the docs
  // are small enough that the next page arrives quickly without it.
  prefetch: false,
  markdown: {
    processor: satteri({ hastPlugins: [stackWideTables()] }),
  },
  integrations: [
    starlight({
      title: 'Parsec',
      description: 'Documentation for Parsec, the parsing foundation for the web: HTML, CSS, JavaScript, XML, URLs and encodings in Rust, Python, JavaScript and C.',
      favicon: '/favicon.svg',
      lastUpdated: false,
      credits: false,
      pagination: true,
      editLink: { baseUrl: 'https://github.com/parsec-html/website/edit/main/apps/docs/' },
      // Pages are Markdown in src/content/docs; a new page adds its slug here.
      sidebar: [
        { label: 'Get started', items: [{ label: 'Overview', link: '/' }, 'getting-started', 'install', 'faq', 'troubleshooting'] },
        {
          label: 'Tutorials',
          items: ['tutorials/parse-and-query', 'tutorials/edit-and-serialize', 'tutorials/stream-a-large-document', 'tutorials/page-state'],
        },
        {
          label: 'Guides',
          items: [
            'recipes',
            { label: 'By language', items: ['rust', 'python', 'wasm', 'node', 'c'] },
            {
              label: 'HTML',
              items: [
                'html/parsing',
                'encoding',
                'html/document-tree',
                'html/editing',
                'html/serialization',
                'html/selectors',
                'html/shadow-dom',
                'xpath',
                'html/tokenizer',
              ],
            },
            { label: 'CSS', items: [{ slug: 'css', label: 'CSS syntax' }, 'css/values', 'css/cascade'] },
            { label: 'JavaScript, XML and URLs', items: ['javascript', 'xml', 'url'] },
            {
              label: 'Moving to Parsec',
              items: ['moving-from-selectolax', 'moving-from-beautiful-soup', 'moving-from-lxml', 'moving-from-html5ever', 'moving-from-lexbor'],
            },
          ],
        },
        {
          label: 'Reference',
          items: ['reference/python', 'reference/node', 'reference/c', 'reference/diagnostics', 'limits', 'glossary', { label: 'Rust API on docs.rs', link: 'https://docs.rs/parsec-web', attrs: { rel: 'noopener' } }],
        },
        {
          label: 'Explanation',
          items: [
            'architecture',
            'comparison-with-lexbor',
            'security',
            'thread-safety',
            'security-review',
            'conformance',
            'testing',
            'benchmarks',
            'real-world-benchmarks',
          ],
        },
        { label: 'Project', items: ['roadmap', 'changelog', 'releasing', 'contributing'] },
      ],
      customCss: ['@parsec/brand/tokens.css', '@parsec/brand/fonts.css', '@parsec/brand/base.css', './src/styles/docs.css'],
      components: {
        Header: './src/components/Header.astro',
        Search: './src/components/Search.astro',
        Footer: './src/components/Footer.astro',
        ThemeProvider: './src/components/ThemeProvider.astro',
        ThemeSelect: './src/components/ThemeSelect.astro',
        Head: './src/components/Head.astro',
        PageFrame: './src/components/PageFrame.astro',
        TableOfContents: './src/components/TableOfContents.astro',
        MobileTableOfContents: './src/components/MobileTableOfContents.astro',
        MobileMenuFooter: './src/components/MobileMenuFooter.astro',
      },
      routeMiddleware: './src/routeData.ts',
      expressiveCode: {
        themes: [codeTheme],
        // The code block styles go in their own file. Inlined, they reached
        // the .mdx pages as <style set:html="..."> under Astro 7's MDX
        // compiler, so code on those pages had no styles at all.
        emitExternalStylesheet: true,
        // Long lines wrap so no code block scrolls sideways, keeping their
        // indent plus two characters. Wrapping writes style attributes, and
        // each distinct one would need its own hash in the CSP header, so the
        // plugin below turns a line's indent into a class and drops the
        // block's longest-line length, which only sets a minimum width. The
        // indent stops at 16 characters so a phone still has room for text.
        defaultProps: { wrap: true, hangingIndent: 2 },
        plugins: [
          {
            name: 'wrap-without-style-attributes',
            baseStyles: Array.from({ length: 17 }, (_, n) => `.ec-line.ec-indent-${n} .code{--ecIndent:${n}ch}`).join(''),
            hooks: {
              postprocessRenderedBlock: ({ renderData }) => {
                const visit = (node) => {
                  const style = node.properties?.style;
                  if (typeof style === 'string') {
                    const rules = style.split(';').filter((rule) => {
                      const indent = rule.match(/^\s*--ecIndent:\s*(\d+)ch\s*$/);
                      if (indent) {
                        const className = node.properties.className ?? [];
                        node.properties.className = [...className, `ec-indent-${Math.min(Number(indent[1]), 16)}`];
                      }
                      return !indent && !/^\s*--ecMaxLine:/.test(rule);
                    });
                    if (rules.join('').trim()) node.properties.style = rules.join(';');
                    else delete node.properties.style;
                  }
                  node.children?.forEach(visit);
                };
                visit(renderData.blockAst);
              },
            },
          },
        ],
        useStarlightDarkModeSwitch: false,
        useStarlightUiThemeColors: false,
        styleOverrides: {
          borderRadius: '16px',
          borderColor: 'rgba(235, 232, 225, 0.1)',
          codeBackground: '#1d2024',
          codeFontFamily: "'Geist Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
          codeFontSize: '0.86rem',
          codeLineHeight: '1.65',
          codePaddingBlock: '18px',
          codePaddingInline: '20px',
          uiFontFamily: "'Geist', ui-sans-serif, system-ui, sans-serif",
          frames: {
            shadowColor: 'transparent',
            editorBackground: '#1d2024',
            editorTabBarBackground: '#1d2024',
            editorActiveTabBackground: '#1d2024',
            editorActiveTabForeground: '#a19d93',
            editorTabBarBorderBottomColor: 'rgba(235, 232, 225, 0.1)',
            terminalBackground: '#1d2024',
            terminalTitlebarBackground: '#1d2024',
            terminalTitlebarForeground: '#a19d93',
            terminalTitlebarBorderBottomColor: 'rgba(235, 232, 225, 0.1)',
            inlineButtonBackground: '#252930',
            inlineButtonBorder: 'rgba(235, 232, 225, 0.2)',
            inlineButtonForeground: '#ebe8e1',
          },
        },
      },
    }),
  ],
  vite: {
    ssr: { external: ['@resvg/resvg-js'] },
    build: {
      rolldownOptions: {
        output: {
          // One script per page instead of one per component, so a page
          // makes a single request for its behaviour. Pagefind stays its
          // own chunk, loaded when search opens.
          advancedChunks: {
            groups: [{ name: 'docs', test: (id) => !/pagefind/.test(id), minSize: 0 }],
          },
        },
      },
    },
    // Keep the favicons as files rather than data URIs; small stylesheets
    // may still be inlined.
    build: { assetsInlineLimit: (path) => (/\.(svg|png)$/.test(path) ? false : undefined) },
  },
});
