// Checks that both built sites send the security headers they should,
// and that the Content-Security-Policy breaks nothing.
//
//   node scripts/check-headers.mjs
//
// Needs `pnpm build` to have run. For each app it:
//   1. parses dist/_headers and checks the headers under /* and the CSP's
//      shape (no 'unsafe-inline' or 'unsafe-eval' in script-src, no
//      unfilled placeholders);
//   2. hashes every inline script, style and style attribute in every
//      built page and checks each hash is in the policy;
//   3. serves dist with `wrangler pages dev`, which applies _headers the
//      way Pages does, loads every page in Playwright's Chromium with
//      analytics consent granted and then declined, and fails on any CSP
//      violation, console error or missing response header.
// Exits non-zero on the first failure, so it can gate a deploy.
import { spawn } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { collectHashes } from '../packages/brand/scripts/write-headers.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const apps = [
  { name: 'site', dir: join(root, 'apps/site'), port: 8791 },
  { name: 'docs', dir: join(root, 'apps/docs'), port: 8792 },
];
const required = [
  'content-security-policy',
  'strict-transport-security',
  'x-content-type-options',
  'referrer-policy',
  'permissions-policy',
  'cross-origin-opener-policy',
  'cross-origin-resource-policy',
  'x-frame-options',
  'cache-control',
];

let failures = 0;
const fail = (message) => {
  failures++;
  console.error(`FAIL ${message}`);
};
const ok = (message) => console.log(`ok   ${message}`);

function parseHeaders(text) {
  const rules = [];
  let current;
  for (const raw of text.split('\n')) {
    const line = raw.replace(/\s+$/, '');
    if (!line || line.startsWith('#')) continue;
    if (!/^\s/.test(line)) {
      current = { path: line.trim(), headers: {} };
      rules.push(current);
    } else if (current) {
      const trimmed = line.trim();
      if (trimmed.startsWith('!')) continue;
      const i = trimmed.indexOf(':');
      current.headers[trimmed.slice(0, i).trim().toLowerCase()] = trimmed.slice(i + 1).trim();
    }
  }
  return rules;
}

function directive(csp, name) {
  const part = csp.split(';').map((s) => s.trim()).find((s) => s.startsWith(`${name} `) || s === name);
  return part ? part.slice(name.length).trim().split(/\s+/).filter(Boolean) : [];
}

function* htmlFiles(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* htmlFiles(path);
    else if (name.endsWith('.html')) yield path;
  }
}

function pagePaths(dist) {
  return [...htmlFiles(dist)].map((file) => {
    const rel = relative(dist, file).replace(/\\/g, '/');
    if (rel === '404.html') return '/this-page-does-not-exist/';
    return '/' + rel.replace(/index\.html$/, '');
  });
}

async function serve(app) {
  const child = spawn('pnpm', ['exec', 'wrangler', 'pages', 'dev', 'dist', '--port', String(app.port), '--ip', '127.0.0.1', '--log-level', 'error'], {
    cwd: app.dir,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' },
  });
  const base = `http://127.0.0.1:${app.port}`;
  for (let i = 0; i < 120; i++) {
    await new Promise((r) => setTimeout(r, 500));
    try {
      const response = await fetch(base + '/', { redirect: 'manual' });
      if (response.status < 500) return { child, base };
    } catch {}
  }
  child.kill();
  throw new Error(`wrangler pages dev did not start for ${app.name}`);
}

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});

for (const app of apps) {
  const dist = join(app.dir, 'dist');
  console.log(`\n${app.name}`);

  // 1. The file itself.
  const text = readFileSync(join(dist, '_headers'), 'utf8');
  if (/^[^#\n]*\{\{/m.test(text)) fail(`${app.name}: _headers still has placeholders; run write-headers.mjs`);
  const rules = parseHeaders(text);
  const global = rules.find((rule) => rule.path === '/*');
  if (!global) fail(`${app.name}: no /* rule in _headers`);
  for (const name of required) if (!global?.headers[name]) fail(`${app.name}: /* lacks ${name}`);
  const csp = global?.headers['content-security-policy'] ?? '';
  const scriptSrc = directive(csp, 'script-src');
  for (const bad of ["'unsafe-inline'", "'unsafe-eval'"]) if (scriptSrc.includes(bad)) fail(`${app.name}: script-src has ${bad}`);
  if (!directive(csp, 'frame-ancestors').includes("'none'")) fail(`${app.name}: frame-ancestors is not 'none'`);
  if (!directive(csp, 'object-src').includes("'none'")) fail(`${app.name}: object-src is not 'none'`);
  // Two years and every subdomain, but not preload: joining the browsers'
  // preload list is effectively permanent, so it waits for a decision.
  const hsts = global?.headers['strict-transport-security'] ?? '';
  if (!/max-age=63072000/.test(hsts) || !hsts.includes('includeSubDomains')) fail(`${app.name}: HSTS is weaker than two years with subdomains`);
  if (hsts.includes('preload')) fail(`${app.name}: HSTS asks for preload`);
  if (failures === 0) ok(`${app.name}: _headers has every required header and a strict CSP`);

  // 2. Every inline script and style on every page is in the policy.
  const hashes = collectHashes(dist);
  const styleSrc = directive(csp, 'style-src');
  for (const hash of hashes.scripts) if (!scriptSrc.includes(hash)) fail(`${app.name}: inline script ${hash} is not in script-src`);
  for (const hash of [...hashes.styles, ...hashes.attributes]) if (!styleSrc.includes(hash)) fail(`${app.name}: inline style ${hash} is not in style-src`);
  if (hashes.attributes.length && !styleSrc.includes("'unsafe-hashes'")) fail(`${app.name}: style attributes need 'unsafe-hashes'`);
  ok(`${app.name}: ${hashes.scripts.length} inline scripts, ${hashes.styles.length} inline styles and ${hashes.attributes.length} style attributes are all hashed in the policy`);

  // 3. The pages, served the way Pages serves them.
  const paths = pagePaths(dist);
  const { child, base } = await serve(app);
  try {
    for (const consent of ['granted', 'denied']) {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      await context.addInitScript((choice) => {
        try {
          localStorage.setItem('pc-consent', choice);
        } catch {}
        window.__violations = [];
        document.addEventListener('securitypolicyviolation', (event) => {
          window.__violations.push(`${event.violatedDirective} blocked ${event.blockedURI || 'inline'} at ${event.sourceFile || event.documentURI}:${event.lineNumber}`);
        });
      }, consent);
      let pages = 0;
      let problems = 0;
      const notes = new Set();
      for (const path of paths) {
        const page = await context.newPage();
        const errors = [];
        let thirdParty = false;
        page.on('console', (message) => {
          if (message.type() !== 'error') return;
          const text = message.text();
          // Served from 127.0.0.1, the analytics beacons are refused by their
          // hosts (CORS, unknown token); that is the test origin, not the
          // policy, so those are noted and not counted.
          if (/cloudflareinsights\.com|google-analytics\.com|googletagmanager\.com|analytics\.google\.com/.test(text) || thirdParty) {
            thirdParty = false;
            notes.add(text.replace(/^Access to .*?'(https?:\/\/[^/]+).*$/, 'blocked by $1 from the test origin'));
            return;
          }
          // The 404 page is itself a 404 response.
          if (path === '/this-page-does-not-exist/' && /404/.test(text)) return;
          errors.push(text);
        });
        page.on('requestfailed', (request) => {
          if (/cloudflareinsights\.com|google-analytics\.com|googletagmanager\.com/.test(request.url())) thirdParty = true;
        });
        page.on('pageerror', (error) => errors.push(error.message));
        // 'load' rather than 'networkidle': the Turnstile widget keeps a
        // connection open, and the beacon retries.
        const response = await page.goto(base + path, { waitUntil: 'load', timeout: 60_000 });
        await page.waitForTimeout(1500);
        const headers = response.headers();
        for (const name of required) {
          if (!headers[name]) {
            fail(`${app.name} ${path}: response lacks ${name}`);
            problems++;
          }
        }
        // Exercise the menus and search so late-added styles are covered.
        await page.evaluate(() => {
          document.querySelector('.pc-menu-button')?.click();
          document.querySelector('[data-consent-open]')?.click();
        });
        await page.waitForTimeout(400);
        const violations = await page.evaluate(() => window.__violations);
        for (const violation of violations) {
          fail(`${app.name} ${path} (consent ${consent}): CSP ${violation}`);
          problems++;
        }
        for (const error of errors) {
          fail(`${app.name} ${path} (consent ${consent}): console: ${error}`);
          problems++;
        }
        await page.close();
        pages++;
      }
      await context.close();
      if (!problems) ok(`${app.name}: ${pages} pages load with consent ${consent}, with every header and no CSP violation or console error`);
      for (const note of notes) console.log(`note ${app.name} (consent ${consent}): ${note}`);
    }
  } finally {
    child.kill();
  }
}

await browser.close();
if (failures) {
  console.error(`\n${failures} failure(s)`);
  process.exit(1);
}
console.log('\nAll header checks passed.');
