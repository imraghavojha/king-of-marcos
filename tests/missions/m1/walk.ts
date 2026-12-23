// node --experimental-strip-types tests/missions/m1/walk.ts x,y,z x,y,z ...   Can a person walk from the first place to each of the others?
import mission from '../../../content/missions/01-quiet-hours/index.ts';
import { World } from '../../../src/sim/world.ts';
import { navigator } from '../c-path.ts';
import { level } from './level.ts';
const M = mission as any, l = level(M), w = new World(l.buildings, l.ground, []); w.installParked(l.parked, M);
const [from, ...to] = process.argv.slice(2).map((s) => s.split(',').map(Number) as [number, number, number]);
for (const q of to) {
  const nav = navigator(w); let p = [...from] as typeof from, len = 0;
  for (let k = 0; k < 4000 && Math.hypot(p[0] - q[0], p[2] - q[2]) > 1.6; k++) { const n = nav(p, q, String(q), 0); const d = Math.hypot(n[0] - p[0], n[2] - p[2]); if (d > 3 || !d) break; len += d; p = [...n] as typeof from; }
  console.log(q.join(), Math.hypot(p[0] - q[0], p[2] - q[2]) < 2 ? 'ok ' + Math.round(len) + ' m' : 'STOPS at ' + p.map((v) => v.toFixed(1)));
}
