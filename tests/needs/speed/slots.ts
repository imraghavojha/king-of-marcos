// Asks this checkout and another one for room in the army, on a mission's own ground with men who have fallen anywhere: the same slots, and how many lines of sight.
//   node --experimental-strip-types --no-warnings tests/needs/speed/slots.ts <other checkout> [mission]
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Session } from '../../../src/lab/session.ts';
import { open } from '../../../src/sim/slots.ts';
import { levelFor } from '../../../tools/lab/level.ts';

const old = (await import(pathToFileURL(join(process.argv[2], 'src/sim/slots.ts')).href)).open as typeof open, mission = process.argv[3] ?? '02-toll-road';
const g = new Session({ mission, seed: 1, players: [0, 1, 2, 3].map((id) => ({ id, character: 'raghav', name: '' })) }, (await levelFor(mission))()).game, { land, world } = g, a = g.s.army, v = a.view;
let seed = 7, rays = 0, room = 0, before = 0, now = 0;
const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296), ray = world.ray;
world.ray = function (...q) { rays++; return ray.apply(this, q); };
const start = land.near(g.s.players[0].position, 30), n = land.spread(start, 260), spots = land.reached.slice(0, n), times = 4000;
for (let k = 0; k < times; k++) {
  v.count = Math.floor(v.id.length * (0.2 + 0.8 * random()));
  const dead = 0.5 + 0.5 * random(), near = random();
  for (let i = 0; i < v.count; i++) {
    // They fall in heaps.
    const s = i && random() < 0.8 ? -1 : spots[Math.floor(random() * n * (random() < near ? 1 : 0.4))];
    [v.x[i], v.y[i], v.z[i]] = s < 0 ? [v.x[i - 1] + random() - 0.5, v.y[i - 1], v.z[i - 1] + random() - 0.5] : land.point(s);
    a.hp[i] = random() < dead ? 0 : 50;
    v.phase[i] = random() < 0.95 ? 1 : 0.5;
  }
  g.s.players.forEach((p) => { p.position = land.point(spots[Math.floor(random() * n)]); p.yaw = random() * 6.28; });
  const units = Array.from({ length: 1 + Math.floor(random() * 12) }, () => 'levy' as const);
  rays = 0;
  const x = old(g, units), was = JSON.stringify(a.run);
  before += rays; rays = 0;
  const y = open(g, units);
  now += rays;
  if (x !== y || was !== JSON.stringify(a.run)) { console.log(`round ${k}: ${y} ${JSON.stringify(a.run)}, was ${x} ${was}`); process.exit(1); }
  if (a.run) room++;
}
console.log(`${mission}: asked ${times} times, ${room} with room among the fallen, always the same slots  ${before} → ${now} lines of sight`);
