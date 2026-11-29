// Parses the homepage's example with the published parsec-web package and
// writes what it built to src/data/hero.json: the tree, the parse errors
// and the version that produced them. The homepage shows that output, so
// it is the parser's own answer, never one typed by hand.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { parse } from 'parsec-web';

const require = createRequire(import.meta.url);
const { version } = JSON.parse(readFileSync(require.resolve('parsec-web/package.json'), 'utf8'));

export const input = '<title>Shop</title>\n<p class=lead>Hello <b>world</p>\n<p>again';

/** One line per node, indented by depth, as the html5lib tree tests write it. */
function lines(node, depth, out) {
  const pad = '  '.repeat(depth);
  if (node.nodeType === 1) {
    const attrs = node.getAttributeNames().map((name) => ` ${name}="${node.getAttribute(name)}"`).join('');
    out.push(`${pad}<${node.localName}${attrs}>`);
  } else if (node.nodeType === 3) {
    out.push(`${pad}${JSON.stringify(node.textContent)}`);
  }
  for (const child of node.childNodes) lines(child, depth + 1, out);
  return out;
}

const doc = parse(input, { errors: true });
const tree = lines(doc.documentElement, 0, []);
const errors = doc.errors.map((e) => ({ line: e.line, column: e.column, code: e.code }));

// Checks that the example still shows what the page's words say it does.
if (!tree.includes('    <b>') || !tree.some((l) => l.trim() === '"again"') || errors.length === 0) {
  throw new Error(`hero.mjs: the example no longer builds the expected tree:\n${tree.join('\n')}`);
}

const out = new URL('../src/data/', import.meta.url);
mkdirSync(out, { recursive: true });
writeFileSync(new URL('hero.json', out), JSON.stringify({ version, input, tree, errors }, null, 2) + '\n');
console.log(`hero.json: ${tree.length} nodes, ${errors.length} errors, parsec-web ${version}`);
