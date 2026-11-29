#!/bin/sh
# Renders each diagram to public/diagrams/NAME-dark.svg and NAME-light.svg.
# Needs Chrome; run after editing a .mmd: sh apps/docs/diagrams/render.sh
set -e
cd "$(dirname "$0")"
out=../public/diagrams
mkdir -p "$out"
pptr=${PUPPETEER_CONFIG:-}
for f in *.mmd; do
  n=${f%.mmd}
  for t in dark light; do
    npx -y @mermaid-js/mermaid-cli@11.12.0 -q -i "$f" -o "$out/$n-$t.svg" -c "$t.json" -b transparent ${pptr:+-p "$pptr"}
  done
done
