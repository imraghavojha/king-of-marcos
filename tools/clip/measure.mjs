// Measures one recording: what is inside what, frame by frame. No thresholds about blame here but the few that say where a clip begins; the report is made in judge.mjs.
import { apply, cross } from './world.mjs';

export const DEEP = 0.03, HOVER = 0.04, LEAST = 3;
const HUMAN = { 0: 'hips', 1: 'belly', 2: 'belly', 3: 'chest', 4: 'neck', 5: 'head', 6: 'left shoulder', 7: 'left upper arm', 8: 'left forearm', 9: 'left hand', 10: 'left hand', 11: 'left hand', 12: 'left hand', 13: 'right shoulder', 14: 'right upper arm', 15: 'right forearm', 16: 'right hand', 17: 'right hand', 18: 'right hand', 19: 'right hand', 20: 'left thigh', 21: 'left shin', 22: 'left foot', 23: 'left foot', 24: 'right thigh', 25: 'right shin', 26: 'right foot', 27: 'right foot', 30: 'prop', 31: 'prop', 32: 'clothes', 33: 'clothes', 34: 'clothes', 35: 'clothes', 48: 'pack', 49: 'clothes', 50: 'gear', 51: 'clothes' };
const TAIL = { 0: 1, 1: 2, 2: 3, 3: 4, 4: 5, 7: 8, 8: 9, 14: 15, 15: 16, 20: 21, 21: 22, 22: 23, 24: 25, 25: 26, 26: 27 };
const GEAR = /^(held_|shield_|pack_|belt_|quiver|horse_tack|horse_barding|scarf|cape|banner)/;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const onLine = (p, a, b, lo = 0, hi = 1) => { const d = sub(b, a), l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, t = l < 1e-10 ? 0 : Math.max(lo, Math.min(hi, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / l)); return [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t]; };

/** The points of a body that are asked each frame, once for each shape: a corner of the skin and, in the middle of the limb under it, the place it hangs from. */
const plans = new WeakMap();
export function plan(rig, sort) {
  let p = plans.get(rig); if (p) return p; const { position: at, bone, weight, rest, parents, groups } = rig, human = sort !== 'horse' && sort !== 'dog', joints = rest.length / 3, joint = (b) => [rest[b * 3], rest[b * 3 + 1], rest[b * 3 + 2]];
  const main = new Uint8Array(at.length / 3), groupOf = new Uint8Array(at.length / 3); for (let v = 0; v < main.length; v++) { let k = 0; for (let j = 1; j < 4; j++) if (weight[v * 4 + j] > weight[v * 4 + k]) k = j; main[v] = bone[v * 4 + k]; } groups.forEach(([, from, n], i) => groupOf.fill(i, from, from + n));
  const partOf = (b) => { if (!human) { const y = rest[b * 3 + 1]; return y < 0.75 && !/x/.test('') ? 'leg' : b === 0 ? 'trunk' : 'trunk or neck'; } let q = b; while (q >= 28 && HUMAN[q] === undefined && parents[q] >= 0) q = parents[q]; return HUMAN[q] ?? 'body'; };
  const middle = (b) => { const m = [0, 0, 0]; let n = 0; for (let v = 0; v < main.length; v++) if (main[v] === b) { n++; for (let k = 0; k < 3; k++) m[k] += at[v * 3 + k]; } return n ? m.map((x) => x / n) : null; }, middles = new Map();
  const tail = (b) => { if (!middles.has(b)) middles.set(b, tailOf(b)); return middles.get(b); };
  const tailOf = (b) => { if (human && TAIL[b] !== undefined && TAIL[b] < joints) return joint(TAIL[b]); const kids = []; for (let i = 0; i < joints; i++) if (parents[i] === b) kids.push(i); if (kids.length) return joint(kids.sort((x, y) => dist(joint(y), joint(b)) - dist(joint(x), joint(b)))[0]); const own = middle(b); if (own) return own; const up = parents[b] >= 0 ? joint(parents[b]) : joint(b), j = joint(b), l = dist(j, up) || 1, r = human && b === 5 ? 0.14 : human ? 0.05 : 0.1; return b === 5 && human ? [j[0], j[1] + r, j[2] + 0.02] : j.map((v, k) => v + ((v - up[k]) / l) * r); };
  const own = groups.map(([name]) => /^(held_|shield_)/.test(name) ? name.replace('_', ' ') : GEAR.test(name) ? 'gear' : ''), cells = new Map(), samples = [];
  const axes = new Map(); groups.forEach(([, from, n], g) => { if (!/^(held|shield) /.test(own[g])) return; let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let v = from; v < from + n; v++) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], at[v * 3 + k]); hi[k] = Math.max(hi[k], at[v * 3 + k]); } const mid = lo.map((v, k) => (v + hi[k]) / 2), long = [0, 1, 2].sort((x, y) => hi[y] - lo[y] - hi[x] + lo[x])[0], a = [...mid], b = [...mid]; a[long] = lo[long] + 0.02; b[long] = hi[long] - 0.02; axes.set(g, [a, b]); });
  for (let v = 0; v < main.length; v++) {
    const b = main[v], g = groupOf[v], pos = [at[v * 3], at[v * 3 + 1], at[v * 3 + 2]], part = own[g] || partOf(b), axis = axes.get(g), anchor = axis ? onLine(pos, ...axis) : onLine(pos, joint(b), tail(b), 0.05, 0.95), size = /hand|foot|head/.test(part) ? 0.025 : human ? 0.045 : 0.09, d = dist(pos, anchor); if (d < 0.004) continue;
    const key = `${part} ${b} ${Math.round(pos[0] / size)} ${Math.round(pos[1] / size)} ${Math.round(pos[2] / size)}`, had = cells.get(key); if (!had) { const s = { v, b, part, anchor, d }; cells.set(key, s); samples.push(s); } else if (d > had.d) Object.assign(had, { v, b, part, anchor, d });
  }
  // Toes, hooves and paws hang from the ankle: the middle of a toe is so near the floor that the least sinking would put it on the other side.
  for (const s of samples) { let b = s.b; if (own[groupOf[s.v]]) continue; if (human) { if (b === 23) b = 22; if (b === 27) b = 26; if (b !== 22 && b !== 26) continue; } else { if (rest[b * 3 + 1] > 0.2) continue; while (parents[b] >= 0 && rest[b * 3 + 1] < 0.09) b = parents[b]; } s.anchor = joint(b); s.hang = b; s.d = dist([at[s.v * 3], at[s.v * 3 + 1], at[s.v * 3 + 2]], s.anchor); }
  // The line through the limbs: when it goes through something, the limb goes through it.
  const lines = []; if (human) for (const [b, t] of Object.entries(TAIL)) if (t < joints) lines.push({ b: +b, a: joint(+b), t: joint(t), part: partOf(+b) }); for (const [g, [a, b]] of axes) lines.push({ b: main[groups[g][1]], a, t: b, part: own[g] });
  const under = (b, q) => { for (let i = q; i >= 0; i = parents[i]) if (i === b) return true; return false; }; for (const l of lines) l.after = samples.filter((s) => (l.part.startsWith('held') || l.part.startsWith('shield') ? s.part === l.part : under(l.b, s.b) && s.part !== 'clothes'));
  // Soles: the lowest corners of each foot.
  const soles = { left: [], right: [] }; if (human) for (const [side, bones] of [['left', [22, 23]], ['right', [26, 27]]]) { const low = new Map(); for (let v = 0; v < main.length; v++) if (bones.includes(main[v]) && !own[groupOf[v]]) { const key = `${Math.round(at[v * 3] / 0.03)} ${Math.round(at[v * 3 + 2] / 0.03)}`; if (!low.has(key) || at[v * 3 + 1] < at[low.get(key) * 3 + 1]) low.set(key, v); } const least = Math.min(...[...low.values()].map((v) => at[v * 3 + 1])); soles[side] = [...low.values()].filter((v) => at[v * 3 + 1] < least + 0.025); }
  const skip = own.map((o) => o !== ''); p = { samples, lines, soles, main, groupOf, skip, human }; plans.set(rig, p); return p;
}
const move = (rows, o, b, p) => { const i = o + b * 12; return [rows[i] * p[0] + rows[i + 1] * p[1] + rows[i + 2] * p[2] + rows[i + 3], rows[i + 4] * p[0] + rows[i + 5] * p[1] + rows[i + 6] * p[2] + rows[i + 7], rows[i + 8] * p[0] + rows[i + 9] * p[1] + rows[i + 10] * p[2] + rows[i + 11]]; };
export function skin(rig, rows, o, v) { const out = [0, 0, 0], p = [rig.position[v * 3], rig.position[v * 3 + 1], rig.position[v * 3 + 2]]; let sum = 0; for (let k = 0; k < 4; k++) { const w = rig.weight[v * 4 + k]; if (!w) continue; sum += w; const q = move(rows, o, rig.bone[v * 4 + k], p); out[0] += q[0] * w; out[1] += q[1] * w; out[2] += q[2] * w; } return sum > 0.01 ? [out[0] / sum, out[1] / sum, out[2] / sum] : p; }
export const jointAt = (rig, rows, o, b) => move(rows, o, b, [rig.rest[b * 3], rig.rest[b * 3 + 1], rig.rest[b * 3 + 2]]);

/** A body as it stands in this picture. */
export function pose(rig, rows, o, sort) {
  const p = plan(rig, sort), pts = p.samples.map((s) => ({ s, p: skin(rig, rows, o, s.v), a: move(rows, o, s.hang ?? s.b, s.anchor) })), min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9]; const byS = new Map(); for (const q of pts) { byS.set(q.s, q); for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], q.p[k]); max[k] = Math.max(max[k], q.p[k]); } }
  return { p, pts, min, max, lines: p.lines.map((l) => ({ l, a: move(rows, o, l.b, l.a), b: move(rows, o, l.b, l.t), after: l.after.map((s) => byS.get(s)), before: null })) };
}
/** The posed skin as triangles near a box, in the form of World.near. Weapons and packs are left out. */
export function flesh(rig, rows, o, sort, min, max, who) {
  const p = plan(rig, sort), at = [], of = [], done = new Map(), get = (v) => { let q = done.get(v); if (!q) done.set(v, (q = skin(rig, rows, o, v))); return q; }, it = { key: `body ${who}`, name: who, body: true };
  for (let i = 0; i < rig.index.length; i += 3) { const a = rig.index[i]; if (p.skip[p.groupOf[a]] || p.main[a] >= 32 && p.main[a] <= 35 && p.human) continue; const t = [...get(a), ...get(rig.index[i + 1]), ...get(rig.index[i + 2])]; let out = false; for (let k = 0; k < 3 && !out; k++) out = Math.min(t[k], t[k + 3], t[k + 6]) > max[k] || Math.max(t[k], t[k + 3], t[k + 6]) < min[k]; if (out) continue; at.push(...t); of.push({ it, tri: i }); }
  return { count: of.length, at: Float64Array.from(at), of };
}

/** What of a body is behind a surface it hangs in front of. One entry for each limb and thing: { part, it, depth, at, n }. */
export function inside(body, tris) {
  const found = new Map(); if (!tris.count) return found; const cell = 0.25, grid = new Map(), T = tris.at;
  for (let i = 0; i < tris.count; i++) { const o = i * 9, lo = [], hi = []; for (let k = 0; k < 3; k++) { lo.push(Math.floor(Math.max(Math.min(T[o + k], T[o + k + 3], T[o + k + 6]), body.min[k] - 0.1) / cell)); hi.push(Math.floor(Math.min(Math.max(T[o + k], T[o + k + 3], T[o + k + 6]), body.max[k] + 0.1) / cell)); } for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const key = x * 73856093 ^ y * 19349663 ^ z * 83492791; const l = grid.get(key); if (l) l.push(i); else grid.set(key, [i]); } }
  let stamp = 0; const seen = new Uint32Array(tris.count);
  const through = (a, b) => { const hits = [], d = sub(b, a); stamp++; const lo = [0, 1, 2].map((k) => Math.floor(Math.min(a[k], b[k]) / cell)), hi = [0, 1, 2].map((k) => Math.floor(Math.max(a[k], b[k]) / cell)); for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const l = grid.get(x * 73856093 ^ y * 19349663 ^ z * 83492791); if (!l) continue; for (const i of l) { if (seen[i] === stamp) continue; seen[i] = stamp; const h = cross(a, d, T, i * 9); if (h) hits.push({ ...h, it: tris.of[i].it, tri: tris.of[i].tri }); } } return hits.sort((p, q) => p.t - q.t); };
  const put = (part, it, depth, at, n, more) => { const key = `${part}|${it.key}`, had = found.get(key); if (!had) found.set(key, { part, it, depth, at, n, points: 1, ...more }); else { had.points++; if (depth > had.depth) Object.assign(had, { depth, at, n, ...more }); } };
  const side = (p, at, n) => (p[0] - at[0]) * n[0] + (p[1] - at[1]) * n[1] + (p[2] - at[2]) * n[2];
  for (const q of body.pts) {
    const hits = through(q.a, q.p); if (!hits.length) continue; const byThing = new Map(); for (const h of hits) { const l = byThing.get(h.it); if (l) l.push(h); else byThing.set(h.it, [h]); }
    for (const [it, all] of byThing) {
      const list = all.filter((h, i) => !i || h.t - all[i - 1].t > 1e-5), one = list[0], two = list[list.length - 1], P = (h) => q.a.map((v, k) => v + (q.p[k] - v) * h.t), at = P(one); let depth = Math.abs(side(q.p, at, one.n));
      if (list.length % 2 === 0) { const end = P(two), dot = one.n[0] * two.n[0] + one.n[1] * two.n[1] + one.n[2] * two.n[2], back = Math.abs(side(q.a, end, two.n)); if (Math.abs(dot) > 0.8) depth = Math.min(depth, back); else { const mid = at.map((v, k) => (v + end[k]) / 2); depth = Math.min(depth, back, 2 * Math.min(Math.abs(side(mid, at, one.n)), Math.abs(side(mid, end, two.n)))); } }
      put(q.s.part, it, depth, at, one.n, { tri: one.tri });
    }
  }
  // A limb whose bone goes through: the shorter way out is what is left of it on either side.
  for (const l of body.lines) for (const h of through(l.a, l.b)) { const at = l.a.map((v, k) => v + (l.b[k] - v) * h.t), dir = side(l.b, at, h.n) > 0 ? 1 : -1; let far = 0, back = 0; for (const q of l.after) if (dist(q.p, at) < 0.9) far = Math.max(far, side(q.p, at, h.n) * dir); for (const q of body.pts) if (dist(q.p, at) < 0.9) back = Math.max(back, -side(q.p, at, h.n) * dir); put(l.l.part, h.it, Math.min(far, back), at, h.n, { through: true, tri: h.tri }); }
  return found;
}
/** Is a point inside something closed? Looked at from the point into eight directions: from inside, one sees the backs of the triangles. */
const AROUND = [[1, 0.13, 0.07], [-1, 0.11, -0.05], [0.09, 0.07, 1], [-0.06, 0.12, -1], [0.7, 0.6, 0.7], [-0.7, 0.5, 0.7], [0.65, -0.5, -0.7], [-0.7, -0.6, -0.65]];
export function closed(world, p, reach, skip) { let backs = 0, near = 1e9, who = null; for (const d of AROUND) { const h = world.first(p, p.map((v, k) => v + d[k] * reach), skip); if (!h || h.face > 0) continue; backs++; if (h.t * reach < near) { near = h.t * reach; who = h; } } return backs >= 7 ? { depth: near, hit: who } : null; }

/** Height of the drawn floor under a point: the highest not more than `up` above it. */
export function floor(tris, p, up, down) { let best = null; const T = tris.at; for (let i = 0; i < tris.count; i++) { const o = i * 9; if (Math.min(T[o], T[o + 3], T[o + 6]) > p[0] || Math.max(T[o], T[o + 3], T[o + 6]) < p[0] || Math.min(T[o + 2], T[o + 5], T[o + 8]) > p[2] || Math.max(T[o + 2], T[o + 5], T[o + 8]) < p[2]) continue; const h = cross([p[0], p[1] + up, p[2]], [0, -(up + down), 0], T, o); if (h && Math.abs(h.n[1]) > 0.5) { const y = p[1] + up - h.t * (up + down); if (!best || y > best.y) best = { y, it: tris.of[i].it }; } } return best; }

/** A rigid thing in the form of a posed body: its corners, each hanging from the thing's long middle. */
const stiff = new WeakMap();
export function solidPoints(it, grid, part) {
  const { shape, matrix } = it, key = `${grid}`; let s = stiff.get(shape); if (!s || s.key !== key) { const { min, max } = shape.box, mid = [(min.x + max.x) / 2, (min.y + max.y) / 2, (min.z + max.z) / 2], size = [max.x - min.x, max.y - min.y, max.z - min.z], long = [0, 1, 2].sort((a, b) => size[b] - size[a])[0], a = [...mid], b = [...mid], end = size[long] / 2 - Math.min(size[(long + 1) % 3], size[(long + 2) % 3]) / 2; a[long] -= end; b[long] += end; const cells = new Map(), p = shape.position; for (let v = 0; v < p.length; v += 3) { const q = [p[v], p[v + 1], p[v + 2]], anchor = onLine(q, a, b), d = dist(q, anchor), c = q.map((x) => Math.round(x / grid)).join(); if (!cells.has(c) || cells.get(c).d < d) cells.set(c, { q, anchor, d }); } let list = [...cells.values()]; if (list.length > 600) { const k = list.length / 600; list = Array.from({ length: 600 }, (_, i) => list[Math.floor(i * k)]); } s = { key, list, a, b }; stiff.set(shape, s); }
  const e = matrix.elements, min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9], pts = s.list.map(({ q, anchor }) => { const p = apply(e, q); for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p[k]); max[k] = Math.max(max[k], p[k]); } return { s: { part }, p, a: apply(e, anchor) }; });
  return { pts, min, max, lines: [{ l: { part }, a: apply(e, s.a), b: apply(e, s.b), after: pts }] };
}
