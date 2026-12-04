// A Sätteri hast plugin for tables too wide for a phone: a table with
// eight or more columns gets the class "stack", and every body cell after
// the first a data-label holding its column's heading. docs.css shows such
// a table on a narrow screen as one card per row, each value beside its
// heading, so nothing scrolls sideways.
import { defineHastPlugin } from 'satteri';

const MIN_COLUMNS = 8;

const children = (node, tag) => (node.children ?? []).filter((child) => child.tagName === tag);
const cells = (row) => (row.children ?? []).filter((cell) => cell.tagName === 'th' || cell.tagName === 'td');

export default function stackWideTables() {
  return defineHastPlugin({
    name: 'stack-wide-tables',
    element: [
      {
        filter: ['table'],
        visit(table, ctx) {
          const [headRow] = children(table, 'thead').flatMap((head) => children(head, 'tr'));
          if (!headRow) return;
          const labels = cells(headRow).map((cell) => ctx.textContent(cell).trim());
          if (labels.length < MIN_COLUMNS) return;
          ctx.setProperty(table, 'className', [...(table.properties.className ?? []), 'stack']);
          for (const row of children(table, 'tbody').flatMap((body) => children(body, 'tr'))) {
            cells(row).forEach((cell, i) => {
              if (i > 0 && labels[i]) ctx.setProperty(cell, 'dataLabel', labels[i]);
            });
          }
        },
      },
    ],
  });
}
