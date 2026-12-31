// Experiment D, step 4: local avoidance alone. Real places, one body for all (Walker.slide, Rapier, 0.29 m, and the others as bodies in his way), only the wanted step comes from the one or the other.
// node … meet.ts <mission> <door|stream|corridor|bus> (stream: a door that all go through the same way) <ours|recast|navcat> [which place] [men a side] [metres a second] [cap: nobody is faster than that | sep=<weight of keeping apart>]
import { writeFileSync } from 'node:fs';
import { Crowd, Flow } from '../../../src/sim/navigation.ts';
import { emptySoldiers } from '../../../src/sim/state.ts';
import { addVehicle } from '../../../src/sim/vehicles.ts';
import { outline } from '../../../src/shared/vehicle.ts';
import { STEP } from '../../../src/shared/over.ts';
import { Walker } from '../../../src/physics/walker.ts';
import { Cut, MAN, navcat, recast, type P3 } from './candidates.ts';
import { bodyOf, walks } from './judge.ts';
import { open, tiles } from './level.ts';
const [id, asked, who, nth = '0', side = '8', speed = '3', how = ''] = process.argv.slice(2), scene = asked === 'stream' ? 'door' : asked, oneWay = asked === 'stream' || asked === 'bus', g = await open(id, process.env.ACT), w = g.world, l = g.land, W = new Walker(w), body = bodyOf(w), V = +speed, dt = 1 / 30;
const floor = (x: number, y: number, z: number): P3 => [x, w.groundHeight(x, z, y + STEP), z], line = (c: P3, n: [number, number], far: number) => { const a = floor(c[0] + n[0] * far, c[1], c[2] + n[1] * far), b = floor(c[0] - n[0] * far, c[1], c[2] - n[1] * far); return Math.abs(a[1] - c[1]) < 0.5 && Math.abs(b[1] - c[1]) < 0.5 && !walks(w, [a, c], c, body) && !walks(w, [c, b], b, body); };
const free = (c: P3, u: [number, number]) => { let n = 0; for (const s of [1, -1]) for (let d = 0.05; d < 3; d += 0.05) { if (W.blocked(c[0] + u[0] * d * s, c[1], c[2] + u[1] * d * s, 0.02, 1.7)) break; n += 0.05; } return n; };
// Where it happens: the middle, the way through it, and how wide it is.
const places: { c: P3; n: [number, number]; wide: number }[] = [];
if (scene === 'door') for (let i = 0; i < w.boxes.length && places.length < 12; i++) {
  const { panel: p, c, s } = w.boxes[i], o = p.opening;
  if (!o || !w.active(i) || o[2] - o[0] < 0.85 || o[2] - o[0] > 1.15 || o[3] - o[1] < 1.9 || o[1] + p.half[1] > 0.3 || p.kind === 'floor') continue;
  const u = (o[0] + o[2]) / 2, y = p.center[1] - p.half[1], m = floor(p.center[0] + c * u, y, p.center[2] - s * u), n: [number, number] = [s, c];
  if (l.near(m, 2) >= 0 && line(m, n, 3.5) && !places.some((q) => Math.hypot(q.c[0] - m[0], q.c[2] - m[2]) < 6)) places.push({ c: m, n, wide: +(o[2] - o[0]).toFixed(2) });
}
if (scene === 'corridor') for (let i = 0; i < w.boxes.length && places.length < 12; i++) {
  const { panel: p, c, s } = w.boxes[i];
  if (!w.active(i) || !['wall', 'partition'].includes(p.kind) || p.half[0] < 1.5 || p.furnishing) continue;
  for (const d of [0.95, -0.95]) {
    const m = floor(p.center[0] + s * d, p.center[1] - p.half[1], p.center[2] + c * d), n: [number, number] = [c, -s], u: [number, number] = [s, c];
    if (Math.abs(m[1] - (p.center[1] - p.half[1])) > 0.4 || l.near(m, 2) < 0 || places.some((q) => Math.hypot(q.c[0] - m[0], q.c[2] - m[2]) < 8)) continue;
    const f = [-3, -1.5, 0, 1.5, 3].map((k) => free([m[0] + n[0] * k, m[1], m[2] + n[1] * k], u));
    if (f.every((k) => k > 1.35 && k < 1.95) && line(m, n, 6)) places.push({ c: m, n, wide: +Math.min(...f).toFixed(2) });
  }
}
if (scene === 'bus') for (let k = 0; k < l.of[g.s.step].length && places.length < 4; k += 41) { const m = l.point(l.of[g.s.step][k]) as P3; if (places.some((q) => Math.hypot(q.c[0] - m[0], q.c[2] - m[2]) < 25)) continue; if ([0, 1, 2, 3].every((a) => line(m, [Math.sin(a * 0.785), Math.cos(a * 0.785)], 13))) places.push({ c: m, n: [0, 1], wide: 12.2 }); }
const at = places[+nth];
if (!at) { console.log(JSON.stringify({ id, scene, who, nth, none: places.length })); process.exit(0); }
const { c: mid, n } = at;
if (scene === 'bus') addVehicle(g, 'bus', [...mid], Math.PI / 2);
// The men stand on the ground of either side, a metre from each other. Each wants to where one of the others stood. With the bus all forty come from one side.
const spots = (s: number, many: number): P3[] => { const from = scene === 'bus' ? 6 : scene === 'door' ? 1.6 : 4.5, a = floor(mid[0] + n[0] * (from + 1) * s, mid[1], mid[2] + n[1] * (from + 1) * s), out: P3[] = [], k = l.spread(l.near(a, 3), 40); for (let i = 0; i < k && out.length < many; i++) { const p = l.point(l.reached[i]) as P3, d = ((p[0] - mid[0]) * n[0] + (p[2] - mid[2]) * n[1]) * s; if (d > from && Math.abs(p[1] - mid[1]) < 1.2 && !body(...p)) out.push(p); } return out; };
const A = spots(1, scene === 'bus' ? 40 : oneWay ? +side * 2 : +side), B = spots(-1, scene === 'bus' ? 40 : oneWay ? +side * 2 : +side), men = (oneWay ? A.map((a, i) => ({ a, b: B[(i * 7) % B.length] })) : [...A.map((a, i) => ({ a, b: B[i % B.length] })), ...B.map((b, i) => ({ a: b, b: A[i % A.length] }))]).map((m) => ({ ...m, p: [...m.a] as P3, done: -1, run: 0, worst: 0, trail: [] as P3[] }));
// ---- who says where to
type Steer = (t: number) => ([number, number] | null)[];
const b = emptySoldiers(64) as any; b.count = men.length;
const share = () => men.forEach((m, i) => { b.id[i] = i + 1; [b.x[i], b.y[i], b.z[i]] = m.done >= 0 ? [9e4 + i * 9, 0, 0] : m.p; });
share();
let steer: Steer;
if (who === 'ours') {
  // army.ts: the next square of the field, the push of the crowd on top of the legs, and round trunks nothing here.
  const c = new Crowd(), flows = men.map(() => new Flow());
  steer = () => { c.buckets.fill(-1); men.forEach((m, i) => { if (m.done < 0) c.insert(i, m.p[0], m.p[2]); }); return men.map((m, i) => { if (m.done >= 0) return null; const f = flows[i], [x, y, z] = m.p; f.update(w, ...m.b); const k = f.next(x, z, w, y); let dx = m.b[0] - x, dz = m.b[2] - z; if (k >= 0) { f.toward(k, x, z); dx = f.turnX - x; dz = f.turnZ - z; } const d = Math.max(0.05, Math.hypot(dx, dz)); c.avoid({ view: b } as never, i, x, z, 0.86); const q = (v: number) => Math.max(-3, Math.min(3, v * 5)); return [(dx / d) * V + q(c.dx), (dz / d) * V + q(c.dz)]; }); };
} else {
  const o = { ...MAN, radius: 0.3, tile: 64 }, size = 6.4, list = tiles(g, size).filter(([a, e]) => Math.abs((a + 0.5) * size - mid[0]) < 32 && Math.abs((e + 0.5) * size - mid[2]) < 32), C = await (who === 'recast' ? recast : navcat)(list, o), cut = new Cut(w, size, 1);
  for (const [a, e] of list) { const m = cut.mesh(a, e); for (const v of g.s.vehicles) if (scene === 'bus') { const h = outline[v.kind], f = (h.back - h.front) / 2, yaw = v.yaw; m.box({ x: h.wide, y: (h.top - h.low) / 2, z: (h.front + h.back) / 2 }, { x: v.position[0] + Math.sin(yaw) * f, y: v.position[1] + (h.top + h.low) / 2, z: v.position[2] + Math.cos(yaw) * f }, { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }); } C.tile(a, e, m); }
  // As the documentation of DetourCrowd has it: seen as far as 12 radii, ways straightened over 30, the finest sampling, and it keeps apart.
  const par = { radius: 0.31, height: 1.7, maxAcceleration: 20, maxSpeed: V, collisionQueryRange: 0.31 * 12, pathOptimizationRange: 0.31 * 30, separationWeight: how.startsWith('sep=') ? +how.slice(4) : 2, updateFlags: 31, obstacleAvoidanceType: 3 };
  if (who === 'recast') {
    const { core, nm } = C.raw, q = C.raw.query(), k = new core.Crowd(nm, { maxAgents: 64, maxAgentRadius: 0.5 }), v = (p: P3) => ({ x: p[0], y: p[1], z: p[2] }), near = (p: P3) => q.findClosestPoint(v(p), { halfExtents: { x: 1, y: 1, z: 1 } }).point, us = men.map((m) => { const u = k.addAgent(near(m.a), par); u.requestMoveTarget(near(m.b)); return u; });
    steer = () => { us.forEach((u: any, i: number) => { if (men[i].done >= 0) { if (u) { k.removeAgent(u); us[i] = null; } return; } men[i].p.forEach((e, j) => u.raw.set_npos(j, j === 1 ? u.position().y : e)); }); k.update(dt); return us.map((u: any, i: number) => { if (!u) return null; const p = u.position(); return [(p.x - men[i].p[0]) / dt, (p.z - men[i].p[2]) / dt]; }); };
  } else {
    const { n: N, blocks, nm } = C.raw, K = blocks.crowd, k = K.create(0.5), F = N.DEFAULT_QUERY_FILTER, near = (p: P3) => N.findNearestPoly(N.createFindNearestPolyResult(), nm, p, [1, 1, 1], F), us: (string | null)[] = men.map((m) => { const u = K.addAgent(k, nm, [...near(m.a).position], { ...par, queryFilter: F }), e = near(m.b); K.requestMoveTarget(k, u, e.nodeRef, [...e.position]); return u; });
    steer = () => { us.forEach((u, i) => { if (!u) return; if (men[i].done >= 0) { K.removeAgent(k, u); us[i] = null; return; } const p = k.agents[u].position; p[0] = men[i].p[0]; p[2] = men[i].p[2]; }); K.update(k, nm, dt); return us.map((u, i) => { if (!u) return null; const p = k.agents[u].position; return [(p[0] - men[i].p[0]) / dt, (p[2] - men[i].p[2]) / dt]; }); };
  }
}
(w as any).soldiers = b;
let close = 0, longClose = 0, cost = 0, ticks = 0; const beside = new Map<string, number>(), limit = scene === 'bus' ? 40 : 20;
for (let t = 0; t < limit * 30 * 1.5 && men.some((m) => m.done < 0); t++, ticks++) {
  const t0 = performance.now(), want = steer(t); cost += performance.now() - t0;
  men.forEach((m, i) => {
    if (m.done >= 0) return;
    let [vx, vz] = want[i]!; const s = Math.hypot(vx, vz), top = how === 'cap' ? V : V * 1.4; if (s > top) { vx *= top / s; vz *= top / s; }
    b.x[i] = 9e4; // Not in his own way.
    const r = W.slide({ id: -1, position: m.p } as never, vx * dt, vz * dt, 0.29, 1.7), y = w.groundHeight(r.x, r.z, m.p[1] + STEP);
    if (y > m.p[1] - 0.6) m.p = [r.x, y, r.z];
    [b.x[i], b.y[i], b.z[i]] = m.p;
    m.trail.push([...m.p]);
    const was = m.trail[m.trail.length - 31]; m.run = was && Math.hypot(m.p[0] - was[0], m.p[2] - was[2]) < 0.15 ? m.run + 1 : 0; m.worst = Math.max(m.worst, m.run ? m.run + 30 : 0);
    if (Math.hypot(m.p[0] - m.b[0], m.p[2] - m.b[2]) < 1.2) m.done = t;
  });
  for (let i = 0; i < men.length; i++) for (let j = 0; j < i; j++) { const k = i + ' ' + j; if (men[i].done < 0 && men[j].done < 0 && Math.hypot(men[i].p[0] - men[j].p[0], men[i].p[2] - men[j].p[2]) < 0.45) { const c = (beside.get(k) ?? 0) + 1; beside.set(k, c); close++; longClose = Math.max(longClose, c); } else beside.delete(k); }
  share();
}
const inTime = men.filter((m) => m.done >= 0 && m.done <= limit * 30).length, ends = men.map((m) => m.done).filter((d) => d >= 0).sort((x, y) => x - y);
console.log(JSON.stringify({ id, scene: asked, who, how, nth: +nth, of: places.length, at: mid.map((v) => +v.toFixed(1)), wide: at.wide, men: men.length, 'there in time': inTime, 'last after, s': ends.length === men.length ? +(ends.at(-1)! / 30).toFixed(1) : null, 'middle, s': ends.length ? +(ends[ends.length >> 1] / 30).toFixed(1) : null, 'stood longer than a second': men.filter((m) => m.worst > 30).length, 'longest stand, s': +(Math.max(...men.map((m) => m.worst)) / 30).toFixed(1), 'closer than 45 cm, ticks in a row': longClose, 'steering, ms a tick': +(cost / ticks).toFixed(3) }));
writeFileSync(`/tmp/reuse-d/out/trail-${id}-${asked}-${who}-${nth}${how && '-' + how}.json`, JSON.stringify({ mid, n, wide: at.wide, men: men.map((m) => ({ a: m.a, b: m.b, done: m.done, trail: m.trail.map((p) => p.map((v) => +v.toFixed(2))) })) }));
process.exit(0);
