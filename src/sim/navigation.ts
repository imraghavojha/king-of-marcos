import { Detour } from './detour.ts';
import { Storeys } from './floors.ts';
import { Field, type Land } from './land.ts';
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
  cost: Int16Array = new Int16Array(N * N);
  queue = new Uint16Array(N * N);
  parent: Uint16Array | Int32Array = new Uint16Array(N * N);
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
  /** Tick of the last new map. */
  private filled = -9;
  private land?: Land;
  /** For ways to many places in turn: where to look whether somebody else has the one he needs. */
  shared?: Ways;
  /** Which of eight ticks is his to look at what broke. */
  turn = 0;
  field?: Field;
  private at: [number, number, number] = [0, 0, 0];
  /** On the ground of a mission with a map the ways are already known. Only the distances are new. */
  private onLand(world: World, land: Land, x: number, y: number, z: number) {
    const at = this.at,
      u = Math.floor(x),
      v = Math.floor(z),
      h = Math.round(y * 2) / 2;
    if (this.land === land && at[0] === u && at[1] === h && at[2] === v) {
      if (this.revision === land.revision) return;
      // Something broke, but the player stands still. In a shoot-out that is every tick, so the fields take turns.
      if (land.tick % 8 !== this.turn && this.revision >= 0) return;
      if (!land.touched(x, z, 34, this.revision)) {
        this.revision = land.revision;
        return;
      }
    }
    // In a car he crosses a square in every tick, and three metres make no difference to whoever is on the way to him. On foot nobody is that fast.
    const age = land.tick - this.filled;
    if (this.land === land && this.revision >= 0 && age >= 0 && age < 4 && Math.abs(at[0] - u) < 4 && Math.abs(at[2] - v) < 4 && Math.abs(at[1] - h) < 1) return;
    this.filled = land.tick;
    this.land = land;
    this.at = [u, h, v];
    this.revision = land.revision;
    let start = land.at(x, y, z, 0.91);
    if (start < 0) {
      // His square lies in a wall or on a table. Take the closest one on his side of it.
      let best = 9;
      for (let a = -2; a <= 2; a++)
        for (let b = -2; b <= 2; b++) {
          const j = land.at(u + a + 0.5, y, v + b + 0.5, 1.3);
          if (j < 0) continue;
          const d = (land.x[j] - x) ** 2 + (land.z[j] - z) ** 2;
          if (d >= best || world.covered(x, y + 1.2, z, land.x[j], land.y[j] + 1.2, land.z[j])) continue;
          best = d;
          start = j;
        }
    }
    if (this.shared && !this.shut) this.field = this.shared.to(land, start, x, z);
    else (this.field ??= new Field()).fill(land, start, x, z, this.shutX, this.shutZ, this.shut);
    this.cost = this.field.cost;
    this.parent = this.field.parent;
  }
  update(world: World, x: number, y: number, z: number) {
    if (world.land) return this.onLand(world, world.land, x, y, z);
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
    if (this.land) {
      const m = this.land.at(x, y, z, 0.91);
      return m < 0 ? -1 : this.cost[m];
    }
    const u = Math.floor(x) - this.x,
      v = Math.floor(z) - this.z;
    if (u < 1 || u >= N - 1 || v < 1 || v >= N - 1) return -1;
    const j = u + v * N,
      m = this.layers ? this.layers.node(j, y) : j;
    return m < 0 ? -1 : this.cost[m];
  }
  /** Where to put his feet on the way to square m. On stairs the next square may lie across a corner. The straight line there leads
   * through a third one, from where the way may lead back, and he would go to and fro for ever: so to the corner first. */
  turnX = 0;
  turnZ = 0;
  toward(m: number, x: number, z: number) {
    this.turnX = this.tx(m);
    this.turnZ = this.tz(m);
    const a = Math.floor(x) + 0.5, b = Math.floor(z) + 0.5;
    if (!this.layers || Math.abs(this.turnX - a) !== 1 || Math.abs(this.turnZ - b) !== 1) return;
    const X = (a + this.turnX) / 2, Z = (b + this.turnZ) / 2;
    if ((x - X) ** 2 + (z - Z) ** 2 < 0.04) return;
    this.turnX = X;
    this.turnZ = Z;
  }
  next(x: number, z: number, world?: World, y = 0) {
    if (this.land) {
      const { land, cost } = this,
        m = land.at(x, y, z, 0.91);
      if (m >= 0 && cost[m] >= 0) return cost[m] ? this.parent[m] : -1;
      // He straddles the edge of something. Any square he can step to will do.
      let best = -1;
      for (let k = 0; k < 4; k++) {
        const c = land.at(x + (k < 2 ? 1 - k * 2 : 0), y, z + (k > 1 ? 5 - k * 2 : 0), 0.91);
        if (c < 0 || cost[c] < 0 || (best >= 0 && cost[c] >= cost[best])) continue;
        if (!world?.covered(x, y + 1, z, land.x[c], y + 1, land.z[c])) best = c;
      }
      return best;
    }
    const u = Math.floor(x) - this.x,
      v = Math.floor(z) - this.z;
    if (u < 1 || u >= N - 1 || v < 1 || v >= N - 1) return -1;
    const j = u + v * N;
    if (this.layers) {
      const m = this.layers.node(j, y);
      if (m >= 0) {
        if (!this.cost[m]) return -1;
        // Where four squares meet he belongs to all of them, and takes the one that is furthest on.
        const X = Math.round(x), Z = Math.round(z);
        if ((x - X) ** 2 + (z - Z) ** 2 < 0.04) {
          let on = m;
          for (let k = 0; k < 4; k++) {
            const c = this.layers.node(X - this.x - (k & 1) + (Z - this.z - (k >> 1)) * N, y);
            if (c >= 0 && this.cost[c] < this.cost[on] && !world?.covered(x, y + 1, z, this.tx(c), y + 1, this.tz(c))) on = c;
          }
          if (on !== m) return on;
        }
        return this.parent[m];
      }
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
    if (this.land) return this.land.x[i];
    return this.x + (i % N) + 0.5;
  }
  tz(i: number) {
    if (this.land) return this.land.z[i];
    return this.z + Math.floor((i % (N * N)) / N) + 0.5;
  }
}
/**
 * A few flows for many men who are led to places of their own. Each flow asks for a new way exactly when it did before, but if one of the
 * last sixteen led to the same point over the same ground, it gets that one. A way is only written over once no flow holds it any more.
 */
export class Ways {
  readonly flows: Flow[];
  private known: { field: Field; land?: Land; revision: number; cuts: number; start: number; x: number; z: number; used: number }[] = [];
  private uses = 0;
  constructor(lanes: number) {
    this.flows = Array.from({ length: lanes }, () => Object.assign(new Flow(), { shared: this }));
  }
  to(land: Land, start: number, x: number, z: number) {
    const { known } = this;
    let way = known.find((k) => k.land === land && k.revision === land.revision && k.cuts === land.cuts && k.start === start && k.x === x && k.z === z);
    if (!way) {
      if (known.length < 16) known.push((way = { field: new Field(), revision: 0, cuts: 0, start, x, z, used: 0 }));
      else for (const k of known) if ((!way || k.used < way.used) && !this.flows.some((f) => f.field === k.field)) way = k;
      way!.field.fill(land, start, x, z, 0, 0, 0);
      Object.assign(way!, { land, revision: land.revision, cuts: land.cuts, start, x, z });
    }
    way!.used = ++this.uses;
    return way!.field;
  }
}
const flow = (turn: number) => Object.assign(new Flow(), { turn });
const WIDE = 120;
interface Wide {
  field: Field;
  square: number;
  land?: Land;
}
export class Crowd {
  private wide: Wide[] = [];
  private coming: Wide[] = [];
  private spread(slot: Wide, land: Land, square: number, most: number) {
    // A wall that falls meanwhile is only seen by the next one, four seconds later at most.
    if (slot.square !== square || slot.land !== land) {
      slot.square = square;
      slot.land = land;
      slot.field.fill(land, square, square < 0 ? 0 : land.x[square], square < 0 ? 0 : land.z[square], 0, 0, 0, WIDE, most);
    } else slot.field.go(land, most);
  }
  private slot = (): Wide => ({ field: new Field(), square: -2 });
  /** The ways from everywhere within 120 m to where a player was a few seconds ago. */
  far(land: Land, k: number, square: number) {
    const w = (this.wide[k] ??= this.slot());
    this.spread(w, land, square, Infinity);
    return w.field;
  }
  /** Works on the next wide field, a slice per tick. The old one stays in use meanwhile. */
  prepare(land: Land, k: number, square: number, anew = false) {
    const slot = (this.coming[k] ??= this.slot());
    // Whoever stays where he is gets a new one too: something may have come down beside him since.
    if (anew) slot.square = -2;
    this.spread(slot, land, square, 1500);
  }
  swap(k: number) {
    [this.wide[k], this.coming[k]] = [this.coming[k] ?? this.slot(), this.wide[k] ?? this.slot()];
  }
  refuge = new Flow();
  routeCost(w: World, k: number, p: readonly number[], x: number, y: number, z: number) {
    const d = Math.sqrt((p[0] - x) ** 2 + (p[1] - y) ** 2 + (p[2] - z) ** 2);
    if (w.land) {
      // Steps go along the grid and are longer than the way of a man who cuts across.
      if (d > 31) return d + 12;
      const f = this.flows[k];
      f.update(w, p[0], p[1], p[2]);
      const cost = f.distance(x, y, z);
      return cost < 0 ? Infinity : Math.max(d, cost * 0.8);
    }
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
  flows = [0, 1, 2, 3].map(flow);
  flanks = [4, 5, 6, 7].map(flow);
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
  /** apart: the distance men like to keep. 0.86 in a press, more in a loose mass. */
  avoid(a: Army, i: number, x: number, z: number, apart = 0.86) {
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
          if (d >= apart * apart) continue;
          const f = Math.min(8, apart / Math.sqrt(d + 0.001) - 1);
          dx += du * f;
          dz += dv * f;
          if (!d) dx += i < j ? -0.35 : 0.35;
        }
      }
    this.dx = dx;
    this.dz = dz;
  }
}
