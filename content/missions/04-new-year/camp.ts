import { shelter } from './shelter.ts';
import type { CompiledBuilding, Panel } from '../../../src/shared/city.ts';
import type { SurfaceId, Vec3 } from '../../../src/shared/types.ts';
import { bowl, yaw } from './places.ts';

// Three weeks of an army on a football field. One list of things, read twice: here for what stops you, and by
// src/client/stage/bowl/ for what it looks like. Local metres of the stadium, see PLAN.md.

export type Kind =
  | 'hurdle' | 'stakes' | 'wagon' | 'bales' | 'crowdFence' | 'bench'
  | 'tent' | 'lean' | 'brazier' | 'campfire' | 'banner' | 'rack' | 'pen' | 'barrels' | 'drums' | 'gatepost' | 'crates' | 'box' | 'trough'
  | 'wreck' | 'lances' | 'shields' | 'arrows' | 'pad';
export interface Thing { kind: Kind; x: number; z: number; /** Turn in the model's own frame, 0 faces north. */ turn: number; seed: number }

let state = 41;
const roll = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296);

/** The fighting ground. Everything that happens on foot happens inside this. */
export const RING = { x: 12, z: 31, rx: 20, rz: 25 };
export const onRing = (a: number, out = 0): [number, number] => [RING.x + (RING.rx + out) * Math.cos(a), RING.z + (RING.rz + out) * Math.sin(a)];
/** 1 on the barrier, less inside. */
export const ringed = (x: number, z: number) => Math.hypot((x - RING.x) / RING.rx, (z - RING.z) / RING.rz);
/** Where people and horses get in: half the width in metres. */
const gate = (name: string, a: number, half: number) => ({ name, x: onRing(a)[0], z: onRing(a)[1], half });
export const GATES = [
  gate('cells', 0.44, 4.1),
  gate('south', 1.78, 4),
  gate('north', -1.5, 4.4),
  gate('west', 3.42, 3.2),
  gate('east', -0.58, 2.4),
];

export const things: Thing[] = [];
const put = (kind: Kind, x: number, z: number, turn = 0) => things.push({ kind, x, z, turn, seed: Math.floor(roll() * 9999) });

// The barrier: whatever would stand up, end to end, with gaps where the gates are.
{
  const wide: Partial<Record<Kind, number>> = { hurdle: 3, stakes: 3, wagon: 4.4, bales: 3.2, crowdFence: 2.6, bench: 3.4 };
  const order: Kind[] = ['hurdle', 'hurdle', 'wagon', 'hurdle', 'bales', 'crowdFence', 'crowdFence', 'stakes', 'hurdle', 'bench', 'hurdle', 'bales', 'wagon', 'stakes'];
  let a = 0.02,
    n = 0;
  while (a < Math.PI * 2 - 0.05) {
    const kind = order[n++ % order.length],
      w = wide[kind]!,
      speed = Math.hypot(RING.rx * Math.sin(a), RING.rz * Math.cos(a)),
      half = w / 2 / speed,
      [x, z] = onRing(a + half),
      gate = GATES.some((g) => Math.hypot(g.x - x, g.z - z) < g.half + w * 0.5);
    // The tangent, plus the carelessness of the man who put it there.
    const t = Math.atan2(RING.rx * Math.sin(a + half), RING.rz * Math.cos(a + half));
    if (!gate) put(kind, x + (roll() - 0.5) * 0.5, z + (roll() - 0.5) * 0.5, t + Math.PI / 2 + (roll() - 0.5) * 0.16);
    a += (w + 0.12) / speed;
  }
}
for (const g of GATES) {
  const a = Math.atan2((g.z - RING.z) / RING.rz, (g.x - RING.x) / RING.rx),
    tx = -Math.sin(a) * RING.rx,
    tz = Math.cos(a) * RING.rz,
    l = Math.hypot(tx, tz);
  for (const s of [-1, 1]) {
    put('gatepost', g.x + ((tx / l) * (g.half + 0.3)) * s, g.z + ((tz / l) * (g.half + 0.3)) * s, 0);
    put('brazier', g.x + Math.cos(a) * 1.4 + (tx / l) * (g.half + 1.3) * s, g.z + Math.sin(a) * 1.4 + (tz / l) * (g.half + 1.3) * s, 0);
  }
}
// Fires on the inside of the barrier, low, so that everybody in the ring has one behind him from somewhere.
for (const a of [0.86, 2.3, 2.75, 3.9, 4.25, 5.2]) put('brazier', ...onRing(a, -1.5), 0);
// From the tunnel to the ring they are driven between two fences, like cattle.
for (const s of [-1, 1]) for (let k = 0; k < 3; k++) put(k === 1 ? 'hurdle' : 'crowdFence', 38.6 - k * 2.75, 45.6 - k * 1.25 + s * 3.4, 0.42);

// Behind it, crowding the sidelines.
// The first one leaves the foot of the aisle behind it open, and the way in to the seats beside.
for (const [x, z, t] of [[34.6, 57, 1.5], [36.6, 26, 1.7], [36.8, 8, 1.4], [30, -13, 2.4], [-22, -8, 0.7], [-28, 4, 1.2], [-26, 62, 4.1], [-13, 73, 3.6], [27, 77, 2.8], [-32, 74, 4]] as const) put('tent', x, z, t);
for (const [x, z, t] of [[35, 67, 1.6], [-20, 14, 4.7], [-22, 52, 4.4], [37, -4, 1.5], [-8, -14, 0.1]] as const) put('lean', x, z, t);
for (const [x, z] of [[33.6, 62], [34.6, 32], [36.4, 15], [27, -7], [-14, -6], [-23, 8], [-21, 33], [-21, 57], [-12, 66], [18, 71], [-29, 18], [34, 74], [4, -12]] as const) put('campfire', x, z);
for (const [x, z] of [[35.4, 38], [35, 22], [22, -8], [-6, -4], [-20, 21], [-20, 40], [-8, 63], [17, 65], [28, 60], [-36, 12], [-36, 50], [-36, 62], [0, -20], [26, 72]] as const) put('banner', x, z, roll() * 0.6 - 0.3);
for (const [x, z, t] of [[33.2, 49.6, 1.3], [-18.6, 45, 4.5], [-17.4, 12, 4.9], [24, 66, 2.9]] as const) put('rack', x, z, t);
for (const [x, z, t] of [[33, 3, 1.57], [33.4, -8.5, 1.57]] as const) put('pen', x, z, t);
for (const [x, z] of [[36.2, 44], [31, 66], [-19, 28], [-31, 30], [20, -11], [-10, 71], [37.4, 19]] as const) put('barrels', x, z, roll() * 6);
for (const [x, z, t] of [[-12.4, 51.5, 5.3], [-11.8, 17.4, 4.5]] as const) put('drums', x, z, t);
for (const [x, z, t] of [[28.4, 55.6, 0.2], [30, 55, 0.1], [29, 57, 0.4]] as const) put('crates', x, z, t);
for (const [x, z, t] of [[29.6, 69, 0.3], [-5, 70, 1.2], [-34, 56, 1.5]] as const) put('trough', x, z, t);
for (const [x, z, t] of [[14, 74, 1.5], [-20, 67, 0.4], [34, -15, 0.8], [-31, -14, 0.5], [21, 80, 0.2]] as const) put('wagon', x, z, t);
for (const [x, z, t] of [[36.6, 51, 0], [-34, 22, 0.4], [33, 80, 0.7], [-22, 78, 0.2]] as const) put('bales', x, z, t);
// Inside: what the last fights left. A wagon somebody drove in and nobody drove out, and enough to trip over.
for (const [x, z, t] of [[4, 40, 0.8], [1, 22, 1.5]] as const) put('wreck', x, z, t);
for (let k = 0; k < 13; k++) put((['lances', 'shields', 'arrows'] as const)[k % 3], RING.x + Math.cos(k * 2.399) * RING.rx * 0.82 * Math.sqrt((k + 1) / 13), RING.z + Math.sin(k * 2.399) * RING.rz * 0.82 * Math.sqrt((k + 1) / 13), k * 1.3);
// Stakes against horses, where somebody has thought about it before. Everybody sees them on the way in.
for (const [x, z, t] of [[25, 36, 0.9], [4.5, 14.5, 2.4], [12, 50, 0.2]] as const) put('stakes', x, z, t);
// Linemen's pads, dragged in from the sleds. Three of them, propped where there is room to stand behind one.
/** The floor of the king's box, where its boards are drawn, over the turf. Until 25 December what one stood on was a hand higher than the boards. */
export const DECK = 5.22;
export const PADS: [number, number][] = [[15, 36], [8, 29], [18, 45]];
for (const [x, z] of PADS) put('pad', x, z, 1.57);
// The king's box stands on the first rows of the middle.
put('box', -45, 27, 0);

// --- What stops you ---------------------------------------------------------------------------------------------------

interface Solid { half: Vec3; up?: number; health: number; surface: SurfaceId; dx?: number; dz?: number }
const wood = (x: number, y: number, z: number, health: number, more: Partial<Solid> = {}): Solid => ({ half: [x, y, z], health, surface: 'wood', ...more });
/** Boxes of each kind. Most of it is a fence: a truck goes through, a man goes over or round. */
const SOLID: Record<Exclude<Kind, 'tent' | 'lean'>, Solid[]> = {
  hurdle: [wood(1.5, 0.56, 0.07, 26)],
  stakes: [wood(1.5, 0.62, 0.3, 44)],
  wagon: [wood(2.05, 0.85, 0.55, 130)],
  bales: [{ half: [1.6, 0.52, 0.45], health: 60, surface: 'foliage' }],
  crowdFence: [{ half: [1.3, 0.54, 0.05], health: 22, surface: 'metal' }],
  bench: [{ half: [1.7, 0.46, 0.3], health: 60, surface: 'metal' }],
  brazier: [{ half: [0.3, 0.5, 0.3], health: 40, surface: 'metal' }],
  // The ash, embers and logs lie below a step. The stand and iron pot do not.
  campfire: [wood(0.025, 0.575, 0.025, 32, { dx: -0.925 })],
  banner: [wood(0.06, 2.4, 0.06, 30)],
  rack: [wood(1.4, 0.62, 0.22, 40)],
  pen: [wood(2.6, 1.25, 0.06, 90, { dz: -2.2 }), wood(2.6, 1.25, 0.06, 90, { dz: 2.2 })],
  barrels: [wood(0.55, 0.45, 0.55, 50)],
  drums: [wood(1.5, 0.28, 0.8, 120)],
  gatepost: [wood(0.13, 1.7, 0.13, 120)],
  crates: [wood(0.55, 0.5, 0.55, 30)],
  trough: [wood(1.1, 0.3, 0.32, 60)],
  wreck: [wood(1.3, 0.55, 0.8, 160)], lances: [], shields: [], arrows: [], pad: [],
  // A deck on six posts. The seats behind it are one long step below its back edge.
  box: [
    // Green oak as thick as a man. Broken by a stray stone it left the king and his herald in the air.
    { half: [3, 0.14, 5.5], up: DECK - 0.42, health: 1e5, surface: 'wood' },
    ...[-1, 1].flatMap((s) => [-1, 1].map((t) => wood(0.13, 2.33, 0.13, 1e5, { dx: s * 2.7, dz: t * 5.1 }))),
  ],
};
/** Panel numbers of every thing, so that the client can ask whether it still stands. */
export const CAMP_ID = 30060;
export const pieces: { thing: number; panels: number[] }[] = [];
const panels: Panel[] = [];
things.forEach((t, thing) => {
  const own: number[] = [],
    c = Math.cos(t.turn),
    s = Math.sin(t.turn);
  if (t.kind === 'tent' || t.kind === 'lean') {
    // The whole instance, including the canvas, goes with its main post.
    const [post, ...rest] = shelter(t.kind, t.seed % 3).map(part => {
      const [u, h, v] = part.at, [w, height, d] = part.size;
      const surface: SurfaceId = part.material === 'tin' ? 'metal' : part.material === 'canvas' || part.material === 'patch' ? 'cloth' : 'wood';
      return { surface, center: bowl(t.x + u*c + v*s, t.z - u*s + v*c, 0.13 + h), half: [w/2, height/2, d/2] as Vec3, yaw: yaw + t.turn + part.yaw, pitch: part.pitch };
    });
    own.push(panels.length);
    panels.push({ ...post, kind:'partition', build:'woodPost', storey:0, health:40, mass:60, supports:[], need:0, outline:null, opening:null, furniture:rest });
  } else for (const { half, up = 0, health, surface, dx = 0, dz = 0 } of SOLID[t.kind]) {
    own.push(panels.length);
    const [x, y, z] = bowl(t.x + dx * c + dz * s, t.z - dx * s + dz * c, 0.14 + up);
    panels.push({
      kind: half[1] < 0.2 ? 'floor' : 'rail', surface, build: 'woodPost', storey: 0,
      center: [x, y + half[1], z], half, yaw: yaw + t.turn, pitch: 0, health, mass: 60, supports: [], need: 0, outline: null, opening: null,
    } as Panel);
  }
  // Like the mesh, the pots, drums and end posts go with their support.
  const fixture = (dx: number, h: number, dz: number, half: Vec3, surface: SurfaceId, turn = 0) => {
    const owner = panels[own[0]];
    (owner.furniture ??= []).push({ center: bowl(t.x + dx*c + dz*s, t.z - dx*s + dz*c, 0.13 + h), half, yaw: yaw + t.turn + turn, surface });
  };
  if(t.kind==='campfire'){
    fixture(.925,.575,0,[.025,.575,.025],'wood');
    fixture(0,1.13,0,[1,.018,.018],'metal');
    fixture(.1,.8,0,[.19,.18,.19],'metal');
  }
  if(t.kind==='drums')for(const x of [-.85,.75])fixture(x,1.01,0,[.47,.45,.47],'wood');
  if(t.kind==='pen')for(const x of [-2.65,2.65]){
    for(const z of [-1.6,1.6])fixture(x,1.2,z,[.63,1.2,.05],'wood',Math.PI/2);
    fixture(x,2.2,0,[2.2,.04,.04],'wood',Math.PI/2);
  }
  pieces.push({ thing, panels: own });
});
/**
 * The earth outside rises into the end of the tunnel under the east stand, and there it is what one sees: the floor of the building goes on level
 * below it. Whoever ran out there sank in to his hips and stood seventy centimetres higher one step further on. This is the floor where the earth is seen.
 * x in the metres of the stadium, centimetres over the turf. The panel's own top lies along it. It falls about five centimetres to a side, which one does not see.
 */
export const RISE: readonly (readonly [x: number, up: number])[] = [[47.6, 18], [49, 26], [50, 32], [51, 38], [52, 45], [53, 52], [54, 59], [55, 66], [56, 74], [57, 82], [58, 91], [59, 99]];
for (let k = 0; k + 1 < RISE.length; k++) {
  const [x0, y0] = RISE[k], [x1, y1] = RISE[k + 1], a = bowl(x0, 45.95, y0 / 100), b = bowl(x1, 45.95, y1 / 100), run = Math.hypot(b[0] - a[0], b[2] - a[2]), pitch = -Math.atan2(b[1] - a[1], run), thick = 0.05;
  panels.push({
    kind: 'floor', surface: 'asphalt', build: 'woodPost', storey: 0,
    center: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - thick / Math.cos(pitch), (a[2] + b[2]) / 2], half: [1.75, thick, run / 2 / Math.cos(pitch) + 0.02], yaw: Math.atan2(b[0] - a[0], b[2] - a[2]), pitch, health: 1e6, mass: 60, supports: [], need: 0, outline: null, opening: null,
  } as Panel);
}
const span = (k: 0 | 1 | 2, pick: (...n: number[]) => number, pad: number) => pick(...panels.map((p) => p.center[k])) + pad;
export const camp: CompiledBuilding = {
  id: CAMP_ID, name: 'camp', hero: false, enterable: false,
  min: [span(0, Math.min, -6), span(1, Math.min, -3), span(2, Math.min, -6)],
  max: [span(0, Math.max, 6), span(1, Math.max, 6), span(2, Math.max, 6)],
  panels,
};
// The deck ends at x = -42. A climber can begin anywhere within 0.60 m of the foot
// and keeps that x,z until the top. Leave his 0.31 m radius plus 4 cm clear of the edge.
const boxFoot = -42 + 0.60 + 0.31 + 0.04;
export const ladders = [
  { id: 'boxNorth', foot: bowl(boxFoot, 23.4, 0.3), height: 4.9, face: 1.71 },
  { id: 'boxSouth', foot: bowl(boxFoot, 30.6, 0.3), height: 4.9, face: 1.71 },
];
export const fires = things.filter((t) => t.kind === 'brazier' || t.kind === 'campfire');
