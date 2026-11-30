// The Parsec mark: a small tree held between a pair of angle brackets,
// markup on the outside and the structure a parser finds inside. Drawn
// on a 32-unit grid; every logo, favicon and social card uses these.
export const accent = '#F2B33D';
export const ink = '#EBE8E1';
export const bg = '#15171A';

/** The two brackets, then the tree's edges, as SVG path data, on whole
 * units of the grid so every stroke lands on the same pixels at 32px. */
export const strokes = ['M9 9 3 16l6 7', 'M23 9l6 7-6 7', 'M16 11 13 20M16 11l3 9'];
/** Tree nodes: root, then the two children, as [cx, cy, r]. */
export const nodes = [
  [16, 10, 3],
  [13, 21, 2.5],
  [19, 21, 2.5],
];
/** One stroke width for brackets and edges alike. */
export const strokeWidth = 3;

/** The mark as an SVG fragment in one colour. @param {string} color */
export function markSvg(color) {
  return `<g stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" fill="none">${strokes
    .map((d) => `<path d="${d}"/>`)
    .join('')}</g><g fill="${color}">${nodes.map(([cx, cy, r]) => `<circle cx="${cx}" cy="${cy}" r="${r}"/>`).join('')}</g>`;
}
