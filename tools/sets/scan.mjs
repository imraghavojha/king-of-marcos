// tools/heavy.sh node --experimental-strip-types tools/sets/scan.mjs 04 15
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { loadScore } from '../../src/client/stage/missions.ts';
import { Game } from '../../src/sim/index.ts';
import { forgetEngine } from '../../src/sim/authority.ts';
import { startAt } from '../../src/sim/start-at.ts';
import { levelFor } from '../lab/level.ts';
import { body, pose, compare, obstruction } from './compare.mjs';
import { scene, loadCars } from './scene.mjs';
import { picture } from './picture.mjs';
import { destinations, samplesFor } from './ways.mjs';
import { regressions, key } from './review.mjs';

const root = 'reports/sets',
  args = process.argv.slice(2),
  pictures = args.includes('--pictures');
mkdirSync(root, { recursive: true });
await loadCars();
const round = (v) => v.map((t) => +t.toFixed(3));
function support(g, s) {
  const w = g.world,
    seen = new Set();
  for (const o of s.items) {
    if (!obstruction(o)) continue;
    const p = o.bounds.getCenter(o.box.min.clone()),
      r = Math.min(20, o.bounds.getSize(o.box.min.clone()).length() / 2 + 0.25);
    for (const i of w.around(p.x, p.z, r)) {
      if (seen.has(i) || !w.active(i)) continue;
      seen.add(i);
      const { b, panel: q } = w.boxes[i];
      if (q.opening || q.outline || g.mission.structures?.some((x) => x.id === b)) continue;
      s.bodies.push(body('city/' + b + '/' + i, q.half, pose(q.center, q.yaw, q.pitch), { support: true }));
    }
  }
  for (const v of g.s.vehicles)
    if (v.kind === 'horse' && v.health > 0) {
      const [x, y, z] = v.position;
      s.bodies.push(body('mount/' + v.id, [0.38, 0.76, 1.1], pose([x, y + 0.98, z], v.yaw), { support: true }));
    }
}
for (const mission of CAMPAIGN.filter((m) => args.includes(m.slice(0, 2)) || args.includes('all'))) {
  const number = mission.slice(0, 2),
    load = await levelFor(mission),
    score = await loadScore(mission);
  if (!score) throw Error('No score for ' + mission);
  const g = new Game({ mission, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, load()),
    start = g.copy(),
    ways = args.includes('--entry') || args.includes('--check') ? null : destinations(g),
    rows = new Map(),
    times = [],
    unknown = new Set(),
    samples = new Map();
  for (const [i, act] of g.mission.acts.entries()) {
    if (i) g.restore(start);
    startAt(g, act.id);
    const entryPosition = [...g.s.players[0].position],
      frames = [];
    for (const { t, real, f, cells } of samplesFor(g, score, i, !args.includes('--entry'))) {
      const s = scene(g, f);
      frames.push(f);
      for (const name of s.unknown) unknown.add(name);
      const bodies = s.bodies.length;
      support(g, s);
      times.push([act.id, t, real.id, s.items.length, bodies, cells]);
      for (const gap of compare(s.items, s.bodies)) {
        const entry = gap.kind === 'bare' ? s.bodies.find((o) => o.key === gap.key) : s.items.find((o) => o.key === gap.key);
        const id = [gap.kind, gap.model, gap.key, ...gap.at.map((v) => Math.round(v * 2))].join('/');
        if (rows.has(id)) {
          const r = rows.get(id);
          if (!r.acts.includes(act.id)) r.acts.push(act.id);
          continue;
        }
        const [a, b, d] = gap.size;
        const row = {
          ...gap,
          at: round(gap.at),
          size: round(gap.size),
          source: entry.source,
          acts: [act.id],
          tick: t,
          score: +(Math.min(2, b) * Math.min(4, Math.max(a, d))).toFixed(2),
        };
        if (entry.source === 'horse') row.score = 10;
        rows.set(id, row);
        const tag = gap.kind + '-' + (gap.model ?? gap.key.split('/')[0]).replace(/[^\w.-]/g, '_');
        if (pictures && (!samples.has(tag) || samples.get(tag).score < row.score)) {
          const near = (q) => q.bounds.intersectsBox(entry.bounds.clone().expandByScalar(0.2));
          samples.set(tag, { score: row.score, row, entry, items: s.items.filter(near), bodies: s.bodies.filter(near) });
        }
      }
    }
    ways?.observe(act, entryPosition, frames);
  }
  ways?.save();
  forgetEngine(g);
  for (const [tag, { row, entry, items, bodies }] of samples) {
    const file = number + '-' + tag + '.png';
    await picture(root + '/pictures/' + file, number + ' / ' + row.acts[0] + ' / ' + row.key + ' / ' + row.kind, entry, items, bodies);
    row.picture = file;
  }
  const list = [...rows.values()].sort((a, b) => b.score - a.score);
  if (args.includes('--check')) {
    const ledger = JSON.parse(readFileSync(new URL('./reviewed.json', import.meta.url)));
    const newCases = regressions(list, ledger[number] ?? []);
    if (newCases.length || unknown.size) {
      console.error(mission, 'unreviewed stage differences', newCases.map(key), [...unknown]);
      process.exitCode = 1;
    }
  }
  if (!args.includes('--check'))
    writeFileSync(root + '/' + number + '.json', JSON.stringify({ mission, times, unknown: [...unknown], list }, null, 1));
  console.log(
    number,
    times.length,
    'samples',
    list.length,
    'differences',
    unknown.size,
    'unmodelled',
    list.filter((r) => r.source === 'horse').length,
    'horses',
  );
}
