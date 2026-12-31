// Experiment D: walls that can break as obstacles of Detour's TileCache. The level is built without them, each is cut out, and taken away when it breaks.
// node … walls.ts <mission> [voxels a tile] [metres of the window]
import { MAN, type P3 } from './candidates.ts';
import { bodyOf, metres, walks } from './judge.ts';
import { Mesh, ms, open, panel, solids } from './level.ts';
import { panelShapes } from '../../../src/physics/shapes.ts';
const PKG = (process.env.NAV_PKG ?? '/tmp/reuse-d/pkg') + '/node_modules/@recast-navigation/', core: any = await import(PKG + 'core/dist/index.mjs'), gen: any = await import(PKG + 'generators/dist/index.mjs');
await core.init();
// The wrapper gives the builder of a tile 32 kB, which a tile of 96 voxels does not fit in. The size is no option of it.
const Small = core.Raw.RecastLinearAllocator;
core.Raw.RecastLinearAllocator = function () { return new Small(4 << 20); };
const [id, voxels = '48', side = '48'] = process.argv.slice(2), g = await open(id), w = g.world, l = g.land, R = +side / 2;
const wall = (i: number) => { const { panel: p, owner } = w.boxes[i]; return owner === i && w.active(i) && !p.furnishing && !p.outline && ['wall', 'partition'].includes(p.kind) && Math.abs(p.pitch) < 0.01 && Number.isFinite(p.health); };
// The square with the most ground of ours in it.
const by = new Map<string, number>();
for (let i = 0; i < l.count; i++) { const k = Math.round(l.x[i] / R) * R + ',' + Math.round(l.z[i] / R) * R; by.set(k, (by.get(k) ?? 0) + 1); }
const [x, z] = [...by].sort((a, b) => b[1] - a[1])[0][0].split(',').map(Number), boxes = w.boxes, here = (i: number, more = 0) => { const p = boxes[i].panel, r = Math.hypot(p.half[0], p.half[2]) + more; return Math.abs(p.center[0] - x) < R + r && Math.abs(p.center[2] - z) < R + r; };
w.boxes = []; const m: Mesh = solids(w, x - R, z - R, x + R, z + R, true); w.boxes = boxes;
const mine: number[] = [];
for (let i = 0; i < boxes.length; i++) if (here(i) && w.active(i)) { if (wall(i)) mine.push(i); else panel(w, m, i); }
let r: any;
const build = ms(() => { r = gen.generateTileCache(m.positions, m.indices, { cs: MAN.cs, ch: MAN.ch, tileSize: +voxels, walkableRadius: 3, walkableHeight: 34, walkableClimb: 8, walkableSlopeAngle: 50, maxSimplificationError: 1.1, maxEdgeLen: 120, expectedLayersPerTile: 12, maxObstacles: 8192 }); });
if (!r.success) { console.log(JSON.stringify({ id, voxels, failed: r.error })); process.exit(0); }
const fails = new Map<string, number>(), settle = () => { let n = 0, all = 0, worst = 0, done = false; while (!done && n < 4000) { const t = ms(() => { const u = r.tileCache.update(r.navMesh); done = u.upToDate; if (!u.success) { const k = core.statusToReadableString(u.status); fails.set(k, (fails.get(k) ?? 0) + 1); } }); all += t; worst = Math.max(worst, t); n++; } return { n, all, worst }; };
const polys = () => { let n = 0; for (let i = 0; i < r.navMesh.getMaxTiles(); i++) n += r.navMesh.getTile(i).header()?.polyCount() ?? 0; return n; }, base = polys();
// How much of the floor is in it at all, by our squares inside the window.
const cover = (nm: any) => { const q = new core.NavMeshQuery(nm, { maxNodes: 64 }); let n = 0, on = 0; for (let i = 0; i < l.count; i++) if (Math.abs(l.x[i] - x) < R - 1 && Math.abs(l.z[i] - z) < R - 1) { n++; if (q.findNearestPoly({ x: l.x[i], y: l.y[i], z: l.z[i] }, { halfExtents: { x: 0.6, y: 0.5, z: 0.6 } }).nearestRef) on++; } return `${on} of ${n}`; };
const floor = cover(r.navMesh);
if (process.env.TELL === 'floor') { const t = gen.generateTiledNavMesh(m.positions, m.indices, { cs: MAN.cs, ch: MAN.ch, tileSize: +voxels, walkableRadius: 3, walkableHeight: 34, walkableClimb: 8, walkableSlopeAngle: 50, maxSimplificationError: 1.1, maxEdgeLen: 120 }); console.log(JSON.stringify({ id, voxels, layers: r.tileCache.raw.getTileCount?.() ?? null, 'floor in the cache': floor, 'floor in a plain navmesh of the same triangles': t.success ? cover(t.navMesh) : t.error })); process.exit(0); }
const held = new Map<number, any[]>(); let refused = 0, asked = 0;
const q0 = new core.NavMeshQuery(r.navMesh, { maxNodes: 8192 }), free0 = new Set<number>();
for (const i of mine) { const { panel: p, c: C, s: S } = boxes[i], foot = p.center[1] - p.half[1], at = (d: number) => { const X = p.center[0] + S * d, Z = p.center[2] + C * d; return { x: X, y: w.groundHeight(X, Z, foot + 0.6), z: Z }; }, e = q0.computePath(at(1.6), at(-1.6), { halfExtents: { x: 0.8, y: 0.8, z: 0.8 } }); if (e.success && e.path.length && e.path.length < 4 && Math.hypot(e.path.at(-1).x - at(-1.6).x, e.path.at(-1).z - at(-1.6).z) < 0.8) free0.add(i); }
const put = ms(() => { for (const i of mine) { const list: any[] = []; for (const d of panelShapes(boxes[i].panel, false) as any[]) {
  // From just under its own floor to well under the next one: the top of a wall is where the feet of the storey above are.
  const e = d.shape.halfExtents, h = { x: e.x, y: Math.max(0.05, e.y - 0.15), z: e.z }, t = { x: d.translation.x, y: d.translation.y - 0.25, z: d.translation.z };
  // An obstacle may touch eight tiles at most (DT_MAX_TOUCHED_TILES), and every storey counts. So long walls go in as pieces of two metres.
  const yaw = boxes[i].panel.yaw, parts = Math.ceil(h.x / 1), wide = h.x / parts;
  for (let k = 0; k < parts; k++) {
    const u = -h.x + wide * (2 * k + 1), at = { x: t.x + Math.cos(yaw) * u, y: t.y, z: t.z - Math.sin(yaw) * u }, half = { x: wide + 0.31, y: h.y, z: h.z + 0.31 };
    asked++;
    // The queue of requests holds 64: it has to be emptied before the next ones.
    let o = r.tileCache.addBoxObstacle(at, half, yaw);
    if (!o.success) { settle(); o = r.tileCache.addBoxObstacle(at, half, yaw); }
    if (o.success) list.push(o.obstacle); else refused++;
  }
} held.set(i, list); } settle(); });
const cutPolys = polys();
const q = new core.NavMeshQuery(r.navMesh, { maxNodes: 8192 }), v = (p: P3) => ({ x: p[0], y: p[1], z: p[2] }), way = (a: P3, b: P3) => { const e = q.computePath(v(a), v(b), { halfExtents: { x: 0.8, y: 0.8, z: 0.8 }, maxPathPolys: 1024, maxStraightPathPoints: 512 }); const p = e.success ? e.path.map((c: any) => [c.x, c.y, c.z] as P3) : null; return p?.length && Math.hypot(p.at(-1)![0] - b[0], p.at(-1)![2] - b[2]) < 0.8 ? p : null; };
const body = bodyOf(w), fx: any = { events: [], random: () => 0.5, crush: () => {} }, all: number[] = [], worst: number[] = [], calls: number[] = [], n = { walls: 0, 'really open': 0, 'library open': 0, 'open before it broke': 0, 'open without any walls': 0 };
for (const i of mine) {
  if (n.walls >= 40) break;
  const { panel: p, c: C, s: S } = boxes[i], foot = p.center[1] - p.half[1];
  if (!w.active(i) || p.half[0] < 0.6 || p.half[1] < 0.9 || !here(i, -4)) continue;
  const place = (d: number): P3 => { const X = p.center[0] + S * d, Z = p.center[2] + C * d; return [X, w.groundHeight(X, Z, foot + 0.6), Z]; }, a = place(1.6), b = place(-1.6);
  if (Math.abs(a[1] - foot) > 0.4 || Math.abs(b[1] - foot) > 0.4 || body(...a) || body(...b) || l.near(a, 1) < 0 || l.near(b, 1) < 0 || !walks(w, [a, b], b, body)) continue;
  n.walls++;
  if (free0.has(i)) n['open without any walls']++;
  const short = () => { const e = way(a, b); return !!e && metres(e) < 6; };
  if (short()) n['open before it broke']++;
  const stood = mine.filter((k) => w.active(k));
  w.damage(fx, i, Infinity, [0, 0, 0], p.center);
  let took = 0, high = 0, k = 0;
  for (const j of stood) if (!w.active(j)) for (const o of held.get(j)!) { took += ms(() => { if (!r.tileCache.removeObstacle(o).success) { settle(); if (!r.tileCache.removeObstacle(o).success) refused++; } }); }
  const s = settle(); took += s.all; high = s.worst; k = s.n;
  all.push(took); worst.push(high); calls.push(k);
  if (!walks(w, [a, b], b, bodyOf(w))) { n['really open']++; if (short()) n['library open']++; else if (process.env.TELL) { const near = mine.filter((j) => w.active(j) && Math.hypot(boxes[j].panel.center[0] - p.center[0], boxes[j].panel.center[2] - p.center[2]) < p.half[0] + boxes[j].panel.half[0] + 0.4 && Math.abs(boxes[j].panel.center[1] - p.center[1]) < 1.5).length; console.log(JSON.stringify({ still: p.center.map((c) => +c.toFixed(1)), half: p.half.map((c) => +c.toFixed(2)), neighbours: near, way: way(a, b)?.length ?? null })); } }
}
const p = (a: number[], k: number) => a.length ? +[...a].sort((c, d) => c - d)[Math.min(a.length - 1, Math.floor(a.length * k))].toFixed(2) : null;
console.log(JSON.stringify({ id, voxels, window_m: +side, at: [x, z], build_ms: Math.round(build), 'floor in it': floor, polygons: [base, cutPolys, polys()], 'breakable walls': mine.length, obstacles: asked, refused, 'putting them in, ms': Math.round(put), failures: [...fails], ...n, 'a break, ms': { middle: p(all, 0.5), worst: p(all, 1) }, 'worst single update, ms': p(worst, 1), 'updates a break': { middle: p(calls, 0.5), worst: p(calls, 1) } }));
process.exit(0);
