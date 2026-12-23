import type { Mission } from './mission.ts';
import type { World } from './world.ts';
import type { Vec3 } from '../shared/types.ts';
import { Columns } from './floors.ts';
import { inside } from './region.ts';

export type Ground = 'street' | 'yard' | 'room' | 'roof';
const dirs = [1, 0, -1, 0, 0, 1, 0, -1, 1, 1, -1, 1, 1, -1, -1, -1];
const LINKS = 8,
  // Paths may cut a corner outside the regions by this much.
  MARGIN = 6;

/**
 * Every square metre of a mission's regions that a man can walk to, on all storeys,
 * and how the squares hang together. Built once from the undamaged level, so it is
 * the same after a restart. It is what population, patrols and director stand on.
 */
export class Land {
  count = 0;
  x = new Float32Array(4096);
  y = new Float32Array(4096);
  z = new Float32Array(4096);
  links = new Int32Array(4096 * LINKS).fill(-1);
  /** One bit per act whose region holds the square. */
  acts = new Uint16Array(4096);
  /** Squares with the same number can reach each other. */
  part = new Uint8Array(4096);
  /** Squares by act and area, as population.ts asks for them. */
  named = new Map<string, Int32Array>();
  /** Per act: the squares to put people on. */
  of: Int32Array[] = [];
  private below = new Int32Array(4096);
  private cells = new Map<number, number>();
  private kinds: Uint8Array;
  private world: World;
  private columns = new Columns();
  private mission: Mission;
  constructor(world: World, mission: Mission) {
    this.world = world;
    this.mission = mission;
    const acts = mission.acts!;
    let part = 0;
    const seed = (at: Vec3) => {
      if (part < 255 && this.flood(at, part + 1)) part++;
    };
    for (const at of mission.starts ?? [mission.start]) seed(at);
    for (const act of acts) {
      if (typeof act.beacon !== 'function') seed(typeof act.beacon === 'string' ? mission.areas[act.beacon].center : act.beacon);
    }
    // Ground behind a locked gate or across a river does not hang together with the start.
    for (const act of acts) for (const name of act.region) seed(mission.areas[name].center);
    this.kinds = new Uint8Array(this.count);
    this.of = acts.map((_, k) => {
      const list: number[] = [],
        sizes = new Uint32Array(256);
      for (let i = 0; i < this.count; i++) if (this.acts[i] & (1 << k)) sizes[this.part[i]]++;
      // The rest is table tops and closed cupboards.
      const main = sizes.indexOf(Math.max(...sizes));
      for (let i = 0; i < this.count; i++) if (this.acts[i] & (1 << k) && this.part[i] === main) list.push(i);
      return Int32Array.from(list);
    });
  }
  private open(x: number, z: number) {
    for (const act of this.mission.acts!)
      for (const name of act.region) {
        const a = this.mission.areas[name];
        if (!a.points) {
          if ((a.center[0] - x) ** 2 + (a.center[2] - z) ** 2 < (a.radius + MARGIN) ** 2) return true;
        } else {
          const y = a.center[1];
          if (inside(a, x, y, z)) return true;
          for (let k = 0; k < 8; k += 2) if (inside(a, x + dirs[k] * MARGIN, y, z + dirs[k + 1] * MARGIN)) return true;
        }
      }
    return false;
  }
  private add(x: number, y: number, z: number, key: number, part: number) {
    const i = this.count++;
    if (i === this.x.length) {
      const grow = <T extends Float32Array | Int32Array | Uint16Array | Uint8Array>(old: T, fill = 0): T => {
        const next = new (old.constructor as new (n: number) => T)(old.length * 2);
        next.set(old);
        if (fill) next.fill(fill, old.length);
        return next;
      };
      this.x = grow(this.x);
      this.y = grow(this.y);
      this.z = grow(this.z);
      this.links = grow(this.links, -1);
      this.acts = grow(this.acts);
      this.part = grow(this.part);
      this.below = grow(this.below);
    }
    this.x[i] = x;
    this.y[i] = y;
    this.z[i] = z;
    this.part[i] = part;
    this.below[i] = this.cells.get(key) ?? -1;
    this.cells.set(key, i);
    this.mission.acts!.forEach((act, k) => {
      if (act.region.some((name) => inside(this.mission.areas[name], x, y, z))) this.acts[i] |= 1 << k;
    });
    return i;
  }
  private flood(at: Vec3, part: number) {
    const w = this.world,
      cols = this.columns,
      first = this.count;
    const X = Math.floor(at[0]),
      Z = Math.floor(at[2]);
    // The point itself may be half inside a wall or a table. Its neighbours will do.
    for (let r = 0; r < 9 && this.count === first; r++) {
      const x = X + (r % 3) - 1 + 0.5,
        z = Z + Math.floor(r / 3) - 1 + 0.5;
      if (this.at(x, at[1], z, 1.3) >= 0) return false;
      const k = cols.get(w, x, z),
        level = cols.match(k, at[1], 1.6);
      if (level < 0) continue;
      const y = cols.height(k, level);
      if (!w.blocked(x, y, z, 0.29, 1.7) && this.open(x, z)) this.add(x, y, z, key(x, z), part);
    }
    if (this.count === first) return false;
    for (let i = first; i < this.count; i++) {
      const x = this.x[i],
        y = this.y[i],
        z = this.z[i];
      const n = cols.hasRamp(w, x, z) ? 8 : 4;
      for (let d = 0; d < n; d++) {
        const u = x + dirs[d * 2],
          v = z + dirs[d * 2 + 1];
        const mk = cols.get(w, u, v),
          l = cols.match(mk, y, 0.86);
        if (l < 0) continue;
        const h = cols.height(mk, l);
        const ek = cols.get(w, (x + u) / 2, (z + v) / 2),
          e = cols.match(ek, (y + h) / 2, 0.44);
        if (e < 0 || Math.max(Math.abs(cols.height(ek, e) - y), Math.abs(cols.height(ek, e) - h)) > 0.47) continue;
        const cell = key(u, v);
        let j = this.cells.get(cell) ?? -1;
        while (j >= 0 && Math.abs(this.y[j] - h) > 0.4) j = this.below[j];
        if (j < 0) {
          if (!this.open(u, v) || w.waterHeight(u, v) > h + 0.7) continue;
          // The columns know panels and parked cars. Low walls and kerbs of the terrain are only known here.
          if (w.ground?.nearby(u, v).length && w.blocked(u, h, v, 0.29, 1.7)) continue;
          j = this.add(u, h, v, cell, part);
        }
        this.links[i * LINKS + d] = j;
      }
    }
    return true;
  }
  /** The square under a point, or -1. */
  at(x: number, y: number, z: number, reach = 1.1) {
    let best = -1;
    for (let j = this.cells.get(key(x, z)) ?? -1; j >= 0; j = this.below[j]) {
      const d = Math.abs(this.y[j] - y);
      if (d < reach) {
        reach = d;
        best = j;
      }
    }
    return best;
  }
  /** The closest square to a point, looking at most this many metres around. */
  near(p: Vec3, reach: number, part = 0) {
    for (let r = 0; r <= reach; r++) {
      let best = -1,
        d = Infinity;
      for (let u = -r; u <= r; u++)
        for (let v = -r; v <= r; v++) {
          if (Math.max(Math.abs(u), Math.abs(v)) !== r) continue;
          const j = this.at(p[0] + u, p[1], p[2] + v, 1.3 + r * 0.15);
          if (j < 0 || (part && this.part[j] !== part)) continue;
          const e = (this.x[j] - p[0]) ** 2 + (this.z[j] - p[2]) ** 2 + 4 * (this.y[j] - p[1]) ** 2;
          if (e < d) {
            d = e;
            best = j;
          }
        }
      if (best >= 0) return best;
    }
    return -1;
  }
  point(i: number): Vec3 {
    return [this.x[i], this.y[i], this.z[i]];
  }
  kind(i: number): Ground {
    if (!this.kinds[i]) {
      const w = this.world,
        x = this.x[i],
        y = this.y[i],
        z = this.z[i];
      const terrain = w.ground?.heightAt(x, z) ?? 0,
        surface = w.ground?.surfaceAt(x, z);
      this.kinds[i] =
        w.ray(x, y + 1, z, 0, 1, 0, 30) >= 0 ? 3 : y > terrain + 2 ? 4 : surface === 'asphalt' || surface === 'concrete' ? 1 : 2;
    }
    return (['street', 'yard', 'room', 'roof'] as const)[this.kinds[i] - 1];
  }

  // Breadth first from one square. Results are borrowed until the next call.
  steps = new Uint16Array(0);
  reached = new Int32Array(0);
  private from = new Int32Array(0);
  private mark = new Uint32Array(0);
  private stamp = 0;
  /** Fills `reached` with every square within this many steps, nearest first, and returns how many there are. */
  spread(start: number, limit: number, goal = -1) {
    if (this.mark.length < this.count) {
      this.steps = new Uint16Array(this.count);
      this.reached = new Int32Array(this.count);
      this.from = new Int32Array(this.count);
      this.mark = new Uint32Array(this.count);
    }
    const stamp = ++this.stamp;
    this.mark[start] = stamp;
    this.steps[start] = 0;
    this.from[start] = -1;
    this.reached[0] = start;
    let n = 1;
    for (let h = 0; h < n; h++) {
      const i = this.reached[h];
      if (i === goal) break;
      if (this.steps[i] >= limit) break;
      for (let d = 0; d < LINKS; d++) {
        const j = this.links[i * LINKS + d];
        if (j < 0 || this.mark[j] === stamp) continue;
        this.mark[j] = stamp;
        this.steps[j] = this.steps[i] + 1;
        this.from[j] = i;
        this.reached[n++] = j;
      }
    }
    return n;
  }
  /** Steps to a square in the last spread, or -1. */
  cost(i: number) {
    return i >= 0 && this.mark[i] === this.stamp ? this.steps[i] : -1;
  }
  private joined(a: number, b: number) {
    for (let d = 0; d < 4; d++) if (this.links[a * LINKS + d] === b) return true;
    return false;
  }
  /** From a square to the one under a point beside it, or -1 if something is in between. */
  private step(i: number, x: number, z: number) {
    const u = Math.floor(x) + 0.5,
      v = Math.floor(z) + 0.5,
      y = this.y[i];
    if (u === this.x[i] && v === this.z[i]) return i;
    if (u === this.x[i] || v === this.z[i]) {
      const next = this.at(u, y, v, 0.87);
      return next >= 0 && this.joined(i, next) ? next : -1;
    }
    // Around both corners, so that no shoulder catches one.
    const p = this.at(u, y, this.z[i], 0.87),
      q = this.at(this.x[i], y, v, 0.87),
      next = this.at(u, y, v, 1.4);
    if (p < 0 || q < 0 || next < 0) return -1;
    return this.joined(i, p) && this.joined(i, q) && this.joined(p, next) && this.joined(q, next) ? next : -1;
  }
  /** Can he walk straight from one square to the other? Follows the links, so thin walls count. */
  private straight(a: number, b: number) {
    const dx = this.x[b] - this.x[a],
      dz = this.z[b] - this.z[a],
      d = Math.max(0.1, Math.hypot(dx, dz)),
      n = Math.max(1, Math.ceil(d * 6)),
      sx = (dz / d) * 0.38,
      sz = (-dx / d) * 0.38;
    let i = a;
    for (let k = 1; k <= n; k++) {
      const x = this.x[a] + (dx * k) / n,
        z = this.z[a] + (dz * k) / n;
      i = this.step(i, x, z);
      if (i < 0 || this.step(i, x + sx, z + sz) < 0 || this.step(i, x - sx, z - sz) < 0) return false;
    }
    return i === b;
  }
  /** Walking route from the start of the last spread to a square it reached: x, y, z of each corner. */
  route(to: number) {
    if (this.cost(to) < 0) return;
    const steps: number[] = [];
    for (let i = to; i >= 0; i = this.from[i]) steps.push(i);
    steps.reverse();
    const out: number[] = [...this.point(steps[0])];
    for (let i = 0; i < steps.length - 1; ) {
      let j = i + 1;
      for (let step = 16; step >= 1; step >>= 1)
        while (j + step < steps.length && j - i < 40 && this.straight(steps[i], steps[j + step])) j += step;
      out.push(...this.point(steps[j]));
      i = j;
    }
    return out;
  }
}
const key = (x: number, z: number) => Math.floor(x) + 32768 + (Math.floor(z) + 32768) * 65536;
