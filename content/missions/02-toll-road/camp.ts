import type { CompiledBuilding, Panel } from '../../../src/shared/city.ts';
import type { MissionContext } from '../../../src/sim/mission.ts';
import type { SurfaceId, Vec3 } from '../../../src/shared/types.ts';
import { host, mark } from '../06-home-court/host.ts';
import { deck, NORTH } from './places.ts';

// Four days of an army on an interstate. One list, read twice: here for what stands in the way, and by src/client/stage/missions/02.ts
// for what it looks like. The hero building's own camp (flat sheets on poles) is switched off in index.ts.
// `side` and `along` as in deck(): metres across and up the northbound lanes. The middle, five metres of it, stays free for a truck.
// Between a thing and the rail of the bridge (at 7.8 to either side) a metre stays free as well: whoever walks along the rail ends up in a narrower slot, and so does the next one.

export type Look =
  | 'tollTentA' | 'tollTentB' | 'tollTentC' | 'tollDesk' | 'tollCart' | 'tollPot' | 'tollWashing' | 'tollPicket' | 'tollLuggage' | 'tollSorted'
  | 'tollRail' | 'tollPallets' | 'tollTree' | 'tollSign' | 'tollCarSide' | 'tollCrook';
export interface Thing { id: string; look: Look; side: number; along: number; /** 0: its front looks south, the way the truck drives. */ turn: number }
const thing = (id: string, look: Look, side: number, along: number, turn = 0): Thing => ({ id, look, side, along, turn });
const BACK = Math.PI, LEFT = Math.PI / 2;
export const things: Thing[] = [
  // Behind the shields, between the rails: who sleeps, who eats, who counts.
  thing('tentA', 'tollTentA', -4.5, 23.2, 0), thing('tentC', 'tollTentC', 4.6, 21.6, 0.06), thing('tentB', 'tollTentB', -4.5, 7.6, BACK - 0.05),
  thing('pot', 'tollPot', -4, 15.4, 0.4), thing('washing', 'tollWashing', -6.6, 14.6, LEFT + 0.04), thing('cart', 'tollCart', 4.7, 14.4, 0.24),
  thing('desk', 'tollDesk', 5, 5.6, BACK + 0.2), thing('cases', 'tollSorted', 5.2, 9.4, LEFT - 0.1), thing('picket', 'tollPicket', -14.6, 12, LEFT),
  thing('crookA', 'tollCrook', -3.2, 19.6, 0.6), thing('crookB', 'tollCrook', 3.3, 8.2, 2.4), thing('crookC', 'tollCrook', -13, 16, 1),
  // In front of them: what a road gives you to build with. It narrows the lanes and does not close them, they still want to be paid.
  thing('rail1', 'tollRail', 6.4, 43.5, -0.24), thing('tree1', 'tollTree', -7, 44.5, 0.12), thing('side1', 'tollCarSide', 8.6, 49.5, 0.5), thing('pallets1', 'tollPallets', -8.8, 50, 0.3),
  thing('rail2', 'tollRail', -19.6, 42, 0.12), thing('side2', 'tollCarSide', -25.4, 43, -0.9), thing('tree2', 'tollTree', -23.6, 49, BACK - 0.2), thing('sign1', 'tollSign', -29, 47, 0.3),
  // The queue before it. Whoever could not pay was allowed to unpack.
  thing('bags0', 'tollLuggage', -5.9, 211, 0.6), thing('bags2', 'tollLuggage', -9.6, 162, 2.1), thing('bags4', 'tollLuggage', 6.4, 149, -0.7), thing('cases6', 'tollSorted', 6, 97.4, 0.9), thing('bags7', 'tollLuggage', -5.6, 71, 1.4),
];
const roadAt = (along: number) => -25.62 - Math.max(0, along - 40) * 0.0098;
export const placeOf = (t: Thing): Vec3 => deck(t.side, t.along, roadAt(t.along));
export const yawOf = (t: Thing) => NORTH + t.turn;

/** Three horses at the picket, side by side where the trough and the hay are, heads towards the rail. The one in the middle stands in the gap between the two: its forelegs were in the trough. */
export const tied: { position: Vec3; yaw: number; graze: number }[] = [[10.1, 0.6], [11.7, 0.15], [13.2, 0.75]].map(([along, graze]) => ({ position: deck(-16.5, along, -25.57), yaw: NORTH - Math.PI / 2, graze }));

interface Solid { half: Vec3; up?: number; x?: number; z?: number; yaw?: number; pitch?: number; health: number; surface: SurfaceId }
const box = (half: Vec3, health: number, surface: SurfaceId = 'wood', more: Partial<Solid> = {}): Solid => ({ half, health, surface, ...more });
/** Two slopes of cloth one can stand under, not a block. A truck does not even notice them, and neither does a bolt. */
const LEAN = Math.atan2(1.7, 2.3);
const tent = (long: number): Solid[] => [-1, 1].map((s) => box([long / 2, 1.38, 0.05], 14, 'cloth', { x: s * 0.87, up: 1.13, yaw: Math.PI / 2, pitch: -s * LEAN }));
const SOLID: Record<Look, Solid[]> = {
  tollTentA: tent(4.2), tollTentB: tent(3.6), tollTentC: tent(4),
  tollDesk: [box([1.15, 0.41, 0.42], 40)], tollCart: [box([0.95, 0.6, 1.1], 70)], tollPot: [], tollWashing: [], tollPicket: [box([2.5, 0.56, 0.1], 60)], tollLuggage: [],
  tollSorted: [box([1.2, 0.34, 0.26], 20)], tollRail: [box([2.05, 0.48, 0.16], 90, 'metal')], tollPallets: [box([1.2, 0.85, 0.2], 40)], tollTree: [box([2.4, 0.42, 0.3], 80)],
  tollSign: [box([1.7, 1, 0.3], 60, 'metal')], tollCarSide: [box([0.68, 0.88, 2.15], 900, 'metal')], tollCrook: [],
};
export const pieces: { thing: number; panels: number[] }[] = [];
const panels: Panel[] = [];
things.forEach((t, thing) => {
  const own: number[] = [], [x, y, z] = placeOf(t), turn = yawOf(t), c = Math.cos(turn), s = Math.sin(turn);
  for (const { half, up = half[1], x: dx = 0, z: dz = 0, yaw = 0, pitch = 0, health, surface } of SOLID[t.look]) {
    own.push(panels.length);
    panels.push({ kind: 'rail', surface, build: 'woodPost', storey: 0, center: [x + dx * c + dz * s, y + up, z - dx * s + dz * c], half, yaw: turn + yaw, pitch, health, mass: 60, need: 0, supports: [], outline: null, opening: null });
  }
  pieces.push({ thing, panels: own });
});
const edge = (k: 0 | 1 | 2, pick: (...n: number[]) => number, pad: number) => pick(...panels.map((p) => p.center[k])) + pad;
export const camp: CompiledBuilding = {
  id: 20004, name: 'Camp on the bridge', hero: false, enterable: false, panels,
  min: [edge(0, Math.min, -6), edge(1, Math.min, -4), edge(2, Math.min, -6)], max: [edge(0, Math.max, 6), edge(1, Math.max, 4), edge(2, Math.max, 6)],
};
/** Says once of each thing that it is down. The word stays in the snapshot, so somebody who joins later sees it lying there as well. */
export function trodden(c: MissionContext) {
  if (c.tick % 6) return;
  const w = host(c).world, base = w.panelBase(camp.id);
  if (base === undefined) return;
  for (const { thing, panels } of pieces) if (panels.some((p) => !(w.hp[base + p] > 0)) && mark(c, 'down/' + things[thing].id)) c.act({ signal: 'down/' + things[thing].id });
}
