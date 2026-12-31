// Experiment D: what our own map costs, and how large the levels are. node … ours.ts <mission>…
import { Land } from '../../../src/sim/land.ts';
import { ms, open, solids, tiles } from './level.ts';
const heap = () => { (globalThis as any).gc?.(); const m = process.memoryUsage(); return (m.heapUsed + m.arrayBuffers) / 1e6; };
for (const id of process.argv.slice(2)) {
  const g = await open(id), l = g.land, before = heap();
  let again!: Land;
  const times = [0].map(() => ms(() => { again = new Land(g.world, g.mission); })), held = heap() - before;
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, stacked = 0;
  for (let i = 0; i < l.count; i++) { x0 = Math.min(x0, l.x[i]); x1 = Math.max(x1, l.x[i]); z0 = Math.min(z0, l.z[i]); z1 = Math.max(z1, l.z[i]); if ((l as any).below[i] >= 0) stacked++; }
  const t = tiles(g, 16), m = solids(g.world, t[0][0] * 16, t[0][1] * 16, t[0][0] * 16 + 16, t[0][1] * 16 + 16);
  console.log(JSON.stringify({ id, squares: l.count, over: stacked, metres: [Math.round(x1 - x0), Math.round(z1 - z0)], tiles16: t.length, boxes: g.world.boxes.length, build_ms: times.map(Math.round), held_MB: +held.toFixed(1), same: again.count === l.count, tile0: m.indices.length / 3 }));
}
