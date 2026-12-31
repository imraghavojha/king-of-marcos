// A few upright boxes for a mesh, hollow where one can reach in.
//
// The mesh is filled with small cubes: its skin, and whatever its skin shuts in. Then one box around everything is cut in two where that
// saves the most air, and so on, until hardly any air is left in the boxes or there are enough of them. A crate stays one box. A table becomes a top
// and its legs, a cart its bed, its sides and its wheels. No triangle is ever asked in the game.
import { Matrix4, Vector3 } from 'three';

/** Boxes at most, share of air that may stay in one (the corners of a box round a barrel are a fifth), and the smallest thing worth a box, in metres. */
const MOST = 10,
  AIR = 0.3,
  SPECK = 0.2,
  /** With more air than this in it a box says more than the drawing does, and is left out. */
  HOLLOW = 0.8,
  /** Share of a box that a cut has to save, and metres by which a splinter may stick out of the box beside it before it needs one of its own. */
  WORTH = 0.06,
  RIM = 0.06;

/** `matrix`: how it lies there, without its yaw. Boxes are { at, half, yaw }, in metres round its place. */
export function fit(vertices, indices, matrix = new Matrix4(), most = MOST) {
  const points = [],
    n = indices?.length ?? vertices.length / 3,
    a = new Vector3(),
    b = new Vector3(),
    c = new Vector3(),
    low = new Vector3(Infinity, Infinity, Infinity),
    high = low.clone().negate(),
    tris = [];
  for (let i = 0; i + 2 < n; i += 3) {
    const [p, q, r] = [a, b, c].map((v, k) =>
      v
        .fromArray(vertices, 3 * (indices ? indices[i + k] : i + k))
        .applyMatrix4(matrix)
        .clone(),
    );
    if (![p, q, r].every((v) => Number.isFinite(v.x + v.y + v.z))) continue;
    tris.push([p, q, r]);
    for (const v of [p, q, r]) (low.min(v), high.max(v));
  }
  if (!tris.length) return [];
  const whole = tris.splice(0),
    foot = low.y,
    tall = high.y - low.y;
  (low.setScalar(Infinity), high.setScalar(-Infinity));
  for (const piece of pieces(whole)) if (!trifle(piece, foot, tall)) tris.push(...piece);
  if (!tris.length) tris.push(...whole);
  for (const t of tris) for (const v of t) (low.min(v), high.max(v));
  // A hill of rubble may have coarser ones, or it has a million.
  const cube = Math.min(
    Math.max(0.16, Math.sqrt((high.x - low.x) * (high.z - low.z)) / 110),
    Math.max(0.045, Math.max(high.x - low.x, high.y - low.y, high.z - low.z) / 30),
  );
  for (const [p, q, r] of tris) {
    const u = q.clone().sub(p),
      v = r.clone().sub(p),
      k = Math.min(200, Math.max(1, Math.ceil(Math.max(u.length(), v.length(), q.distanceTo(r)) / (cube * 0.6))));
    for (let i = 0; i <= k; i++)
      for (let j = 0; i + j <= k; j++)
        points.push(p.x + (u.x * i + v.x * j) / k, p.y + (u.y * i + v.y * j) / k, p.z + (u.z * i + v.z * j) / k);
  }
  let best = null;
  // Something long may lie askew in its own model.
  for (let turn = 0; turn < 18; turn += 2) {
    const yaw = (turn * Math.PI) / 36,
      boxes = cut(points, yaw, cube, most);
    // A turn has to be worth it.
    const cost = boxes.reduce((s, o) => s + 8 * o.half[0] * o.half[1] * o.half[2], 0) * (turn ? 1.2 : 1);
    if (!best || cost < best.cost) best = { cost, boxes };
  }
  return best.boxes;
}

/** A mesh is made of many: planks, wheels, leaves, ropes. Triangles that share a corner belong together. */
function pieces(tris) {
  const up = new Map(),
    root = (k) => {
      while (up.get(k) !== k) (up.set(k, up.get(up.get(k))), (k = up.get(k)));
      return k;
    },
    id = (v) => Math.round(v.x * 2000) + '/' + Math.round(v.y * 2000) + '/' + Math.round(v.z * 2000);
  const names = tris.map((t) => t.map(id));
  for (const t of names) for (const k of t) if (!up.has(k)) up.set(k, k);
  for (const [a, b, c] of names) (up.set(root(b), root(a)), up.set(root(c), root(a)));
  const out = new Map();
  tris.forEach((t, i) => {
    const k = root(names[i][0]);
    if (!out.has(k)) out.set(k, []);
    out.get(k).push(t);
  });
  return out.values();
}
/** A guy rope, a twig, a leaf on the ground: nobody stops at it, and a box round it would be round a lot of air. */
function trifle(piece, foot, tall) {
  const p = piece.flat(),
    from = p[0],
    a = p.reduce((o, v) => (v.distanceToSquared(from) > o.distanceToSquared(from) ? v : o)),
    b = p.reduce((o, v) => (v.distanceToSquared(a) > o.distanceToSquared(a) ? v : o)),
    long = a.distanceTo(b),
    along = b.clone().sub(a).normalize(),
    w = new Vector3();
  if (long < 0.12) return true;
  if (Math.max(...p.map((v) => v.y)) < foot + 0.12 && tall > 0.4) return true;
  return Math.max(...p.map((v) => (w.subVectors(v, a), w.addScaledVector(along, -w.dot(along)).length()))) < 0.028 && tall > 0.4;
}

function cut(points, yaw, cube, most) {
  const co = Math.cos(yaw),
    si = Math.sin(yaw),
    own = new Float64Array(points.length),
    low = [Infinity, Infinity, Infinity],
    high = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < points.length; i += 3) {
    const x = points[i],
      z = points[i + 2];
    own[i] = x * co - z * si;
    own[i + 1] = points[i + 1];
    own[i + 2] = x * si + z * co;
    for (let k = 0; k < 3; k++) {
      low[k] = Math.min(low[k], own[i + k]);
      high[k] = Math.max(high[k], own[i + k]);
    }
  }
  // One row of air around it, and none below: what is open only to the ground is shut.
  const from = [low[0] - cube, low[1], low[2] - cube],
    size = [0, 1, 2].map((k) => Math.max(1, Math.ceil((high[k] - low[k]) / cube + 1e-6)) + (k === 1 ? 1 : 2)),
    [U, V, W] = size,
    id = (u, v, w) => u + U * (v + V * w),
    skin = new Uint8Array(U * V * W),
    cell = (i, k) => Math.min(size[k] - (k === 1 ? 1 : 2), Math.max(0, Math.floor((own[i + k] - from[k]) / cube)));
  for (let i = 0; i < own.length; i += 3) skin[id(cell(i, 0), cell(i, 1), cell(i, 2))] = 1;
  const open = new Uint8Array(skin.length),
    queue = [];
  const go = (u, v, w) => {
    if (u < 0 || v < 0 || w < 0 || u >= U || v >= V || w >= W) return;
    const k = id(u, v, w);
    if (skin[k] || open[k]) return;
    open[k] = 1;
    queue.push(u, v, w);
  };
  go(0, V - 1, 0);
  for (let i = 0; i < queue.length; i += 3) {
    const [u, v, w] = [queue[i], queue[i + 1], queue[i + 2]];
    (go(u + 1, v, w), go(u - 1, v, w), go(u, v + 1, w), go(u, v - 1, w), go(u, v, w + 1), go(u, v, w - 1));
  }
  const all = [];
  for (let w = 0; w < W; w++) for (let v = 0; v < V; v++) for (let u = 0; u < U; u++) if (!open[id(u, v, w)]) all.push([u, v, w]);
  const wrap = (cells) => {
    const a = [Infinity, Infinity, Infinity],
      b = [-1, -1, -1];
    for (const o of cells) for (let k = 0; k < 3; k++) ((a[k] = Math.min(a[k], o[k])), (b[k] = Math.max(b[k], o[k])));
    const volume = (b[0] - a[0] + 1) * (b[1] - a[1] + 1) * (b[2] - a[2] + 1);
    return { cells, a, b, volume, air: volume - cells.length };
  };
  const parts = [wrap(all)];
  // Rows of a stand are one drawing. The larger it is, the more boxes it may have, so that nobody is stopped by the air between two of its things.
  // From ten metres on by its area: with 54 boxes the rubble of a tower, 28 m wide, stood 2.8 m high where it is drawn knee-high.
  const wide = Math.max(high[0] - low[0], high[2] - low[2]);
  const limit = Math.round(most * Math.min(16, Math.max(1, wide / 5, (wide * wide) / 50)));
  // A third of air in a box ten metres long is a wall a metre higher than the slope that is drawn.
  const fine = Math.min(1, 10 / wide),
    air = AIR * fine;
  while (parts.length < limit) {
    // The cut that saves the most air, in whichever box.
    let best = null;
    for (const part of parts) {
      if (part.air < 2 || part.air <= air * part.volume) continue;
      part.best ??= split(part, wrap, WORTH * fine);
      if (part.best && (!best || part.best.saved > best.best.saved)) best = part;
    }
    if (!best) break;
    parts.splice(parts.indexOf(best), 1, ...best.best.halves);
  }
  const full = parts.filter((p) => p.air <= HOLLOW * p.volume);
  if (full.length) parts.splice(0, parts.length, ...full);
  // As far as the mesh really goes, not to the next full cube.
  const ends = parts.map(() => [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]),
    owner = new Int16Array(skin.length).fill(-1);
  parts.forEach((p, i) => p.cells.forEach((o) => (owner[id(...o)] = i)));
  for (let i = 0; i < own.length; i += 3) {
    const e = ends[owner[id(cell(i, 0), cell(i, 1), cell(i, 2))]];
    if (!e) continue;
    for (let k = 0; k < 3; k++) ((e[k] = Math.min(e[k], own[i + k])), (e[k + 3] = Math.max(e[k + 3], own[i + k])));
  }
  const bulk = (e) => (e[3] - e[0]) * (e[4] - e[1]) * (e[5] - e[2]),
    within = (e, o) => [0, 1, 2].every((k) => e[k] >= o[k] - RIM && e[k + 3] <= o[k + 3] + RIM);
  return ends
    .filter((e) => Math.max(e[3] - e[0], e[4] - e[1], e[5] - e[2]) >= SPECK)
    .filter((e, i, all) => !all.some((o, j) => j !== i && within(e, o) && (bulk(o) > bulk(e) || (bulk(o) === bulk(e) && j < i))))
    .map((e) => {
      const [x, y, z] = [0, 1, 2].map((k) => (e[k] + e[k + 3]) / 2);
      return {
        at: [x * co + z * si, y, z * co - x * si],
        half: [0, 1, 2].map((k) => Math.max(0.015, (e[k + 3] - e[k]) / 2)),
        yaw,
      };
    });
}

function split(part, wrap, worth) {
  let best = null;
  const grow = (e, o) => {
    for (let j = 0; j < 3; j++) {
      if (o[j] < e[j]) e[j] = o[j];
      if (o[j + 3] > e[j + 3]) e[j + 3] = o[j + 3];
    }
    return e;
  };
  const none = () => [Infinity, Infinity, Infinity, -1, -1, -1],
    volume = (e) => (e[3] - e[0] + 1) * (e[4] - e[1] + 1) * (e[5] - e[2] + 1);
  for (let k = 0; k < 3; k++) {
    // Least and greatest of every slice, then of all slices before and after a cut. A heap of rubble has a million cubes.
    const from = part.a[k],
      n = part.b[k] - from + 1,
      slices = Array.from({ length: n }, none);
    for (const [x, y, z] of part.cells) {
      const e = slices[(k === 0 ? x : k === 1 ? y : z) - from];
      if (x < e[0]) e[0] = x;
      if (y < e[1]) e[1] = y;
      if (z < e[2]) e[2] = z;
      if (x > e[3]) e[3] = x;
      if (y > e[4]) e[4] = y;
      if (z > e[5]) e[5] = z;
    }
    const after = slices.map((e) => [...e]);
    for (let i = n - 2; i >= 0; i--) grow(after[i], after[i + 1]);
    const before = none();
    for (let i = 1; i < n; i++) {
      grow(before, slices[i - 1]);
      const saved = part.volume - volume(before) - volume(after[i]);
      if (saved > worth * part.volume && (!best || saved > best.saved)) best = { saved, k, at: from + i };
    }
  }
  if (!best) return null;
  const { k, at, saved } = best;
  return {
    saved,
    halves: [wrap(part.cells.filter((o) => o[k] < at)), wrap(part.cells.filter((o) => o[k] >= at))],
  };
}
