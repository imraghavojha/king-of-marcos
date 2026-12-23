import { readFileSync } from 'node:fs';
import { cutGround, loadCityTile, tilePath, toWorld } from '../../src/shared/city-load.ts';
import { loadHeight } from '../../src/shared/height.ts';
import type { CityIndex } from '../../src/shared/city.ts';
import { Game } from '../../src/sim/index.ts';
import { config, arena } from './arenas.ts';
const data = (p: string) => {
  const b = readFileSync('assets/built/' + p);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};
const idx = JSON.parse(readFileSync('assets/built/city/buildings/index.json', 'utf8')) as CityIndex;
const terrain = loadHeight(data('city/ground/height.bin'));
cutGround(terrain, idx.cuts);
for (const entry of idx.buildings.filter((b) => b.hero).sort((a, b) => b.panels - a.panels)) {
  const buildings = loadCityTile(data(tilePath(entry.tile))).buildings;
  const b = buildings.find((b) => b.id === idx.buildings.indexOf(entry))!;
  const stairs = b.panels.filter((p) => p.kind === 'stair');
  if (!stairs.length || !b.name?.match(/stadium|strahan|alkek|kellam|arba|LBJ|university events/i)) continue;
  const t0 = performance.now();
  const s = new Game(config(), { buildings, ground: terrain, capacity: 128 });
  const load = performance.now() - t0;
  const w = s.world,
    f = s.crowd.flows[0];
  let routed = 0,
    clear = 0,
    cold = 0;
  for (const stair of stairs.slice(0, 12)) {
    const start = toWorld(stair, 0, stair.half[1], stair.half[2] * 0.85);
    const end = toWorld(stair, 0, stair.half[1], -stair.half[2] * 0.85);
    const t = performance.now();
    f.update(w, ...end);
    if (!cold) cold = performance.now() - t;
    if (!w.blocked(...start, 0.28, 1.65) && !w.blocked(...end, 0.28, 1.65)) clear++;
    if (f.distance(...start) < 0) continue;
    routed++;
  }
  const steps = stairs.slice(0, 12);
  let followed = 0,
    attempts = 0;
  for (let j = 0; j + 1 < steps.length; j += 2)
    for (const reverse of [false, true]) {
      const stair = steps[j],
        other = steps[j + 1];
      const lo = toWorld(stair, 0, stair.half[1], stair.half[2] * 0.84 * (b.name?.includes('Arba') ? -1 : 1));
      const hi = toWorld(other, 0, other.half[1], -other.half[2] * 0.84);
      const pair = b.name?.includes('Arba') ? toWorld(other, 0, other.half[1], other.half[2] * 0.84) : hi;
      const [start, end] = reverse ? [pair, lo] : [lo, pair];
      if (Math.hypot(start[0] - end[0], start[2] - end[2]) > 25 || Math.abs(start[1] - end[1]) < 2) continue;
      const g = new Game(config(), {
        mission: arena({ start: end, setup: [{ spawn: { unit: 'levy', at: start } }] }),
        buildings,
        ground: terrain,
        capacity: 1,
      });
      const v = g.s.army.view;
      attempts++;
      for (let t = 0; t < 390; t++) {
        g.tick();
        if (Math.hypot(v.x[0] - end[0], v.z[0] - end[2], v.y[0] - end[1]) < 1.96) {
          followed++;
          break;
        }
        if (t === 389 && process.argv.includes('--details'))
          console.log(j, start, end, 'failed at', v.x[0], v.y[0], v.z[0], g.s.army.jam[0]);
      }
    }
  console.log({
    name: b.name,
    panels: b.panels.length,
    stairs: stairs.length,
    clear,
    routed,
    followed,
    attempts,
    load,
    cold,
  });
  if (b.name?.includes('Alkek') || b.name?.includes('Arba')) {
    const entry = stairs[13] ?? stairs[0];
    const start = toWorld(entry, 0, entry.half[1], -entry.half[2] * 0.8);
    const mark = performance.now();
    const g = new Game(config(6, 4), { buildings, ground: terrain, mission: arena({ start }), capacity: 128 });
    for (const h of stairs.slice(0, 24))
      for (const t of [-0.75, -0.25, 0.25, 0.75])
        g.runtime.act({ spawn: { unit: 'levy', at: toWorld(h, 0, h.half[1], h.half[2] * t), fixed: true } });
    const prepare = performance.now() - mark,
      times = [];
    for (let i = 0; i < 360; i++) {
      for (let k = 0; k < 4; k++) {
        g.s.kit[k].frame.moveX = Math.sin(i / 20) * 0.35;
        g.s.players[k].health = 100;
      }
      const t = performance.now();
      g.tick();
      times.push(performance.now() - t);
    }
    const first = times.shift();
    times.sort((a, b) => a - b);
    console.log({
      prepare,
      first,
      p50: times[179],
      p95: times[341],
      p99: times[355],
      max: times[358],
      over12: times.filter((t) => t > 12).length,
    });
  }
}
