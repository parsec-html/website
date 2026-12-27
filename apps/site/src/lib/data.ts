// Numbers the pages show, fetched once per build from where they live:
// package versions from the registries, conformance counts from the
// baseline every Parsec release must match. A fetch that fails fails the
// build, so a deploy never shows a number nobody checked.
const userAgent = 'parsec.tools build (https://github.com/parsec-html/website)';

/**
 * Headers for a build-time fetch. GitHub's API allows 60 unauthenticated
 * calls an hour per IP, which a shared CI runner can use up, so a
 * GITHUB_TOKEN in the environment goes with calls to api.github.com, and
 * to nowhere else.
 */
export function buildHeaders(url: string, accept?: string): Record<string, string> {
  const headers: Record<string, string> = { 'User-Agent': userAgent };
  if (accept) headers.Accept = accept;
  const token = process.env.GITHUB_TOKEN;
  if (token && new URL(url).host === 'api.github.com') headers.Authorization = `Bearer ${token}`;
  return headers;
}

/**
 * `fetch`, tried again when the server answers 5xx or 429, or the request
 * fails outright: raw.githubusercontent.com does answer 503 now and then
 * ("Backend.max_conn reached" lasted longer than a few seconds once), and
 * one blip shouldn't fail a build. It waits 2, 5, 10 and then 20 s, or
 * what a Retry-After header asks, up to 30 s. Anything else, a 404
 * included, is the answer.
 */
export async function get(url: string, headers: HeadersInit): Promise<Response> {
  const waits = [2000, 5000, 10000, 20000];
  for (let attempt = 0; ; attempt++) {
    let wait = waits[attempt];
    try {
      const response = await fetch(url, { headers });
      if ((response.status < 500 && response.status !== 429) || attempt === waits.length) return response;
      const asked = Number(response.headers.get('retry-after'));
      if (asked > 0) wait = Math.min(asked * 1000, 30000);
    } catch (error) {
      if (attempt === waits.length) throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, wait));
  }
}

async function json<T>(url: string): Promise<T> {
  const response = await get(url, buildHeaders(url, 'application/json'));
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return (await response.json()) as T;
}

export interface Versions {
  crates: string;
  pypi: string;
  npm: string;
}

let versions: Promise<Versions> | undefined;

/** The latest published version of Parsec on each registry. */
export function getVersions(): Promise<Versions> {
  versions ??= Promise.all([
    json<{ crate: { max_stable_version: string } }>('https://crates.io/api/v1/crates/parsec-web'),
    json<{ info: { version: string } }>('https://pypi.org/pypi/parsec-web/json'),
    json<{ version: string }>('https://registry.npmjs.org/parsec-web/latest'),
  ]).then(([c, p, n]) => ({ crates: c.crate.max_stable_version, pypi: p.info.version, npm: n.version }));
  return versions;
}

export interface Suite {
  passed: number;
  failed: number;
  skipped: number;
}

export const baselineUrl = 'https://github.com/parsec-html/parsec/blob/main/conformance/baseline.json';
let baseline: Promise<Record<string, Suite>> | undefined;

/** Every conformance suite's counts in the baseline on Parsec's main branch, which a release must match or beat. */
export function getConformance(): Promise<Record<string, Suite>> {
  baseline ??= json<Record<string, Suite>>('https://raw.githubusercontent.com/parsec-html/parsec/main/conformance/baseline.json');
  return baseline;
}

/** One suite, or a build error naming it when the baseline no longer has it. */
export async function suite(name: string): Promise<Suite> {
  const all = await getConformance();
  const found = all[name];
  if (!found) throw new Error(`conformance suite "${name}" is not in ${baselineUrl}`);
  return found;
}

const raw = (ref: string, path: string) => `https://raw.githubusercontent.com/parsec-html/parsec/${ref}/${path}`;

async function text(url: string): Promise<string> {
  const response = await get(url, buildHeaders(url));
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return response.text();
}

/**
 * The first example in a crate's own documentation, at the tag of the
 * version on crates.io. `cargo test --workspace` runs it as a doctest on
 * every change, so it's code that compiles and passes against that
 * release. `dir` is the crate's folder under crates/.
 */
export async function getExample(dir: string): Promise<string> {
  const { crates } = await getVersions();
  const source = await text(raw(`v${crates}`, `crates/${dir}/src/lib.rs`));
  const docs = source
    .split('\n')
    .filter((line) => line.startsWith('//!'))
    .map((line) => line.replace(/^\/\/! ?/, ''));
  const open = docs.findIndex((line) => /^```(rust)?$/.test(line));
  const close = docs.indexOf('```', open + 1);
  if (open < 0 || close < 0) throw new Error(`crates/${dir}/src/lib.rs at v${crates} has no doc example`);
  // Lines starting with `# ` are hidden in rustdoc; hide them here too.
  return docs
    .slice(open + 1, close)
    .filter((line) => !/^#( |$)/.test(line))
    .join('\n');
}

export interface CrateRow {
  name: string;
  /** Parsec crates it may reach with all features on. */
  reaches: string[];
  /** And with its default features off. */
  reachesBare: string[];
}

export const crateDepsUrl = 'https://github.com/parsec-html/parsec/blob/main/scripts/check-crate-deps.sh';
let crateRows: Promise<CrateRow[]> | undefined;

/**
 * Each published crate and the Parsec crates it may reach, read from the
 * rows of scripts/check-crate-deps.sh, which CI enforces on every change.
 */
export function getCrateRows(): Promise<CrateRow[]> {
  crateRows ??= text(raw('main', 'scripts/check-crate-deps.sh')).then((script) => {
    const body = (fn: string) => {
      const start = script.indexOf(`${fn}() {`);
      if (start < 0) throw new Error(`check-crate-deps.sh has no ${fn}()`);
      return script.slice(start, script.indexOf('\n}', start));
    };
    const rows = [...body('allowed').matchAll(/^\s*([a-z-]+)\)\s*(?:echo ([^;]*))?;;/gm)].map((m) => ({
      name: m[1],
      reaches: m[2] ? m[2].trim().split(/\s+/) : [],
    }));
    const bareLine = body('allowed_bare').match(/^\s*([a-z| -]+)\)\s*;;/m);
    const bare = bareLine ? bareLine[1].split('|').map((s) => s.trim()) : [];
    if (rows.length < 5 || bare.length === 0) throw new Error('check-crate-deps.sh: could not read its rows');
    return rows.map((r) => ({ ...r, reachesBare: bare.includes(r.name) ? [] : r.reaches }));
  });
  return crateRows;
}

let baselineDate: Promise<Date> | undefined;

/** When CI's conformance baseline last changed on main. */
export function getBaselineDate(): Promise<Date> {
  baselineDate ??= json<{ commit: { committer: { date: string } } }[]>(
    'https://api.github.com/repos/parsec-html/parsec/commits?path=conformance/baseline.json&per_page=1',
  ).then(([last]) => {
    if (!last) throw new Error('conformance/baseline.json has no commits');
    return new Date(last.commit.committer.date);
  });
  return baselineDate;
}

/** A Markdown file from Parsec's main branch, with its links made absolute. */
export async function getRepoMarkdown(path: string): Promise<string> {
  const markdown = await text(raw('main', path));
  const blob = 'https://github.com/parsec-html/parsec/blob/main/';
  return markdown
    .replace(/^# .*\n+/, '')
    .replace(/\]\((?!https?:|#|mailto:)([^)]+)\)/g, (_, href) => `](${blob}${href.replace(/^\.\//, '')})`)
    .replace(/(^|[\s(])#(\d+)\b/g, '$1[#$2](https://github.com/parsec-html/parsec/issues/$2)');
}
