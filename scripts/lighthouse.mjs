// Lighthouse, mobile and desktop, against the preview servers.
//
//   node scripts/lighthouse.mjs [--site http://localhost:4321] [--docs http://localhost:4322] [--out plans/lighthouse]
//
// Prints the four category scores per page and form factor and writes the
// HTML reports to the output directory. CHROME_PATH picks the Chrome to use.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = Object.fromEntries(
  process.argv
    .slice(2)
    .map((arg, i, all) => (arg.startsWith('--') ? [arg.slice(2), all[i + 1]] : null))
    .filter(Boolean),
);
const siteBase = args.site ?? 'http://localhost:4321';
const docsBase = args.docs ?? 'http://localhost:4322';
const out = args.out ?? 'plans/lighthouse';
mkdirSync(out, { recursive: true });

const pages = [
  ['home', `${siteBase}/`],
  ['technologies', `${siteBase}/technologies/`],
  ['html', `${siteBase}/html/`],
  ['css', `${siteBase}/css/`],
  ['javascript', `${siteBase}/javascript/`],
  ['xml', `${siteBase}/xml/`],
  ['url', `${siteBase}/url/`],
  ['encoding', `${siteBase}/encoding/`],
  ['benchmarks', `${siteBase}/benchmarks/`],
  ['benchmarks-methodology', `${siteBase}/benchmarks/methodology/`],
  ['parsec-vs-lexbor', `${siteBase}/parsec-vs-lexbor/`],
  ['migration', `${siteBase}/migration/`],
  ['standards', `${siteBase}/standards/`],
  ['architecture', `${siteBase}/architecture/`],
  ['security', `${siteBase}/security/`],
  ['netweir', `${siteBase}/netweir/`],
  ['roadmap', `${siteBase}/roadmap/`],
  ['changelog', `${siteBase}/changelog/`],
  ['contributing', `${siteBase}/contributing/`],
  // Lighthouse refuses a 404 response, so the page is fetched by its file name.
  ['404', `${siteBase}/404.html`],
  ['docs-home', `${docsBase}/`],
  ['docs-getting-started', `${docsBase}/getting-started/`],
  ['docs-install', `${docsBase}/install/`],
  ['docs-moving-from-selectolax', `${docsBase}/moving-from-selectolax/`],
  ['docs-moving-from-html5ever', `${docsBase}/moving-from-html5ever/`],
];
const only = args.only?.split(',');
const lighthouse = fileURLToPath(new URL('../node_modules/lighthouse/cli/index.js', import.meta.url));
const categories = ['performance', 'accessibility', 'best-practices', 'seo'];

console.log(`page                      form     perf  a11y  best  seo`);
for (const [name, url] of pages) {
  if (only && !only.includes(name)) continue;
  for (const form of ['mobile', 'desktop']) {
    const base = join(out, `${name}-${form}`);
    try {
      execFileSync(
      process.execPath,
      [
        lighthouse,
        url,
        '--quiet',
        '--chrome-flags=--headless=new --no-sandbox',
        `--form-factor=${form}`,
        form === 'desktop' ? '--preset=desktop' : '--screenEmulation.mobile',
        '--output=json',
        '--output=html',
        `--output-path=${base}`,
        '--only-categories=' + categories.join(','),
      ],
      { stdio: ['ignore', 'ignore', 'inherit'] },
      );
    } catch (error) {
      console.log(`${name.padEnd(25)} ${form.padEnd(8)} failed to run: ${error.message.split('\n')[0]}`);
      continue;
    }
    const report = JSON.parse(readFileSync(`${base}.report.json`, 'utf8'));
    const scores = categories.map((c) => Math.round(report.categories[c].score * 100));
    console.log(`${name.padEnd(25)} ${form.padEnd(8)} ${scores.map((s) => String(s).padStart(4)).join('  ')}`);
    const failing = Object.values(report.audits)
      .filter((a) => a.score !== null && a.score < 0.9 && a.scoreDisplayMode === 'binary')
      .map((a) => a.id);
    if (failing.length) console.log(`  failing: ${failing.join(', ')}`);
  }
}
