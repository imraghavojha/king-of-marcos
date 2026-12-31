// Build an ordered, linked index. Images are real model triangles and
// collision proxies, not screenshots. All individual positions stay in JSON.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { category, key, priority } from './review.mjs';

const root = 'reports/sets',
  issues = [],
  summary = [],
  ledger = {};
const city = existsSync(root + '/city.json') ? JSON.parse(readFileSync(root + '/city.json', 'utf8')) : {};
const pictures = new Map();
for (let n = 1; n <= 16; n++) {
  const id = String(n).padStart(2, '0'),
    { mission, times, list, unknown } = JSON.parse(readFileSync(root + '/' + id + '.json', 'utf8'));
  if (!times.length) throw Error(mission + ' has no observations');
  ledger[id] = [...new Set(list.map(key))].sort();
  const total = (kind) => list.filter((o) => o.kind === kind).length;
  summary.push(
    `| [${mission}](${id}.json) | ${new Set(times.map((t) => t[0])).size} | ${times.reduce((s, a) => s + (a[5] ?? 0), 0)} | ${total('missing')} | ${total('partial')} | ${total('bare')} | ${unknown.join(', ') || '–'} |`,
  );
  for (const row of list) {
    const pack = city[id + '/' + row.key],
      group = id + '-' + row.kind + '-' + (row.model ?? row.key.split('/')[0]);
    if (row.picture) pictures.set(group, row.picture);
    issues.push({ ...row, id, pack, group });
  }
}
const score = (r) => priority(r) - (r.pack ? 20 : 0);
const order = issues.sort((a, b) => score(b) - score(a));
const seen = new Set();
const detail = order.map((r, i) => {
  const picture = seen.has(r.group) ? '' : pictures.get(r.group);
  seen.add(r.group);
  return `| ${i + 1} | ${r.id} | ${r.acts.join(', ')} | ${r.kind} | ${r.pack ? 'Touches ' + r.pack : category(r)} | ${r.model ?? ''} ${r.key} | ${r.at.join(', ')} | ${picture ? '[view](pictures/' + picture + ')' : ''} |`;
});
writeFileSync(
  root + '/index.md',
  [
    '# Stage and collision candidates',
    '',
    'Missing means sampled mesh outside collision. Partial means there is some contact but substantial exposed geometry. Bare means no corresponding stage triangles, including proxies whose picture may belong to a building or terrain. Check these against the rendered game. A horse uses a torso probe. Counts group repeated observations at the same place.',
    '',
    '| Mission | Acts | Walkable cells sampled | Missing | Partial | Bare | Unmodelled |',
    '|---|---:|---:|---:|---:|---:|---|',
    ...summary,
    '',
    '## Highest likely impact first',
    '',
    'Horses, large equipment and people-sized obstacles come first. Flexible sheets come last. The first row for each kind links a representative view.',
    '',
    '| Rank | Mission | Act | Finding | Group | Model and key | Sample x, y, z | Picture |',
    '|---:|---|---|---|---|---|---|---|',
    ...detail,
    '',
  ].join('\n'),
);
if (process.argv.includes('--write-review'))
  writeFileSync(new URL('./reviewed.json', import.meta.url), JSON.stringify(ledger, null, 1) + '\n');
console.log(Object.keys(city).length, 'with city evidence');
console.log(issues.length, 'observations in', seen.size, 'groups');
