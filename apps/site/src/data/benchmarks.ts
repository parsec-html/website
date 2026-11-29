// Benchmark figures, read at build time from the newest run under
// bench/results/ on Parsec's main branch: each file is one mode of the
// bench, written with `--json`, holding every figure it printed with the
// machine, the load and the versions. Any claim a page makes about who
// wins is worked out here from those figures, so a new run can't leave a
// sentence behind that the numbers no longer back.

export const benchmarksSource = 'https://docs.parsec.tools/benchmarks/';
export const realWorldSource = 'https://docs.parsec.tools/real-world-benchmarks/';
export const resultsUrl = 'https://github.com/parsec-html/parsec/tree/main/bench/results';
const resultsDir = 'https://api.github.com/repos/parsec-html/parsec/contents/bench/results';

const userAgent = 'parsec.tools build (https://github.com/parsec-html/website)';
const SCHEMA = 1;

type Figure = { bench: string; source: string; bytes: number; parser: string; metric: string; value: number };
type Run = {
  schema: number;
  date: string;
  commit: string;
  machine: { cpu: string; cores: number; memory_bytes: number; os: string; arch: string };
  load_average: number[];
  versions: Record<string, string>;
  figures: Figure[];
};

async function get<T>(url: string): Promise<T> {
  const response = await fetch(url, { headers: { 'User-Agent': userAgent, Accept: 'application/json' } });
  if (!response.ok) throw new Error(`${url}: ${response.status} ${response.statusText}`);
  return (await response.json()) as T;
}

/** Fails the build when a results file isn't the format these pages read. */
function check(name: string, run: Run): Run {
  const bad = (what: string) => new Error(`bench/results ${name}: ${what}`);
  if (run.schema !== SCHEMA) throw bad(`schema ${run.schema}, this site reads ${SCHEMA}`);
  if (typeof run.date !== 'string' || !run.machine?.cpu || !Array.isArray(run.figures)) throw bad('missing date, machine or figures');
  for (const f of run.figures) {
    const ok =
      typeof f.bench === 'string' &&
      typeof f.source === 'string' &&
      typeof f.parser === 'string' &&
      typeof f.metric === 'string' &&
      typeof f.bytes === 'number' &&
      typeof f.value === 'number' &&
      Number.isFinite(f.value);
    if (!ok) throw bad(`a figure isn't {bench, source, bytes, parser, metric, value}: ${JSON.stringify(f)}`);
  }
  return run;
}

/** Every file in the newest results directory, by mode. */
async function newestRun(): Promise<{ dir: string; runs: Record<string, Run> }> {
  // A run that isn't on Parsec's main yet, to check the pages against it locally.
  const local = process.env.PARSEC_BENCH_RESULTS;
  if (local) {
    const { readdir, readFile } = await import('node:fs/promises');
    const runs: Record<string, Run> = {};
    for (const name of (await readdir(local)).filter((n) => n.endsWith('.json'))) {
      runs[name.replace(/\.json$/, '')] = check(name, JSON.parse(await readFile(`${local}/${name}`, 'utf8')));
    }
    return { dir: local, runs };
  }
  const dirs = (await get<{ name: string; type: string }[]>(resultsDir)).filter((d) => d.type === 'dir').map((d) => d.name).sort();
  const dir = dirs.at(-1);
  if (!dir) throw new Error('bench/results on Parsec main has no runs');
  const files = await get<{ name: string; download_url: string }[]>(`${resultsDir}/${dir}`);
  const runs: Record<string, Run> = {};
  for (const f of files.filter((f) => f.name.endsWith('.json'))) {
    runs[f.name.replace(/\.json$/, '')] = check(`${dir}/${f.name}`, await get<Run>(f.download_url));
  }
  return { dir, runs };
}

const longDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

const describe = (m: Run['machine']) => `an ${m.cpu} (${m.cores} cores, ${Math.round(m.memory_bytes / 2 ** 30)} GB), ${m.os}`;

/** A view over one file's figures that fails the build on a missing one. */
function figures(name: string, run: Run | undefined) {
  if (!run) throw new Error(`bench/results: the newest run has no ${name}.json`);
  const all = run.figures;
  const find = (bench: string, source: string, parser: string, metric: string) =>
    all.find((f) => f.bench === bench && f.source === source && f.parser === parser && f.metric === metric);
  const one = (bench: string, source: string, parser: string, metric: string) => {
    const f = find(bench, source, parser, metric);
    if (!f) throw new Error(`bench/results ${name}.json has no ${bench} / ${source} / ${parser} / ${metric}`);
    return f;
  };
  const sources = (bench: string, metric = 'seconds') => [
    ...new Set(all.filter((f) => f.bench === bench && f.metric === metric).map((f) => f.source)),
  ];
  return { run, find, one, sources, date: longDate(run.date) };
}

const mbs = (f: Figure) => Math.round(f.bytes / 1e6 / f.value);
const mb = (bytes: number) => Math.round(bytes / 1e6);

let loaded: ReturnType<typeof build> | undefined;

/** Every figure the pages quote, from the newest committed run. */
export function benchmarks() {
  loaded ??= build();
  return loaded;
}

async function build() {
  const { dir, runs } = await newestRun();
  const pages = figures('pages', runs.pages);
  const machine = describe(pages.run.machine);

  // The real pages: totals, and who's ahead on each one.
  const realPages = pages.sources('html').filter((s) => s !== 'all real pages');
  const secs = (s: string, p: string) => pages.one('html', s, p, 'seconds').value;
  const peak = (s: string, p: string) => pages.one('html', s, p, 'peak_bytes').value;
  const total = (p: string) => pages.one('html', 'all real pages', p, 'seconds');
  const htmlParse = {
    date: pages.date,
    pages: realPages.length,
    megabytes: +(total('Parsec').bytes / 1e6).toFixed(2),
    parsec: mbs(total('Parsec')),
    lexbor: mbs(total('Lexbor')),
    html5ever: mbs(total('html5ever')),
    lexborVersion: pages.run.versions.lexbor,
    html5everVersion: pages.run.versions.html5ever,
    /** Pages where Parsec is faster than both others. */
    aheadOn: realPages.filter((s) => secs(s, 'Parsec') < secs(s, 'Lexbor') && secs(s, 'Parsec') < secs(s, 'html5ever')).length,
    /** Pages where Parsec's peak memory is below Lexbor's. */
    lessMemoryThanLexbor: realPages.filter((s) => peak(s, 'Parsec') < peak(s, 'Lexbor')).length,
    /** Pages where html5ever's tree is smaller than Parsec's. */
    html5everSmaller: realPages.filter((s) => peak(s, 'html5ever') < peak(s, 'Parsec')),
  };

  const battery = pages.sources('selectors').filter((s) => s !== 'all selectors');
  const sel = (s: string, p: string) => pages.one('selectors', s, p, 'seconds').value;
  const selectors = {
    date: pages.date,
    count: battery.length,
    parsec: Math.round(sel('all selectors', 'Parsec') * 1e3),
    lexbor: Math.round(sel('all selectors', 'Lexbor') * 1e3),
    aheadOn: battery.filter((s) => sel(s, 'Parsec') < sel(s, 'Lexbor')).length,
  };

  const links = pages.sources('urls', 'ns_per_url').find((s) => s.startsWith('hrefs'));
  if (!links) throw new Error("bench/results pages.json has no URL run over the pages' links");
  const url = (p: string) => pages.one('urls', links, p, 'ns_per_url');
  const differ = (p: string) => pages.one('urls', links, p, 'disagrees_with_parsec').value;
  const urls = {
    date: pages.date,
    links: url('Parsec').bytes,
    parsec: Math.round(url('Parsec').value),
    lexbor: Math.round(url('Lexbor').value),
    ada: Math.round(url('Ada').value),
    /** Links whose href Lexbor or Ada resolves differently from Parsec. */
    disagree: differ('Lexbor') + differ('Ada'),
  };

  const sheet = (bench: string, p: string) => pages.one(bench, 'all stylesheets', p, 'seconds');
  const css = {
    sheets: pages.sources('css-tokenize').filter((s) => s !== 'all stylesheets').length,
    megabytes: +(sheet('css-parse', 'Parsec').bytes / 1e6).toFixed(2),
    tokenizing: { parsec: mbs(sheet('css-tokenize', 'Parsec')), lexbor: mbs(sheet('css-tokenize', 'Lexbor')), cssparser: mbs(sheet('css-tokenize', 'cssparser')) },
    parsing: { parsec: mbs(sheet('css-parse', 'Parsec')), lexbor: mbs(sheet('css-parse', 'Lexbor')), cssparser: mbs(sheet('css-parse', 'cssparser')) },
  };

  // Hostile inputs: a parser that took over two minutes has no figure.
  const hostileInputs = pages.sources('html-hostile');
  const hostileSecs = (s: string, p: string) => pages.find('html-hostile', s, p, 'seconds');
  const divs = hostileInputs.find((s) => s === 'unclosed divs');
  if (!divs) throw new Error('bench/results pages.json has no "unclosed divs" input');
  const seconds = (f: Figure | undefined) => (!f ? 'over two minutes' : f.value < 10 ? `${f.value.toFixed(1)} s` : `${Math.round(f.value)} s`);
  const hostile = {
    date: pages.date,
    inputs: hostileInputs.length,
    /** Inputs where Parsec finished before both others. */
    aheadOn: hostileInputs.filter((s) =>
      ['Lexbor', 'html5ever'].every((p) => {
        const theirs = hostileSecs(s, p);
        return !theirs || pages.one('html-hostile', s, 'Parsec', 'seconds').value < theirs.value;
      }),
    ).length,
    unclosedDivs: {
      parsec: `${mbs(pages.one('html-hostile', divs, 'Parsec', 'seconds'))} MB/s`,
      lexbor: seconds(hostileSecs(divs, 'Lexbor')),
      html5ever: seconds(hostileSecs(divs, 'html5ever')),
    },
  };

  // Decoding: real pages in the legacy encodings, not UTF-8 or the generated text.
  const dec = figures('decode', runs.decode);
  const legacy = dec.sources('decode').filter((s) => !s.startsWith('UTF-8') && !s.includes('generated'));
  const rate = (s: string, p: string) => {
    const f = dec.one('decode', s, p, 'seconds');
    return f.bytes / 1e6 / f.value;
  };
  const range = (p: string, scale: number, unit: string) => {
    const r = legacy.map((s) => rate(s, p) / scale);
    return `${Math.round(Math.min(...r))} to ${Math.round(Math.max(...r))} ${unit}`;
  };
  const denseGbk = dec.sources('decode').find((s) => s.startsWith('GBK') && s.includes('generated'));
  const decoding = {
    date: dec.date,
    parsec: range('Parsec', 1e3, 'GB/s'),
    lexbor: range('Lexbor (UTF-8)', 1, 'MB/s'),
    /** Whether Lexbor's decoders alone, before encoding to UTF-8, beat Parsec on dense GBK text. */
    lexborDecodersAheadOnDenseGbk: !!denseGbk && rate(denseGbk, 'Lexbor (code points)') > rate(denseGbk, 'Parsec'),
  };

  const jsRun = figures('js', runs.js);
  const scripts = jsRun.sources('js').filter((s) => s !== 'all');
  const js = (s: string, p: string, metric = 'seconds') => jsRun.one('js', s, p, metric);
  const javascript = {
    date: jsRun.date,
    megabytes: +(js('all', 'Parsec').bytes / 1e6).toFixed(2),
    parsec: mbs(js('all', 'Parsec')),
    oxc: mbs(js('all', 'oxc')),
    swc: mbs(js('all', 'swc')),
    /** Sources where Parsec's peak memory is below both others'. */
    lessMemoryOn: scripts.filter((s) => ['oxc', 'swc'].every((p) => js(s, 'Parsec', 'peak_bytes').value < js(s, p, 'peak_bytes').value)).length,
    sources: scripts.length,
  };
  /** Sources where oxc parses faster than Parsec, Parsec's speed as a fraction of oxc's, furthest behind first. */
  const jsSmallScripts = scripts
    .map((s) => ({ source: s, ratio: +(js(s, 'oxc').value / js(s, 'Parsec').value).toFixed(2) }))
    .filter((s) => s.ratio < 1)
    .sort((a, b) => a.ratio - b.ratio);

  const lex = figures('js-lex', runs['js-lex']);
  const lexAll = (p: string) => lex.one('js-lex', 'all', p, 'seconds');
  const jsLexer = { date: lex.date, parsec: mbs(lexAll('Parsec')), oxc: mbs(lexAll('oxc')), swc: mbs(lexAll('swc')) };

  const rw = figures('realworld', runs.realworld);
  const rwSource = rw.sources('realworld').find((s) => /^\d+ pages$/.test(s));
  if (!rwSource) throw new Error('bench/results realworld.json has no page totals');
  const rwf = (p: string, metric: string) => rw.one('realworld', rwSource, p, metric);
  const tool = (p: string) => ({
    mbs: mbs(rwf(p, 'seconds')),
    p50: `${(rwf(p, 'p50_seconds').value * 1e3).toFixed(2)} ms`,
    peak: `${mb(rwf(p, 'peak_bytes').value)} MB`,
    peakBytes: rwf(p, 'peak_bytes').value,
    failures: rwf(p, 'crashes').value + rwf(p, 'timeouts').value,
  });
  const realWorld = {
    date: rw.date,
    machine: describe(rw.run.machine),
    pages: parseInt(rwSource, 10),
    megabytes: +(rwf('Parsec', 'seconds').bytes / 1e6).toFixed(1),
    parsec: tool('Parsec'),
    lexbor: tool('Lexbor'),
    html5ever: tool('html5ever'),
    lexborFaster: rw.one('realworld', 'pages Lexbor parses faster', 'Lexbor', 'pages').value,
    lexborElementsDiffer: rw.one('realworld', "pages whose element count differs from Parsec's", 'Lexbor', 'pages').value,
  };

  const boss = figures('boss', runs.boss);
  const bossSource = boss.sources('boss', 'seconds_per_1000_pages')[0];
  const bf = (p: string, metric: string) => boss.one('boss', bossSource, p, metric).value;
  const version: Record<string, string> = { Lexbor: ` ${boss.run.versions.lexbor}`, html5ever: ` ${boss.run.versions.html5ever}` };
  const finalBoss = {
    date: boss.date,
    pages: parseInt(bossSource, 10),
    rows: ['Parsec', 'Lexbor', 'html5ever'].map((p) => ({
      parser: `${p}${version[p] ?? ''}`,
      seconds: +bf(p, 'seconds_per_1000_pages').toFixed(2),
      slowest: `${bf(p, 'slowest_seconds').toFixed(3)} s`,
      peak: `${mb(bf(p, 'peak_bytes'))} MB`,
      failures: ['crashes', 'timeouts', 'refused', 'no_document'].reduce((n, metric) => n + bf(p, metric), 0),
    })),
  };

  return { dir, machine, htmlParse, selectors, urls, css, hostile, decoding, javascript, jsSmallScripts, jsLexer, realWorld, finalBoss };
}
