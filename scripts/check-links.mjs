// Checks the links in a built site.
//
//   node scripts/check-links.mjs apps/docs/dist [--external]
//
// Every internal href must reach a built page, and every #fragment an id
// on that page. With --external, every outside URL is fetched too (GET,
// following redirects); a few hosts refuse automated requests and are
// listed in SKIP. Exits 1 on anything broken.
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';

const [dir, flag] = process.argv.slice(2);
if (!dir) throw new Error('usage: check-links.mjs <dist> [--external]');
const root = resolve(dir);

// Hosts that answer 403 or 429 to any non-browser request.
const SKIP = [/^https:\/\/(www\.)?npmjs\.com\//, /^https:\/\/crates\.io\//, /^https:\/\/web\.archive\.org\//];

function* pages(d) {
  for (const name of readdirSync(d)) {
    const p = join(d, name);
    if (statSync(p).isDirectory()) yield* pages(p);
    else if (name.endsWith('.html')) yield p;
  }
}

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const ids = new Map();
const idsOf = (file) => {
  if (!ids.has(file)) {
    const html = readFileSync(file, 'utf8');
    ids.set(file, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => decode(m[1]))));
  }
  return ids.get(file);
};

function target(path) {
  const p = join(root, decodeURIComponent(path));
  if (existsSync(p) && statSync(p).isFile()) return p;
  const index = join(p, 'index.html');
  return existsSync(index) ? index : null;
}

const broken = [];
const unchecked = [];
const external = new Map();
for (const file of pages(root)) {
  // Code samples show markup as text; only real links count.
  const html = readFileSync(file, 'utf8')
    .replace(/\sdata-[\w-]+="[^"]*"/g, '')
    .replace(/<(pre|code)\b[\s\S]*?<\/\1>/g, '');
  const page = '/' + file.slice(root.length + 1).replace(/index\.html$/, '');
  for (const m of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    const href = decode(m[1]);
    if (/^(mailto:|tel:|data:|javascript:)/.test(href)) continue;
    if (/^https?:\/\//.test(href)) {
      if (!external.has(href)) external.set(href, page);
      continue;
    }
    const [path, frag] = href.split('#');
    const abs = path === '' ? file : target(path.startsWith('/') ? path : join(dirname(page), path));
    if (!abs) { broken.push(`${page}: ${href} (no page)`); continue; }
    if (frag && abs.endsWith('.html') && !idsOf(abs).has(decodeURIComponent(frag))) {
      broken.push(`${page}: ${href} (no #${frag})`);
    }
  }
}

if (flag === '--external') {
  const urls = [...external.keys()].filter((u) => !SKIP.some((r) => r.test(u)));
  const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
  const check = async (url, tries) => {
    for (let n = 0; ; n++) {
      try {
        const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'parsec.tools link check' } });
        if (res.status === 429 && n < tries) { await sleep(2000 * 2 ** n); continue; }
        if (res.status === 429) unchecked.push(url);
        else if (res.status >= 400) broken.push(`${external.get(url)}: ${url} (${res.status})`);
      } catch (e) {
        broken.push(`${external.get(url)}: ${url} (${e.cause?.code ?? e.name})`);
      }
      return;
    }
  };
  // GitHub answers 429 to bursts, so its links go one at a time.
  const github = urls.filter((u) => u.startsWith('https://github.com/'));
  const others = urls.filter((u) => !u.startsWith('https://github.com/'));
  let i = 0;
  const worker = async () => {
    while (i < others.length) await check(others[i++], 2);
  };
  await Promise.all([
    ...Array.from({ length: 8 }, worker),
    (async () => {
      for (const url of github) {
        await check(url, 4);
        await sleep(250);
      }
    })(),
  ]);
  if (unchecked.length) console.warn(`${unchecked.length} link(s) still rate-limited, not checked:\n${unchecked.join('\n')}`);
}

const checked = flag === '--external' ? `, ${external.size} external` : '';
if (broken.length) {
  console.error(broken.sort().join('\n'));
  console.error(`${broken.length} broken link(s)`);
  process.exit(1);
}
console.log(`links: all fine in ${root}${checked}`);
