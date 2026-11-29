// The Parsec mark: a small tree held between a pair of angle brackets,
// markup on the outside and the structure a parser finds inside. Drawn
// on a 32-unit grid; every logo, favicon and social card uses these.
export const accent = '#F2B33D';
export const ink = '#EBE8E1';
export const bg = '#15171A';

/** Bracket strokes and tree edges, as SVG path data. */
export const strokes = ['M8.5 8 3 16l5.5 8', 'M23.5 8l5.5 8-5.5 8', 'M16 11 12.5 20M16 11l3.5 9'];
/** Tree nodes: root, then the two children, as [cx, cy, r]. */
export const nodes = [
  [16, 10.5, 2.5],
  [12.5, 21, 2.1],
  [19.5, 21, 2.1],
];
export const strokeWidth = 2.4;

/** The mark as an SVG fragment in one colour. @param {string} color */
export function markSvg(color) {
  return `<g stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" fill="none">${strokes
    .map((d) => `<path d="${d}"/>`)
    .join('')}</g><g fill="${color}">${nodes.map(([cx, cy, r]) => `<circle cx="${cx}" cy="${cy}" r="${r}"/>`).join('')}</g>`;
}
