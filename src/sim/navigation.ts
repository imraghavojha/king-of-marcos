import { Detour } from './detour.ts';
import { Storeys } from './floors.ts';
import type { World } from './world.ts';
import type { Army } from './state.ts';
import { LIMIT } from './state.ts';

// One rolling, metre-resolution distance field per player. Rebuild the flood
// only when its destination cell or the intact panel mask changes.
const N = 64,
  H = N >> 1;
const offsets = [1, -1, N, -N];
export class Flow {
  layers?: Storeys;
  x = 0;
  z = 0;
  y = 0;
  revision = -1;
  cost = new Int16Array(N * N);
  queue = new Uint16Array(N * N);
  parent = new Uint16Array(N * N);
  private shutX = 0;
  private shutZ = 0;
  private shut = 0;
  /** Close a disc, for a second route. Takes effect with the next update. */
  avoid(x: number, z: number, r: number) {
    if (x === this.shutX && z === this.shutZ && r === this.shut) return;
    this.shutX = x;
    this.shutZ = z;
    this.shut = r;
    this.revision = -1;
  }
  private half = 0;
  update(world: World, x: number, y: number, z: number) {
    const px = (Math.floor(x * 2) + 0.5) / 2,
      pz = (Math.floor(z * 2) + 0.5) / 2,
      half = px * 4096 + pz;
    x = Math.floor(x) - H;
    z = Math.floor(z) - H;
    y = Math.round(y * 2) * 0.5;
    if (x === this.x && z === this.z && y === this.y && world.revision === this.revision && (half === this.half || !this.layers?.lost)) return;
    this.half = half;
    this.x = x;
    this.z = z;
    this.y = y;
    this.revision = world.revision;
    if (world.columns) {
      this.layers ??= new Storeys();
      this.layers.shutX = this.shutX;
      this.layers.shutZ = this.shutZ;
      this.layers.shut = this.shut;
      this.layers.update(world, x, y, z, px, pz);
      this.cost = this.layers.cost;
      this.parent = this.layers.parent;
      return;
    }
    const c = this.cost,
      q = this.queue;
    c.fill(-1);
    let head = 0,
      tail = 1;
    const goal = H * N + H;
    c[goal] = 0;
    q[0] = goal;
    while (head < tail) {
      const j = q[head++];
      for (let k = 0; k < 4; k++) {
        const m = j + offsets[k];
        if (c[m] !== -1) continue;
        const col = m % N;
        if ((col === 0 && k === 0) || (col === N - 1 && k === 1)) continue;
        const u = x + col + 0.5,
          v = z + Math.floor(m / N) + 0.5;
        if ((this.shut && (u - this.shutX) ** 2 + (v - this.shutZ) ** 2 < this.shut ** 2) || world.navBlocked(u, y, v, false)) {
          c[m] = -2;
          continue;
        }
        // Endpoints alone miss thin walls halfway between cells.
        if (world.navBlocked((u + x + (j % N) + 0.5) * 0.5, y, (v + z + Math.floor(j / N) + 0.5) * 0.5, true)) continue;
        this.parent[m] = j;
        c[m] = c[j] + 1;
        q[tail++] = m;
      }
    }
  }
  distance(x: number, y: number, z: number) {
    const u = Math.floor(x) - this.x,
      v = Math.floor(z) - this.z;
    if (u < 1 || u >= N - 1 || v < 1 || v >= N - 1) return -1;
    const j = u + v * N,
      m = this.layers ? this.layers.node(j, y) : j;
    return m < 0 ? -1 : this.cost[m];
  }
  next(x: number, z: number, world?: World, y = 0) {
    const u = Math.floor(x) - this.x,
      v = Math.floor(z) - this.z;
    if (u < 1 || u >= N - 1 || v < 1 || v >= N - 1) return -1;
    const j = u + v * N;
    if (this.layers) {
      const m = this.layers.node(j, y);
      if (m >= 0) return this.cost[m] ? this.parent[m] : -1;
      let best = -1;
      for (let k = 0; k < 4; k++) {
        const c = this.layers.node(j + offsets[k], y);
        if (
          c >= 0 &&
          (best < 0 || this.cost[c] < this.cost[best]) &&
          !world?.covered(x, y + 1, z, this.tx(c), y + 1, this.tz(c))
        )
          best = c;
      }
      return best;
    }
    if (this.cost[j] > 0) return this.parent[j];
    let best = -1,
      score = this.cost[j] < 0 ? 32767 : this.cost[j];
    for (let k = 0; k < 4; k++) {
      const m = j + offsets[k];
      if (this.cost[m] < 0 || this.cost[m] >= score) continue;
      // An actor can straddle a blocked grid cell. Recover on its own side of the wall.
      if (world?.covered(x, y + 1, z, this.tx(m), y + 1, this.tz(m))) continue;
      score = this.cost[m];
      best = m;
    }
    return best;
  }
  tx(i: number) {
    return this.x + (i % N) + 0.5;
  }
  tz(i: number) {
    return this.z + Math.floor((i % (N * N)) / N) + 0.5;
  }
}
export class Crowd {
  refuge = new Flow();
  routeCost(w: World, k: number, p: readonly number[], x: number, y: number, z: number) {
    const d = Math.sqrt((p[0] - x) ** 2 + (p[1] - y) ** 2 + (p[2] - z) ** 2);
    if (
      (!w.boxes.length && !w.lot) ||
      (Math.abs(p[1] - y) < Math.max(0.9, d * 0.45) && !w.covered(x, y + 1, z, p[0], p[1] + 1, p[2]))
    )
      return d;
    if (d > 31) return d + 12;
    const f = this.flows[k];
    f.update(w, p[0], p[1], p[2]);
    const cost = f.distance(x, y, z);
    return cost < 0 ? Infinity : Math.max(d, cost);
  }
  flows = [new Flow(), new Flow(), new Flow(), new Flow()];
  flanks = [new Flow(), new Flow(), new Flow(), new Flow()];
  buckets = new Int16Array(65536);
  links = new Int16Array(LIMIT);
  density = new Uint16Array(65536);
  bins = new Uint16Array(512);
  index = new Uint16Array(LIMIT);
  near = new Uint8Array(LIMIT);
  distance = new Float32Array(LIMIT);
  attacks = new Uint8Array(4);
  arrows = new Uint8Array(4);
  ram = new Uint8Array(4);
  probes = 0;
  replanned = false;
  detour = new Detour();
  count = 0;
  dx = 0;
  dz = 0;
  hash(x: number, z: number) {
    return ((x & 255) << 8) | (z & 255);
  }
  // Cheap ranks also reserve space. Otherwise distant rows can stack
  // on the same metre around a doorway before they reach the active set.
  cell(x: number, z: number) {
    return this.hash(Math.floor(x), Math.floor(z));
  }
  reserve(x: number, z: number, X: number, Z: number) {
    const old = this.cell(x, z),
      next = this.cell(X, Z);
    if (old === next) return true;
    if (this.density[next] >= 3) return false;
    this.density[old]--;
    this.density[next]++;
    return true;
  }
  insert(i: number, x: number, z: number) {
    const cell = this.hash(Math.floor(x), Math.floor(z));
    this.links[i] = this.buckets[cell];
    this.buckets[cell] = i;
  }
  avoid(a: Army, i: number, x: number, z: number) {
    const b = a.view,
      u = Math.floor(x),
      v = Math.floor(z);
    let dx = 0,
      dz = 0;
    for (let m = u - 1; m <= u + 1; m++)
      for (let n = v - 1; n <= v + 1; n++) {
        let limit = 12;
        for (let j = this.buckets[this.hash(m, n)]; j >= 0 && limit--; j = this.links[j]) {
          if (j === i || Math.abs(b.y[i] - b.y[j]) > 1.35) continue;
          const du = x - b.x[j],
            dv = z - b.z[j],
            d = du * du + dv * dv;
          if (d >= 0.73) continue;
          const f = Math.min(8, 0.86 / Math.sqrt(d + 0.001) - 1);
          dx += du * f;
          dz += dv * f;
          if (!d) dx += i < j ? -0.35 : 0.35;
        }
      }
    this.dx = dx;
    this.dz = dz;
  }
}
