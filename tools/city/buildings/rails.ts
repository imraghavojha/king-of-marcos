// Rails beside stairs get a body. The kits draw them on the flight they belong to (rods, posts, balusters, a pane of glass), so nobody
// noticed that people, horses and the fallen went straight through them. This looks at what is drawn, so it holds for every kit there is
// and for the next one, and a rail can never be solid in another place than where it is seen.
import type { Furniture, Panel } from '../../../src/shared/city.ts';
import type { MeshData } from '../../../src/client/world/buildings/mesh.ts';

/** A handrail runs between these heights over the line of the steps, straight up. */
const LOW = 0.62, HIGH = 1.45;
/** Metres beside the flight in which its rails may stand. */
const BESIDE = 0.32;
/** Rods of one rail lie within this much of each other, across. */
const TOGETHER = 0.13;
/** A post may stand this much before the first step. */
const END = 0.15;
/** Beside a rail there is room for whoever walks there: a body is 0.66 m wide. Where less would be left, the rail stays a picture. */
const FREE = 0.8;
const UP = 0.3; // under this it is a string, a tread or a kerb

interface Strip { x0: number; x1: number; z0: number; z1: number; top: number; low: number; glass: boolean; owner: number }

/**
 * Finds the rails in the finished meshes of one building and hangs their bodies on the panels that draw them, so both go together.
 * Returns how many there are. `origin`: what the corners of the meshes are measured from.
 */
export function stairRails(panels: Panel[], meshes: Record<string, MeshData>, origin: readonly number[]): number {
  let made = 0;
  for (const p of panels) if (p.furniture) { p.furniture = p.furniture.filter((f) => !f.rail); if (!p.furniture.length) delete p.furniture; }
  // Which panels draw something near a flight: its own mesh, and that of a wall or landing beside it.
  const boxes = Object.entries(meshes).filter(([name]) => name !== 'far').map(([name, m]) => ({ name, m, reach: reaches(m, origin) }));
  const taken: { owner: number; rail: Furniture }[] = [];
  panels.forEach((p, id) => {
    if (p.kind !== 'stair') return;
    const c = Math.cos(p.yaw), s = Math.sin(p.yaw), cp = Math.cos(p.pitch), sp = Math.sin(p.pitch), [w, h, l] = p.half, long = l * cp; // seen from above
    if (Math.abs(p.pitch) < 0.05) { for (const rail of onSteps(p, id, boxes, origin)) if (!standsAlready(panels, rail) && !taken.some((q) => same(q.rail, rail))) { taken.push({ owner: id, rail }); made++; } return; }
    if (cp < 0.6 || long < 0.45) return;
    const r = Math.hypot(w + BESIDE, long) + 0.1, strips: Strip[] = [], a = [0, 0, 0], b = [0, 0, 0], d = [0, 0, 0];
    for (const { name, m, reach } of boxes) for (let k = 0; k < reach.length; k += 7) {
      if (Math.abs(reach[k + 1] - p.center[0]) > r + reach[k + 4] || Math.abs(reach[k + 3] - p.center[2]) > r + reach[k + 6] || Math.abs(reach[k + 2] - p.center[1]) > 1.6 + long + reach[k + 5]) continue;
      const owner = reach[k], from = m.ranges[owner * 2], to = from + m.ranges[owner * 2 + 1];
      const corner = (i: number, out: number[]) => {
        const v = m.index[i] * 3, x = m.position[v] + origin[0] - p.center[0], y = m.position[v + 1] + origin[1] - p.center[1], z = m.position[v + 2] + origin[2] - p.center[2];
        out[0] = x * c - z * s; out[2] = x * s + z * c; out[1] = y - (h - out[2] * sp) / cp;
      };
      for (let i = from; i < to; i += 3) {
        corner(i, a); corner(i + 1, b); corner(i + 2, d);
        const top = Math.max(a[1], b[1], d[1]), low = Math.min(a[1], b[1], d[1]);
        if (top > HIGH || top < LOW || low < -0.35) continue;
        const x0 = Math.min(a[0], b[0], d[0]), x1 = Math.max(a[0], b[0], d[0]);
        if (x1 - x0 > 0.3 || x0 < -w - BESIDE || x1 > w + BESIDE) continue;
        const z0 = Math.max(-long - END, Math.min(a[2], b[2], d[2])), z1 = Math.min(long + END, Math.max(a[2], b[2], d[2]));
        if (z1 <= z0) continue;
        strips.push({ x0, x1, z0, z1, top, low, glass: name === 'glass', owner });
      }
    }
    // Rods in one line, one after the other, make a rail.
    strips.sort((q, t) => q.x0 + q.x1 - t.x0 - t.x1);
    for (let i = 0; i < strips.length;) {
      let j = i + 1; const at = (q: Strip) => (q.x0 + q.x1) / 2;
      while (j < strips.length && at(strips[j]) - at(strips[j - 1]) < 0.06 && at(strips[j]) - at(strips[i]) < TOGETHER) j++;
      const group = strips.slice(i, j); i = j;
      // The handrail itself: what lies in the uppermost hand's breadth. Its height over the steps is the height of the rail.
      const heights = group.map((q) => q.top).sort((q, t) => q - t), top = heights[Math.floor(heights.length * 0.96)];
      const hand = group.filter((q) => q.low > UP && q.low > top - 0.2 && q.top > top - 0.16 && q.z1 - q.z0 > 0.1 && q.top - q.low < 0.2), all = union(hand, hand.length ? [] : uprights(group, top));
      for (const [z0, z1] of all) {
        if (z1 - z0 < Math.min(0.9, long * 1.1)) continue;
        const here = group.filter((q) => q.z1 > z0 && q.z0 < z1), x0 = Math.min(...here.map((q) => q.x0)), x1 = Math.max(...here.map((q) => q.x1));
        // Things people carry up or lean on a wall are no rail: a rail has a foot, or bars, or hangs on the wall beside it.
        const count = new Map<number, number>(); for (const q of here) count.set(q.owner, (count.get(q.owner) ?? 0) + q.z1 - q.z0);
        const owner = [...count].sort((q, t) => t[1] - q[1])[0][0], thick = Math.max(0.05, Math.min(0.14, x1 - x0));
        const glass = here.some((q) => q.glass && q.z1 - q.z0 > 0.3), shut = glass || wall(here, z0, z1, top);
        const v = (z0 + z1) / 2, u = (x0 + x1) / 2, up = (h - v * sp) / cp, tall = top * cp, local = up + top / 2;
        const rail: Furniture = {
          center: [p.center[0] + u * c + v * s, p.center[1] + local, p.center[2] - u * s + v * c], half: [thick / 2, tall / 2, (z1 - z0) / 2 / cp],
          yaw: p.yaw, pitch: p.pitch, rail: true, ...(!shut && { open: true }), surface: glass ? 'glass' : shut ? panels[owner].surface : 'metal',
        };
        // Boards and stone that belong to a wall are that wall, and it is solid already.
        if (shut && !glass && !['stair', 'floor', 'rail'].includes(panels[owner].kind)) continue;
        if (standsAlready(panels, rail) || taken.some((q) => same(q.rail, rail))) continue;
        taken.push({ owner, rail }); made++;
      }
    }
  });
  // One after the other: with one of two rails gone, the other may have room enough.
  for (let i = 0; i < taken.length;) if (closesWay(panels, taken, i)) { taken.splice(i, 1); made--; } else i++;
  for (const { owner, rail } of taken) (panels[owner].furniture ??= []).push(rail);
  return made;
}

/** Would this rail shut a way that is open in the picture? Beside it, past its ends, over a low wall it stands on, between two flights side by side, and in the middle of a wide one. */
function closesWay(panels: Panel[], taken: { owner: number; rail: Furniture }[], me: number): boolean {
  const { rail: r } = taken[me], sp = Math.sin(r.pitch ?? 0), cp = Math.cos(r.pitch ?? 0), s = Math.sin(r.yaw), c = Math.cos(r.yaw), [thick, tall, long] = r.half, reach = long + FREE + 0.3;
  const close = (q: { center: readonly number[]; half: readonly number[] }) => Math.hypot(q.center[0] - r.center[0], q.center[2] - r.center[2]) < reach + Math.hypot(q.half[0], q.half[2]) && Math.abs(q.center[1] - r.center[1]) < long + tall + 1 + Math.hypot(...q.half);
  const walls = panels.filter((p) => !['floor', 'roof', 'stair', 'door'].includes(p.kind) && close(p)), things: Furniture[] = [...panels.flatMap((p) => p.furniture ?? []), ...taken.filter((_, i) => i !== me).map((q) => q.rail)].filter(close);
  const within = (q: { center: readonly number[]; half: readonly number[]; yaw: number; pitch?: number; opening?: readonly number[] | null }, x: number, y: number, z: number) => {
    const dx = x - q.center[0], dy = y - q.center[1], dz = z - q.center[2], a = Math.cos(q.yaw), b = Math.sin(q.yaw), e = Math.cos(q.pitch ?? 0), f = Math.sin(q.pitch ?? 0);
    const u = dx * a - dz * b, v = dx * b + dz * a, h = dy * e + v * f, w = v * e - dy * f, o = q.opening;
    return Math.abs(u) < q.half[0] && Math.abs(h) < q.half[1] && Math.abs(w) < q.half[2] && !(o && u > o[0] && u < o[2] && h > o[1] && h < o[3]);
  };
  const shut = (x: number, y: number, z: number) => walls.some((p) => within(p as never, x, y, z)) || things.some((f) => within(f, x, y, z));
  /** The upper face of a flat panel over a place, or null beside it. */
  const over = (p: Panel, x: number, z: number) => { const dx = x - p.center[0], dz = z - p.center[2], a = Math.cos(p.yaw), b = Math.sin(p.yaw), e = Math.cos(p.pitch), v = dx * b + dz * a; return Math.abs(dx * a - dz * b) < p.half[0] && Math.abs(v) < p.half[2] * e ? p.center[1] + (p.half[1] - v * Math.sin(p.pitch)) / e : null; };
  /** The height of the floor or step under a place, if there is one a person could stand on. Where it ends, the way ends. */
  const flats = panels.filter((p) => ['floor', 'roof', 'stair'].includes(p.kind) && close(p));
  const step = (x: number, y: number, z: number) => { let best = -Infinity; for (const p of flats) { const h = over(p, x, z); if (h !== null && h < y + 0.3 && h > best) best = h; } return best; };
  /** Metres free from here, at knee and at hip. A door is open over its whole width, so only what stands beside it counts. */
  const free = (x: number, y: number, z: number, dx: number, dz: number) => { for (let d = 0.03; d < FREE; d += 0.05) if (shut(x + dx * d, y - tall * 0.3, z + dz * d) || shut(x + dx * d, y + tall * 0.6, z + dz * d) || step(x + dx * d, y, z + dz * d) < y - tall - 0.7) return d; return FREE; };
  const n = Math.max(3, Math.ceil(long / 0.3)); let low = 0, split = 0;
  for (let i = 0; i <= n; i++) {
    const t = ((i / n) * 2 - 1) * long * 0.97, x = r.center[0] + t * cp * s, y = r.center[1] - t * sp, z = r.center[2] + t * cp * c;
    // Less than a hand's breadth is a rail on its wall, and there is no way between the two.
    for (const side of [1, -1]) { const f = free(x + side * thick * c, y, z - side * thick * s, side * c, -side * s); if (f < FREE && f > 0.25) return true; }
    // Two flights side by side: people turn round its end and climb across from one to the other.
    for (const side of [1, -1]) for (const d of [0.15, 0.35, 0.55]) { const X = x + side * d * c, Z = z - side * d * s; if (flats.some((p) => p.kind === 'stair' && Math.abs(p.pitch) > 0.1 && Math.cos(p.yaw - r.yaw) * p.pitch * (r.pitch ?? 0) < 0 && over(p, X, Z) !== null && Math.abs(over(p, X, Z)! - (y - tall)) < 1.2)) return true; }
    // In the middle of a wide flight: whoever comes straight out of a door, and every rider, runs into its end.
    if ([1, -1].every((side) => [0.3, 0.6, FREE].every((d) => { const X = x + side * d * c, Z = z - side * d * s; return flats.some((p) => { const h = p.kind === 'stair' ? over(p, X, Z) : null; return h !== null && Math.abs(h - (y - tall)) < 0.45; }); }))) split++;
    // A low wall between two flights is climbed over: the wall is solid already, and the rail on top would make it a high one.
    if ([0, 0.12, -0.12].some((u) => walls.some((p) => within(p as never, x + u * c, y - tall * 0.6, z - u * s))) && ![0, 0.12, -0.12].some((u) => walls.some((p) => within(p as never, x + u * c, y + tall * 0.9, z - u * s)))) low++;
  }
  if (low > n / 2 || split > n / 2) return true;
  for (const end of [1, -1]) { const t = end * long, f = free(r.center[0] + t * cp * s, r.center[1] - t * sp, r.center[2] + t * cp * c, end * s, end * c); if (f < FREE && f > 0.1) return true; }
  return false;
}

/** Steps built one by one, each a block of its own, with a piece of sloping handrail on every other one: a body for each piece. */
function onSteps(p: Panel, id: number, meshes: { name: string; m: MeshData }[], origin: readonly number[]): Furniture[] {
  const out: Furniture[] = [], floor = p.center[1] + p.half[1];
  for (const { m } of meshes) {
    if (id * 2 >= m.ranges.length) continue;
    const from = m.ranges[id * 2], n = m.ranges[id * 2 + 1], part = new Map<number, number>(), spot = new Map<string, number>();
    const root = (v: number): number => { let r = v; while ((part.get(r) ?? r) !== r) r = part.get(r)!; part.set(v, r); return r; };
    for (let i = from; i < from + n; i++) { const v = m.index[i], key = [0, 1, 2].map((k) => Math.round(m.position[v * 3 + k] * 500)).join(), seen = spot.get(key); if (seen === undefined) spot.set(key, v); else part.set(root(v), root(seen)); }
    for (let i = from; i < from + n; i += 3) { part.set(root(m.index[i + 1]), root(m.index[i])); part.set(root(m.index[i + 2]), root(m.index[i])); }
    const rods = new Map<number, number[][]>();
    for (let i = from; i < from + n; i++) { const v = m.index[i], r = root(v), list = rods.get(r) ?? rods.set(r, []).get(r)!; list.push([0, 1, 2].map((k) => m.position[v * 3 + k] + origin[k])); }
    for (const list of rods.values()) {
      const far = (q: number[]) => list.reduce((a, b) => (Math.hypot(...b.map((v, k) => v - q[k])) > Math.hypot(...a.map((v, k) => v - q[k])) ? b : a)), a = far(list[0]), b = far(a);
      const d = b.map((v, k) => v - a[k]), length = Math.hypot(...d), run = Math.hypot(d[0], d[2]);
      if (length < 0.4 || run < 0.35 || Math.abs(d[1]) / run < 0.15 || Math.abs(d[1]) / run > 1) continue;
      const thick = Math.max(...list.map((q) => { const t = q.reduce((s, v, k) => s + (v - a[k]) * d[k], 0) / length ** 2; return Math.hypot(...q.map((v, k) => v - a[k] - d[k] * t)); }));
      const mid = a.map((v, k) => (v + b[k]) / 2), high = mid[1] - floor;
      if (thick > 0.11 || high < 0.45 || high > HIGH) continue;
      // Down to the steps under it, which rise under the rod as it does.
      const yaw = Math.atan2(d[0], d[2]), pitch = -Math.atan2(d[1], run), tall = (high + 0.03) * Math.cos(pitch);
      out.push({ center: [mid[0], floor + high / 2, mid[2]], half: [0.03, tall / 2, length / 2], yaw, pitch, rail: true, open: true, surface: 'metal' });
    }
  }
  // Of the bars of one rail only the uppermost counts.
  return out.filter((r) => !out.some((q) => q !== r && q.half[1] > r.half[1] && Math.hypot(q.center[0] - r.center[0], q.center[2] - r.center[2]) < 0.2));
}

/** Owner, middle and half size of every panel's share of a mesh, seven numbers each. */
function reaches(m: MeshData, origin: readonly number[]): Float64Array {
  const out: number[] = [];
  for (let p = 0; p * 2 < m.ranges.length; p++) {
    const from = m.ranges[p * 2], n = m.ranges[p * 2 + 1]; if (!n) continue;
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = from; i < from + n; i++) for (let k = 0; k < 3; k++) { const v = m.position[m.index[i] * 3 + k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; }
    out.push(p, ...lo.map((v, k) => (v + hi[k]) / 2 + origin[k]), ...lo.map((v, k) => (hi[k] - v) / 2));
  }
  return Float64Array.from(out);
}

/** Tops of posts that stand on the steps in one line: some buildings leave the rail between them to the client. */
function uprights(list: Strip[], top: number): number[] {
  const at: number[] = [];
  for (const q of list) if (q.low < 0.2 && q.top > top - 0.12 && q.z1 - q.z0 < 0.16) { const z = (q.z0 + q.z1) / 2; if (!at.some((v) => Math.abs(v - z) < 0.2)) at.push(z); }
  return at.sort((a, b) => a - b);
}

/** Stretches covered along the flight. A gap of a hand's breadth is a joint, and between two posts there is a rail. */
function union(hand: Strip[], posts: number[]): [number, number][] {
  const out: [number, number][] = [], list = hand.map(({ z0, z1 }) => ({ z0, z1 }));
  for (let i = 1; i < posts.length; i++) if (posts[i] - posts[i - 1] < 3.6) list.push({ z0: posts[i - 1] - 0.03, z1: posts[i] + 0.03 });
  for (const q of [...list].sort((a, b) => a.z0 - b.z0)) { const last = out[out.length - 1]; if (last && q.z0 - last[1] < 0.2) last[1] = Math.max(last[1], q.z1); else out.push([q.z0, q.z1]); }
  return out;
}

/** Boards or masonry instead of bars: no daylight between knee and hip. */
function wall(list: Strip[], z0: number, z1: number, top: number): boolean {
  let shut = 0; const n = 24;
  for (let i = 0; i < n; i++) { const z = z0 + ((i + 0.5) * (z1 - z0)) / n; if (list.some((q) => q.z0 <= z && q.z1 >= z && q.z1 - q.z0 > 0.12 && q.low < top * 0.35 && q.top > top * 0.75)) shut++; }
  return shut > n * 0.8;
}

const same = (a: Furniture, b: Furniture) => {
  const x = a.center[0] - b.center[0], y = a.center[1] - b.center[1], z = a.center[2] - b.center[2], c = Math.cos(a.yaw), s = Math.sin(a.yaw);
  return Math.abs(x * c - z * s) < a.half[0] + b.half[0] + 0.04 && Math.abs(y) < 0.7 && Math.hypot(x, z) < Math.max(a.half[2], b.half[2]) * 0.6;
};

/** Is there a rail, a wall or a parapet of its own in the same place? At three points along it, half way up. */
function standsAlready(panels: Panel[], r: Furniture): boolean {
  let hit = 0; const pitch = r.pitch ?? 0, sp = Math.sin(pitch), cp = Math.cos(pitch), s = Math.sin(r.yaw), c = Math.cos(r.yaw);
  for (const t of [-0.75, 0, 0.75]) {
    const d = r.half[2] * t, x = r.center[0] + d * cp * s, y = r.center[1] - d * sp, z = r.center[2] + d * cp * c;
    if (panels.some((p) => {
      if (p.kind === 'floor' || p.kind === 'roof' || p.kind === 'stair' || p.kind === 'window' || p.kind === 'door') return false;
      const dx = x - p.center[0], dy = y - p.center[1], dz = z - p.center[2], pc = Math.cos(p.yaw), ps = Math.sin(p.yaw), q = Math.cos(p.pitch), e = Math.sin(p.pitch);
      const u = dx * pc - dz * ps, v = dx * ps + dz * pc, b = dy * q + v * e, w = v * q - dy * e, o = p.opening;
      return Math.abs(u) < p.half[0] + 0.06 && Math.abs(b) < p.half[1] && Math.abs(w) < p.half[2] + 0.06 && !(o && u > o[0] && u < o[2] && b > o[1] && b < o[3]);
    })) hit++;
  }
  return hit >= 2;
}
