// What each published crate is for. Which Parsec crates it may reach comes
// from scripts/check-crate-deps.sh at build time (getCrateRows); a crate
// there without a line here fails the build.
export const crateRoles: Record<string, string> = {
  'parsec-base': 'spans, line indexes, diagnostics and limits',
  'parsec-web-core': 'the HTML parser and its tree',
  'parsec-url': 'URLs',
  'parsec-js': 'JavaScript',
  'parsec-xml': 'XML',
  'parsec-xpath': 'XPath 1.0',
  'parsec-web-css': 'CSS',
  'parsec-web-encoding': 'encodings',
  'parsec-web': 'the one most people install',
};

/** "nothing", or the crates joined into a phrase. */
export function reachPhrase(crates: string[]): string {
  if (crates.length === 0) return 'no other Parsec crate';
  if (crates.length === 1) return crates[0];
  return `${crates.slice(0, -1).join(', ')} and ${crates[crates.length - 1]}`;
}
