import { clearSteps } from './alkek-beds.ts';

/** Trees for the rules and the picture: one file, read the same by server, solo worker, prediction and lab. No three.js, no DOM. */
export const TRUNKS_PATH = 'vegetation/trunks.bin';
export interface Trunks {
  count: number;
  /** Per trunk: x, ground y, z, radius, height, strength (1 is a typical hardwood). */
  data: Float32Array;
  /**
   * Per tree: how far its middle is from its place at the height of the ground, x and z, and how far it moves with every metre upwards, x and z. Live oaks and elms grow at a slant, and upright for the rules they stood half a metre
   * beside their own bark: people walked into it on one side and into air on the other. Not there: all upright. Posts have none.
   */
  lean?: Float32Array;
}
const STRIDE = 6, LEAN = 4;
/** So high the slant goes, metres over the ground. There the trunk ends in its limbs, and from there on the post goes straight up. */
export const BEND = 2.4;
/** Strength in place.py of a palm, whose stem is as thick when it is young, and of a live oak, which is low and carries a crown of fourteen metres. */
const PALM = 0.7, OAK = 1.35;
/**
 * The thickest a trunk is on a tree of this height, both in metres. One model is stretched to every size, with the trunk of a grown tree: an elm six metres high stood on 58 cm, looked like a sapling from the wheel and stopped a bus
 * like a wall (mission 13). A real one that high has 15 to 30. From about ten metres on the models are right. The same for the rules and the picture.
 */
export const slender = (height: number, strength = 1) => (Math.abs(strength - PALM) < 0.01 ? Infinity : height * (strength > OAK - 0.01 ? 0.04 : 0.0225) * Math.max(1, (height / 6.5) ** 2));

export function trunkRows(buffer: ArrayBufferLike): Trunks {
  const [magic, count, stride, leans] = new Uint32Array(buffer, 0, 4);
  if (magic !== 0x54474556 || stride !== STRIDE) throw new Error('Not a trunk file');
  const data = new Float32Array(buffer, 16, count * STRIDE);
  // Said twice it changes nothing: solo, prediction and picture may share these bytes.
  clearSteps(data, STRIDE);
  for (let o = 0; o < data.length; o += STRIDE) data[o + 3] = Math.min(data[o + 3], slender(data[o + 4], data[o + 5]));
  // Behind the rows, where a file without them ends.
  return leans === LEAN ? { count, data, lean: new Float32Array(buffer, 16 + count * STRIDE * 4, count * LEAN) } : { count, data };
}

/** How far the middle of this tree is from its place at this height of the world, x and z. */
export function leansAt({ data, lean }: Trunks, i: number, y: number): [number, number] {
  if (!lean || i * LEAN >= lean.length) return [0, 0];
  const h = Math.max(-FOOT, Math.min(BEND, y - data[i * STRIDE + 1])), k = i * LEAN;
  return [lean[k] + lean[k + 2] * h, lean[k + 1] + lean[k + 3] * h];
}

export const PROPS_PATH = 'city/ground/props.bin';
/** What stands in the streets, by its kind in props.bin: radius at the height of a hip and height in metres as the terrain draws them (geometry.ts), and the energy
 * that breaks it. Mast of a traffic light, power pole, street lamp, hydrant, street sign, lamp post, parking meter. Masts and poles hold, or their wires would hang in the air. */
const POSTS: readonly (readonly [radius: number, height: number, breaks: number])[] = [[0.12, 7.8, Infinity], [0.142, 8.6, Infinity], [0.09, 8, 4e4], [0.13, 0.8, 2e4], [0.06, 3.9, 6e3], [0.07, 4.8, 1.2e4], [0.05, 1.4, 4e3]];
/** Everything round and upright: the trees with the numbers of their rows, then the posts. A row that is no post keeps its number and has no size. */
export function roundThings(trunks: ArrayBufferLike, props?: ArrayBufferLike): Trunks & { trees: number } {
  const trees = trunkRows(trunks);
  if (!props) return { ...trees, trees: trees.count };
  const from = new Float32Array(props), n = from.length >> 3, data = new Float32Array((trees.count + n) * STRIDE);
  data.set(trees.data);
  for (let i = 0; i < n; i++) {
    const [r, h, breaks] = POSTS[from[i * 8 + 5]] ?? [-1, 0, 0];
    data.set([from[i * 8], from[i * 8 + 1], from[i * 8 + 2], r, h, breaks / breakEnergy(Math.abs(r), 1)], (trees.count + i) * STRIDE);
  }
  return { count: trees.count + n, data, trees: trees.count, lean: trees.lean };
}

/** Energy in joules that snaps a trunk. Grows with the cube of its width, as bending strength does. */
export const breakEnergy = (radius: number, strength: number) => 4.2e7 * strength * radius ** 3;
/** Only a stem up to this radius ever breaks. Lying down it is lower than a step (0.39 m), so what lies is never in anybody's way. A grown tree stands. */
export const STEM = 0.15;
/** A trunk from this radius on shelters somebody from a blast, and nobody aims at him through it. Past a thinner one they shoot, and may hit it. */
export const THICK = 0.25;
/** So many stems can break. After that they hold: the picture has room for no more (damage.ts keeps it free), and the two must never differ. */
export const MOST_DOWN = 60;

/** Side of a cell, and how far outside its bark a trunk is still listed, so that people need one look at one cell. */
const CELL = 4,
  SKIRT = 0.6;
/** Below the branches it is a post. Its foot goes on a little under the ground, for whoever stands lower on a slope. */
const POST = 0.6,
  FOOT = 0.5,
  HEAD = 1.7;

export class Trees {
  readonly count: number;
  readonly data: Float32Array;
  /** The first so many are trees, the rest posts. */
  readonly trees: number;
  /** 1: it lies. */
  readonly down: Uint8Array;
  private readonly start: Uint32Array;
  private readonly list: Uint32Array;
  private readonly x0: number;
  private readonly z0: number;
  private readonly w: number;
  private readonly h: number;
  /** What lies: number and direction in hundredths of a radian, two for each. The list of the state itself, see sync(). */
  felled: number[] = [];
  /** The world looks at the ground again. */
  onFell: () => void = () => {};
  private lying: number[] = [];
  private readonly gone = new Set<number>();
  /** Trunks without a body, for everybody, until the scripted way through them is bent. See sim/ghost-trunks.ts. */
  readonly ghosts = new Set<number>();
  private readonly lean?: Float32Array;
  /** 1: it does not stand upright. */
  private readonly slant: Uint8Array;
  /** The farthest that the middle of any trunk gets from its place. 0: all of them are upright. */
  readonly leans: number = 0;
  /** Answers of ray() and nearest(). */
  distance = Infinity;
  nx = 0;
  nz = 0;
  /** Answer of gap() and axis(): the middle of the trunk there. */
  ax = 0;
  az = 0;

  /** `gone`: places of trees that a mission has taken away (`felled` in sim/mission.ts), each the nearest within half a metre, as the picture leaves them out. */
  constructor(file: Trunks & { trees?: number }, gone: readonly (readonly [number, number])[] = []) {
    const { count, data } = file;
    this.trees = file.trees ?? count;
    this.count = count;
    this.data = data;
    const lean = (this.lean = file.lean), slant = (this.slant = new Uint8Array(count));
    if (lean) for (let i = 0, k = 0; i < this.trees; i++, k += LEAN) {
      if (lean[k] === 0 && lean[k + 1] === 0 && lean[k + 2] === 0 && lean[k + 3] === 0) continue;
      slant[i] = 1;
      for (const h of [-FOOT, BEND]) this.leans = Math.max(this.leans, Math.hypot(lean[k] + lean[k + 2] * h, lean[k + 1] + lean[k + 3] * h));
    }
    this.down = new Uint8Array(count);
    for (const [x, z] of gone) {
      let best = -1, near = 0.5;
      for (let i = 0; i < this.trees; i++) { const d = Math.hypot(data[i * STRIDE] - x, data[i * STRIDE + 2] - z); if (d < near) { near = d; best = i; } }
      if (best >= 0) this.gone.add(best);
    }
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let o = 0; o < count * STRIDE; o += STRIDE) {
      x0 = Math.min(x0, data[o]); x1 = Math.max(x1, data[o]);
      z0 = Math.min(z0, data[o + 2]); z1 = Math.max(z1, data[o + 2]);
    }
    this.x0 = count ? Math.floor(x0 / CELL) - 1 : 0;
    this.z0 = count ? Math.floor(z0 / CELL) - 1 : 0;
    this.w = count ? Math.floor(x1 / CELL) + 2 - this.x0 : 0;
    this.h = count ? Math.floor(z1 / CELL) + 2 - this.z0 : 0;
    const start = (this.start = new Uint32Array(this.w * this.h + 1));
    this.each((k) => start[k + 1]++);
    for (let k = 0; k < this.w * this.h; k++) start[k + 1] += start[k];
    const list = (this.list = new Uint32Array(start[this.w * this.h])), next = start.slice();
    this.each((k, i) => (list[next[k]++] = i));
  }
  private each(visit: (cell: number, trunk: number) => void) {
    const d = this.data;
    for (let i = 0, o = 0; i < this.count; i++, o += STRIDE) {
      // No size: no post, or a tree that was taken out of the town.
      if (d[o + 3] <= 0 || this.gone.has(i)) continue;
      const e = d[o + 3] + SKIRT, [xl, xh] = this.span(i, 0), [zl, zh] = this.span(i, 1),
        a1 = Math.floor((xh + e) / CELL), b1 = Math.floor((zh + e) / CELL);
      for (let b = Math.floor((zl - e) / CELL); b <= b1; b++)
        for (let a = Math.floor((xl - e) / CELL); a <= a1; a++) {
          const u = a - this.x0, v = b - this.z0;
          if (u >= 0 && v >= 0 && u < this.w && v < this.h) visit(u + v * this.w, i);
        }
    }
  }
  /** It does not stand upright. */
  slants(i: number) {
    return this.slant[i] === 1;
  }
  /** The middle of the trunk at this height of the world, in ax and az. */
  axis(i: number, y: number) {
    const o = i * STRIDE, d = this.data;
    this.ax = d[o];
    this.az = d[o + 2];
    if (!this.slants(i)) return;
    const l = this.lean!, k = i * LEAN, h = Math.max(-FOOT, Math.min(BEND, y - d[o + 1]));
    this.ax += l[k] + l[k + 2] * h;
    this.az += l[k + 1] + l[k + 3] * h;
  }
  /** From where to where its middle goes, along x (0) or z (1). */
  private span(i: number, side: 0 | 1): [number, number] {
    const at = this.data[i * STRIDE + side * 2];
    if (!this.slants(i)) return [at, at];
    const k = i * LEAN + side, a = at + this.lean![k] - this.lean![k + 2] * FOOT, b = at + this.lean![k] + this.lean![k + 2] * BEND;
    return a < b ? [a, b] : [b, a];
  }
  /** From this place to the bark, for an upright body from `low` to `high`, heights of the world. The place in the middle of the trunk nearest to it is in ax and az. */
  gap(i: number, x: number, z: number, low: number, high: number) {
    this.axis(i, low);
    if (this.slants(i)) {
      const a = this.ax, b = this.az;
      this.axis(i, high);
      const u = this.ax - a, v = this.az - b, l2 = u * u + v * v, t = l2 ? Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / l2)) : 0;
      this.ax = a + u * t;
      this.az = b + v * t;
    }
    return Math.sqrt((x - this.ax) ** 2 + (z - this.az) ** 2) - this.data[i * STRIDE + 3];
  }
  /** For who looks for a way past: a circle round all of it up to the height of a head. The middle is in ax and az, this is the radius. */
  round(i: number) {
    const r = this.data[i * STRIDE + 3];
    this.axis(i, this.data[i * STRIDE + 1] + HEAD / 2);
    return this.slants(i) ? r + Math.sqrt(this.lean![i * LEAN + 2] ** 2 + this.lean![i * LEAN + 3] ** 2) * (HEAD / 2) : r;
  }
  /** Neither fallen nor taken away by the mission. */
  there(i: number) {
    return !this.down[i] && !this.gone.has(i);
  }
  private stands(i: number) {
    return !this.down[i] && !this.ghosts.has(i);
  }
  /** It has a body now. */
  solid(i: number) {
    return this.data[i * STRIDE + 3] > 0 && this.there(i) && !this.ghosts.has(i);
  }
  /** Everything whose place is in this square. One that stands at a slant reaches out of it: see reaches(). */
  *near(x0: number, z0: number, x1: number, z1: number) {
    const { data: d, start, list, w } = this;
    for (let b = Math.max(0, Math.floor(z0 / CELL) - this.z0); b <= Math.min(this.h - 1, Math.floor(z1 / CELL) - this.z0); b++)
      for (let a = Math.max(0, Math.floor(x0 / CELL) - this.x0); a <= Math.min(w - 1, Math.floor(x1 / CELL) - this.x0); a++)
        for (let k = a + b * w, j = start[k]; j < start[k + 1]; j++) {
          const i = list[j], x = d[i * STRIDE], z = d[i * STRIDE + 2];
          // A trunk is listed in every cell it reaches. Only the one with its middle counts.
          if (x >= x0 && x < x1 && z >= z0 && z < z1 && Math.floor(x / CELL) - this.x0 === a && Math.floor(z / CELL) - this.z0 === b) yield i;
        }
  }

  /** Is its middle anywhere in this square? */
  reaches(i: number, x0: number, z0: number, x1: number, z1: number) {
    const [a, b] = this.span(i, 0), [c, d] = this.span(i, 1);
    return b >= x0 && a < x1 && d >= z0 && c < z1;
  }

  /** The trunk that an upright round body of this radius and height would stand in, or -1. Exact and round. */
  hit(x: number, y: number, z: number, r: number, height: number) {
    const reach = Math.max(0, r - SKIRT), { data: d, start, list, w } = this;
    const a0 = Math.max(0, Math.floor((x - reach) / CELL) - this.x0), a1 = Math.min(w - 1, Math.floor((x + reach) / CELL) - this.x0),
      b0 = Math.max(0, Math.floor((z - reach) / CELL) - this.z0), b1 = Math.min(this.h - 1, Math.floor((z + reach) / CELL) - this.z0);
    for (let b = b0; b <= b1; b++)
      for (let a = a0; a <= a1; a++) {
        const k = a + b * w;
        for (let j = start[k], end = start[k + 1]; j < end; j++) {
          const i = list[j], o = i * STRIDE, dx = x - d[o], dz = z - d[o + 2], R = r + d[o + 3];
          if (y + height <= d[o + 1] - FOOT || y >= d[o + 1] + d[o + 4] * POST) continue;
          if ((this.slants(i) ? this.gap(i, x, z, y, y + height) < r : dx * dx + dz * dz < R * R) && this.stands(i)) return i;
        }
      }
    return -1;
  }

  /** The standing trunk whose bark is nearest, at most `reach` away, or -1. Then `distance` is the gap and nx, nz point from the trunk to here. */
  nearest(x: number, y: number, z: number, reach: number, height = 1.5) {
    let best = -1;
    this.distance = reach;
    this.around(x, z, reach, (i, gap) => {
      const o = i * STRIDE;
      if (this.slants(i)) gap = this.gap(i, x, z, y, y + height);
      if (gap >= this.distance || y + height <= this.data[o + 1] - FOOT || y >= this.data[o + 1] + this.data[o + 4] * POST) return;
      this.distance = gap;
      best = i;
    });
    if (best >= 0) {
      this.gap(best, x, z, y, y + height);
      const dx = x - this.ax, dz = z - this.az, l = Math.sqrt(dx * dx + dz * dz) || 1;
      this.nx = dx / l;
      this.nz = dz / l;
    }
    return best;
  }

  /** Every standing trunk whose bark is less than `reach` away at any height, once each, in a fixed order. */
  around(x: number, z: number, reach: number, visit: (trunk: number, gap: number) => void) {
    const { data: d, start, list, w } = this;
    const a0 = Math.max(0, Math.floor((x - reach) / CELL) - this.x0), a1 = Math.min(w - 1, Math.floor((x + reach) / CELL) - this.x0),
      b0 = Math.max(0, Math.floor((z - reach) / CELL) - this.z0), b1 = Math.min(this.h - 1, Math.floor((z + reach) / CELL) - this.z0);
    for (let b = b0; b <= b1; b++)
      for (let a = a0; a <= a1; a++) {
        const k = a + b * w;
        for (let j = start[k], end = start[k + 1]; j < end; j++) {
          const i = list[j], o = i * STRIDE;
          // Listed in several cells it counts in the first one that is looked at.
          const e = d[o + 3] + SKIRT, slants = this.slants(i), x0 = slants ? this.span(i, 0)[0] : d[o], z0 = slants ? this.span(i, 1)[0] : d[o + 2];
          if (a !== Math.max(a0, Math.floor((x0 - e) / CELL) - this.x0) || b !== Math.max(b0, Math.floor((z0 - e) / CELL) - this.z0)) continue;
          if (!this.stands(i)) continue;
          const gap = this.gap(i, x, z, -Infinity, Infinity);
          if (gap < reach) visit(i, gap);
        }
      }
  }

  /** Is there one in the way of a body of this radius that goes `ahead` metres in this direction (length 1)? Asked for everybody in every step, so without a square root. */
  ahead(x: number, y: number, z: number, ux: number, uz: number, body: number, ahead: number) {
    const { data: d, start, list, w } = this, X = x + ux * ahead, Z = z + uz * ahead, reach = Math.max(0, body - SKIRT);
    const a0 = Math.max(0, Math.floor((Math.min(x, X) - reach) / CELL) - this.x0), a1 = Math.min(w - 1, Math.floor((Math.max(x, X) + reach) / CELL) - this.x0),
      b0 = Math.max(0, Math.floor((Math.min(z, Z) - reach) / CELL) - this.z0), b1 = Math.min(this.h - 1, Math.floor((Math.max(z, Z) + reach) / CELL) - this.z0);
    for (let b = b0; b <= b1; b++)
      for (let k = a0 + b * w, last = a1 + b * w; k <= last; k++)
        for (let j = start[k], end = start[k + 1]; j < end; j++) {
          const o = list[j] * STRIDE, r = this.round(list[j]), px = this.ax - x, pz = this.az - z, along = px * ux + pz * uz, need = r + body, off = px * uz - pz * ux;
          if (along > 0 && along < ahead + need && off < need && off > -need && Math.abs(d[o + 1] - y) <= 2.5 && this.stands(list[j])) return true;
        }
    return false;
  }

  /** First trunk on a line, or -1. The direction has length 1. Whoever starts inside the bark gets out of it freely. */
  ray(x: number, y: number, z: number, dx: number, dy: number, dz: number, limit: number) {
    this.distance = limit;
    const { data: d, start, list, w } = this, flat = dx * dx + dz * dz;
    if (flat < 1e-8 || !this.count) return -1;
    let u = Math.floor(x / CELL) - this.x0, v = Math.floor(z / CELL) - this.z0, hit = -1;
    const right = dx > 0 ? 1 : -1, below = dz > 0 ? 1 : -1,
      stepX = Math.abs(dx) > 1e-9 ? CELL / Math.abs(dx) : Infinity, stepZ = Math.abs(dz) > 1e-9 ? CELL / Math.abs(dz) : Infinity;
    let nextX = stepX === Infinity ? Infinity : ((u + this.x0 + (dx > 0 ? 1 : 0)) * CELL - x) / dx,
      nextZ = stepZ === Infinity ? Infinity : ((v + this.z0 + (dz > 0 ? 1 : 0)) * CELL - z) / dz;
    for (let t = 0; t <= this.distance; ) {
      if (u >= 0 && v >= 0 && u < w && v < this.h)
        for (let k = u + v * w, j = start[k], end = start[k + 1]; j < end; j++) {
          const i = list[j];
          if (i === hit) continue;
          if (!this.slants(i)) { if (this.bark(i, d[i * STRIDE] - x, d[i * STRIDE + 2] - z, dx, dz, y, dy, -Infinity, Infinity)) hit = i; continue; }
          // Seen from a trunk at a slant the line is slanted the other way. Above the bend it is a post like the others.
          const l = this.lean!, k = i * LEAN, h = y - d[i * STRIDE + 1], X = d[i * STRIDE] + l[k] - x, Z = d[i * STRIDE + 2] + l[k + 1] - z, sx = l[k + 2], sz = l[k + 3];
          if (this.bark(i, X + sx * h, Z + sz * h, dx - sx * dy, dz - sz * dy, y, dy, -Infinity, BEND)) hit = i;
          if (this.bark(i, X + sx * BEND, Z + sz * BEND, dx, dz, y, dy, BEND, Infinity)) hit = i;
        }
      // Past the edge of the town nothing more comes.
      if ((u < 0 && right < 0) || (u >= w && right > 0) || (v < 0 && below < 0) || (v >= this.h && below > 0)) break;
      if (nextX < nextZ) { t = nextX; nextX += stepX; u += right; }
      else { t = nextZ; nextZ += stepZ; v += below; }
    }
    return hit;
  }

  /** Does the line meet the bark of this one before `distance`, between these heights over its ground? px, pz: from the line's beginning to the middle. Then distance, nx and nz are of there. */
  private bark(i: number, px: number, pz: number, dx: number, dz: number, y: number, dy: number, from: number, to: number) {
    const d = this.data, o = i * STRIDE, R = d[o + 3], flat = dx * dx + dz * dz, cross = px * dz - pz * dx;
    if (flat < 1e-8 || cross * cross >= R * R * flat) return false;
    const at = (px * dx + pz * dz - Math.sqrt(R * R * flat - cross * cross)) / flat, high = y + dy * at - d[o + 1];
    if (at < 0 || at >= this.distance || high < -FOOT || high > d[o + 4] * POST || high < from || high > to || !this.stands(i)) return false;
    this.distance = at;
    this.nx = (dx * at - px) / R;
    this.nz = (dz * at - pz) / R;
    return true;
  }

  /** Does somebody of this radius who goes straight from here to there run through a trunk? For steps longer than a trunk is wide. */
  crosses(x: number, y: number, z: number, X: number, Z: number, r: number) {
    const dx = X - x, dz = Z - z, l2 = dx * dx + dz * dz, half = Math.sqrt(l2) / 2;
    let hit = false;
    this.around((x + X) / 2, (z + Z) / 2, half + r, (i) => {
      const o = i * STRIDE, R = r + this.round(i), px = this.ax - x, pz = this.az - z, t = l2 ? Math.max(0, Math.min(1, (px * dx + pz * dz) / l2)) : 0;
      // Whoever stands in one already may go out of it.
      if ((px - dx * t) ** 2 + (pz - dz * t) ** 2 < R * R && (t > 0 || px * px + pz * pz >= R * R) && Math.abs(this.data[o + 1] - y) < 2.5) hit = true;
    });
    return hit;
  }

  /** Whether this stem can break at all. */
  gives(i: number) {
    return !this.down[i] && this.energy(i) < Infinity;
  }
  /** Joules that break it. Infinity: nothing on wheels does, and no blast. The one place for that rule. */
  energy(i: number) {
    return this.data[i * STRIDE + 3] > STEM || this.lying.length >= MOST_DOWN ? Infinity : breakEnergy(this.data[i * STRIDE + 3], this.data[i * STRIDE + 5]);
  }
  /** What the box of a car touches, by number: every standing thing, how thick it is in metres and how many joules break it. dx, dz is where the car looks, length and width are half its size. */
  touching(x: number, y: number, z: number, dx: number, dz: number, length: number, width: number, visit: (id: number, radius: number, energy: number) => void) {
    const met: number[] = [];
    this.around(x, z, Math.sqrt(length * length + width * width), (i) => {
      this.gap(i, x, z, y, y + 1.5);
      const o = i * STRIDE, u = this.ax - x, w = this.az - z, r = this.data[o + 3];
      if (y + 1.5 <= this.data[o + 1] - FOOT || y >= this.data[o + 1] + this.data[o + 4] * POST) return;
      if (Math.max(0, Math.abs(u * dx + w * dz) - length) ** 2 + Math.max(0, Math.abs(w * dx - u * dz) - width) ** 2 < r * r) met.push(i);
    });
    // One that falls in the answer is not asked about again, and a neighbour may have gone with it.
    for (const i of met.sort((a, b) => a - b)) if (this.stands(i)) visit(i, this.data[i * STRIDE + 3], this.energy(i));
  }
  /** How deep the worst of them is in the box of a car, metres, 0 if none is. The same box as in touching(). */
  inside(x: number, y: number, z: number, dx: number, dz: number, length: number, width: number) {
    let deep = 0;
    this.around(x, z, Math.sqrt(length * length + width * width), (i) => {
      this.gap(i, x, z, y, y + 1.5);
      const o = i * STRIDE, u = this.ax - x, w = this.az - z;
      if (y + 1.5 <= this.data[o + 1] - FOOT || y >= this.data[o + 1] + this.data[o + 4] * POST) return;
      const far = Math.abs(u * dx + w * dz) - length, over = Math.abs(w * dx - u * dz) - width;
      deep = Math.max(deep, this.data[o + 3] - (far > 0 || over > 0 ? Math.sqrt(Math.max(0, far) ** 2 + Math.max(0, over) ** 2) : Math.max(far, over)));
    });
    return deep;
  }
  /** It falls that way. The one place that lets anything fall: rules, prediction and picture all read `felled`. */
  fell(i: number, vx: number, vz: number) {
    if (this.down[i]) return;
    this.felled.push(i, Math.round(Math.atan2(vx, vz) * 100));
    this.onFell();
  }
  /** Exactly these lie, everything else stands. Goes on writing into this list. Says what has changed. */
  sync(felled: number[]): number[] {
    this.felled = felled;
    let same = felled.length === this.lying.length * 2;
    for (let k = 0; same && k < this.lying.length; k++) same = felled[k * 2] === this.lying[k];
    if (same) return none;
    const was = new Set(this.lying), changed: number[] = [];
    this.lying = [];
    for (let k = 0; k < felled.length; k += 2) {
      const id = felled[k];
      if (!(id >= 0 && id < this.count)) continue;
      this.lying.push(id);
      if (!was.delete(id)) { this.down[id] = 1; changed.push(id); }
    }
    for (const id of was) { this.down[id] = 0; changed.push(id); }
    return changed;
  }
}
const none: number[] = [];

const bent = { x: 0, z: 0 };
/** Trunks ahead as he sees them: the angle of the middle and half the angle he must keep away from it, with room to spare and without. */
const seen: { at: number; wide: number; tight: number }[] = [];
/** The heading nearest to straight on that passes them all, going over to this side. */
function past(sign: number, tight: boolean) {
  let a = 0;
  for (let k = 0; k <= seen.length; k++) {
    const s = seen.find((s) => Math.abs(a - s.at) < (tight ? s.tight : s.wide) - 1e-6);
    if (!s) return a;
    a = s.at + sign * (tight ? s.tight : s.wide);
  }
  return Infinity;
}
/**
 * Which way to walk so that a body of this radius passes the trunks ahead: the straight line that just touches the round space it needs. From far away that is a
 * hair's breadth to the side, so the way becomes a wide curve. Where the room is not enough for `body` he goes through a gap of `narrow`. x, z of the answer have
 * the length of the way that was asked for. `side`: for whom a trunk stands exactly in the middle. Borrowed: read it before the next call.
 */
export function roundTrunks(t: Trees, x: number, y: number, z: number, dx: number, dz: number, body: number, narrow: number, ahead: number, side: number) {
  bent.x = dx;
  bent.z = dz;
  const l = Math.sqrt(dx * dx + dz * dz);
  if (l < 1e-6) return bent;
  const ux = dx / l, uz = dz / l;
  if (!t.ahead(x, y, z, ux, uz, body, ahead)) return bent;
  seen.length = 0;
  t.around(x + ux * ahead * 0.5, z + uz * ahead * 0.5, ahead * 0.5 + body, (i) => {
    const o = i * STRIDE, r = t.round(i), px = t.ax - x, pz = t.az - z, along = px * ux + pz * uz, off = px * uz - pz * ux;
    const far = Math.sqrt(px * px + pz * pz);
    if (far < 1e-6 || far - r - body > ahead || Math.abs(t.data[o + 1] - y) > 2.5) return;
    const at = Math.atan2(off, along), wide = far <= r + body ? Math.PI / 2 : Math.asin((r + body) / far), tight = far <= r + narrow ? Math.PI / 2 : Math.asin((r + narrow) / far);
    seen.push({ at, wide, tight });
  });
  const pick = (tight: boolean) => {
    const a = past(1, tight), b = past(-1, tight);
    return Math.abs(a + b) < 0.03 ? (side & 1 ? a : b) : a < -b ? a : b;
  };
  let turn = pick(false);
  // Rather closely through here than far along the row to the next gap.
  if (Math.abs(turn) > 0.5) { const close = pick(true); if (Math.abs(close) < Math.abs(turn) - 0.3) turn = close; }
  // Shut in on all sides: straight on, and along the bark.
  if (!(Math.abs(turn) < 2.2)) return bent;
  // Turning by a positive angle moves the heading towards +off.
  const c = Math.cos(turn), s = Math.sin(turn);
  bent.x = (ux * c + uz * s) * l;
  bent.z = (uz * c - ux * s) * l;
  return bent;
}
