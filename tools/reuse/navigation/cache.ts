// Experiment D: Detour's TileCache with parked cars as obstacles that come and go. node … cache.ts <mission> [voxels a tile]
import { MAN, type P3 } from './candidates.ts';
import { bodyOf, walks } from './judge.ts';
import { ms, open, solids } from './level.ts';
const PKG = (process.env.NAV_PKG ?? '/tmp/reuse-d/pkg') + '/node_modules/@recast-navigation/', core: any = await import(PKG + 'core/dist/index.mjs'), gen: any = await import(PKG + 'generators/dist/index.mjs');
await core.init();
// The wrapper gives the builder of a tile 32 kB, which a tile of 96 voxels does not fit in. The size is no option of it.
const Small = core.Raw.RecastLinearAllocator;
core.Raw.RecastLinearAllocator = function () { return new Small(4 << 20); };
const [id, voxels = '48'] = process.argv.slice(2), g = await open(id), w = g.world, l = g.land, cars = [...w.lot!.bodies.values()].filter((c) => l.near([c.state.x, c.state.y, c.state.z], 4) >= 0);
// The square of 64 m with the most parked cars in it.
let best = cars[0], most = 0;
for (const c of cars) { const n = cars.filter((d) => Math.abs(d.state.x - c.state.x) < 30 && Math.abs(d.state.z - c.state.z) < 30).length; if (n > most) { most = n; best = c; } }
const { x, z } = best.state, near = cars.filter((d) => Math.abs(d.state.x - x) < 28 && Math.abs(d.state.z - z) < 28), m = solids(w, x - 32, z - 32, x + 32, z + 32, false);
let r: any;
const build = ms(() => { r = gen.generateTileCache(m.positions, m.indices, { cs: MAN.cs, ch: MAN.ch, tileSize: +voxels, walkableRadius: 4, walkableHeight: 34, walkableClimb: 8, walkableSlopeAngle: 50, maxSimplificationError: 1.1, maxEdgeLen: 120, expectedLayersPerTile: 6, maxObstacles: 256 }); });
if (!r.success) { console.log(JSON.stringify({ id, voxels, failed: r.error })); process.exit(0); }
const q = new core.NavMeshQuery(r.navMesh, { maxNodes: 4096 }), v = (p: P3) => ({ x: p[0], y: p[1], z: p[2] }), body = bodyOf(w), step: number[] = [], calls: number[] = [];
const put: any[] = [], bads = new Map<string, number>(), SIGN = 1;
// Across each car, from one side to the other: through it before, round it after.
const count = { cars: near.length, 'refused': 0, 'way through a car before': 0, 'way through a car after': 0, 'no way after': 0 };
const across = (c: (typeof near)[0]): [P3, P3] => { const s = c.state, h = c.hulls[0].width + 1, X = Math.cos(s.yaw) * h, Z = -Math.sin(s.yaw) * h; return [[s.x + X, w.groundHeight(s.x + X, s.z + Z, s.y + 1), s.z + Z], [s.x - X, w.groundHeight(s.x - X, s.z - Z, s.y + 1), s.z - Z]]; };
const free = near.filter((c) => across(c).every((p) => !body(...p))), way = (a: P3, b: P3) => { const e = q.computePath(v(a), v(b), { halfExtents: { x: 0.8, y: 0.8, z: 0.8 } }); return e.success && e.path.length ? e.path.map((p: any) => [p.x, p.y, p.z] as P3) : null; };
const bad = () => { let through = 0, none = 0; for (const c of free) { const [a, b] = across(c), p = way(a, b); if (!p) none++; else if (walks(w, p, b, body)?.why === 'solid') through++; } return [through, none]; };
[count['way through a car before']] = bad();
for (const c of near) {
  const s = c.state;
  for (const h of c.hulls) {
    // The cache cuts an obstacle out as it is, without the width of whoever walks: so it is made wider by that here.
    const f = (h.front + h.back) / 2, o = r.tileCache.addBoxObstacle({ x: s.x + Math.sin(s.yaw) * f, y: s.y + (h.top + h.bottom) / 2, z: s.z + Math.cos(s.yaw) * f }, { x: h.width + 0.41, y: (h.top - h.bottom) / 2 + 0.3, z: Math.abs(h.back - h.front) / 2 + 0.41 }, SIGN * s.yaw);
    if (o.success) put.push(o.obstacle); else count.refused++;
  }
  let n = 0, all = 0, done = false;
  while (!done && n < 200) { all += ms(() => { const u = r.tileCache.update(r.navMesh); done = u.upToDate; if (!u.success) bads.set(core.statusToReadableString(u.status), (bads.get(core.statusToReadableString(u.status)) ?? 0) + 1); }); n++; }
  step.push(all); calls.push(n);
}
[count['way through a car after'], count['no way after']] = bad();
const p = (a: number[], k: number) => +[...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * k))].toFixed(2);
console.log(JSON.stringify({ failures: [...bads], sign: SIGN, id, voxels, window_m: 64, build_ms: Math.round(build), asked: free.length, ...count, 'a car, ms': { middle: p(step, 0.5), worst: p(step, 1) }, 'updates a car': { middle: p(calls, 0.5), worst: p(calls, 1) } }));
process.exit(0);
