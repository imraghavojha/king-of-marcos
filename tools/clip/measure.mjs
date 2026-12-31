// Measures one recording: what is inside what, frame by frame. No thresholds about blame here but the few that say where a clip begins; the report is made in judge.mjs.
import { apply, cross } from './world.mjs';

export const DEEP = 0.03, HOVER = 0.04, LEAST = 3;
const HUMAN = { 0: 'hips', 1: 'belly', 2: 'belly', 3: 'chest', 4: 'neck', 5: 'head', 6: 'left shoulder', 7: 'left upper arm', 8: 'left forearm', 9: 'left hand', 10: 'left hand', 11: 'left hand', 12: 'left hand', 13: 'right shoulder', 14: 'right upper arm', 15: 'right forearm', 16: 'right hand', 17: 'right hand', 18: 'right hand', 19: 'right hand', 20: 'left thigh', 21: 'left shin', 22: 'left foot', 23: 'left foot', 24: 'right thigh', 25: 'right shin', 26: 'right foot', 27: 'right foot', 30: 'prop', 31: 'prop', 32: 'clothes', 33: 'clothes', 34: 'clothes', 35: 'clothes', 48: 'pack', 49: 'clothes', 50: 'gear', 51: 'clothes' };
const TAIL = { 0: 1, 1: 2, 2: 3, 3: 4, 4: 5, 7: 8, 8: 9, 14: 15, 15: 16, 20: 21, 21: 22, 22: 23, 24: 25, 25: 26, 26: 27 };
const GEAR = /^(held_|shield_|pack_|belt_|quiver|horse_tack|horse_barding|scarf|cape|banner)/;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const onLine = (p, a, b, lo = 0, hi = 1) => { const d = sub(b, a), l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, t = l < 1e-10 ? 0 : Math.max(lo, Math.min(hi, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / l)); return [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t]; };

/** The line along the longest way through a thing: a spear leans in the resting hand, no side of its box runs along it, and its shaft has corners only at its ends. */
function longest(at, from, n) {
  const mid = [0, 0, 0], C = new Float64Array(9); for (let v = from; v < from + n; v++) for (let k = 0; k < 3; k++) mid[k] += at[v * 3 + k] / n; for (let v = from; v < from + n; v++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) C[j * 3 + k] += (at[v * 3 + j] - mid[j]) * (at[v * 3 + k] - mid[k]);
  let d = [0.31, 0.83, 0.46]; for (let i = 0; i < 60; i++) { const q = [0, 1, 2].map((j) => C[j * 3] * d[0] + C[j * 3 + 1] * d[1] + C[j * 3 + 2] * d[2]), l = Math.hypot(...q) || 1; d = q.map((x) => x / l); }
  let lo = 1e9, hi = -1e9; for (let v = from; v < from + n; v++) { const t = (at[v * 3] - mid[0]) * d[0] + (at[v * 3 + 1] - mid[1]) * d[1] + (at[v * 3 + 2] - mid[2]) * d[2]; lo = Math.min(lo, t); hi = Math.max(hi, t); } const inset = Math.min(0.02, (hi - lo) / 4); return [mid.map((x, k) => x + d[k] * (lo + inset)), mid.map((x, k) => x + d[k] * (hi - inset))];
}
/** The bar of a door or a rifle made of boxes has corners at its ends only and goes through a head without one of them inside: every 4 cm of its longer edges is asked too. */
function between(at, index, from, to) {
  const out = [], had = new Set(); for (let i = from; i < to; i++) { const a = index[i], b = index[i % 3 === 2 ? i - 2 : i + 1], key = a < b ? a * 1e6 + b : b * 1e6 + a; if (had.has(key)) continue; had.add(key); const p = [at[a * 3], at[a * 3 + 1], at[a * 3 + 2]], d = [at[b * 3] - p[0], at[b * 3 + 1] - p[1], at[b * 3 + 2] - p[2]], n = Math.floor(Math.hypot(...d) / 0.04); for (let k = 1; k < n; k++) out.push(p.map((v, j) => v + (d[j] * k) / n)); } return out;
}
/** The points of a body that are asked each frame, once for each shape: a corner of the skin and, in the middle of the limb under it, the place it hangs from. */
const plans = new WeakMap();
export function plan(rig, sort) {
  let p = plans.get(rig); if (p) return p; const { position: at, bone, weight, rest, parents, groups } = rig, human = sort !== 'horse' && sort !== 'dog', joints = rest.length / 3, joint = (b) => [rest[b * 3], rest[b * 3 + 1], rest[b * 3 + 2]];
  const main = new Uint8Array(at.length / 3), groupOf = new Uint8Array(at.length / 3); for (let v = 0; v < main.length; v++) { let k = 0; for (let j = 1; j < 4; j++) if (weight[v * 4 + j] > weight[v * 4 + k]) k = j; main[v] = bone[v * 4 + k]; } groups.forEach(([, from, n], i) => groupOf.fill(i, from, from + n));
  // The bones of an animal that lead to a hoof or paw. Its tail comes low as well, but not to the floor.
  const legs = new Set(); if (!human) for (let i = 0; i < joints; i++) if (rest[i * 3 + 1] < 0.3 && main.includes(i)) for (let q = i; q > 0 && rest[q * 3 + 1] < 1; q = parents[q]) legs.add(q);
  const partOf = (b) => { if (!human) { const y = rest[b * 3 + 1]; return legs.has(b) ? 'leg' : y < 0.75 ? 'tail' : b === 0 ? 'trunk' : 'trunk or neck'; } let q = b; while (q >= 28 && HUMAN[q] === undefined && parents[q] >= 0) q = parents[q]; return HUMAN[q] ?? 'body'; };
  const middle = (b) => { const m = [0, 0, 0]; let n = 0; for (let v = 0; v < main.length; v++) if (main[v] === b) { n++; for (let k = 0; k < 3; k++) m[k] += at[v * 3 + k]; } return n ? m.map((x) => x / n) : null; }, middles = new Map();
  const tail = (b) => { if (!middles.has(b)) middles.set(b, tailOf(b)); return middles.get(b); };
  const tailOf = (b) => { if (human && TAIL[b] !== undefined && TAIL[b] < joints) return joint(TAIL[b]); const kids = []; for (let i = 0; i < joints; i++) if (parents[i] === b) kids.push(i); if (kids.length) return joint(kids.sort((x, y) => dist(joint(y), joint(b)) - dist(joint(x), joint(b)))[0]); const own = middle(b); if (own) return own; const up = parents[b] >= 0 ? joint(parents[b]) : joint(b), j = joint(b), l = dist(j, up) || 1, r = human && b === 5 ? 0.14 : human ? 0.05 : 0.1; return b === 5 && human ? [j[0], j[1] + r, j[2] + 0.02] : j.map((v, k) => v + ((v - up[k]) / l) * r); };
  const own = groups.map(([name]) => /^(held_|shield_)/.test(name) ? name.replace('_', ' ') : GEAR.test(name) ? 'gear' : ''), cells = new Map(), samples = [];
  const axes = new Map(); groups.forEach(([, from, n], g) => { if (!/^(held|shield) /.test(own[g])) return; const [a, b] = longest(at, from, n); axes.set(g, [a, b]); });
  for (let v = 0; v < main.length; v++) {
    const b = main[v], g = groupOf[v], pos = [at[v * 3], at[v * 3 + 1], at[v * 3 + 2]], part = own[g] || partOf(b), axis = axes.get(g), anchor = axis ? onLine(pos, ...axis) : onLine(pos, joint(b), tail(b), 0.05, 0.95), size = /hand|foot|head/.test(part) ? 0.025 : human ? 0.045 : 0.09, d = dist(pos, anchor); if (d < 0.004) continue;
    const key = `${part} ${b} ${Math.round(pos[0] / size)} ${Math.round(pos[1] / size)} ${Math.round(pos[2] / size)}`, had = cells.get(key); if (!had) { const s = { v, b, part, anchor, d }; cells.set(key, s); samples.push(s); } else if (d > had.d) Object.assign(had, { v, b, part, anchor, d });
  }
  for (const [g, axis] of axes) { const [, , , first, count] = groups[g], b = main[groups[g][1]]; for (const pos of between(at, rig.index, first, first + count)) { const anchor = onLine(pos, ...axis), key = `${own[g]} ${b} ${pos.map((x) => Math.round(x / 0.045)).join(' ')}`; if (cells.has(key) || dist(pos, anchor) < 0.004) continue; const s = { v: groups[g][1], b, part: own[g], anchor, d: dist(pos, anchor), at: pos }; cells.set(key, s); samples.push(s); } }
  // Toes, hooves and paws hang from the ankle: the middle of a toe is so near the floor that the least sinking would put it on the other side.
  for (const s of samples) { let b = s.b; if (own[groupOf[s.v]]) continue; if (human) { if (b === 23) b = 22; if (b === 27) b = 26; if (b !== 22 && b !== 26) continue; } else { if (rest[b * 3 + 1] > 0.2) continue; while (parents[b] >= 0 && rest[b * 3 + 1] < 0.09) b = parents[b]; } s.anchor = joint(b); s.hang = b; s.d = dist([at[s.v * 3], at[s.v * 3 + 1], at[s.v * 3 + 2]], s.anchor); }
  // The line through the limbs: when it goes through something, the limb goes through it.
  const lines = []; if (human) for (const [b, t] of Object.entries(TAIL)) if (t < joints) lines.push({ b: +b, a: joint(+b), t: joint(t), part: partOf(+b) }); if (human) for (const [hand, fingers] of [[9, [10, 11, 12]], [16, [17, 18, 19]]]) for (const f of fingers) if (f < joints) lines.push({ b: hand, a: joint(hand), t: tail(f), part: partOf(hand) }); for (const b of legs) if (legs.has(parents[b])) lines.push({ b: parents[b], a: joint(parents[b]), t: joint(b), part: 'leg' }); for (const [g, [a, b]] of axes) lines.push({ b: main[groups[g][1]], a, t: b, part: own[g] });
  const under = (b, q) => { for (let i = q; i >= 0; i = parents[i]) if (i === b) return true; return false; }; for (const l of lines) l.after = samples.filter((s) => (l.part.startsWith('held') || l.part.startsWith('shield') ? s.part === l.part : under(l.b, s.b) && s.part !== 'clothes'));
  // Soles: the lowest corners of each foot.
  const soles = { left: [], right: [] }; if (human) for (const [side, bones] of [['left', [22, 23]], ['right', [26, 27]]]) { const low = new Map(); for (let v = 0; v < main.length; v++) if (bones.includes(main[v]) && !own[groupOf[v]]) { const key = `${Math.round(at[v * 3] / 0.03)} ${Math.round(at[v * 3 + 2] / 0.03)}`; if (!low.has(key) || at[v * 3 + 1] < at[low.get(key) * 3 + 1]) low.set(key, v); } const least = Math.min(...[...low.values()].map((v) => at[v * 3 + 1])); soles[side] = [...low.values()].filter((v) => at[v * 3 + 1] < least + 0.025); }
  const skip = own.map((o) => o !== ''); p = { samples, lines, soles, main, groupOf, skip, human, partOf }; plans.set(rig, p); return p;
}
const move = (rows, o, b, p) => { const i = o + b * 12; return [rows[i] * p[0] + rows[i + 1] * p[1] + rows[i + 2] * p[2] + rows[i + 3], rows[i + 4] * p[0] + rows[i + 5] * p[1] + rows[i + 6] * p[2] + rows[i + 7], rows[i + 8] * p[0] + rows[i + 9] * p[1] + rows[i + 10] * p[2] + rows[i + 11]]; };
export function skin(rig, rows, o, v) { const out = [0, 0, 0], p = [rig.position[v * 3], rig.position[v * 3 + 1], rig.position[v * 3 + 2]]; let sum = 0; for (let k = 0; k < 4; k++) { const w = rig.weight[v * 4 + k]; if (!w) continue; sum += w; const q = move(rows, o, rig.bone[v * 4 + k], p); out[0] += q[0] * w; out[1] += q[1] * w; out[2] += q[2] * w; } return sum > 0.01 ? [out[0] / sum, out[1] / sum, out[2] / sum] : p; }
export const jointAt = (rig, rows, o, b) => move(rows, o, b, [rig.rest[b * 3], rig.rest[b * 3 + 1], rig.rest[b * 3 + 2]]);

/** A body as it stands in this picture. */
/** `least`: nothing of the body is drawn below this height, the shader of the stage's people presses their shoes flat there. */
export function pose(rig, rows, o, sort, least = -1e9) {
  const p = plan(rig, sort), pts = p.samples.map((s) => ({ s, p: s.at ? move(rows, o, s.b, s.at) : skin(rig, rows, o, s.v), a: move(rows, o, s.hang ?? s.b, s.anchor) })), min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9]; const byS = new Map(); for (const q of pts) { q.p[1] = Math.max(q.p[1], least); byS.set(q.s, q); for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], q.p[k]); max[k] = Math.max(max[k], q.p[k]); } }
  return { p, pts, min, max, lines: p.lines.map((l) => ({ l, a: move(rows, o, l.b, l.a), b: move(rows, o, l.b, l.t), after: l.after.map((s) => byS.get(s)), before: null })) };
}
/** Every corner of a body where it is drawn. Kept as long as the picture's numbers are. */
const drawn = new WeakMap();
export function skinned(rig, rows, o, least = -1e9) {
  let all = drawn.get(rows); if (!all) drawn.set(rows, (all = new Map())); let P = all.get(o); if (P) return P; const { position: at, bone, weight } = rig, n = at.length / 3; P = new Float64Array(n * 3); all.set(o, P);
  for (let v = 0; v < n; v++) { const x = at[v * 3], y = at[v * 3 + 1], z = at[v * 3 + 2]; let X = 0, Y = 0, Z = 0, sum = 0; for (let k = 0; k < 4; k++) { const w = weight[v * 4 + k]; if (!w) continue; sum += w; const i = o + bone[v * 4 + k] * 12; X += w * (rows[i] * x + rows[i + 1] * y + rows[i + 2] * z + rows[i + 3]); Y += w * (rows[i + 4] * x + rows[i + 5] * y + rows[i + 6] * z + rows[i + 7]); Z += w * (rows[i + 8] * x + rows[i + 9] * y + rows[i + 10] * z + rows[i + 11]); } if (sum > 0.01) { P[v * 3] = X / sum; P[v * 3 + 1] = Math.max(Y / sum, least); P[v * 3 + 2] = Z / sum; } } return P;
}
/** The posed skin as triangles near a box, in the form of World.near. Weapons and packs are left out. */
export function flesh(rig, rows, o, sort, min, max, who, least = -1e9) {
  const p = plan(rig, sort), at = [], of = [], P = skinned(rig, rows, o, least), it = { key: `body ${who}`, name: who, body: true };
  const ix = rig.index; for (let i = 0; i < ix.length; i += 3) {
    const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3; let out = false; for (let k = 0; k < 3 && !out; k++) { const x = P[a + k], y = P[b + k], z = P[c + k]; out = (x > max[k] && y > max[k] && z > max[k]) || (x < min[k] && y < min[k] && z < min[k]); } if (out) continue;
    if (p.skip[p.groupOf[ix[i]]] || p.human && p.main[ix[i]] >= 32 && p.main[ix[i]] <= 35) continue; at.push(P[a], P[a + 1], P[a + 2], P[b], P[b + 1], P[b + 2], P[c], P[c + 1], P[c + 2]); of.push({ it, tri: i }); }
  return { count: of.length, at: Float64Array.from(at), of };
}

function planes(tris) { const T = tris.at, N = new Float64Array(tris.count * 4); for (let i = 0; i < tris.count; i++) { const o = i * 9, ux = T[o + 3] - T[o], uy = T[o + 4] - T[o + 1], uz = T[o + 5] - T[o + 2], vx = T[o + 6] - T[o], vy = T[o + 7] - T[o + 1], vz = T[o + 8] - T[o + 2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.sqrt(x * x + y * y + z * z) || 1; x /= l; y /= l; z /= l; N.set([x, y, z, x * T[o] + y * T[o + 1] + z * T[o + 2]], i * 4); } return N; }
/** Is a point of the triangle's plane between its edges? */
function within(T, o, nx, ny, nz, x, y, z) { for (let k = 0; k < 9; k += 3) { const a = o + k, b = o + (k + 3) % 9, ex = T[b] - T[a], ey = T[b + 1] - T[a + 1], ez = T[b + 2] - T[a + 2], px = x - T[a], py = y - T[a + 1], pz = z - T[a + 2]; if ((ey * pz - ez * py) * nx + (ez * px - ex * pz) * ny + (ex * py - ey * px) * nz < -1e-9) return false; } return true; }
const NONE = []; let heads = new Int32Array(0), chain = new Int32Array(1 << 16), marks = new Uint32Array(0), stamp = 0;
/** What of a body is behind a surface it hangs in front of. One entry for each limb and thing: { part, it, depth, at, n }. */
export function inside(body, tris) {
  const found = new Map(); if (!tris.count) return found; const T = tris.at, N = (tris.planes ??= planes(tris)), cell = 0.12, half = cell * 0.9, lo = body.min.map((v) => v - 0.12), size = body.max.map((v, k) => Math.max(1, Math.min(60, Math.ceil((v + 0.12 - lo[k]) / cell)))), [sx, sy, sz] = size, total = sx * sy * sz;
  // Boxes of 12 cm, each with a chain of the triangles whose plane really passes through it.
  if (heads.length < total) heads = new Int32Array(total); heads.fill(-1, 0, total); let links = 0; const min0 = lo[0], min1 = lo[1], min2 = lo[2], clip = (v, n) => (v < 0 ? 0 : v >= n ? n - 1 : v);
  for (let i = 0; i < tris.count; i++) { const o = i * 9, q = i * 4, nx = N[q], ny = N[q + 1], nz = N[q + 2], w = N[q + 3];
    const ax = Math.floor((Math.min(T[o], T[o + 3], T[o + 6]) - min0) / cell), bx = Math.floor((Math.max(T[o], T[o + 3], T[o + 6]) - min0) / cell), ay = Math.floor((Math.min(T[o + 1], T[o + 4], T[o + 7]) - min1) / cell), by = Math.floor((Math.max(T[o + 1], T[o + 4], T[o + 7]) - min1) / cell), az = Math.floor((Math.min(T[o + 2], T[o + 5], T[o + 8]) - min2) / cell), bz = Math.floor((Math.max(T[o + 2], T[o + 5], T[o + 8]) - min2) / cell);
    if (bx < 0 || by < 0 || bz < 0 || ax >= sx || ay >= sy || az >= sz) continue;
    for (let z = clip(az, sz), Z = clip(bz, sz); z <= Z; z++) for (let y = clip(ay, sy), Y = clip(by, sy); y <= Y; y++) { const part = ny * (min1 + (y + 0.5) * cell) + nz * (min2 + (z + 0.5) * cell) - w; for (let x = clip(ax, sx), X = clip(bx, sx); x <= X; x++) { const d = part + nx * (min0 + (x + 0.5) * cell); if (d > half || d < -half) continue; const c = x + sx * (y + sy * z); if (links >= chain.length) { const more = new Int32Array(chain.length * 2); more.set(chain); chain = more; } chain[links] = i; chain[links + 1] = heads[c]; heads[c] = links; links += 2; } } }
  if (!links) return found; if (marks.length < tris.count) { marks = new Uint32Array(tris.count * 2); stamp = 0; }
  const through = (a, b) => {
    let hits = NONE; stamp++; const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], x0 = clip(Math.floor((Math.min(a[0], b[0]) - min0) / cell), sx), x1 = clip(Math.floor((Math.max(a[0], b[0]) - min0) / cell), sx), y0 = clip(Math.floor((Math.min(a[1], b[1]) - min1) / cell), sy), y1 = clip(Math.floor((Math.max(a[1], b[1]) - min1) / cell), sy), z0 = clip(Math.floor((Math.min(a[2], b[2]) - min2) / cell), sz), z1 = clip(Math.floor((Math.max(a[2], b[2]) - min2) / cell), sz);
    for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) for (let l = heads[x + sx * (y + sy * z)]; l >= 0; l = chain[l + 1]) {
      const i = chain[l]; if (marks[i] === stamp) continue; marks[i] = stamp; const o = i * 4, nx = N[o], ny = N[o + 1], nz = N[o + 2], da = nx * a[0] + ny * a[1] + nz * a[2] - N[o + 3], db = nx * b[0] + ny * b[1] + nz * b[2] - N[o + 3]; if (da > 0 === db > 0 || da === db) continue; const t = da / (da - db);
      if (within(T, i * 9, nx, ny, nz, a[0] + dx * t, a[1] + dy * t, a[2] + dz * t)) { if (hits === NONE) hits = []; hits.push({ t, n: [nx, ny, nz], it: tris.of[i].it, tri: tris.of[i].tri }); }
    }
    return hits.length > 1 ? hits.sort((p, q) => p.t - q.t) : hits;
  };
  const put = (part, it, depth, at, n, more) => { const key = `${part}|${it.key}`, had = found.get(key); if (!had) found.set(key, { part, it, depth, at, n, points: 1, ...more }); else { had.points++; if (depth > had.depth) Object.assign(had, { depth, at, n, ...more }); } };
  // The front of a bench is 40 cm from its back, but a hand in it is out again 5 cm higher: the shortest way counts, through any side of the thing the spot is behind of, and the whole limb has to get out there.
  // A floor beside a wall is no way out of the wall, and a chest does not get out of a shelf upwards.
  const ways = new Map(), out = (p, n, it, part, most) => { for (let i = 0; i < tris.count; i++) { if (tris.of[i].it !== it) continue; const o = i * 4, nx = N[o], ny = N[o + 1], nz = N[o + 2]; if (Math.abs(nx * n[0] + ny * n[1] + nz * n[2]) > 0.7 || !nx && !ny && !nz) continue; const s = nx * p[0] + ny * p[1] + nz * p[2] - N[o + 3]; if (s > 0 || -s >= most || !within(T, i * 9, nx, ny, nz, p[0] - nx * s, p[1] - ny * s, p[2] - nz * s)) continue;
    const key = `${part}|${Math.round(nx * 10)},${Math.round(ny * 10)},${Math.round(nz * 10)},${Math.round(N[o + 3] * 100)}`; let far = ways.get(key); if (far === undefined) { far = 0; for (const q of body.pts) if (q.s.part === part) far = Math.max(far, N[o + 3] - nx * q.p[0] - ny * q.p[1] - nz * q.p[2]); ways.set(key, far); } if (far < most) most = far; } return most; };
  const side = (p, at, n) => (p[0] - at[0]) * n[0] + (p[1] - at[1]) * n[1] + (p[2] - at[2]) * n[2];
  for (const q of body.pts) {
    const hits = through(q.a, q.p); if (!hits.length) continue; const byThing = new Map(); for (const h of hits) { const l = byThing.get(h.it); if (l) l.push(h); else byThing.set(h.it, [h]); }
    for (const [it, all] of byThing) {
      const list = all.filter((h, i) => !i || h.t - all[i - 1].t > 1e-5), one = list[0], two = list[list.length - 1], P = (h) => q.a.map((v, k) => v + (q.p[k] - v) * h.t), at = P(one); let depth = Math.abs(side(q.p, at, one.n));
      if (list.length % 2 === 0) { const end = P(two), dot = one.n[0] * two.n[0] + one.n[1] * two.n[1] + one.n[2] * two.n[2], back = Math.abs(side(q.a, end, two.n)); if (Math.abs(dot) > 0.8) depth = Math.min(depth, back); else { const mid = at.map((v, k) => (v + end[k]) / 2); depth = Math.min(depth, back, 2 * Math.min(Math.abs(side(mid, at, one.n)), Math.abs(side(mid, end, two.n)))); } }
      if (list.length % 2 && depth > 0.03 && depth > (found.get(`${q.s.part}|${it.key}`)?.depth ?? 0)) depth = out(q.p, one.n, it, q.s.part, depth);
      put(q.s.part, it, depth, at, one.n, { tri: one.tri, comes: undefined });
    }
  }
  // A limb whose bone goes through: the shorter way out is what is left of it on either side.
  const lined = new Set(); for (const l of body.lines) for (const h of through(l.a, l.b)) { const once = `${l.l.part}|${h.it.key}|${h.n.map((v) => Math.round(v * 8))}`; if (lined.has(once)) continue; lined.add(once); const at = l.a.map((v, k) => v + (l.b[k] - v) * h.t), dir = side(l.b, at, h.n) > 0 ? 1 : -1; let far = 0, back = 0; // Whoever sits lets his legs hang before the seat: only the limb itself tells how deep he is in it.
    const seat = body.sits && Math.abs(h.n[1]) > 0.7 && /hips|belly|thigh/.test(l.l.part); for (const q of l.after) if ((!seat || q.s.b === l.l.b) && dist(q.p, at) < 0.9) far = Math.max(far, side(q.p, at, h.n) * dir); for (const q of body.pts) if ((!seat || q.s.b === l.l.b) && dist(q.p, at) < 0.9) back = Math.max(back, -side(q.p, at, h.n) * dir); const deep = Math.min(far, back), in2 = at.map((v, k) => v - h.n[k] * 0.02); put(l.l.part, h.it, deep > 0.03 ? out(in2, h.n, h.it, l.l.part, deep) : deep, at, h.n, { through: true, tri: h.tri, comes: side(l.a, at, h.n) < 0 ? -side(l.a, at, h.n) : undefined }); }
  return found;
}
/** Is a point inside something closed? Looked at from the point into eight directions: from inside, one sees the backs of the triangles. */
const AROUND = [[1, 0.13, 0.07], [-1, 0.11, -0.05], [0.09, 0.07, 1], [-0.06, 0.12, -1], [0.7, 0.6, 0.7], [-0.7, 0.5, 0.7], [0.65, -0.5, -0.7], [-0.7, -0.6, -0.65]];
export function closed(world, p, reach, skip) { let backs = 0, near = 1e9, who = null; for (const d of AROUND) { const h = world.first(p, p.map((v, k) => v + d[k] * reach), skip); if (!h || h.face > 0) continue; backs++; if (h.t * reach < near) { near = h.t * reach; who = h; } } return backs >= 7 ? { depth: near, hit: who } : null; }

/** Height of the drawn floor under a point: the highest not more than `up` above it. */
export function floor(tris, p, up, down) { let best = null; const T = tris.at, N = (tris.planes ??= planes(tris)); tris.level ??= Uint32Array.from({ length: tris.count }, (_, i) => i).filter((i) => Math.abs(N[i * 4 + 1]) > 0.5); for (const i of tris.level) { const o = i * 9; if (Math.min(T[o], T[o + 3], T[o + 6]) > p[0] || Math.max(T[o], T[o + 3], T[o + 6]) < p[0] || Math.min(T[o + 2], T[o + 5], T[o + 8]) > p[2] || Math.max(T[o + 2], T[o + 5], T[o + 8]) < p[2]) continue; const h = cross([p[0], p[1] + up, p[2]], [0, -(up + down), 0], T, o); if (h && Math.abs(h.n[1]) > 0.5) { const y = p[1] + up - h.t * (up + down); if (!best || y > best.y) best = { y, it: tris.of[i].it }; } } return best; }

/** A rigid thing in the form of a posed body: its corners, each hanging from the thing's long middle. */
const stiff = new WeakMap();
export function solidPoints(it, grid, part) {
  const { shape, matrix } = it, key = `${grid}${part === 'weapon'}`; let s = stiff.get(shape); if (!s || s.key !== key) { const { min, max } = shape.box, mid = [(min.x + max.x) / 2, (min.y + max.y) / 2, (min.z + max.z) / 2], size = [max.x - min.x, max.y - min.y, max.z - min.z], long = [0, 1, 2].sort((a, b) => size[b] - size[a])[0], a = [...mid], b = [...mid], end = size[long] / 2 - Math.min(size[(long + 1) % 3], size[(long + 2) % 3]) / 2; a[long] -= end; b[long] += end; const cells = new Map(), p = shape.position, all = []; for (let v = 0; v < p.length; v += 3) all.push([p[v], p[v + 1], p[v + 2]]); if (part === 'weapon') all.push(...between(p, shape.index, 0, shape.index.length)); for (const q of all) { const anchor = onLine(q, a, b), d = dist(q, anchor), c = q.map((x) => Math.round(x / grid)).join(); if (!cells.has(c) || cells.get(c).d < d) cells.set(c, { q, anchor, d }); } let list = [...cells.values()]; if (list.length > 600) { const k = list.length / 600; list = Array.from({ length: 600 }, (_, i) => list[Math.floor(i * k)]); } s = { key, list, a, b }; stiff.set(shape, s); }
  const e = matrix.elements, min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9], pts = s.list.map(({ q, anchor }) => { const p = apply(e, q); for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p[k]); max[k] = Math.max(max[k], p[k]); } return { s: { part }, p, a: apply(e, anchor) }; });
  return { pts, min, max, lines: [{ l: { part }, a: apply(e, s.a), b: apply(e, s.b), after: pts }] };
}

// ---- A body in itself ----
const TRUNK = new Set([0, 1, 2, 3, 4, 5]), CLOTH = /^(over_|cloak|body_|worn)/, LEGS = /^(legs_|feet_|cloth$|skin$|limb$)/;
/** What of somebody's skin and clothes is asked about himself: `limbs` from the seat to the head with the thighs (no arm hangs from there, and the pack is not he), `carry` the same with the upper arms in place of the thighs, for what he carries, `cloth` the soldiers' coats and skirts and the habit a player wears, which are pieces of their own. */
const sorts = new WeakMap();
function sorted(rig, sort) {
  let s = sorts.get(rig); if (s) return s; const p = plan(rig, sort), names = rig.groups.map(([n]) => n), ix = rig.index, trunk = [], thighs = [], upper = [], cloth = []; const on = (b, v) => { let q = b; while (q >= 28 && rig.parents[q] >= 0 && q !== rig.parents[q]) q = rig.parents[q]; return TRUNK.has(q) ? 1 : q === 20 || q === 24 ? 2 : [6, 7, 13, 14].includes(q) ? 4 : 0; };
  for (let i = 0; i < ix.length; i += 3) { const g = names[p.groupOf[ix[i]]]; if (p.skip[p.groupOf[ix[i]]]) continue; if (CLOTH.test(g)) cloth.push(i); const k = [0, 1, 2].map((j) => p.main[ix[i + j]]); if (k.some((b) => b >= 32 && b <= 35 || b >= 48 && b <= 51)) continue; const o = k.map(on); const sum = o[0] | o[1] | o[2]; if (!o.every(Boolean)) continue; if (sum === 1) trunk.push(i); else if (sum <= 3) thighs.push(i); else if (sum <= 5) upper.push(i); }
  s = { carry: [...trunk, ...upper], limbs: [...trunk, ...thighs], cloth, legs: new Set(names.map((n, i) => (LEGS.test(n) ? i : -1)).filter((i) => i >= 0)), poke: poke(rig, p, names) }; sorts.set(rig, s); return s;
}
const pick = (rig, rows, o, list, least, it) => { const P = skinned(rig, rows, o, least), at = new Float64Array(list.length * 9), of = new Array(list.length); list.forEach((i, n) => { for (let k = 0; k < 3; k++) { const v = rig.index[i + k] * 3; at[n * 9 + k * 3] = P[v]; at[n * 9 + k * 3 + 1] = P[v + 1]; at[n * 9 + k * 3 + 2] = P[v + 2]; } of[n] = { it, tri: i }; }); return { count: list.length, at, of }; };
/** The head through the helmet. Both hang from one bone, so it is the same in every picture and asked once, on the resting body: how far a corner of the head is outside the steel that is over it. */
function poke(rig, p, names) {
  const steel = [], ix = rig.index, at = rig.position; for (let i = 0; i < ix.length; i += 3) if (/^helmet_/.test(names[p.groupOf[ix[i]]])) steel.push(i); if (!steel.length) return null; const T = new Float64Array(steel.length * 9); steel.forEach((i, n) => { for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) T[n * 9 + k * 3 + j] = at[ix[i + k] * 3 + j]; });
  const c = [rig.rest[15], rig.rest[16] + 0.09, rig.rest[17] + 0.02]; let most = null; for (let v = 0; v < p.main.length; v++) { if (!/^head_/.test(names[p.groupOf[v]]) || p.main[v] !== 5) continue; const q = [at[v * 3], at[v * 3 + 1], at[v * 3 + 2]], d = sub(q, c), far = Math.hypot(...d); if (q[1] < c[1] || far < 0.05) continue; let first = null; for (let o = 0; o < T.length; o += 9) { const h = cross(c, d, T, o); if (h && h.t < 1 && (!first || h.t > first)) first = h.t; } if (first !== null) { const deep = far * (1 - first); if (!most || deep > most.depth) most = { depth: deep, v }; } } return most;
}
/** How deep a point is in something closed made of these triangles, or 0: from inside one sees only backs. First looked at straight away from the bone a-b beside it, where whatever is outside sees nothing. */
function sunk(tris, p, [a, b]) {
  const u = sub(b, a), v = sub(p, a), f = (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (u[0] ** 2 + u[1] ** 2 + u[2] ** 2 || 1), away = v.map((x, k) => x - u[k] * f), rays = Math.hypot(...away) > 0.01 ? [away, ...AROUND] : AROUND; let near = 1e9, open = 0;
  for (const d of rays) { const l = Math.hypot(...d), ray = d.map((v) => (v / l) * 0.8); let first = null; for (let o = 0; o < tris.at.length; o += 9) { const h = cross(p, ray, tris.at, o); if (h && (!first || h.t < first.t)) first = h; } if (first && first.face < 0) near = Math.min(near, first.t * 0.8); else if (d === away || ++open > 1) return 0; }
  return near;
}
/** What of a body is in the same body, in the form of `inside`: arms and hands in the trunk or the thighs, the weapon and the shield it carries in the trunk or the upper arms, legs through the coat, the head through the helmet.
 * `items`: what a player holds, as solidPoints. */
export function itself(rig, rows, o, sort, body, items, least = -1e9) {
  const s = sorted(rig, sort), found = [], ask = (what, pts, lines, list) => { if (!pts.length || !list.length) return; const min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9]; for (const q of pts) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], q.p[k], q.a[k]); max[k] = Math.max(max[k], q.p[k], q.a[k]); } for (const f of inside({ pts, lines, min, max }, pick(rig, rows, o, list, least, { key: `own ${what}`, name: `own ${what}` })).values()) found.push({ ...f, what: `own ${what}` }); };
  const arm = (x) => /hand|forearm/.test(x.part), held = (x) => /^(held|shield)/.test(x.part), legs = body.pts.filter((q) => s.legs.has(body.p.groupOf[q.s.v]) && /thigh|shin/.test(q.s.part));
  for (const side of ['left', 'right']) ask('body', body.pts.filter((q) => arm(q.s) && q.s.part.startsWith(side)), body.lines.filter((l) => arm(l.l) && l.l.part.startsWith(side)), s.limbs);
  // A hand that comes out from under the hem of a jacket is not as deep as it is long: how deep the arm went in is what the forearm says, or the wrist under the cloth.
  for (const side of ['left', 'right']) { const hand = found.find((f) => f.part === `${side} hand`), before = found.find((f) => f.part === `${side} forearm`); if (hand?.comes !== undefined && before) hand.depth = Math.min(hand.depth, Math.max(before.depth, hand.comes)); }
  ask('body', body.pts.filter((q) => held(q.s)), body.lines.filter((l) => held(l.l)), s.carry); for (const it of items) ask('body', it.pts, it.lines, s.carry); ask('coat', legs, [], s.cloth);
  // Swallowed whole, elbow and all, or a pistol in the chest: no surface is crossed then.
  const spine = [[0, 3], [3, 4], [20, 21], [24, 25]].filter(([a, b]) => rig.rest.length > 3 * b).map(([a, b]) => [jointAt(rig, rows, o, a), jointAt(rig, rows, o, b)]), whole = (part, p, list) => { if (found.some((f) => f.part === part && f.what === 'own body')) return; let from = null, d = 0.22; for (const [a, b] of spine) { const q = onLine(p, a, b); if (dist(p, q) < d) { d = dist(p, q); from = [a, b]; } } if (!from) return; const depth = sunk(pick(rig, rows, o, list, least, null), p, from); if (depth > 0) found.push({ part, what: 'own body', depth, at: p, n: [0, 1, 0], through: true }); };
  if (body.p.human) { for (const l of body.lines) if (/forearm/.test(l.l.part) && l.after.length) whole(l.l.part, l.b, s.limbs); for (const l of [...body.lines.filter((x) => held(x.l)), ...items.flatMap((it) => it.lines)]) whole(l.l.part, l.a.map((v, k) => (v + l.b[k]) / 2), s.carry); }
  if (s.poke) found.push({ part: 'head', what: 'own helmet', depth: s.poke.depth, at: skin(rig, rows, o, s.poke.v), n: [0, 1, 0] }); return found;
}

// ---- Skin that is torn long ----
const seams = new WeakMap();
/** The edges of a body's skin along each limb with their length at rest. Not from one leg to the other, not from the arm to the trunk, no coats and skirts: cloth there is drawn half a metre long by an ordinary stride (54 cm measured), along a limb never. */
function edges(rig, sort) {
  let s = seams.get(rig); if (s) return s; const p = plan(rig, sort), ix = rig.index, at = rig.position, had = new Set(), limbs = new Map(), n = at.length / 3, names = rig.groups.map(([g]) => g);
  const limb = (v) => { if (CLOTH.test(names[p.groupOf[v]])) return ''; const m = /^(left|right) (thigh|shin|foot|upper arm|forearm|hand)$/.exec(p.partOf(p.main[v])); return m ? m[1] + (/thigh|shin|foot/.test(m[2]) ? ' leg' : ' arm') : p.partOf(p.main[v]) === 'leg' ? 'leg' : ''; };
  for (let i = 0; i < ix.length; i += 3) { if (p.skip[p.groupOf[ix[i]]]) continue; for (let k = 0; k < 3; k++) { const a = Math.min(ix[i + k], ix[i + (k + 1) % 3]), b = Math.max(ix[i + k], ix[i + (k + 1) % 3]), key = a * n + b; if (a === b || had.has(key)) continue; had.add(key); const l = limb(a); if (!l || l !== limb(b)) continue; const list = limbs.get(l); if (list) list.push(a, b); else limbs.set(l, [a, b]); } }
  // A shoe, a sleeve and a glove are pieces of their own, no triangle joins them to the limb: what lies within 3 cm of the next part at rest hangs together too, each point with its nearest one there.
  for (const list of limbs.values()) { const all = [...new Set(list)].map((v) => [v, p.partOf(p.main[v]), at[v * 3], at[v * 3 + 1], at[v * 3 + 2]]); for (const [a, own, x, y, z] of all) { let near = 0.03 ** 2, b = -1; for (const o of all) { if (o[1] === own) continue; const u = o[2] - x, v = o[3] - y, w = o[4] - z, d = u * u + v * v + w * w; if (d < near) { near = d; b = o[0]; } } if (b >= 0) list.push(a, b); } }
  s = [...limbs].map(([part, list]) => ({ part, list: Uint32Array.from(list), long: Float32Array.from({ length: list.length / 2 }, (_, i) => { const a = list[i * 2] * 3, b = list[i * 2 + 1] * 3; return Math.hypot(at[a] - at[b], at[a + 1] - at[b + 1], at[a + 2] - at[b + 2]); }) })); seams.set(rig, s); return s;
}
/** For each limb the edge of its skin that is longest beyond its length at rest: { part, depth: by how many metres, at: its middle }. Bones may be right each for itself and the skin between two of them half a metre long. */
export function stretched(rig, rows, o, sort, least = -1e9) {
  const P = skinned(rig, rows, o, least); return edges(rig, sort).map(({ part, list, long }) => { let most = 0, best = 0; for (let i = 0; i < long.length; i++) { const a = list[i * 2] * 3, b = list[i * 2 + 1] * 3, x = P[a] - P[b], y = P[a + 1] - P[b + 1], z = P[a + 2] - P[b + 2], to = long[i] + most; if (x * x + y * y + z * z > to * to) { most = Math.sqrt(x * x + y * y + z * z) - long[i]; best = i; } }
    const a = list[best * 2] * 3, b = list[best * 2 + 1] * 3; return { part, depth: most, at: [0, 1, 2].map((k) => (P[a + k] + P[b + k]) / 2) }; });
}
