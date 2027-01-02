import type { Area, Mission } from './mission.ts';
import type { World } from './world.ts';
import type { Vec3 } from '../shared/types.ts';
import { Columns } from './floors.ts';
import { inside } from './region.ts';
import { STEP } from '../shared/over.ts';

export type Ground = 'street' | 'yard' | 'room' | 'roof';
/** Height of a square that no longer exists. */
const GONE = 1e6;
const dirs = [1, 0, -1, 0, 0, 1, 0, -1, 1, 1, -1, 1, 1, -1, -1, -1];
/** The same step from the other side. */
const BACK = [1, 0, 3, 2, 7, 6, 5, 4];
const LINKS = 8,
  // Paths may cut a corner outside the regions by this much.
  MARGIN = 6;

/**
 * Every square metre of a mission's regions that a man can walk to, on all storeys,
 * and how the squares hang together. Built once from the undamaged level, so it is
 * the same after a restart. It is what population, patrols and director stand on.
 */
/** Metres: half a man across, and how far beside the middle of a step he may go to get through. */
const BODY = 0.3, LANE = 0.15;
export class Land {
  count = 0;
  x = new Float32Array(4096);
  y = new Float32Array(4096);
  z = new Float32Array(4096);
  links = new Int32Array(4096 * LINKS).fill(-1);
  /**
   * Shut doors: where a step would lead if the piece in between were not there, by its place in `links`. Nobody walks through one. Whoever finds no way without them
   * is told by `toward` before which one he has to wait, and the mark (way.ts) leads to it. Doors that never open (`shut` in course.ts) are walls and not in here.
   */
  gates = new Map<number, number>();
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
  readonly columns = new Columns();
  private mission: Mission;
  constructor(world: World, mission: Mission) {
    this.world = world;
    this.mission = mission;
    const names = new Map<string, number>();
    mission.acts!.forEach((act, k) => act.region.forEach((name) => names.set(name, (names.get(name) ?? 0) | (1 << k))));
    this.areas = [...names].map(([name, bits]) => ({ area: mission.areas[name], acts: bits }));
    const acts = mission.acts!;
    let part = 0;
    const seed = (at: Vec3) => {
      if (part < 255 && this.flood(at, part + 1)) part++;
    };
    for (const at of mission.starts ?? [mission.start]) seed(at);
    for (const act of acts) {
      if (act.beacon && typeof act.beacon !== 'function') seed(typeof act.beacon === 'string' ? mission.areas[act.beacon].center : act.beacon);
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
    // Copied while it is loading, not in the tick in which the first wall falls.
    this.original = { count: this.count, y: this.y.slice(0, this.count), links: this.links.slice(0, this.count * LINKS), part: this.part.slice(0, this.count), gates: new Map(this.gates) };
  }
  /** Each area once, with a bit for every act that uses it. */
  private areas: { area: Area; acts: number }[];
  private open(x: number, z: number) {
    for (const { area: a } of this.areas) {
      const d = (a.center[0] - x) ** 2 + (a.center[2] - z) ** 2;
      if (d > (a.radius + MARGIN) ** 2) continue;
      if (!a.points) return true;
      const y = a.center[1];
      if (inside(a, x, y, z)) return true;
      for (let k = 0; k < 8; k += 2) if (inside(a, x + dirs[k] * MARGIN, y, z + dirs[k + 1] * MARGIN)) return true;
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
    // The number may have belonged to another square before a restart. Until it is this one's turn it leads nowhere.
    this.links.fill(-1, i * LINKS, i * LINKS + LINKS);
    this.high.fill(0, i * LINKS, i * LINKS + LINKS);
    this.x[i] = x;
    this.y[i] = y;
    this.z[i] = z;
    this.part[i] = part;
    this.below[i] = this.cells.get(key) ?? -1;
    this.cells.set(key, i);
    this.acts[i] = 0;
    for (const a of this.areas) if ((this.acts[i] & a.acts) !== a.acts && inside(a.area, x, y, z)) this.acts[i] |= a.acts;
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
    this.pending.push(first);
    this.grow();
    return true;
  }
  /** Squares whose surroundings have to be looked at again, and how many of them are done. */
  private pending: number[] = [];
  private done = 0;
  /** Is there still work left from something that broke? */
  get busy() {
    return this.done < this.pending.length;
  }
  /**
   * Connects these squares with what is around them, and goes on into whatever ground is new. `steps`: at most about so
   * many looks at a neighbour. The rest waits for the next call.
   */
  private grow(steps = Infinity) {
    const w = this.world,
      cols = this.columns,
      { pending } = this;
    while (this.done < pending.length && steps > 0) {
      const i = pending[this.done++],
        x = this.x[i],
        y = this.y[i],
        z = this.z[i];
      if (y === GONE) continue;
      const ramp = cols.hasRamp(w, x, z);
      this.links.fill(-1, i * LINKS, i * LINKS + LINKS);
      if (this.gates.size) for (let o = i * LINKS, e = o + LINKS; o < e; o++) this.gates.delete(o);
      this.high.fill(0, i * LINKS, i * LINKS + LINKS);
      // A low wall of the ground is thinner than a square and may stand between two of them. Nobody steps over it, so beside one a real step is tried as well.
      // The same beside a piece of the course: the columns know nothing of gates and doors that are no part of a house.
      const piece = !!w.course?.beside(x, y, z, 1.5);
      let walled = !!w.ground?.nearby(x, z).length;
      for (let d = 0; d < 8; d++) {
        // Doors in houses that stand at an angle can only be walked through diagonally.
        if (d === 4 && !walled && !ramp) break;
        const before = this.count,
          j = this.reach(i, x + dirs[d * 2], z + dirs[d * 2 + 1]);
        if (j < 0) walled = true;
        else {
          this.links[i * LINKS + d] = j;
          if (this.count > before) pending.push(j);
        }
      }
      for (let d = 0; d < 8; d++) {
        const o = i * LINKS + d,
          j = this.links[o];
        if (j < 0) continue;
        // Half a metre between samples is enough for a chair leg. Next to walls a real step is tried.
        if (walled || piece) steps--;
        if ((walled || piece) && !this.passes(i, j)) {
          this.links[o] = -1;
          if (piece && !this.dead(i, j) && this.passes(i, j, true)) this.gates.set(o, j);
        }
        else if (this.part[j] !== this.part[i]) this.merge(this.part[j], this.part[i]);
      }
      steps -= 0.25;
    }
    if (this.busy) return;
    this.pending = [];
    this.done = 0;
  }
  /** The square a man gets to with one step, made if it is new. */
  private reach(i: number, u: number, v: number) {
    const w = this.world,
      cols = this.columns,
      x = this.x[i],
      y = this.y[i],
      z = this.z[i],
      mk = cols.get(w, u, v),
      l = cols.match(mk, y, 0.86);
    if (l < 0) return -1;
    const h = cols.height(mk, l),
      ek = cols.get(w, (x + u) / 2, (z + v) / 2),
      e = cols.match(ek, (y + h) / 2, 0.44);
    if (e < 0 || Math.max(Math.abs(cols.height(ek, e) - y), Math.abs(cols.height(ek, e) - h)) > 0.47) return -1;
    const cell = key(u, v);
    let j = this.cells.get(cell) ?? -1;
    while (j >= 0 && Math.abs(this.y[j] - h) > 0.4) j = this.below[j];
    if (j >= 0) return j;
    if (!this.open(u, v) || w.waterHeight(u, v) > h + 0.7) return -1;
    // The columns know panels and parked cars. Low walls and kerbs of the terrain are only known here.
    if (w.ground?.nearby(u, v).length && w.blocked(u, h, v, 0.29, 1.7)) return -1;
    return this.add(u, h, v, cell, this.part[i]);
  }
  /** Is it one of the doors that nobody ever opens? Any other piece may be taken away. Halfway between the two squares, and a little before and behind. */
  private dead(i: number, j: number) {
    const c = this.world.course!;
    for (let k = 1; k < 4; k++) {
      const t = k / 4, x = this.x[i] + (this.x[j] - this.x[i]) * t, y = this.y[i] + (this.y[j] - this.y[i]) * t, z = this.z[i] + (this.z[j] - this.z[i]) * t;
      if (c.overlap(x, y, z, 0.13, 1.6) > 0.03 && c.def.pieces![c.found].shut) return true;
    }
    return false;
  }
  /** `bare`: as if no piece of the course and no car stood there. */
  private passes(i: number, j: number, bare = false) {
    const w = this.world;
    // Three looks along a step miss a railing twenty centimetres wide. People ran against it for the rest of the evening (10, both railings of the west street).
    if (w.ground?.fenced(this.x[i], this.y[i], this.z[i], this.x[j], this.y[j], this.z[j], STEP, 1.6)) return false;
    // One wide look at the middle first: where nothing stands for a whole step around, nothing else has to be tried. That is most of them.
    const long = Math.hypot(this.x[j] - this.x[i], this.z[j] - this.z[i]), X = (this.x[i] + this.x[j]) / 2, Z = (this.z[i] + this.z[j]) / 2, Y = w.groundHeight(X, Z, (this.y[i] + this.y[j]) / 2 + 0.42, bare),
      clear = !w.blocked(X, Y, Z, long / 2 + BODY, 1.8, bare);
    for (let k = 1; k < 4; k++) {
      const t = k / 4,
        x = this.x[i] + (this.x[j] - this.x[i]) * t,
        z = this.z[i] + (this.z[j] - this.z[i]) * t,
        y = this.y[i] + (this.y[j] - this.y[i]) * t,
        // Feet find the step. Only what stands above it can stop him.
        h = w.groundHeight(x, z, y + 0.42, bare);
      if (Math.abs(h - y) > 0.6 || (!clear && w.blocked(x, h, z, 0.13, 1.6, bare))) return false;
    }
    if (clear) return true;
    // A thin one gets through, and with his shoulders? In the middle, a little beside it, or in a bend from one lane to the next: doorways seldom stand on the lines of this map, and
    // past the end of a screen nobody walks at a slant (9, the cloth in the cellar: without the bend the stair behind it was lost to everybody).
    const u = (-(this.z[j] - this.z[i]) / long) * LANE, v = ((this.x[j] - this.x[i]) / long) * LANE;
    for (let k = 1, got = 31; k < 6; k++) {
      const t = k / 6, near = got | (got << 1) | (got >> 1), y = this.y[i] + (this.y[j] - this.y[i]) * t;
      got = 0;
      for (let o = 0; o < 5; o++) {
        if (!(near & (1 << o))) continue;
        const x = this.x[i] + (this.x[j] - this.x[i]) * t + u * (o - 2), z = this.z[i] + (this.z[j] - this.z[i]) * t + v * (o - 2);
        if (!w.blocked(x, w.groundHeight(x, z, y + 0.42, bare), z, BODY, 1.6, bare)) got |= 1 << o;
      }
      if (!got) return false;
    }
    return true;
  }
  /** What `hop` has found out about each link: 0 not asked, 1 he walks, 2 he has to jump. */
  private high = new Uint8Array(0);
  /**
   * Does a player have to jump to get from this square to that one? Soldiers climb 47 cm, he takes 41. His foot is taken along the step in tens of centimetres, in the middle and a little beside it on
   * both sides: the same planks are often low enough there. `o`: the link from one to the other.
   */
  hop(o: number, i: number, j: number) {
    const rise = this.y[j] - this.y[i];
    if (rise < 0.35) return false;
    if (this.high.length <= o) { const old = this.high; this.high = new Uint8Array(this.links.length); this.high.set(old); }
    return (this.high[o] ||= this.steep(i, j) ? 2 : 1) === 2;
  }
  private steep(i: number, j: number) {
    const w = this.world, a = this.x[i], b = this.z[i], u = this.x[j] - a, v = this.z[j] - b, n = Math.ceil(Math.hypot(u, v) * 10);
    for (const side of [0, 0.25, -0.25]) {
      let floor = this.y[i], k = 1;
      for (; k <= n; k++) {
        const x = a + (u * k) / n - v * side, z = b + (v * k) / n + u * side;
        if (w.groundHeight(x, z, floor + 0.8) > floor + STEP) break;
        floor = w.groundHeight(x, z, floor + STEP);
        // Low enough there, but a post stands in the way (6, between the foot of the stairs and the door of the front hall).
        if (w.blocked(x, floor, z, 0.2, 1.75)) break;
      }
      if (k > n) return false;
    }
    return true;
  }
  private merge(from: number, into: number) {
    for (let i = 0; i < this.count; i++) if (this.part[i] === from) this.part[i] = into;
  }

  // ---- A town in a war does not stay as it was ----

  /** Goes up with every change, so that ways can be worked out again. */
  revision = 0;
  /** The same for whoever changes `links` by hand, without anybody having to look for new ways at once. */
  cuts = 0;
  /** The time of the game, for work that is spread over several ticks. */
  tick = 0;
  private log: [revision: number, x: number, z: number][] = [];
  /** Has anything changed within this distance since then? */
  touched(x: number, z: number, reach: number, since: number) {
    const { log } = this;
    if (!log.length || log[0][0] > since + 1) return true;
    return log.some((c) => c[0] > since && Math.abs(c[1] - x) < reach && Math.abs(c[2] - z) < reach);
  }
  private original: Pick<Land, 'count' | 'y' | 'links' | 'part' | 'gates'>;
  /**
   * Squares of the undamaged town. They keep their numbers, whatever falls, comes or goes, so whoever draws one by chance draws from these:
   * `count` depends on everything that has happened before, and a saved game would go on differently.
   */
  get town() {
    return this.original.count;
  }
  /** Has anything ever been looked at again? */
  private hurt = false;
  /** The highest square of a cell says for all of them in which refresh() they were last looked at. */
  private looked = new Uint32Array(0);
  private look = 0;
  /**
   * Something fell or was moved in these rectangles: x0, z0, x1, z1. Their squares are looked at again, each once however
   * many of them overlap. What is gone is gone at once. The ways around it follow with settle().
   */
  refresh(where: readonly (readonly [number, number, number, number])[]) {
    if (!where.length) return;
    this.hurt = true;
    const w = this.world,
      cols = this.columns;
    if (this.looked.length < this.count) {
      this.looked = new Uint32Array(this.x.length);
      this.look = 0;
    }
    const look = ++this.look;
    for (const [x0, z0, x1, z1] of where)
      for (let u = Math.floor(x0) - 1; u <= Math.floor(x1) + 1; u++)
        for (let v = Math.floor(z0) - 1; v <= Math.floor(z1) + 1; v++) {
          const top = this.cells.get(key(u, v)) ?? -1;
          if (top < 0 || this.looked[top] === look) continue;
          this.looked[top] = look;
          for (let j = top; j >= 0; j = this.below[j]) {
            if (this.y[j] === GONE) continue;
            // His floor is gone, or something lies on it now.
            if (cols.match(cols.get(w, this.x[j], this.z[j]), this.y[j], 0.3) < 0) {
              this.y[j] = GONE;
              this.links.fill(-1, j * LINKS, j * LINKS + LINKS);
            } else this.pending.push(j);
          }
        }
    // Until somebody has looked again they keep their old ways, only not to where there is nothing any more.
    for (let n = this.done; n < this.pending.length; n++)
      for (let o = this.pending[n] * LINKS, e = o + LINKS; o < e; o++) if (this.links[o] >= 0 && this.y[this.links[o]] === GONE) this.links[o] = -1;
    this.changed(where);
  }
  /** Goes on with what refresh() has left. Without `steps` until it is done. */
  settle(steps = Infinity) {
    if (!this.busy) return;
    const { pending } = this,
      spots = new Map<number, [number, number, number, number]>();
    let n = this.done;
    this.grow(steps);
    // Where the ways have changed now, in pieces of eight metres.
    for (const end = this.busy ? this.done : pending.length; n < end; n++) {
      const x = this.x[pending[n]],
        z = this.z[pending[n]];
      spots.set(key(x / 8, z / 8), [x, z, x, z]);
    }
    this.changed([...spots.values()]);
  }
  private changed(where: readonly (readonly [number, number, number, number])[]) {
    this.revision++;
    // Too many places to keep them apart: then everybody looks.
    if (where.length > 48) this.log.length = 0;
    else for (const [x0, z0, x1, z1] of where) this.log.push([this.revision, (x0 + x1) / 2, (z0 + z1) / 2]);
    // All of one change or nothing of it: touched() goes by the oldest one that is left.
    while (this.log.length > 64) {
      const [oldest] = this.log[0];
      while (this.log.length && this.log[0][0] === oldest) this.log.shift();
    }
  }
  /** Back to the undamaged town, for a restart. False: nothing had happened to it yet. */
  reset() {
    if (!this.hurt) return false;
    const o = this.original;
    // New squares lie on top of the old ones in their cell. Taken off again, last one first, the old ones are what is left.
    for (let i = this.count - 1; i >= o.count; i--) {
      const cell = key(this.x[i], this.z[i]);
      if (this.below[i] < 0) this.cells.delete(cell);
      else this.cells.set(cell, this.below[i]);
    }
    this.count = o.count;
    this.y.set(o.y);
    this.links.set(o.links);
    this.high.fill(0);
    this.part.set(o.part);
    this.gates = new Map(o.gates);
    this.pending = [];
    this.done = 0;
    this.revision++;
    this.log.length = 0;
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
  /** Does a railing or a low wall stand between this point and that square? Nobody gets over one on foot, however near the square is. */
  fenced(x: number, y: number, z: number, i: number) {
    return !!this.world.ground?.fenced(x, y, z, this.x[i], this.y[i], this.z[i], STEP, 1.6);
  }
  /** The closest square to a point, looking at most this many metres around. One on his side of a railing, if there is any. */
  near(p: Vec3, reach: number, part = 0) {
    let beyond = -1;
    for (let r = 0; r <= reach; r++) {
      let best = -1,
        d = Infinity;
      for (let u = -r; u <= r; u++)
        for (let v = -r; v <= r; v++) {
          if (Math.max(Math.abs(u), Math.abs(v)) !== r) continue;
          const j = this.at(p[0] + u, p[1], p[2] + v, 1.3 + r * 0.15);
          if (j < 0 || (part && this.part[j] !== part)) continue;
          const e = (this.x[j] - p[0]) ** 2 + (this.z[j] - p[2]) ** 2 + 4 * (this.y[j] - p[1]) ** 2;
          if (e >= d) continue;
          if (this.fenced(p[0], p[1], p[2], j)) { if (beyond < 0) beyond = j; continue; }
          d = e;
          best = j;
        }
      if (best >= 0) return best;
    }
    return beyond;
  }
  /** Is there nothing any more where this square was? The lists of an act (`of`, `named`) are those of the undamaged town. */
  gone(i: number) {
    return this.y[i] === GONE;
  }
  /** The squares that still stand round where this one was, the nearest first. */
  around(i: number, reach = 12) {
    const out: number[] = [], part = this.part[i], x = this.x[i], y = this.original.y[i], z = this.z[i], d = (k: number) => (this.x[k] - x) ** 2 + (this.z[k] - z) ** 2 + 4 * (this.y[k] - y) ** 2;
    if (i >= this.original.count) return out;
    for (let u = -reach; u <= reach; u++)
      for (let v = -reach; v <= reach; v++) {
        const k = this.at(x + u, y, z + v, 1.3 + Math.max(Math.abs(u), Math.abs(v)) * 0.15);
        if (k >= 0 && (!part || this.part[k] === part)) out.push(k);
      }
    return out.sort((a, b) => d(a) - d(b) || a - b);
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
    return (['street', 'yard', 'room', 'roof'] as const)[(this.kinds[i] || 1) - 1];
  }

  // Breadth first from one square. Results are borrowed until the next call.
  steps = new Uint16Array(0);
  reached = new Int32Array(0);
  from = new Int32Array(0);
  private mark = new Uint32Array(0);
  private stamp = 0;
  /** What the last spread() was for. route() keeps to it when it cuts corners. */
  private mounted = false;
  /** Squares where somebody on a horse has room: 1 yes, 2 no, 0 not asked yet. For one state of the map. */
  private saddle = new Uint8Array(0);
  private saddled = -1;
  /**
   * The map asks whether a man on foot fits. Under sloping stands he does, and a rider goes in with his head first (04, both stands of the square).
   * From a kerb upwards, as tall as he sits, and a little wider than the horse, for it does not turn on the spot.
   */
  rides(i: number) {
    if (this.saddle.length < this.count || this.saddled !== this.revision) {
      this.saddle = new Uint8Array(this.x.length);
      this.saddled = this.revision;
    }
    return (this.saddle[i] ||= this.world.blocked(this.x[i], this.y[i] + 0.45, this.z[i], 0.55, 2.2) ? 2 : 1) === 1;
  }
  /** Fills `reached` with every square within this many steps, nearest first, and returns how many there are. `mounted`: only where a horse has room. `doors`: through shut ones as well, to see which one is in the way. */
  spread(start: number, limit: number, goal = -1, mounted = false, doors = false) {
    this.mounted = mounted;
    if (this.mark.length < this.count) {
      const room = this.x.length;
      this.steps = new Uint16Array(room);
      this.reached = new Int32Array(room);
      this.from = new Int32Array(room);
      this.mark = new Uint32Array(room);
      this.stamp = 0;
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
        let j = this.links[i * LINKS + d];
        if (j < 0 && doors) j = this.gates.get(i * LINKS + d) ?? -1;
        if (j < 0 || this.mark[j] === stamp || this.y[j] === GONE || (mounted && !this.rides(j))) continue;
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
  /** Is there a step from one square to the one beside it, and no shut door? */
  linked(a: number, b: number) {
    for (let d = 0; d < LINKS; d++) if (this.links[a * LINKS + d] === b) return true;
    return false;
  }
  /** The squares one can step to from this one. */
  beside(i: number) {
    return Array.from(this.links.subarray(i * LINKS, i * LINKS + LINKS)).filter((j) => j >= 0);
  }
  /**
   * The way to a square as far as he can go it: every square of it, and whether that is all of it. Before a shut door he stops. If not even open doors would
   * bring him there, it ends where he is nearest to `to`.
   */
  toward(start: number, goal: number, to: Vec3, limit: number): { steps: number[]; there: boolean } {
    const n = this.spread(start, limit, goal);
    if (this.cost(goal) >= 0) return { steps: this.trail(goal), there: true };
    let near = start, best = Infinity;
    for (let k = 0; k < n; k++) {
      const i = this.reached[k], d = (this.x[i] - to[0]) ** 2 + (this.z[i] - to[2]) ** 2 + 4 * (this.y[i] - to[1]) ** 2;
      if (d < best) { best = d; near = i; }
    }
    const nearest = this.trail(near);
    if (goal >= 0 && this.gates.size) {
      this.spread(start, limit, goal, false, true);
      const all = this.trail(goal), shut = all.findIndex((i, k) => k + 1 < all.length && !this.linked(i, all[k + 1]));
      if (shut >= 0) return { steps: all.slice(0, shut + 1), there: false };
    }
    return { steps: nearest, there: false };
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
      if (i < 0 || (this.mounted && i !== a && !this.rides(i)) || this.step(i, x + sx, z + sz) < 0 || this.step(i, x - sx, z - sz) < 0) return false;
    }
    return i === b;
  }
  /** Is the way to this square of the last spread() open, if some squares are `shut` now? `known` keeps the answers for one spread. */
  passable(to: number, shut: (i: number) => boolean, known: Map<number, boolean>): boolean {
    const chain: number[] = [];
    let i = to;
    while (i >= 0 && !known.has(i)) {
      chain.push(i);
      i = this.from[i];
    }
    let free = i < 0 || known.get(i)!;
    while (chain.length) {
      const k = chain.pop()!;
      free &&= !shut(k);
      known.set(k, free);
    }
    return free;
  }
  /** Every square on the way from the start of the last spread to one it reached. */
  trail(to: number) {
    const steps: number[] = [];
    if (this.cost(to) >= 0) for (let i = to; i >= 0; i = this.from[i]) steps.push(i);
    return steps.reverse();
  }
  /** Walking route from the start of the last spread to a square it reached: x, y, z of each corner. */
  route(to: number) {
    if (this.cost(to) < 0) return;
    const steps: number[] = [];
    for (let i = to; i >= 0; i = this.from[i]) steps.push(i);
    return this.corners(steps.reverse());
  }
  /** Only the points where a way turns: x, y, z of each. */
  corners(steps: ArrayLike<number>) {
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
/** How far every square around a player is from him, and which way leads there. One per player. */
export class Field {
  cost = new Int16Array(0);
  parent = new Int32Array(0);
  /** The squares it reaches, nearest first. */
  seen = new Int32Array(0);
  count = 0;
  /** Goes through shut doors too: for the mark, which then stands before the first of them. */
  doors = false;
  /** So many metres of a way round are better than one step for which a player has to jump. 0: for soldiers, who climb it. */
  hops = 0;
  /** Nothing is left to do: it has been everywhere it gets to. */
  over = false;
  /** Squares behind such a step, the square before it and what it costs there: three numbers each, the cheapest first. */
  private late: number[] = [];
  private lateAt = 0;
  /** Starts from the player's square. Squares inside the closed disc are left out. */
  fill(land: Land, start: number, x: number, z: number, shutX: number, shutZ: number, shut: number, reach = NEAR, most = Infinity) {
    if (this.cost.length < land.x.length) {
      this.cost = new Int16Array(land.x.length).fill(-1);
      this.parent = new Int32Array(land.x.length);
      this.seen = new Int32Array(land.x.length);
      this.count = 0;
    }
    const { cost, parent, seen } = this;
    for (let k = 0; k < this.count; k++) cost[seen[k]] = -1;
    this.count = this.head = 0;
    this.late.length = this.lateAt = 0;
    this.over = start < 0;
    if (start < 0) return;
    cost[start] = 0;
    parent[start] = start;
    seen[0] = start;
    this.count = 1;
    this.area = [x, z, shutX, shutZ, shut, reach];
    this.go(land, most);
  }
  private head = 0;
  private area = [0, 0, 0, 0, 0, 0];
  /** Goes on for at most so many squares, so that a large field can be spread over several ticks. */
  go(land: Land, most = Infinity) {
    const { cost, parent, seen } = this,
      { links } = land,
      [x, z, shutX, shutZ, shut, reach] = this.area,
      r2 = shut * shut,
      end = this.head + most;
    const { late, hops } = this;
    let n = this.count,
      h = this.head;
    /** Those behind a high step whose turn it is, at this distance or nearer. */
    const turn = (far: number) => {
      for (; this.lateAt < late.length && late[this.lateAt + 2] <= far; this.lateAt += 3) {
        const j = late[this.lateAt];
        if (cost[j] >= 0) continue;
        cost[j] = late[this.lateAt + 2];
        parent[j] = late[this.lateAt + 1];
        seen[n++] = j;
      }
    };
    for (; h < end; h++) {
      // Everything on his own level is done. What is left lies behind a step.
      while (h === n && this.lateAt < late.length) turn(late[this.lateAt + 2]);
      if (h === n) { this.over = true; break; }
      const i = seen[h],
        next = cost[i] + 1;
      if (next > reach * 3) { this.over = true; break; }
      if (this.lateAt < late.length) turn(next);
      for (let o = i * LINKS, e = o + LINKS; o < e; o++) {
        let j = links[o];
        if (j < 0 && this.doors) j = land.gates.get(o) ?? -1;
        if (j < 0 || cost[j] >= 0) continue;
        // It is filled from the place, and whoever walks along it comes the other way: that step has to be there too. A slanted one beside a wall is often there in one direction only,
        // and a mark that led along it jumped to and fro before a step of the stairs (6, 8,450 of 196,626).
        const back = j * LINKS + BACK[o & 7];
        if (links[back] !== i && !(this.doors && land.gates.get(back) === i)) continue;
        const u = land.x[j],
          v = land.z[j];
        if (Math.abs(u - x) > reach || Math.abs(v - z) > reach || land.y[j] === GONE) continue;
        if (shut && (u - shutX) ** 2 + (v - shutZ) ** 2 < r2) continue;
        if (hops && land.hop(back, j, i)) { late.push(j, i, next + hops); continue; }
        cost[j] = next;
        parent[j] = i;
        seen[n++] = j;
      }
    }
    this.count = n;
    this.head = h;
  }
  /** Would it know this square if there were a way? */
  covers(land: Land, i: number) {
    const [x, z, , , , reach] = this.area;
    return this.count > 0 && Math.abs(land.x[i] - x) <= reach && Math.abs(land.z[i] - z) <= reach;
  }
  /** The squares from here to the player, this one first. Empty if there is no way. */
  way(from: number, most: number) {
    const out: number[] = [];
    if (from < 0 || !(this.cost[from] >= 0)) return out;
    for (let i = from; out.length < most; i = this.parent[i]) {
      out.push(i);
      if (!this.cost[i]) break;
    }
    return out;
  }
}
const NEAR = 32;
const key = (x: number, z: number) => Math.floor(x) + 32768 + (Math.floor(z) + 32768) * 65536;
