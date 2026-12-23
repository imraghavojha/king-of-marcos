import { isFlat, type Panel, type PanelKind } from '../../../src/shared/city.ts';
import { toWorld } from '../../../src/shared/city-load.ts';
import type { Vec3 } from '../../../src/shared/types.ts';

// Works out what holds each panel up from where the panels touch. A panel may only rest on one of lower rank, and
// a floor or roof that touches nothing below hangs from a neighbour nearer to a support, so loops cannot form.

const RANK: Record<PanelKind, number> = {
  floor: 0, column: 1, wall: 2, partition: 3, stair: 4, window: 5, door: 5, roof: 6, parapet: 7, rail: 8,
};
/** Kinds that can carry weight. Glass, doors and rails never do. */
const CARRIES = new Set<PanelKind>(['floor', 'column', 'wall', 'partition', 'roof']);
const NEED: Record<PanelKind, number> = {
  floor: 0.45, column: 0.5, wall: 0.4, partition: 0.4, stair: 0.4, window: 1, door: 1, roof: 0.45, parapet: 0.5, rail: 0.5,
};
/** Ordinary buildings lean harder on their walls, so they come down when most of the ground storey is gone. */
const NEED_ORDINARY: Record<PanelKind, number> = { ...NEED, floor: 0.67, column: 0.6, wall: 0.6, partition: 0.6, stair: 0.5, roof: 0.67 };
const REACH = 0.3;
const CELL = 4;

const rank = (p: Panel) => p.storey * 10 + RANK[p.kind];

/** Points that must rest on something: the bottom edge of upright panels, the underside of flat ones. */
function feet(p: Panel): Vec3[] {
  const [x, y, z] = p.half, steps = (n: number) => Array.from({ length: n + 1 }, (_, i) => (i / n) * 2 - 1);
  if (p.kind === 'window' || p.kind === 'door') return [toWorld(p, 0, 0, 0)];
  if (!isFlat(p.kind)) {
    if (!p.outline) return steps(4).map((s) => toWorld(p, s * x * 0.95, -y, 0));
    const low = Math.min(...p.outline.filter((_, i) => i % 2)), xs = p.outline.filter((_, i) => !(i % 2) && p.outline![i + 1] < low + 0.05);
    const [a, b] = [Math.min(...xs), Math.max(...xs)];
    return steps(4).map((s) => toWorld(p, (a + b) / 2 + (s * (b - a)) / 2 * 0.95, low, 0));
  }
  if (p.outline) {
    const points: Vec3[] = [];
    for (let i = 0; i < p.outline.length; i += 2) {
      const j = (i + 2) % p.outline.length;
      for (const t of [0, 0.25, 0.5, 0.75]) points.push(toWorld(p, (p.outline[i] + (p.outline[j] - p.outline[i]) * t) * 0.97, -y, (p.outline[i + 1] + (p.outline[j + 1] - p.outline[i + 1]) * t) * 0.97));
    }
    return points;
  }
  const points: Vec3[] = [];
  for (const s of steps(4)) for (const t of steps(4)) points.push(toWorld(p, s * x * 0.97, -y, t * z * 0.97));
  return points;
}

/** Finds the panels whose box, grown by a reach, holds a point. Built for tens of thousands of panels. */
class Boxes {
  private readonly grid = new Map<number, number[]>();
  private readonly turn: Float64Array;
  private readonly bounds: Float64Array;
  private readonly panels: Panel[];
  constructor(panels: Panel[]) {
    this.panels = panels;
    this.turn = new Float64Array(panels.length * 4);
    this.bounds = new Float64Array(panels.length * 6);
    panels.forEach((p, i) => {
      const cy = Math.cos(p.yaw), sy = Math.sin(p.yaw), cp = Math.cos(p.pitch), sp = Math.sin(p.pitch), [a, b, c] = p.half;
      this.turn.set([cy, sy, cp, sp], i * 4);
      const across = b * Math.abs(sp) + c * Math.abs(cp);
      const reach = [a * Math.abs(cy) + across * Math.abs(sy), b * Math.abs(cp) + c * Math.abs(sp), a * Math.abs(sy) + across * Math.abs(cy)];
      const low = reach.map((r, k) => p.center[k] - r - REACH), high = reach.map((r, k) => p.center[k] + r + REACH);
      this.bounds.set([...low, ...high], i * 6);
      for (let x = Math.floor(low[0] / CELL); x <= Math.floor(high[0] / CELL); x++)
        for (let y = Math.floor(low[1] / CELL); y <= Math.floor(high[1] / CELL); y++)
          for (let z = Math.floor(low[2] / CELL); z <= Math.floor(high[2] / CELL); z++) {
            const key = this.key(x, y, z), list = this.grid.get(key);
            if (list) list.push(i); else this.grid.set(key, [i]);
          }
    });
  }
  private key(x: number, y: number, z: number) { return (x + 4096) * 8192 * 256 + (z + 4096) * 256 + (y + 128); }
  near(q: Vec3): readonly number[] { return this.grid.get(this.key(Math.floor(q[0] / CELL), Math.floor(q[1] / CELL), Math.floor(q[2] / CELL))) ?? NONE; }
  touches(i: number, q: Vec3, reach: number): boolean {
    const b = this.bounds, k = i * 6;
    if (q[0] < b[k] || q[1] < b[k + 1] || q[2] < b[k + 2] || q[0] > b[k + 3] || q[1] > b[k + 4] || q[2] > b[k + 5]) return false;
    const { center, half } = this.panels[i], cy = this.turn[i * 4], sy = this.turn[i * 4 + 1], cp = this.turn[i * 4 + 2], sp = this.turn[i * 4 + 3];
    const dx = q[0] - center[0], dy = q[1] - center[1], dz = q[2] - center[2], v = dx * sy + dz * cy;
    return Math.abs(dx * cy - dz * sy) <= half[0] + reach && Math.abs(dy * cp + v * sp) <= half[1] + reach && Math.abs(v * cp - dy * sp) <= half[2] + reach;
  }
}
const NONE: readonly number[] = [];

/**
 * Fills `supports` and `need` for every panel that has none. `ground` is the height below which a panel simply
 * stands on the earth. `ordinary` picks the rules for generated buildings; heroes keep the ones they were tested with. Returns the ids of panels that touch nothing, which would float.
 */
export function inferSupports(panels: Panel[], ground: number, ordinary = false): number[] {
  const boxes = new Boxes(panels), ranks = panels.map(rank);
  const held = new Uint8Array(panels.length), points = panels.map(feet), loose: number[] = [];
  panels.forEach((p, i) => {
    if (p.supports.length) { held[i] = 1; return; }
    const low = Math.min(...points[i].map((q) => q[1]));
    const fills = p.kind === 'window' || p.kind === 'door';
    if (!fills && p.storey === 0 && low <= ground + 0.6) { held[i] = 1; p.need = 0; return; }
    const found = new Set<number>();
    for (const q of points[i]) for (const j of boxes.near(q)) {
      const s = panels[j];
      if (j === i || found.has(j) || !CARRIES.has(s.kind) || ranks[j] >= ranks[i]) continue;
      // A window hangs in the wall with the hole. Everything else needs its support to be underneath.
      if (fills ? s.kind !== 'wall' && s.kind !== 'partition' : s.center[1] > q[1] + 0.05) continue;
      if (boxes.touches(j, q, fills ? 0.02 : REACH)) found.add(j);
    }
    if (fills && found.size > 1) {
      const d = (j: number) => Math.hypot(...panels[j].center.map((c, k) => c - p.center[k]));
      const best = [...found].sort((a, b) => Number(!panels[a].opening) - Number(!panels[b].opening) || d(a) - d(b))[0];
      found.clear(); found.add(best);
    }
    if (!found.size) { loose.push(i); return; }
    // Light partitions only count where no wall, column or slab carries the same piece.
    const strong = ordinary ? [...found].filter((j) => panels[j].kind !== 'partition') : [];
    p.supports = (strong.length ? strong : [...found]).sort((a, b) => a - b).slice(0, 255);
    p.need = (ordinary ? NEED_ORDINARY : NEED)[p.kind];
    held[i] = 1;
  });

  // Spread outwards from held floors and roofs, one ring at a time.
  let waiting = loose;
  for (;;) {
    const ring: [number, number[]][] = [];
    for (const i of waiting) {
      const p = panels[i], near = new Set<number>();
      for (const q of points[i]) for (const j of boxes.near(q)) {
        if (j !== i && held[j] && !near.has(j) && ranks[j] === ranks[i] && CARRIES.has(panels[j].kind) && boxes.touches(j, q, REACH)) near.add(j);
      }
      if (near.size) ring.push([i, [...near].sort((a, b) => a - b)]);
    }
    if (!ring.length) return waiting;
    for (const [i, near] of ring) { panels[i].supports = near.slice(0, 255); panels[i].need = ordinary ? 0.67 : 0.5; }
    for (const [i] of ring) held[i] = 1;
    waiting = waiting.filter((i) => !held[i]);
  }
}
