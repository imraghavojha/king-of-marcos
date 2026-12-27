import type { World } from './world.ts';
import { panelCovers } from '../shared/city-load.ts';
import { isFlat } from '../shared/city.ts';

/** Numbers for each box in World.bounds. */
export const STRIDE = 10;
// Heights of walkable surfaces in a column. Half-metre edge samples stop
// opposite neighbours from connecting across a thin wall. All players share
// these samples, but each floods the reachable surfaces from its own feet.
const levels = 16,
  N = 64,
  cells = N * N;
const delta = [1, -1, N, -N, N + 1, N - 1, 1 - N, -N - 1];
export class Columns {
  private tags = new Float64Array(65536);
  private ramp = new Uint8Array(65536);
  private count = new Uint8Array(65536);
  private heights = new Float32Array(65536 * levels);
  private low = new Float32Array(256);
  private high = new Float32Array(256);
  private candidates = new Float32Array(256);
  private rev = -1;
  invalidate(w: World, i: number) {
    if (this.rev !== w.revision - 1 && this.rev !== w.revision) return;
    this.rev = w.revision;
    const { panel: p, c, s, cp, sp } = w.boxes[i];
    // Child furniture can extend beyond a supporting floor's bounds.
    if (p.furniture) {
      this.tags.fill(0);
      return;
    }
    const depth = Math.abs(cp) * p.half[2] + Math.abs(sp) * p.half[1];
    const rx = Math.abs(c) * p.half[0] + Math.abs(s) * depth + 0.6;
    const rz = Math.abs(s) * p.half[0] + Math.abs(c) * depth + 0.6;
    for (let x = Math.floor(2 * (p.center[0] - rx)); x <= 2 * (p.center[0] + rx); x++)
      for (let z = Math.floor(2 * (p.center[2] - rz)); z <= 2 * (p.center[2] + rz); z++)
        this.tags[(x & 255) | ((z & 255) << 8)] = 0;
  }
  /** A tree fell here, or stands again. After world.revision has gone up for it. */
  forget(w: World, x: number, z: number, r: number) {
    if (this.rev !== w.revision - 1 && this.rev !== w.revision) return;
    this.rev = w.revision;
    for (let u = Math.floor(2 * (x - r)); u <= 2 * (x + r); u++)
      for (let v = Math.floor(2 * (z - r)); v <= 2 * (z + r); v++) this.tags[(u & 255) | ((v & 255) << 8)] = 0;
  }
  get(w: World, x: number, z: number) {
    if (this.rev !== w.revision) {
      this.rev = w.revision;
      this.tags.fill(0);
    }
    const u = x * 2,
      v = z * 2,
      k = (u & 255) | ((v & 255) << 8),
      tag = u + v * 65536 + 4294967296;
    if (this.tags[k] === tag) return k;
    this.tags[k] = tag;
    this.ramp[k] = 0;
    const near = w.underfoot(x, z),
      { bounds } = w;
    let nb = 0,
      nf = 0,
      base = Infinity;
    for (let j = 0; j < near.length; j++) {
      const i = near[j],
        o = i * STRIDE;
      // Most of a tall house stands beside this column. The list of numbers says so without a look at the panels themselves.
      const dx = x - bounds[o],
        dz = z - bounds[o + 1],
        side = dx * bounds[o + 5] - dz * bounds[o + 6];
      if (Math.abs(side) > bounds[o + 7] + 0.285) continue;
      const depth = dx * bounds[o + 6] + dz * bounds[o + 5];
      // A stair is as wide for a way as its treads. Whoever walks it keeps off the rail by himself.
      if (Math.abs(depth) > bounds[o + 9] + 0.285 || w.boxes[i].rail || !w.active(i)) continue;
      const { panel: p, cp, sp } = w.boxes[i],
        h = p.half;
      if (Math.abs(depth) > Math.abs(cp) * h[2] + Math.abs(sp) * h[1] + 0.285) continue;
      const flat = isFlat(p.kind);
      const t = cp > 0.1 ? (h[1] - depth * sp) / cp : h[1];
      const top = p.center[1] + t;
      if (flat && cp > 0.1) {
        if (!panelCovers(p, side, depth * cp - t * sp)) continue;
        // Short flights leave fewer than four samples between landings.
        // On longer runs cardinal links keep actors away from the inside rail.
        if (p.kind === 'stair' && h[2] < 2) this.ramp[k] = 1;
        if (nf < 255) this.candidates[nf++] = top;
        base = Math.min(base, top);
      }
      if (nb > 252) continue;
      const bottom = flat ? top - (h[1] * 2) / Math.max(0.1, cp) : p.center[1] - h[1];
      if (p.opening && side >= p.opening[0] + 0.28 && side <= p.opening[2] - 0.28) {
        this.low[nb] = bottom;
        this.high[nb++] = p.center[1] + p.opening[1];
        this.low[nb] = p.center[1] + p.opening[3];
        this.high[nb++] = top;
      } else {
        this.low[nb] = bottom;
        this.high[nb++] = top;
      }
    }
    const terrain = w.threshold(x, z, w.ground?.heightAt(x, z) ?? 0);
    if (terrain <= base + 0.2) this.candidates[nf++] = terrain;
    // Below a bridge there is a second floor: the road it crosses.
    const road = w.ground?.heightAt(x, z, 'ground') ?? terrain;
    if (road < terrain - 2.4 && road <= base + 0.2 && nf < 255) this.candidates[nf++] = road;
    let n = 0;
    next: for (let j = 0; j < nf && n < levels; j++) {
      const y = this.candidates[j];
      if (w.lot?.overlap(x, y, z, 0.29, 1.65) || (w.trees && w.trees.hit(x, y, z, 0.29, 1.65) >= 0)) continue;
      for (let l = 0; l < nb; l++) if (this.low[l] < y + 1.62 && this.high[l] > y + 0.39) continue next;
      for (let l = 0; l < n; l++)
        if (Math.abs(y - this.heights[k * levels + l]) < 0.4) {
          this.heights[k * levels + l] = Math.max(y, this.heights[k * levels + l]);
          continue next;
        }
      this.heights[k * levels + n++] = y;
    }
    this.count[k] = n;
    return k;
  }
  hasRamp(w: World, x: number, z: number) {
    return this.ramp[this.get(w, x, z)];
  }
  match(k: number, y: number, limit: number) {
    let match = -1;
    for (let i = 0; i < this.count[k]; i++) {
      const d = Math.abs(this.heights[k * levels + i] - y);
      if (d < limit) {
        match = i;
        limit = d;
      }
    }
    return match;
  }
  height(k: number, i: number) {
    return this.heights[k * levels + i];
  }
}

export class Storeys {
  cost = new Int16Array(cells * levels);
  parent = new Uint16Array(cells * levels);
  private height = new Float32Array(cells * levels);
  private queue = new Uint16Array(cells * levels);
  private masks = new Uint16Array(cells);
  private head = 0;
  private size = 0;
  /** The flood ran dry in a small pocket, so narrow diagonal steps count as well. */
  private fine = false;
  /** The middle of the goal's square is inside something, though the player beside it is not. */
  lost = false;
  private world!: World;
  private ox = 0;
  private oz = 0;
  /** Cells within shut metres of this place are closed. Zero opens them. */
  shutX = 0;
  shutZ = 0;
  shut = 0;
  /** px, pz: the half-metre square the player is in, which decides on which side of a wall he is. */
  update(w: World, ox: number, y: number, oz: number, px = ox + 32.5, pz = oz + 32.5) {
    this.world = w;
    this.ox = ox;
    this.oz = oz;
    const cols = w.columns!,
      q = this.queue,
      goal = N * 32 + 32;
    this.masks.fill(0);
    this.cost.fill(-1);
    const col = cols.get(w, ox + 32.5, oz + 32.5),
      layer = cols.match(col, y, 1.1);
    const start = goal + cells * Math.max(0, layer);
    this.height[start] = layer < 0 ? y : cols.height(col, layer);
    this.masks[goal] = 1 << Math.max(0, layer);
    this.cost[start] = 0;
    this.parent[start] = start;
    q[0] = start;
    this.head = 0;
    this.size = 1;
    this.fine = false;
    this.lost = layer < 0;
    if (!this.lost) return;
    const sx = Math.sign(px - ox - 32.5),
      sz = Math.sign(pz - oz - 32.5);
    if (!sx || !sz) return;
    for (const [dx, dz] of [[sx, 0], [0, sz], [sx, sz]]) {
      const X = ox + 32.5 + dx,
        Z = oz + 32.5 + dz,
        key = cols.get(w, X, Z),
        l = cols.match(key, y, 0.86);
      if (l < 0 || w.covered(px, y + 1, pz, X, cols.height(key, l) + 1, Z)) continue;
      const cell = goal + dx + dz * N,
        next = cell + l * cells;
      this.masks[cell] |= 1 << l;
      this.height[next] = cols.height(key, l);
      this.cost[next] = 1;
      this.parent[next] = start;
      q[this.size++] = next;
    }
  }
  // Continue breadth-first expansion only as far as the next requesting
  // actor. Finishing each visited node preserves tie order across queries.
  expand(until = -1) {
    const w = this.world,
      cols = w.columns!,
      ox = this.ox,
      oz = this.oz,
      q = this.queue;
    for (;;) {
      if (this.head === this.size) {
        // Aisles between shelves can be passable and still miss every whole metre.
        if (this.fine || this.size > 400) return;
        this.fine = true;
        this.head = 0;
      }
      const h = this.head++;
      const j = q[h],
        flat = j % cells,
        r = flat >> 6,
        c = flat & 63;
      const x = ox + c + 0.5,
        z = oz + r + 0.5,
        foot = this.height[j];
      // Oblique stair flights can leave only diagonal links across
      // the turn. Keep ordinary street floods four-connected.
      const directions = c > 0 && c < 63 && r > 0 && r < 63 && (this.fine || cols.hasRamp(w, x, z)) ? 8 : 4;
      for (let dir = 0; dir < directions; dir++) {
        if ((!c && dir === 1) || (c === 63 && dir === 0) || (!r && dir === 3) || (r === 63 && dir === 2)) continue;
        const m = flat + delta[dir],
          X = ox + (m & 63) + 0.5,
          Z = oz + (m >> 6) + 0.5;
        if (this.shut && (X - this.shutX) ** 2 + (Z - this.shutZ) ** 2 < this.shut ** 2) continue;
        const key = cols.get(w, X, Z),
          l = cols.match(key, foot, 0.86);
        if (l < 0 || this.masks[m] & (1 << l)) continue;
        const top = cols.height(key, l),
          edge = cols.get(w, (x + X) * 0.5, (z + Z) * 0.5);
        const mid = cols.match(edge, (foot + top) * 0.5, 0.44);
        if (mid < 0 || Math.max(Math.abs(cols.height(edge, mid) - foot), Math.abs(cols.height(edge, mid) - top)) > 0.47)
          continue;
        const next = m + l * cells;
        this.masks[m] |= 1 << l;
        this.height[next] = top;
        this.cost[next] = this.cost[j] + 1;
        this.parent[next] = j;
        q[this.size++] = next;
      }
      if (until >= 0 && this.cost[until] >= 0) return;
    }
  }
  node(cell: number, y: number) {
    if (cell < 0 || cell >= cells) return -1;
    if (this.head < this.size || (!this.fine && this.size <= 400)) {
      const cols = this.world.columns!;
      const key = cols.get(this.world, this.ox + (cell & 63) + 0.5, this.oz + (cell >> 6) + 0.5);
      const layer = cols.match(key, y, 0.91);
      if (layer >= 0 && !(this.masks[cell] & (1 << layer))) this.expand(cell + layer * cells);
    }
    let mask = this.masks[cell],
      nearest = -1,
      d = 0.91;
    while (mask) {
      const bit = mask & -mask,
        index = cell + (31 - Math.clz32(bit)) * cells;
      const diff = Math.abs(this.height[index] - y);
      if (diff < d) {
        nearest = index;
        d = diff;
      }
      mask -= bit;
    }
    return nearest;
  }
}
