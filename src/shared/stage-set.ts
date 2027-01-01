import type { CompiledBuilding, Furniture, Panel } from './city.ts';
import type { SurfaceId, Vec3 } from './types.ts';

// What the score of a mission draws and what looks solid has a body. Nobody writes that body down: tools/sets/build.mjs asks the score what it draws
// where, in which acts and until which signal, fits boxes to the mesh of the model and writes both into `set.json` beside the mission. This reads it.
// Every thing is a panel of the world with its other boxes as furniture on it. So walking, prediction, the map of the soldiers, shots, throws and the
// lens find it where they find every wall, and a thing that comes or goes does so as a wall does: with its life, in the save, and with a `walls` event.

/** Middle, half its size, yaw. World metres, worked out by the tool: nothing is rounded or turned here. */
export type SetBox = readonly [x: number, y: number, z: number, hx: number, hy: number, hz: number, yaw: number, pitch?: number];
/** All of it at once. A thing with several of these is there as long as one of them holds. */
export interface SetWhen {
  /** Numbers of the acts. */
  acts: readonly number[];
  /** Not once one of these signals has been given. `piece:` and a name: not once that piece of the course has begun to move. */
  until?: readonly string[];
  /** Not any more once one of these comes after the signal in `from`. */
  ends?: readonly string[];
  /** Only when all of these have been given as well. */
  with?: readonly string[];
  /** From so many ticks after this signal on. */
  from?: readonly [cue: string, ticks: number];
  on?: readonly string[];
  off?: readonly string[];
  /** Only while this prop lies here: what somebody carries off is no wall. */
  at?: readonly (readonly [prop: string, x: number, y: number, z: number])[];
}
export interface SetThing {
  key: string;
  model: string;
  surface: SurfaceId;
  boxes: readonly SetBox[];
  when: readonly SetWhen[];
}
export interface StageSet { things: readonly SetThing[] }

export const PIECE = 'piece:';
/** One building for all of them, the same number in every mission. */
export const SET_ID = 30990;
/** Nobody shoots a cart to pieces that the score goes on drawing. What breaks says so with a signal of its mission, and then the score draws the wreck. */
const LASTS = 1e6;

/**
 * What stands on the stage and gives way to a car, in kilograms. Everything else there holds, as it did: what a mission hides behind, sits on for its scene or loses by a signal of its own. A sign on two thin posts took a pickup
 * from 34 to 3 km/h (mission 1, seen by the third reviewer).
 */
const TIPS: Readonly<Record<string, number>> = {
  turnBoard: 110, post: 25, linePost: 25, rail: 25, tollRail: 60, tollPicket: 50, crossingPost: 30, crossingSign: 8, workLampPole: 15, barStand: 12, parkLamp: 90, costumeStand: 10, valve: 15,
  chair: 6, table: 25, tollDesk: 70, slatBench: 30, mess: 60, crate: 25, bookChest: 30, tollChest: 35, hamper: 15, cooler: 12, tollLuggage: 30, tollSorted: 25, caseDuffel: 8, caseTrolley: 10, caseLeather: 8, caseViolin: 3, pram: 15, wheelchair: 18,
  keg: 60, cask: 60, oakCask: 60, chemDrum: 40, drum: 20, tollDrum: 20, spool: 25, bucket: 3, wheelRim: 15, battery: 18, generator: 70, greyToolbox: 12,
  fireBasket: 25, fireCan: 15, tollBrazier: 35, tollPot: 30, watchBasket: 35, snowman: 90, walkPile: 60,
};
/** Numbers of one thing in the list `tipped`: which, the way it falls in hundredths of a radian, the tick, how far it slides in centimetres, and how much higher it comes to lie, also in centimetres. */
export const TIPPED = 5;
/** Seconds until it lies, and until it lies still. */
const FALLS = 0.55, SLIDES = 1.1;
export interface Tip { thing: SetThing; /** Middle of its foot, where it stood. */ foot: Vec3; /** Metres round its middle and over its foot in which all belongs to it that is drawn there: its lamps, its flame. */ wide: number; high: number; /** Which way, and how far over, 0 to a right angle. */ toward: number; over: number; /** Where its foot is by now, measured from where it was. */ move: Vec3 }
export const footOf = (t: SetThing): { foot: Vec3; wide: number; high: number } => {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const [x, y, z, hx, hy, hz, yaw] of t.boxes) { const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw)), u = hx * c + hz * s, w = hx * s + hz * c; x0 = Math.min(x0, x - u); x1 = Math.max(x1, x + u); y0 = Math.min(y0, y - hy); y1 = Math.max(y1, y + hy); z0 = Math.min(z0, z - w); z1 = Math.max(z1, z + w); }
  return { foot: [(x0 + x1) / 2, y0, (z0 + z1) / 2], wide: Math.hypot(x1 - x0, z1 - z0) / 2, high: y1 - y0 };
};
/** All that lies or is falling, as it is at this moment. `tick` may lie between two. */
export function tipped(set: StageSet | undefined, list: readonly number[] | undefined, tick: number): Tip[] {
  const out: Tip[] = [];
  for (let k = 0; set && list && k + TIPPED <= list.length; k += TIPPED) {
    const thing = set.things[list[k]]; if (!thing) continue;
    const age = Math.max(0, (tick - list[k + 2]) / 30), f = Math.min(1, age / FALLS), m = Math.min(1, age / SLIDES), gone = 1 - (1 - m) ** 2, way = list[k + 1] / 100, far = (list[k + 3] / 100) * gone;
    out.push({ thing, ...footOf(thing), toward: way, over: (Math.PI / 2) * f * f, move: [Math.sin(way) * far, (list[k + 4] / 100) * gone, Math.cos(way) * far] });
  }
  return out;
}

const part = (b: SetBox, surface: SurfaceId): Furniture => ({ center: [b[0], b[1], b[2]], half: [b[3], b[4], b[5]], yaw: b[6], pitch: b[7] ?? 0, surface });
export function setBuilding(set: StageSet): CompiledBuilding {
  const low: Vec3 = [Infinity, Infinity, Infinity], high: Vec3 = [-Infinity, -Infinity, -Infinity];
  const panels = set.things.map((t): Panel => {
    if (!t.boxes.length) throw new Error(t.key + ' of the set has no box');
    for (const b of t.boxes) {
      const reach = Math.hypot(b[3], b[4], b[5]);
      for (const k of [0, 1, 2] as const) { low[k] = Math.min(low[k], b[k] - reach); high[k] = Math.max(high[k], b[k] + reach); }
    }
    const [first, ...rest] = t.boxes.map((b) => part(b, t.surface)) as [Furniture, ...Furniture[]];
    return {
      ...first, pitch: first.pitch ?? 0, kind: 'partition', build: t.surface === 'metal' ? 'metalSheet' : 'woodPost', furnishing: true, furniture: rest,
      storey: 0, health: LASTS, mass: TIPS[t.model] ?? 60, ...(TIPS[t.model] ? { tips: true as const } : {}), supports: [], need: 0, outline: null, opening: null,
    };
  });
  return { id: SET_ID, name: 'Set', hero: false, enterable: false, min: low, max: high, panels };
}

export interface SetState {
  act: number;
  tick: number;
  /** When each signal was last given. */
  told: ReadonlyMap<string, number>;
  prop(id: string): { active: boolean; position: Readonly<Vec3> } | undefined;
  /** Has somebody hold of it, to drag it away? Its first step would end in its own body, and it would never move. */
  held?(id: string): boolean;
}
/** Metres a prop may have slipped before the thing on it counts as moved. */
const SLIPS = 0.06;
export function stands(t: SetThing, s: SetState): boolean {
  return t.when.some((w) => {
    if (!w.acts.includes(s.act) || w.until?.some((c) => s.told.has(c)) || w.with?.some((c) => !s.told.has(c))) return false;
    if (w.from) {
      const at = s.told.get(w.from[0]);
      if (at === undefined || s.tick - at < w.from[1] || w.ends?.some((c) => (s.told.get(c) ?? -1) >= at)) return false;
    }
    if (w.on?.some((id) => !s.prop(id)?.active) || w.off?.some((id) => s.prop(id)?.active)) return false;
    return !w.at?.some(([id, x, y, z]) => { const p = s.prop(id)?.position; return !p || s.held?.(id) || Math.abs(p[0] - x) + Math.abs(p[1] - y) + Math.abs(p[2] - z) > SLIPS; });
  });
}
