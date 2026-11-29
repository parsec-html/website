// Numbers the pages show, fetched once per build from where they live:
// package versions from the registries, conformance counts from the
// baseline Parsec's CI holds itself to. A fetch that fails fails the
// build, so a deploy never shows a number nobody checked.
const userAgent = 'parsec.tools build (https://github.com/parsec-html/website)';

async function json<T>(url: string): Promise<T> {
  const response = await fetch(url, { headers: { 'User-Agent': userAgent, Accept: 'application/json' } });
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

/** Every conformance suite's counts, as CI on Parsec's main branch requires them. */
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
