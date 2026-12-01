// Runs the code examples in the docs against the published Parsec packages.
//
//   node scripts/check-examples.mjs [rust|python|js|c ...]
//
// PARSEC_VERSION picks the release (default below). Work happens in
// $TMPDIR/parsec-examples, reused between runs.
//
// - Python: each page's blocks run in order in one namespace, like a
//   doctest. A line that is an expression followed by `# <literal>` is
//   checked: the expression must equal the literal.
// - JavaScript: each page's blocks run in order as one module, with every
//   import from "parsec-web" merged into one and later `const`/`let` of a
//   name already declared turned into a plain assignment.
// - Rust: every block compiles and runs as its own module in one crate.
// - C: whole programs (with main) compile against the release's C library
//   and run; every other block must use only names parsec.h declares.
//
// The migration guides put other libraries' code beside Parsec's, and that
// runs too, against the releases in OTHERS: the versions each guide names.
//
// A block whose fence says `norun` is skipped: signatures, other libraries'
// code, shell sessions. PRELUDE gives a page the names its examples use
// without defining (a URL, a page's bytes).
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';

const VERSION = process.env.PARSEC_VERSION ?? '0.3.1';
const DOCS = new URL('../apps/docs/src/content/docs/', import.meta.url).pathname;
const WORK = join(tmpdir(), 'parsec-examples');
const only = process.argv.slice(2);
const want = (lang) => only.length === 0 || only.includes(lang);

const OTHERS = {
  python: ['selectolax==1.0.2', 'beautifulsoup4==4.15.0', 'lxml==6.2.1', 'cssselect==1.6.0'],
  rust: ['scraper = "=0.29.0"', 'kuchikiki = "=0.8.2"', 'html5ever = "=0.40.1"', 'markup5ever_rcdom = "=0.40.1"'],
};
const PAGE_HTML = '<title>Shop</title><ul><li class=item data-sku=A1><a href=/a>Kettle</a> <span class=price>£24</span><li class=item data-sku=B2><a href=/b>Toaster</a> <span class=price>£31</span></ul>';
const SJIS_URL = 'data:text/html;charset=shift_jis;base64,' + Buffer.from('<p>café</p>').toString('base64');
const PRELUDE = {
  python: {
    'python.md': `url = ${JSON.stringify(SJIS_URL)}\nuser_selector = "li.item .price"\nopen("big.html", "w").write(${JSON.stringify(PAGE_HTML)} * 200)\n`,
    'javascript.md': `html = '<script>window.__S = {user: "Ada"}</script>'\n`,
    // The XPath examples read the shop page from the top of python.md, which
    // later sections rebind.
    'python.md:193': `page = HTMLParser(${JSON.stringify(PAGE_HTML)})\nitem = page.css_first("li.item")\n`,
  },
  rust: {
    // Each names what the text before it built.
    'javascript.md:113': 'let src = "let x = ;"; let mut lexer = parsec_js::Lexer::new(src, parsec_js::SourceType::Script); while lexer.next_token(parsec_js::Goal::RegExp).kind != parsec_js::Kind::Eof {}',
    'javascript.md:129': 'use parsec_js::parse_script;',
    'javascript.md:207': 'let src = "let a = 1;";',
    'javascript.md:223': 'let src = "let a = 1;"; let mut lexer = parsec_js::Lexer::new(src, parsec_js::SourceType::Script); let token = lexer.next_token(parsec_js::Goal::RegExp);',
    'javascript.md:276': 'let scripts = [r#"self.__next_f.push([1,"0:x\\n"])"#];',
    'javascript.md:292': 'let next_data_text = r#"{"props":{"pageProps":{}}}"#;',
    'javascript.md:405': 'let src = "import a from \'./a.json\' with { type: \'json\' };";',
    'thread-safety.md:72': 'use parsec::{css, Document};',
  },
  js: {
    'javascript.md': `const html = '<script>window.__S = {user: "Ada"}</script>';\n`,
    'node.md': `const html = ${JSON.stringify(PAGE_HTML)};\n`,
    'wasm.md': `const url = ${JSON.stringify(SJIS_URL)};\nconst selector = "li";\nconst pages = [${JSON.stringify(PAGE_HTML)}];\nconst titles = [];\n`,
    'xml.md': `const feedText = '<feed xmlns="http://www.w3.org/2005/Atom" xmlns:xlink="http://www.w3.org/1999/xlink"><link xlink:href="/a"/></feed>';\n`,
  },
};

function* pages(dir) {
  for (const name of readdirSync(dir).sort()) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* pages(path);
    else if (/\.mdx?$/.test(name)) yield path;
  }
}

const blocks = { rust: [], python: [], js: [], c: [] };
for (const file of pages(DOCS)) {
  const text = readFileSync(file, 'utf8');
  const page = relative(DOCS, file);
  for (const m of text.matchAll(/^```(\w+)([^\n]*)\n([\s\S]*?)^```/gm)) {
    const lang = m[1];
    if (!(lang in blocks) || /\bnorun\b/.test(m[2])) continue;
    const line = text.slice(0, m.index).split('\n').length;
    blocks[lang].push({ page, line, code: m[3], setup: PRELUDE[lang]?.[`${page}:${line}`] ?? '' });
  }
}

const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...opts });
const failures = [];
const report = (lang, passed, total) => console.log(`${lang}: ${passed} of ${total} pass`);
const byPage = (list) => list.reduce((acc, b) => ((acc[b.page] ??= []).push(b), acc), {});
mkdirSync(WORK, { recursive: true });

if (want('python') && blocks.python.length) {
  const dir = join(WORK, 'python');
  mkdirSync(dir, { recursive: true });
  const py = join(dir, 'venv', 'bin', 'python');
  if (!existsSync(py)) run('python3', ['-m', 'venv', join(dir, 'venv')]);
  run(py, ['-m', 'pip', 'install', '-q', `parsec-web==${VERSION}`, ...OTHERS.python]);
  // One interpreter per page; each block exec'd in the page's namespace.
  const runner = `
import ast, json, sys, traceback
page = json.load(sys.stdin)
ns = {}
exec(page["prelude"], ns)
out = []
for b in page["blocks"]:
    try:
        exec(b["setup"], ns)
        for node in ast.parse(b["code"]).body:
            src = ast.get_source_segment(b["code"], node)
            line = b["code"].splitlines()[node.end_lineno - 1]
            if isinstance(node, ast.Expr) and "#" in line:
                want = line.split("#", 1)[1].strip().split(":")[0].strip()
                try:
                    expected = ast.literal_eval(want)
                except Exception:
                    expected = None
                if expected is None and want.isidentifier() and want.endswith(("Error", "Exception")):
                    try:
                        eval(compile(ast.Expression(node.value), "<doc>", "eval"), ns)
                    except Exception as e:
                        if type(e).__name__ != want and want not in [c.__name__ for c in type(e).__mro__]:
                            raise
                        continue
                    raise AssertionError(f"{src} should raise {want}")
                got = eval(compile(ast.Expression(node.value), "<doc>", "eval"), ns)
                if expected is not None and got != expected:
                    raise AssertionError(f"{src} gave {got!r}, the page says {expected!r}")
            else:
                exec(compile(ast.Module([node], []), "<doc>", "exec"), ns)
        out.append(None)
    except Exception:
        out.append(traceback.format_exc(limit=1).strip().splitlines()[-1])
print(json.dumps(out))
`;
  let passed = 0;
  for (const [page, list] of Object.entries(byPage(blocks.python))) {
    const input = JSON.stringify({ prelude: PRELUDE.python[page] ?? '', blocks: list });
    const results = JSON.parse(run(py, ['-c', runner], { input, cwd: dir, stdio: ['pipe', 'pipe', 'pipe'] }).trim().split('\n').pop());
    results.forEach((err, i) => (err ? failures.push(`${page}:${list[i].line} python: ${err}`) : passed++));
  }
  report('python', passed, blocks.python.length);
}

if (want('js') && blocks.js.length) {
  const dir = join(WORK, 'js');
  mkdirSync(dir, { recursive: true });
  if (!existsSync(join(dir, 'package.json'))) writeFileSync(join(dir, 'package.json'), '{"type":"module","private":true}');
  run('npm', ['install', '--silent', '--no-audit', '--no-fund', `parsec-web@${VERSION}`], { cwd: dir });
  let passed = 0;
  let skipped = 0;
  const usingWorks = Number(process.versions.node.split('.')[0]) >= 24;
  for (let [page, list] of Object.entries(byPage(blocks.js))) {
    if (!usingWorks) {
      const n = list.length;
      list = list.filter((b) => !/\busing\s+\w+\s*=/.test(b.code));
      skipped += n - list.length;
    }
    const names = new Set();
    let hasDefault = false;
    const declared = new Set();
    const bodies = list.map((b) =>
      b.code
        .replace(/^import\s+(\w+\s*,\s*)?\{([^}]*)\}\s+from\s+["']parsec-web["'];?\s*$/gm, (_, def, list) => {
          if (def) hasDefault = true;
          list.split(',').map((s) => s.trim()).filter(Boolean).forEach((n) => names.add(n));
          return '';
        })
        .replace(/^(\s*)(const|let)\s+(\w+)\s*=/gm, (all, ind, _kw, name) => {
          declared.add(name);
          return `${ind}${name} =`;
        }),
    );
    // Each block in its own try, so one failure names its own line.
    const src =
      `import ${hasDefault ? 'init, ' : ''}{ ${[...names].join(', ')} } from "parsec-web";\n` +
      (PRELUDE.js[page] ?? '') +
      (declared.size ? `let ${[...declared].filter((n) => !new RegExp(`\\b(const|let)\\s+${n}\\b`).test(PRELUDE.js[page] ?? '')).join(', ')};\n` : '') +
      'const __results = [];\n' +
      bodies.map((body) => `try {\n${body}\n__results.push(null);\n} catch (e) { __results.push(String(e)); }\n`).join('') +
      'console.log(JSON.stringify(__results));\n';
    const file = join(dir, page.replace(/[/.]/g, '_') + '.mjs');
    writeFileSync(file, src);
    let results;
    try {
      results = JSON.parse(run('node', [file], { cwd: dir }).trim().split('\n').pop());
    } catch (e) {
      failures.push(`${page} js: the page doesn't run as one module: ${String(e.stderr ?? e).split('\n').find((l) => /Error/.test(l)) ?? e}`);
      continue;
    }
    results.forEach((err, i) => (err ? failures.push(`${page}:${list[i].line} js: ${err}`) : passed++));
  }
  report('js', passed, blocks.js.length - skipped);
  if (skipped) console.log(`js: ${skipped} block(s) with \`using\` skipped: Node ${process.versions.node} doesn't have it, Node 24 does`);
}

if (want('rust') && blocks.rust.length) {
  const dir = join(WORK, 'rust');
  mkdirSync(join(dir, 'src'), { recursive: true });
  // Not parsec-web-core: it names its library `parsec` too, and parsec-web re-exports it.
  const deps = ['parsec-web', 'parsec-web-css', 'parsec-web-encoding', 'parsec-url', 'parsec-xpath', 'parsec-js', 'parsec-base']
    .map((c) => `${c} = "=${VERSION}"`)
    .concat(`parsec-xml = { version = "=${VERSION}", features = ["xpath"] }`)
    // encoding.md has you add encoding_rs yourself to name an encoding.
    .concat('encoding_rs = "0.8"')
    .concat(OTHERS.rust);
  writeFileSync(
    join(dir, 'Cargo.toml'),
    `[package]\nname = "doc-examples"\nversion = "0.0.0"\nedition = "2024"\npublish = false\n\n[dependencies]\n${deps.join('\n')}\n`,
  );
  const modules = blocks.rust.map((b, i) => {
    // Inner attributes (#![...]) can't sit inside a module; outer ones stay.
    const body = b.setup + '\n' + b.code.replace(/^#!\[.*\]\s*$/gm, '');
    const inner = /\bfn main\s*\(/.test(body)
      ? body.replace(/\bfn main\s*\(\s*\)/, 'pub fn run()')
      : `pub fn run() -> Result<(), Box<dyn std::error::Error>> {\n${body}\n;Ok(())\n}`;
    return `// ${b.page}:${b.line}\n#[allow(warnings)]\nmod ex${i} {\n${inner}\n}\n`;
  });
  // A block that doesn't compile is reported and left out, and the rest
  // build again, until what's left compiles.
  const excluded = new Set();
  const write = () => {
    const kept = blocks.rust.map((_, i) => i).filter((i) => !excluded.has(i));
    const src =
      kept.map((i) => modules[i]).join('\n') +
      '\nfn main() {\n    let only: usize = std::env::args().nth(1).unwrap().parse().unwrap();\n    let r: Result<(), Box<dyn std::error::Error>> = match only {\n' +
      kept.map((i) => `        ${i} => { let _ = ex${i}::run(); Ok(()) }`).join('\n') +
      '\n        _ => Ok(()),\n    };\n    r.unwrap();\n}\n';
    writeFileSync(join(dir, 'src', 'main.rs'), src);
    return src.split('\n');
  };
  for (;;) {
    const lines = write();
    try {
      run('cargo', ['build', '--quiet', '--release', '--message-format=short'], { cwd: dir });
      break;
    } catch (e) {
      const stderr = String(e.stderr);
      const bad = new Map();
      for (const m of stderr.matchAll(/src\/main\.rs:(\d+):\d+: (error[^\n]*)/g)) {
        const mod = lines.slice(0, Number(m[1])).reverse().find((l) => /^mod ex\d+ \{$/.test(l));
        if (mod && !bad.has(Number(mod.match(/\d+/)[0]))) bad.set(Number(mod.match(/\d+/)[0]), m[2]);
      }
      if (bad.size === 0) throw new Error(stderr.slice(0, 4000));
      for (const [i, why] of bad) {
        excluded.add(i);
        failures.push(`${blocks.rust[i].page}:${blocks.rust[i].line} rust: ${why}`);
      }
    }
  }
  let passed = 0;
  blocks.rust.forEach((b, i) => {
    if (excluded.has(i)) return;
    try {
      run(join(dir, 'target', 'release', 'doc-examples'), [String(i)], { cwd: dir });
      passed++;
    } catch (e) {
      const why = String(e.stderr).split('\n').find((l) => /panicked|error/i.test(l)) ?? 'failed';
      failures.push(`${b.page}:${b.line} rust: ${why.trim()}`);
    }
  });
  report('rust', passed, blocks.rust.length);
}

if (want('c') && blocks.c.length) {
  const dir = join(WORK, 'c');
  mkdirSync(dir, { recursive: true });
  const target = { 'darwin-arm64': 'universal-apple-darwin', 'darwin-x64': 'universal-apple-darwin', 'linux-x64': 'x86_64-unknown-linux-gnu', 'linux-arm64': 'aarch64-unknown-linux-gnu' }[`${process.platform}-${process.arch}`];
  if (!target) throw new Error(`no C package for ${process.platform}-${process.arch}`);
  const name = `parsec-capi-${VERSION}-${target}`;
  if (!existsSync(join(dir, name))) {
    run('curl', ['-sSfL', '-o', join(dir, `${name}.tar.gz`), `https://github.com/parsec-html/parsec/releases/download/v${VERSION}/${name}.tar.gz`]);
    run('tar', ['-xzf', join(dir, `${name}.tar.gz`), '-C', dir]);
  }
  const root = join(dir, name);
  const header = readFileSync(join(root, 'include', 'parsec.h'), 'utf8');
  let passed = 0;
  blocks.c.forEach((b, i) => {
    const balanced = (b.code.match(/\{/g) ?? []).length === (b.code.match(/\}/g) ?? []).length;
    if (/\bmain\s*\(/.test(b.code) && balanced) {
      const src = join(dir, `ex${i}.c`);
      writeFileSync(src, (/#include/.test(b.code) ? '' : '#include <parsec.h>\n#include <stdio.h>\n#include <string.h>\n') + b.code);
      try {
        run('cc', ['-std=c11', '-Wall', '-o', join(dir, `ex${i}`), src, `-I${join(root, 'include')}`, join(root, 'lib', 'libparsec.a'), ...(process.platform === 'linux' ? ['-lpthread', '-ldl', '-lm'] : [])]);
        run(join(dir, `ex${i}`), []);
        passed++;
      } catch (e) {
        failures.push(`${b.page}:${b.line} c: ${String(e.stderr || e).split('\n').find((l) => /error|undefined|fault/i.test(l)) ?? 'failed'}`);
      }
      return;
    }
    const missing = [...new Set(b.code.match(/\b(?:parsec|PARSEC)_\w+/g) ?? [])].filter((n) => !new RegExp(`\\b${n}\\b`).test(header));
    if (missing.length) failures.push(`${b.page}:${b.line} c: parsec.h has no ${missing.join(', ')}`);
    else passed++;
  });
  report('c', passed, blocks.c.length);
}

if (failures.length) {
  console.error('\n' + failures.join('\n'));
  process.exit(1);
}
