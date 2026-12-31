// Keep every red result, including named poses and locations that are not
// necessarily for feet. A mission author must decide what was intended.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
const root = 'reports/ways',
  out = [
    '# Walks to mission marks',
    '',
    'Seed 1, solo. Feet at the exact horizontal mark, 0.31 m radius, 1.66 m high. World collision and walking support at act entry. Each checked path follows the ground. A route failure can mean the metre grid misses a door or a later story change opens it. An area centre can be a cue, region centroid or interaction point rather than a standing place. Pose is evidence for review, never an exemption. The JSON includes the routes that passed and both endpoints.',
    '',
    '| Mission | Acts | Checks | Blocked | No floor | Other route failures | Incomplete searches |',
    '|---|---:|---:|---:|---:|---:|---:|',
  ],
  details = [],
  summary = [],
  handoff = [
    '# Occupied destinations by mission',
    '',
    'Exact 0.31 m × 1.66 m body checks on starts, objectives, people, patrols and film marks. Repeat placements share a row. Check an interaction or a seat in context. See [all findings](index.md) for area centres, stage actors, missing floors and approaches.',
    '',
    '| Mission | Acts | Kind | Mark | Hit | Requested x, y, z | Context |',
    '|---|---|---|---|---|---|---|',
  ];
function context(id, r) {
  if (id === '03' && r.kind === 'stage') {
    if (r.name === 'wife') return 'Sitting in the second sedan';
    if (/^kid[0-2]$/.test(r.name)) return 'Passenger in the van';
    if (r.name === 'quartermaster' && r.note === 'eat') return 'Eating at the head of the table';
  }
  if (id === '15' && r.act === 'ride' && r.kind === 'film' && /^[1-7] late /.test(r.name))
    return 'Mounted restart on the saddle in ride.ts';
  if (id === '15' && r.act === 'ride' && r.kind === 'objective') return 'Beacon points to the mount';
  if (id === '04' && r.kind === 'area' && ['truck', 'cart'].includes(r.name)) return 'Vehicle spawn centre';
  return '';
}
const metres = (p) => p.map((x) => x.toFixed(2)).join(', ');
const priority = ['objective', 'start', 'person', 'patrol', 'film', 'stage', 'group', 'area', 'region'];
for (let i = 1; i <= 16; i++) {
  const id = String(i).padStart(2, '0'),
    file = id + '.json';
  if (!existsSync(root + '/' + file)) {
    handoff.push('| ' + id + ' | pending | | | | | |');
    out.push('| ' + id + ' | pending | | | | | |');
    continue;
  }
  const { mission, rows } = JSON.parse(readFileSync(root + '/' + file));
  const failures = rows.filter((r) => r.issue || r.route !== 'walk').sort((a, b) => priority.indexOf(a.kind) - priority.indexOf(b.kind));
  const blocked = failures.filter((r) => r.issue === 'blocked').length,
    floor = failures.filter((r) => r.issue && r.issue !== 'blocked').length,
    partial = failures.filter((r) => r.route === 'search incomplete').length;
  out.push(
    '| [' +
      mission +
      '](' +
      file +
      ') | ' +
      [new Set(rows.map((r) => r.act)).size, rows.length, blocked, floor, failures.length - blocked - floor - partial, partial].join(
        ' | ',
      ) +
      ' |',
  );
  const urgent = failures.filter((r) => ['objective', 'start', 'person', 'patrol', 'film'].includes(r.kind) && r.issue === 'blocked');
  const groups = new Map();
  for (const r of urgent) {
    const key = [r.kind, r.name, r.by, ...r.requested].join('/');
    if (!groups.has(key)) groups.set(key, { r, acts: new Set() });
    groups.get(key).acts.add(r.act);
  }
  if (!groups.size) handoff.push('| ' + id + ' | — | — | None blocked | | | |');
  for (const { r, acts } of groups.values())
    handoff.push('| ' + [id, [...acts].join(', '), r.kind, r.name, r.by, metres(r.requested), context(id, r)].join(' | ') + ' |');
  summary.push(id + '  ' + urgent.map((r) => r.act + '/' + r.kind + '/' + r.name).join(', '));
  details.push(
    '',
    '## ' + mission,
    '',
    '| Act | Kind | Mark | Finding | Hit or pose | Destination x, y, z | From x, y, z |',
    '|---|---|---|---|---|---|---|',
  );
  for (const r of failures)
    details.push(
      '| ' +
        [
          r.act,
          r.kind,
          r.name,
          r.issue ?? r.route,
          [r.by, r.note, context(id, r)].filter(Boolean).join(' · '),
          metres(r.requested),
          metres(r.from),
        ].join(' | ') +
        ' |',
    );
}
writeFileSync(root + '/occupied.md', [...handoff, ''].join('\n'));
writeFileSync(root + '/index.md', [...out, ...details, ''].join('\n'));
console.log(summary.join('\n'));
