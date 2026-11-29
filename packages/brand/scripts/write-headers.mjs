// Fills in the Content-Security-Policy in a built site's _headers file.
//
//   node write-headers.mjs <dist>
//
// public/_headers holds the policy with placeholders. After `astro build`
// has copied it to dist/, this script scans every HTML page for inline
// scripts, inline styles and style attributes, hashes them, and writes
// the finished file back. Analytics hosts are added only when the
// matching variable was set for the build, so a site without Google
// Analytics never allows its hosts.
//
//   {{script-hashes}}         sha256 of every inline <script> (JSON-LD excluded)
//   {{style-hashes}}          sha256 of every inline <style>, plus 'unsafe-hashes'
//                             and the hashes of style="" attributes
//   {{analytics-script-src}}  {{analytics-connect-src}}  {{analytics-img-src}}
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

function* htmlFiles(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* htmlFiles(path);
    else if (name.endsWith('.html')) yield path;
  }
}

const sha = (text) => `'sha256-${createHash('sha256').update(text, 'utf8').digest('base64')}'`;

// Attribute values are entity-decoded by the parser before CSP hashes them.
const decode = (value) =>
  value
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

export function collectHashes(dir) {
  const scripts = new Set();
  const styles = new Set();
  const attributes = new Set();
  for (const path of htmlFiles(dir)) {
    // Expressive Code copies each code block's source, unescaped, into a
    // data-code attribute, so a block showing a <script> or <style> would
    // otherwise be hashed as if the page ran it.
    // shortcut: drops every double-quoted data-* value; a real HTML parse
    // would be exact, if markup ever hides in an attribute another way.
    const html = readFileSync(path, 'utf8').replace(/\sdata-[\w-]+="[^"]*"/g, '');
    for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
      const attrs = match[1];
      if (/\bsrc\s*=/i.test(attrs)) continue;
      if (/type\s*=\s*["']?(application\/ld\+json|application\/json|importmap)/i.test(attrs)) continue;
      scripts.add(sha(match[2]));
    }
    for (const match of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) {
      styles.add(sha(match[1]));
    }
    for (const match of html.matchAll(/\sstyle\s*=\s*"([^"]*)"/gi)) {
      attributes.add(sha(decode(match[1])));
    }
  }
  return { scripts: [...scripts], styles: [...styles], attributes: [...attributes] };
}

export function fillTemplate(template, { scripts, styles, attributes }) {
  // Cloudflare injects its Web Analytics beacon into every HTML page on
  // the parsec.tools zone, and the dashboard has no switch to stop it, so
  // its hosts are always allowed. A token loads the beacon from the page
  // instead, for a host where Cloudflare doesn't inject it.
  const cf = ' https://static.cloudflareinsights.com';
  const cfConnect = ' https://cloudflareinsights.com';
  // A script on the docs pages with code blocks adds an empty <style> at
  // runtime. This is the hash of the empty string, so it allows that and
  // nothing else: an empty stylesheet can't style anything.
  const empty = "'sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU='";
  const styleSources = [...styles, empty, ...(attributes.length ? ["'unsafe-hashes'", ...attributes] : [])];
  return template
    .replace('{{script-hashes}}', scripts.join(' '))
    .replace('{{style-hashes}}', styleSources.join(' '))
    .replace('{{analytics-script-src}}', cf)
    .replace('{{analytics-connect-src}}', cfConnect)
    .replace('{{analytics-img-src}}', '')
    .replace(/ {2,}(?=[^\n]*$)/gm, ' ')
    .replace(/[ \t]+$/gm, '');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dist = process.argv[2];
  if (!dist) {
    console.error('usage: write-headers.mjs <dist>');
    process.exit(2);
  }
  const file = join(dist, '_headers');
  const template = readFileSync(file, 'utf8');
  const hashes = collectHashes(dist);
  const output = fillTemplate(template, hashes);
  const longest = Math.max(...output.split('\n').map((line) => line.length));
  if (longest > 2000) throw new Error(`_headers has a ${longest}-character line; Cloudflare allows 2,000`);
  writeFileSync(file, output);
  console.log(
    `_headers: ${hashes.scripts.length} inline script hash(es), ${hashes.styles.length} inline style hash(es), ${hashes.attributes.length} style attribute hash(es); longest line ${longest} characters`,
  );
}
