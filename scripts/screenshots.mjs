// Full-page screenshots of both sites at several widths, for review.
//
//   node scripts/screenshots.mjs [--site http://localhost:4321] [--docs http://localhost:4322] [--out plans/screenshots]
//
// Playwright's own Chromium is used; `pnpm exec playwright install chromium`
// fetches it. CHROME_PATH overrides the executable.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';

const args = Object.fromEntries(
  process.argv
    .slice(2)
    .map((arg, i, all) => (arg.startsWith('--') ? [arg.slice(2), all[i + 1]] : null))
    .filter(Boolean),
);
const siteBase = args.site ?? 'http://localhost:4321';
const docsBase = args.docs ?? 'http://localhost:4322';
const out = args.out ?? 'plans/screenshots';
const widths = [375, 768, 1280, 1920];
const only = args.only?.split(',');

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
  ['404', `${siteBase}/missing/`],
  ['docs-home', `${docsBase}/`],
  ['docs-getting-started', `${docsBase}/getting-started/`],
  ['docs-install', `${docsBase}/install/`],
].filter(([name]) => !only || only.includes(name));

mkdirSync(out, { recursive: true });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
for (const width of widths) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'no-preference' });
  for (const [name, url] of pages) {
    const page = await context.newPage();
    try {
      await page.goto(url, { waitUntil: 'networkidle', timeout: 60_000 });
      // Reveal everything before the capture so the page is complete.
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 400) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 120));
        }
        window.scrollTo(0, 0);
        // Full-page captures include everything, so show every reveal and
        // keep the sticky header at the top of the page.
        document.querySelectorAll('.pc-reveal').forEach((el) => el.classList.add('is-visible'));
        const style = document.createElement('style');
        style.textContent = 'body > .pc-header { position: absolute !important; left: 0; right: 0; }';
        document.head.appendChild(style);
      });
      await page.waitForTimeout(1100);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (overflow > 0) console.warn(`${name} @ ${width}: horizontal overflow of ${overflow}px`);
      await page.screenshot({ path: join(out, `${name}-${width}.png`), fullPage: true });
      console.log(`${name} @ ${width}`);
    } catch (error) {
      console.error(`${name} @ ${width}: ${error.message}`);
    } finally {
      await page.close();
    }
  }
  await context.close();
}
await browser.close();
