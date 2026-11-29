// Starlight links its print stylesheet as a separate file on every page.
// It is 3 KB, so each page carries it inline instead, saving a request;
// write-headers.mjs then hashes it for the Content-Security-Policy.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const pattern = /<link rel="stylesheet" href="(\/_astro\/print\.[^"]+\.css)" media="print">/;
const css = new Map();
let pages = 0;

function* htmlFiles(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* htmlFiles(path);
    else if (name.endsWith('.html')) yield path;
  }
}

for (const file of htmlFiles(dist)) {
  const html = readFileSync(file, 'utf8');
  const match = html.match(pattern);
  if (!match) continue;
  const href = match[1];
  if (!css.has(href)) css.set(href, readFileSync(join(dist, href), 'utf8').trim());
  writeFileSync(file, html.replace(pattern, `<style media="print">${css.get(href)}</style>`));
  pages++;
}
console.log(`print stylesheet inlined on ${pages} pages`);
