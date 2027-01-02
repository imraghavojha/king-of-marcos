// What a named building draws on its walls and posts past their own boxes: brick piers at a gate, the sides of a locker, plates on a bar. `g.box` in a model
// draws and gives no body, only `m.wall`, `m.slab` and `m.post` do, and the search for tables (mesh.mjs) looks at floors alone.
// This finds such parts in the packed meshes: as a connected piece, as the box it fills, and only where the town has nothing solid yet.
import { moveInterior } from '../../src/client/world/buildings/room-moves.ts';
import { readMeshes } from '../../src/client/world/buildings/mesh-file.ts';
import { bulky } from '../sets/solid.mjs';
import { bytes } from './catalogue.mjs';

/** Metres: how far it has to stand out of what is solid already, and how near to each other two parts are one. */
const OUT = 0.155,
  NEXT = 0.95,
  /** A board on a wall is no niche for anybody if it is not deeper than this. */
  NICHE = 0.35,
  /** A round post fills 0.78 of its box. */
  FILLS = 0.7;

/** Connected pieces of one panel in one mesh, as clouds of corners in metres of the building. */
export function pieces(mesh, id) {
  const { index, position: v, ranges: r } = mesh,
    start = r[2 * id],
    end = start + r[2 * id + 1],
    parent = new Map(),
    root = (a) => {
      while (parent.get(a) !== a) {
        parent.set(a, parent.get(parent.get(a)));
        a = parent.get(a);
      }
      return a;
    },
    key = (i) => `${Math.round(v[3 * i] * 1000)},${Math.round(v[3 * i + 1] * 1000)},${Math.round(v[3 * i + 2] * 1000)}`;
  const at = new Map(),
    faces = [];
  for (let j = start; j < end; j += 3) {
    const ks = [0, 1, 2].map((k) => {
      const i = index[j + k],
        n = key(i);
      if (!parent.has(n)) {
        parent.set(n, n);
        at.set(n, [v[3 * i], v[3 * i + 1], v[3 * i + 2]]);
      }
      return n;
    });
    parent.set(root(ks[0]), root(ks[1]));
    parent.set(root(ks[1]), root(ks[2]));
    faces.push(ks);
  }
  const out = new Map();
  for (const [n, p] of at) {
    const k = root(n);
    if (!out.has(k)) out.set(k, { points: [], volume: 0 });
    out.get(k).points.push(p);
  }
  // What it encloses, seen from one of its own corners: from afar the metres of a large building eat the centimetres. The artist leaves out faces that nobody
  // sees, the back of a plate on its bar. From a corner in the plane of such a face nothing is missing, so the largest of six counts.
  for (const ks of faces) {
    const one = out.get(root(ks[0]));
    (one.faces ??= []).push(ks.map((n) => at.get(n)));
  }
  for (const one of out.values()) {
    const ends = [0, 1, 2].flatMap((k) => [-1, 1].map((q) => one.points.reduce((a, b) => (b[k] * q > a[k] * q ? b : a))));
    one.volume = Math.max(
      ...ends.map((o) =>
        Math.abs(
          one.faces.reduce((sum, f) => {
            const [a, b, c] = f.map((v) => v.map((q, k) => q - o[k]));
            return sum + (a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
          }, 0),
        ),
      ),
    );
    delete one.faces;
  }
  return [...out.values()];
}
/** How much of its box a board fills that leans with its slope, as the low wall before the first row of the stands: measured along the slope, not upright. */
function leaning(points, volume, { yaw, pitch }) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    C = Math.cos(pitch),
    S = Math.sin(pitch),
    lo = [Infinity, Infinity, Infinity],
    hi = [-Infinity, -Infinity, -Infinity];
  for (const [x, y, z] of points)
    [x * c - z * s, y * C + (x * s + z * c) * S, (x * s + z * c) * C - y * S].forEach((q, k) => {
      lo[k] = Math.min(lo[k], q);
      hi[k] = Math.max(hi[k], q);
    });
  const [w, h, d] = lo.map((q, k) => hi[k] - q);
  // It stands across the slope: a kerb or a rail that runs up with it has no upright box of its own.
  return w > h && h > d && h > 0.6 ? volume / (w * h * d) : 0;
}
/** The smallest upright box round these corners: along one of its own edges or along the panel. */
export function fitted(points, yaw) {
  let best;
  const turns = new Set([((yaw % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2)]);
  for (let i = 1; i < Math.min(points.length, 24); i++)
    for (let j = 0; j < i; j++) {
      const x = points[i][0] - points[j][0],
        z = points[i][2] - points[j][2];
      if (Math.hypot(x, z) > 0.1) turns.add(Math.round((((Math.atan2(-z, x) % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2)) * 500) / 500);
    }
  for (const a of turns) {
    const c = Math.cos(a),
      s = Math.sin(a),
      lo = [Infinity, Infinity, Infinity],
      hi = [-Infinity, -Infinity, -Infinity];
    for (const [x, y, z] of points)
      [x * c - z * s, y, x * s + z * c].forEach((q, k) => {
        lo[k] = Math.min(lo[k], q);
        hi[k] = Math.max(hi[k], q);
      });
    const half = lo.map((q, k) => (hi[k] - q) / 2),
      [u, y, w] = lo.map((q, k) => (hi[k] + q) / 2);
    if (!best || half[0] * half[2] < best.half[0] * best.half[2] - 1e-5)
      best = { center: [u * c + w * s, y, -u * s + w * c], half, yaw: a, corners: points.length };
  }
  return best;
}
/** How far a point lies outside a box of the town, at most along one axis. Below 0: in it. */
export function outside({ center, half, yaw, pitch = 0 }, [X, Y, Z]) {
  const x = X - center[0],
    y = Y - center[1],
    z = Z - center[2],
    c = Math.cos(yaw),
    s = Math.sin(yaw),
    f = x * s + z * c,
    C = Math.cos(pitch),
    S = Math.sin(pitch);
  return Math.max(Math.abs(x * c - z * s) - half[0], Math.abs(y * C + f * S) - half[1], Math.abs(f * C - y * S) - half[2]);
}
/** How far a box stands out of the face of the wall it hangs on, or nothing on a floor. */
function outward(p, { center, half, yaw }) {
  if (p.kind === 'floor' || p.kind === 'roof' || p.pitch) return Infinity;
  const c = Math.cos(p.yaw),
    s = Math.sin(p.yaw),
    w = Math.abs((center[0] - p.center[0]) * s + (center[2] - p.center[2]) * c),
    a = Math.cos(yaw - p.yaw),
    b = Math.sin(yaw - p.yaw);
  return w + Math.abs(a) * half[2] + Math.abs(b) * half[0] - p.half[2];
}
const volume = (b) => 8 * b.half[0] * b.half[1] * b.half[2],
  /** The box round two that stand alike, in the axes of the first. Undefined: they do not stand alike. */
  round = (a, b) => {
    const turn = Math.round((b.yaw - a.yaw) / (Math.PI / 2)),
      off = b.yaw - a.yaw - (turn * Math.PI) / 2;
    if (Math.abs(off) > 0.02) return;
    const c = Math.cos(a.yaw),
      s = Math.sin(a.yaw),
      x = b.center[0] - a.center[0],
      z = b.center[2] - a.center[2],
      at = [x * c - z * s, b.center[1] - a.center[1], x * s + z * c],
      h = turn % 2 ? [b.half[2], b.half[1], b.half[0]] : b.half,
      lo = a.half.map((q, k) => Math.min(-q, at[k] - h[k])),
      hi = a.half.map((q, k) => Math.max(q, at[k] + h[k])),
      [u, v, w] = lo.map((q, k) => (q + hi[k]) / 2);
    return {
      ...a,
      center: [a.center[0] + u * c + w * s, a.center[1] + v, a.center[2] - u * s + w * c],
      half: lo.map((q, k) => (hi[k] - q) / 2),
      like: h,
      out: Math.max(a.out, b.out),
      gap: a.half.map((q, k) => Math.abs(at[k]) - q - h[k]),
      shares: (Math.min(a.half[1], at[1] + h[1]) - Math.max(-a.half[1], at[1] - h[1])) / (2 * Math.min(a.half[1], h[1])),
    };
  };
/** Plates on one bar are one thing, and so are the sides of a locker: between them is a niche that is too shallow for anybody, and who slides along the wall would catch on every board. */
function together(parts) {
  const list = [...parts];
  for (let again = true; again;) {
    again = false;
    for (let i = 0; i < list.length; i++)
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i],
          b = list[j],
          u = round(a.box, b.box);
        if (!u) continue;
        const near =
            Math.max(...u.gap) < 0.06 &&
            (volume(u) * 0.95 < volume(a.box) + volume(b.box) ||
              u.half.filter((h, k) => h - Math.min(a.box.half[k], u.like[k]) < 0.015).length > 1),
          niche =
            u.out < NICHE &&
            Math.max(u.gap[0], u.gap[2]) < NEXT &&
            Math.min(u.gap[0], u.gap[2]) < 0 &&
            u.shares > 0.8 &&
            Math.abs(a.box.half[1] - b.box.half[1]) < 0.15;
        if (!near && !niche) continue;
        list[i] = { ...a, box: u, parts: a.parts + b.parts, free: Math.max(a.free, b.free), far: Math.max(a.far, b.far) };
        list.splice(j--, 1);
        again = true;
      }
  }
  return list;
}
/** Seats and table tops that the artist drew with the ceiling over them instead of the floor under them: mesh.mjs looks for them above their own floor and finds
 * none. Solid from that floor up to the top, as all tables are. */
function under(b, p, pieces, bodies) {
  const tops = [];
  for (const { points } of pieces) {
    const box = fitted(points, p.yaw),
      [u, h, d] = box.half,
      [x, y, z] = box.center,
      top = y + h;
    if (h > 0.1 || Math.min(u, d) < 0.16 || Math.max(u, d) < 0.2 || Math.max(u, d) > 2 || top > p.center[1] - p.half[1]) continue;
    const floor = Math.max(
      ...b.panels
        .filter((q) => q.kind === 'floor' && !q.pitch && q !== p && q.center[1] + q.half[1] < top && outside(q, [x, q.center[1], z]) < 0)
        .map((q) => q.center[1] + q.half[1]),
    );
    if (!(top - floor > 0.36 && top - floor < 1.25)) continue;
    const at = [x, (top + floor) / 2, z];
    // What lies on a top is not another one, and what the town has already is left alone.
    if (tops.some((t) => outside(t, at) < 0 || outside(box, t.center.with(1, y)) < 0) || bodies.some((f) => outside(f, at) < 0)) continue;
    tops.push({ ...box, center: at, half: [u, (top - floor) / 2, d] });
  }
  return tops;
}
/** Everything one named building hangs out without a body. `solid`: the building as the game loads it. */
export function hung(b, look, solid) {
  const meshes = readMeshes(bytes('city/buildings/heroes/' + look.hero + '.mesh')),
    [ox, oy, oz] = look.origin,
    bodies = solid.panels.flatMap((p) => [...(p.opening ? [] : [p]), ...(p.furniture ?? [])]),
    out = [];
  // Furniture the game shifts clear of a doorway stands where the game draws it.
  if (meshes.inside) moveInterior(b.id, look.build, meshes.inside, look.origin);
  for (const [id, p] of b.panels.entries()) {
    const c = Math.cos(p.yaw),
      s = Math.sin(p.yaw),
      parts = [];
    for (const name of ['inside', 'near', 'glass']) {
      if (!meshes[name]) continue;
      for (const { points, volume } of pieces(meshes[name], id)) {
        const box = fitted(points, p.yaw),
          size = box.half.map((h) => 2 * h).sort((a, b) => b - a);
        // Smaller than a hand's width in two directions is never more than trim, alone or together.
        if (size[0] < 0.3 || size[1] < 0.1) continue;
        // A frame, a slanting beam or a sheet does not fill its box, and a box there would stop people in the air.
        const fills = Math.max(volume / (8 * box.half[0] * box.half[1] * box.half[2]), p.pitch ? leaning(points, volume, p) : 0);
        if (!(fills > FILLS)) continue;
        box.center = box.center.map((q, k) => q + [ox, oy, oz][k]);
        box.out = outward(p, box);
        // A door and its panes move, or are nobody's wall.
        if (p.opening) {
          const u = (box.center[0] - p.center[0]) * c - (box.center[2] - p.center[2]) * s,
            y = box.center[1] - p.center[1],
            [x0, y0, x1, y1] = p.opening;
          if (u > x0 - 0.05 && u < x1 + 0.05 && y > y0 - 0.05 && y < y1 + 0.05) continue;
          // The wall itself in one piece, door and all: its box would shut the doorway.
          const a = box.yaw - p.yaw,
            wide = Math.abs(Math.cos(a)) * box.half[0] + Math.abs(Math.sin(a)) * box.half[2];
          if (Math.abs((x0 + x1) / 2 - u) < wide && Math.abs((y0 + y1) / 2 - y) < box.half[1] && box.out < OUT) continue;
        }
        const close = bodies.filter(
          (f) => Math.hypot(...f.center.map((q, k) => q - box.center[k])) < Math.hypot(...f.half) + Math.hypot(...box.half),
        );
        // Inside of the box, in steps of at most 15 cm: how much of it is free, and how far out.
        const n = box.half.map((h) => Math.max(2, Math.min(12, Math.ceil((2 * h) / 0.15)))),
          C = Math.cos(box.yaw),
          S = Math.sin(box.yaw);
        let free = 0,
          far = 0;
        for (let i = 0; i <= n[0]; i++)
          for (let j = 0; j <= n[1]; j++)
            for (let k = 0; k <= n[2]; k++) {
              const u = box.half[0] * ((2 * i) / n[0] - 1),
                w = box.half[2] * ((2 * k) / n[2] - 1),
                q = [box.center[0] + u * C + w * S, box.center[1] + box.half[1] * ((2 * j) / n[1] - 1), box.center[2] - u * S + w * C];
              let d = Infinity;
              for (const f of close) d = Math.min(d, outside(f, q));
              if (d > 0.03) free++;
              far = Math.max(far, Math.min(d, 9));
            }
        if (far < 0.04) continue;
        parts.push({
          id,
          mesh: name,
          kind: p.kind,
          build: p.build,
          parts: 1,
          fills,
          free: free / ((n[0] + 1) * (n[1] + 1) * (n[2] + 1)),
          far,
          box,
        });
      }
    }
    // The rule of the stage (tools/sets/solid.mjs), and nothing of its own.
    const found = together(parts).filter((o) => o.far >= OUT && bulky({ getSize: (v) => v.set(...o.box.half.map((q) => 2 * q)) }));
    out.push(...found);
    if (p.kind === 'floor' && !p.pitch && meshes.inside) {
      const all = pieces(meshes.inside, id).map((q) => ({ points: q.points.map((v) => v.map((w, k) => w + look.origin[k])) }));
      for (const box of under(b, p, all, [...bodies, ...found.map((o) => o.box)]))
        out.push({ id, mesh: 'under', kind: p.kind, build: p.build, parts: 1, fills: 1, free: 1, far: 9, box });
    }
  }
  return out;
}
