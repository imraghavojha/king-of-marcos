import type { Panel } from '../../../src/shared/city.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { PanelFlag, type PartKind, type SkinId } from '../../../src/client/world/buildings/look.ts';
import type { makePanel } from './builds.ts';
import type { Plan, Point } from './footprint.ts';
import type { Porch } from './places.ts';
import type { Family, Style } from './style.ts';

// How houses meet their street: galleries, bungalow porches, tin-roofed strips, stoops, and the gables above them.

export type Ink = SkinId | number;
export interface Wall { a: Point; b: Point; length: number; yaw: number; side: 'front' | 'side' | 'back'; party: boolean; seen: boolean }
/** What a porch or a gallery needs from the builder of the house. */
export interface Kit {
  add(p: Omit<Parameters<typeof makePanel>[0], 'center'> & { center: Vec3 }, extra?: { out?: Ink; in?: Ink; flags?: number }): number;
  part(kind: PartKind, panel: number, at: Vec3, size: Vec3, skin?: Ink, text?: string): void;
  /** Another material beside the ten every house has. */
  ink(layer: string, color: string, dirt?: number): number;
  /** A point on a wall: metres along it, height, metres in from its face. Negative is outdoors. */
  place(w: Wall, x: number, y: number, inset: number): Vec3;
  /** Can something stand here without touching another house, a road or a mission's open ground? */
  clear(at: Vec3): boolean;
  /** Height of the earth. */
  earth(at: Vec3): number;
  plan: Plan; style: Style; family: Family; r: () => number;
  floorY: number; slabY: number; tall: number; storeys: number;
}

/** Treads somebody can walk up, from the ground to a floor. Boots manage 0.39 m, so each rises less than that. */
export function flight(k: Kit, w: Wall, x: number, out: number, wide: number, top: number, skin: Ink = 'base'): void {
  // The ground falls away under a long flight, so its foot is looked for twice.
  let drop = top - k.earth(k.place(w, x, 0, -out - 0.3)), n = 0;
  for (let i = 0; i < 3; i++) { n = Math.min(Math.ceil(drop / 0.34) - 1, 9); drop = Math.max(drop, top - k.earth(k.place(w, x, 0, -out - 0.2 - n * 0.34))); }
  const high = n > 3, tread: Ink = high ? k.ink('concreteWorn', '#c2bbad', 0.35) : skin, first: number[] = [];
  for (let i = 0; i < n; i++) {
    const y = top - ((i + 1) * drop) / (n + 1), at = k.place(w, x, 0, -out - 0.17 - i * 0.34);
    if (!k.clear(at)) break;
    const id = k.add({ kind: 'floor', build: 'slab', center: [at[0], (y + k.slabY) / 2, at[2]], half: [wide / 2, Math.max((y - k.slabY) / 2, 0.1), 0.17], yaw: w.yaw, storey: 0 }, { out: tread, in: tread });
    first.push(id);
    // The edge of each tread is worn pale, and every second one carries a post.
    if (high) { const up = Math.max((y - k.slabY) / 2, 0.1); k.part('pilaster', id, [0, up - 0.03, -0.17], [wide, 0.06, 0.03], k.ink('concreteWorn', '#d8d2c4', 0.2)); if (i % 2 === 0 || i === n - 1) for (const e of [-1, 1]) k.part('pilaster', id, [e * (wide / 2 - 0.05), up + 0.44, 0.02], [0.04, 0.9, 0.04], 'frame'); }
  }
  if (high && first.length === n) {
    // A handrail on each side, down to the last post.
    const run = (n - 1) * 0.34, fall = ((n - 1) * drop) / (n + 1), y = top - drop / (n + 1) + 0.9 - fall / 2;
    for (const e of [-1, 1]) k.add({ kind: 'column', build: 'steelColumn', center: [...k.place(w, x + e * (wide / 2 - 0.05), y, -out - 0.17 - run / 2)] as Vec3, half: [0.025, 0.025, Math.hypot(run, fall) / 2 + 0.1], yaw: w.yaw, pitch: -Math.atan2(fall, run), storey: 0, supports: [first[n - 1]] }, { out: 'frame', in: 'frame' });
  }
}

const clamp = (v: number, low: number, high: number) => Math.min(Math.max(v, low), high);

/** Puts one up around the door at `door` metres along the wall. Returns its depth, or 0 if there is no room. */
export function addPorch(k: Kit, w: Wall, door: number, want: Porch, panel: number): number {
  const { r, style, floorY, tall, slabY, storeys } = k, long = w.length;
  let kind = want;
  if (kind === 'craftsman' && long < 4.4) kind = 'narrow';
  if (kind === 'gallery' && long < 4.6) kind = 'narrow';
  const deep = { gallery: 2.4, craftsman: 2.1 + r() * 0.3, narrow: 1.35 + r() * 0.25, terrace: 1.5 + r() * 0.4, stoop: 1.2 }[kind];
  const wide = Math.min(long, { gallery: long * (0.62 + r() * 0.38), craftsman: 3.8 + r() * 2.4, narrow: Math.max(2.6, long * (0.4 + r() * 0.6)), terrace: 3.4 + r() * 4, stoop: 1.7 }[kind]);
  // One end lines up with a corner more often than not. Nobody centres a porch by accident.
  const free = long - wide, from = clamp(r() < 0.35 ? 0 : r() < 0.55 ? free : door - wide / 2, Math.max(door - wide + 0.75, 0), Math.min(door - 0.75, free));
  if (![0.1, 0.5, 0.9].every((t) => k.clear(k.place(w, from + wide * t, 0, -deep - 0.3)))) return 0;
  const top = floorY - 0.04, slabs = Math.max(1, Math.ceil(wide / 4.4));
  for (let i = 0; i < slabs; i++) k.add({ kind: 'floor', build: 'slab', center: k.place(w, from + ((i + 0.5) * wide) / slabs, (top + slabY) / 2, -deep / 2), half: [wide / slabs / 2, (top - slabY) / 2, deep / 2], yaw: w.yaw, storey: 0 }, { out: 'base', in: 'base' });
  flight(k, w, door, deep, 1.5, top);
  const post = (x: number, y0: number, y1: number, square: number, storey: number, skin: Ink = 'trim', out = deep - 0.18) => k.add({ kind: 'column', build: 'woodPost', center: k.place(w, clamp(x, from + square + 0.02, from + wide - square - 0.02), (y0 + y1) / 2, -out), half: [square, (y1 - y0) / 2, square], yaw: w.yaw, storey }, { out: skin, in: skin });
  /** A roof that falls away from the wall, in as many pieces as it is long. */
  const lean = (y: number, lift: number, storey: number, skin: Ink, build: Panel['build'], piece = 3.6) => {
    const run = deep + 0.3, n = Math.max(1, Math.round(wide / piece)), step = wide / n;
    for (let i = 0; i < n; i++) {
      const id = k.add({ kind: 'roof', build, center: k.place(w, from + (i + 0.5) * step, y + lift / 2 - 0.02, -run / 2), half: [step / 2 + (n === 1 ? 0.15 : 0), 0.07, Math.hypot(run, lift) / 2], yaw: w.yaw, pitch: -Math.atan2(lift, run), storey }, { out: skin, in: 'trim', flags: PanelFlag.eave });
      if (kind !== 'narrow') k.part('gutter', id, [0, 0, -Math.hypot(run, lift) / 2], [step, 0.1, 0], 'trim');
    }
  };
  const rails = (y: number, storey: number, posts: number[], skip: boolean) => { for (let i = 1; i < posts.length; i++) { const mid = (posts[i - 1] + posts[i]) / 2, half = (posts[i] - posts[i - 1]) / 2; if (!skip || Math.abs(mid - door) > half + 0.35) k.add({ kind: 'rail', build: 'railing', center: k.place(w, mid, y + 0.44, -deep + 0.18), half: [half - 0.08, 0.44, 0.03], yaw: w.yaw, storey }, { out: 'trim', in: 'trim' }); } };
  /** Posts at even steps, moved aside where one would stand in front of the door. */
  const spots = (step: number) => { const n = Math.max(1, Math.round(wide / step)); return Array.from({ length: n + 1 }, (_, i) => { const x = clamp(from + (wide * i) / n, from + 0.12, from + wide - 0.12); return Math.abs(x - door) < 0.7 ? clamp(door + (x < door ? -0.8 : 0.8), from + 0.12, from + wide - 0.12) : x; }); };
  switch (kind) {
    case 'gallery': {
      const twice = storeys >= 2 && r() < 0.55, low = Math.min(tall - 0.12, 3), at = spots(2.7), square = r() < 0.5 ? 0.07 : 0.1;
      for (const x of at) {
        const id = post(x, top, floorY + (twice ? tall - 0.2 : low), square, 0);
        // Brackets under the beam, sawn to a pattern from a catalogue.
        for (const s of [-1, 1]) k.part('pilaster', id, [s * (square + 0.11), (twice ? tall - 0.2 : low) / 2 - 0.14, 0.02], [0.22, 0.24, 0.04], 'trim');
      }
      rails(floorY, 0, at, true);
      if (twice) {
        const n = Math.max(1, Math.round(wide / 3.6));
        for (let i = 0; i < n; i++) k.add({ kind: 'floor', build: 'woodFloor', center: k.place(w, from + ((i + 0.5) * wide) / n, floorY + tall - 0.09, -deep / 2), half: [wide / n / 2, 0.09, deep / 2], yaw: w.yaw, storey: 1 }, { out: 'base', in: 'trim' });
        for (const x of at) post(x, floorY + tall, floorY + tall + Math.min(tall - 0.12, 2.8), square, 1);
        rails(floorY + tall, 1, at, false);
        lean(floorY + tall + Math.min(tall - 0.12, 2.8), 0.3, 1, 'roof', style.roofBuild);
      } else lean(floorY + low, 0.4, 0, 'roof', style.roofBuild);
      break;
    }
    case 'craftsman': {
      const brick = r() < 0.65 ? k.ink('brickRed', ['#985b48', '#8c5444', '#a8674f'][Math.floor(r() * 3)], 0.4) : k.ink('fieldstone', '#d2c4a8', 0.4), low = Math.min(tall - 0.25, 2.4), base = 0.85;
      for (const x of [from + 0.3, from + wide - 0.3]) {
        k.add({ kind: 'column', build: 'studBrick', center: k.place(w, x, top + base / 2, -deep + 0.28), half: [0.25, base / 2, 0.25], yaw: w.yaw, storey: 0 }, { out: brick, in: brick });
        // The post tapers: three steps read as a slope from the pavement. It runs down inside its plinth to the slab.
        const long = floorY + low - top, bare = long - base, id = k.add({ kind: 'column', build: 'woodPost', center: k.place(w, x, top + long / 2, -deep + 0.28), half: [0.09, long / 2, 0.09], yaw: w.yaw, storey: 0 }, { out: 'trim', in: 'trim' }), foot = base - long / 2;
        k.part('pilaster', id, [0, foot + bare * 0.19, 0.15], [0.3, bare * 0.38, 0.3], 'trim'); k.part('pilaster', id, [0, foot + bare * 0.52, 0.12], [0.24, bare * 0.3, 0.24], 'trim');
      }
      const half = wide / 2, rail = [from + 0.55, from + wide - 0.55];
      for (const [x0, x1] of [[rail[0], door - 0.7], [door + 0.7, rail[1]]]) if (x1 - x0 > 0.7) k.add({ kind: 'rail', build: 'railing', center: k.place(w, (x0 + x1) / 2, floorY + 0.36, -deep + 0.28), half: [(x1 - x0) / 2, 0.36, 0.03], yaw: w.yaw, storey: 0 }, { out: 'trim', in: 'trim' });
      gable(k, w, from + half, half, floorY + low, Math.min(half * 0.38, 1.05), deep + 0.35, 0, 0, 0.35);
      break;
    }
    case 'narrow': {
      const low = Math.min(tall - 0.15, 2.45), tin = k.ink('corrugated', ['#92948d', '#a3a49e', '#8a7f74', '#9a7560'][Math.floor(r() * 4)], 0.65);
      for (const x of spots(2.5)) post(x, top, floorY + low, 0.05, 0);
      lean(floorY + low, 0.3, 0, tin, 'trussMetal', 4.2);
      break;
    }
    case 'terrace': {
      const low = Math.min(tall - 0.15, 2.5), iron = r() < 0.5 ? 'frame' : 'trim';
      for (const x of spots(3.4)) post(x, top, floorY + low, 0.05, 0, iron);
      lean(floorY + low, 0.28, 0, 'roof', style.roofBuild);
      break;
    }
    case 'stoop': k.part('hood', panel, [0, 2.35 - tall / 2, -style.thickness / 2], [1.5, 0.12, 0.95], 'trim'); if (r() < 0.6) k.add({ kind: 'rail', build: 'railing', center: k.place(w, from + (r() < 0.5 ? 0.05 : wide - 0.05), floorY + 0.42, -deep / 2 - 0.05), half: [deep / 2 - 0.1, 0.42, 0.025], yaw: w.yaw + Math.PI / 2, storey: 0 }, { out: 'frame', in: 'frame' }); break;
  }
  return deep;
}
/**
 * A gable that faces the way a wall faces: two slopes and the triangle between them. `mid` and `half` are along the wall,
 * `out` is how far the slopes reach past the wall's face and `back` how far they run in over the house.
 */
export function gable(k: Kit, w: Wall, mid: number, half: number, y: number, rise: number, out: number, back: number, storey: number, over: number): void {
  const angle = Math.atan2(rise, half), reach = half + over, slope = reach / Math.cos(angle), deep = out + back, drop = Math.tan(angle) * over;
  const face = back ? 0 : out - 0.33;
  k.add({ kind: 'wall', build: 'studSiding', center: k.place(w, mid, y + rise / 2, face ? -face : k.style.thickness / 2), half: [half, rise / 2, face ? 0.05 : k.style.thickness / 2], yaw: w.yaw, storey, outline: [-half, -rise / 2, half, -rise / 2, 0, rise / 2] }, { out: 'accent', in: 'inside', flags: PanelFlag.eave });
  for (const s of [-1, 1]) {
    const at = k.place(w, mid + (s * reach) / 2, y + rise / 2 - drop / 2 + 0.09, (back - out) / 2);
    k.add({ kind: 'roof', build: k.style.roofBuild, center: at, half: [deep / 2, 0.08, slope / 2], yaw: w.yaw - (s * Math.PI) / 2, pitch: -angle, storey }, { out: 'roof', in: 'trim', flags: PanelFlag.eave });
  }
}
