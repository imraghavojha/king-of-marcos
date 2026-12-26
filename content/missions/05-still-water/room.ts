import { toLocal, toWorld, type Block, type CourseDef, type Edge, type Key, type Line, type Piece, type Pose } from '../../../src/shared/course.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import type { Big, MissionContext } from '../../../src/sim/mission.ts';
import { settle, solid } from '../06-home-court/solid.ts';
import { eachSoldier, host, mark } from '../06-home-court/host.ts';
import { apart } from '../06-home-court/small.ts';
import { FLOOR, HALF, HALL, LAKE, MID, STAND, hall, inHall } from './places.ts';
import { boxes, current, theatre } from './house.ts';
import { ashore, boards } from './walk.ts';
import { cabins, tower } from './cable.ts';
import { lines } from './lines.ts';

// The big moment. Seven bays of the ballroom break out of the hall, go down the bank and into the lake with everybody in
// them. The water lifts the crew to the glass in the roof, and from the roof one sees that something under it is awake.
// NOTES.md has the seconds. In the room's own metres y = 0 is the floor, -z the lake and x runs along the hall.
type C = MissionContext;

/** Towards the lake, in the world. */
const OUT: Vec3 = [-Math.sin(HALL), 0, -Math.cos(HALL)];
const go = (forward: number, y: number): Vec3 => [OUT[0] * forward, y, OUT[2] * forward];
const HIGH = 3.2, TOP = 3.44, FRONT = -3.82, BACK = 6.12, BAY = -6.03;
/** The glass in the roof: middle and half of the hole, in the room's metres. */
export const GLASS = { x: STAND.x - MID, z: STAND.z, half: [1.6, 1.66] as const };
const SX = STAND.x - MID;
/** Seconds after the start. */
export const T = { drops: 4.2, slides: 6.8, splash: 11.8, floats: 13.4, lifts: 17.4, open: 21, under: 26.5, rests: 39.5 };
/** And how long it takes to go under when it is told to. */
export const SINKS = 10.2;

const flat = (x0: number, x1: number, z0: number, z1: number, y: number, h: number, more: Partial<Block> = {}): Block => ({ at: [(x0 + x1) / 2, y, (z0 + z1) / 2], half: [(x1 - x0) / 2, h, (z1 - z0) / 2], surface: 'wood', look: 'none', ...more });
const G = GLASS;
/** The roof has a hole in it. Four strips around it, and the bay. */
const roof = [
  flat(-HALF, G.x - G.half[0], FRONT, BACK, HIGH + 0.12, 0.12),
  flat(G.x + G.half[0], HALF, FRONT, BACK, HIGH + 0.12, 0.12),
  flat(G.x - G.half[0], G.x + G.half[0], FRONT, G.z - G.half[1], HIGH + 0.12, 0.12),
  flat(G.x - G.half[0], G.x + G.half[0], G.z + G.half[1], BACK, HIGH + 0.12, 0.12),
  flat(-1.6, 4.8, BAY, FRONT, HIGH + 0.12, 0.12),
];
const wall = (x0: number, x1: number, z: number): Block => ({ at: [(x0 + x1) / 2, HIGH / 2, z], half: [(x1 - x0) / 2, HIGH / 2, 0.12], surface: 'wood', look: 'none' });
const blocks: Block[] = [
  flat(-HALF, HALF, FRONT, BACK, -0.12, 0.12), flat(-1.6, 4.8, BAY, FRONT, -0.12, 0.12),
  ...roof,
  // The side to the lake, with the bay, and the one to the hill. Its two doors jam in their frames when it breaks.
  wall(-HALF, -1.6, FRONT), wall(4.8, HALF, FRONT), wall(-1.6, 4.8, BAY), wall(-HALF, HALF, BACK),
  ...[-1.6, 4.8].map((x): Block => ({ at: [x, HIGH / 2, (BAY + FRONT) / 2], half: [0.12, HIGH / 2, 1.1], surface: 'wood', look: 'none' })),
  // Where it tore off from the rest of the ballroom: what is left of the frames. One sees through, nobody falls through.
  ...[-HALF, HALF].map((x): Block => ({ at: [x, HIGH / 2, (FRONT + BACK) / 2], half: [(BACK - FRONT) / 2, HIGH / 2, 0.1], yaw: Math.PI / 2, surface: 'wood', look: 'window', torn: ['x0', 'x1'] })),
  // The bandstand. From there a jump reaches the frame of the roof light.
  { at: [SX, STAND.half[1], STAND.z], half: STAND.half, surface: 'wood', look: 'wood' },
];
const keys: Key[] = [
  { t: 0.15, move: go(0, -0.22), turn: [0, -0.012, 0.006], ease: 'fall' },
  { t: 3.4, move: go(0.1, -0.3), turn: [0, -0.02, -0.006], ease: 'linear' },
  // The lobby gives way under it.
  { t: T.drops, move: go(0.5, -3.2), turn: [0, -0.05, 0.03], ease: 'fall' },
  { t: T.drops + 0.2, move: go(0.6, -3.05), turn: [0, -0.04, 0.02], ease: 'stop' },
  { t: T.drops + 0.4, move: go(0.7, -3.2), turn: [0, -0.05, 0.02], ease: 'fall' },
  { t: T.slides, move: go(1.8, -3.3), turn: [0, -0.1, 0], ease: 'linear' },
  // Over the terrace and down the bank.
  { t: 9, move: go(8.5, -4), turn: [0, -0.3, -0.02], ease: 'fall' },
  { t: 11, move: go(21, -8.4), turn: [0, -0.33, 0.03], ease: 'linear' },
  { t: T.splash, move: go(24, -8.7), turn: [0, -0.16, 0.05], ease: 'stop' },
  { t: T.floats, move: go(25, -8.5), turn: [0, -0.05, -0.05] },
  { t: 15, move: go(25.4, -8.8), turn: [0.02, -0.07, 0.04] },
  { t: T.lifts, move: go(25.6, -9.8), turn: [0.03, -0.05, -0.03], ease: 'linear' },
  { t: T.open, move: go(25.8, -11), turn: [0.04, -0.04, 0.02], ease: 'linear' },
  { t: 23.5, move: go(25.9, -11.6), turn: [0.04, -0.02, 0], ease: 'linear' },
  // The roof goes under and stays, waist deep.
  { t: T.under, move: go(26, -12.32), turn: [0.04, -0.01, 0], ease: 'stop' },
  { t: T.rests, move: go(26, -12.45), turn: [0.04, 0, 0], ease: 'linear' },
];
/**
 * How it goes down, once whatever was under it has passed. The end over the deep water fills first and drops from under their feet. Then the wash shoves it back
 * against the bank, and whoever swims has its whole long side in front of him, windows and all, with the torn end four metres out of the lake. It stands for a
 * breath, and then it slides under. In its own metres +x is the deep end and -z the side to the lake.
 */
const sinks: Key[] = [
  { t: 1.3, move: go(26.1, -12.8), turn: [0.03, 0, -0.16], ease: 'fall' },
  { t: 4.2, move: go(21.2, -11.8), turn: [-0.1, 0.02, -0.38] },
  { t: 6, move: go(21, -12), turn: [-0.12, 0.03, -0.42], ease: 'linear' },
  { t: SINKS, move: go(22, -19.5), turn: [-0.14, 0.06, -0.6], ease: 'fall' },
];
/** A place in the metres of the room as it rests, y over the lake, that stays when the room goes. */
const beside = (x: number, y: number, z: number): Vec3 => { const p = hall(MID + x, 0, z), o = go(26, 0); return [p[0] + o[0], LAKE + y, p[2] + o[2]]; };
/** The wash that clears the roof: off over the side to the lake, into the open water between the house and the boat. One line for each of a crew, or they would all come up in one place. */
const washed: Line[] = [[0, 0], [1.6, 0.5], [-1.2, 1.2], [3.1, 1.3]].map(([x, z], i) => ({ id: 'washed' + i, kind: 'sweep', speed: 5, width: 1.2, points: [beside(3 + x, -0.3, 5.5), beside(5.6 + x, -0.4, 1 + z), beside(7.4 + x, -0.7, -3.5 + z), beside(8.2 + x, -1.1, -7 + z)] }));
const room: Piece = {
  id: 'room', at: hall(MID, FLOOR, 0), yaw: HALL,
  from: {
    building: 436,
    // Floors and walls, and the roof without the panel that has the glass in it.
    boxes: ([
      [-11.15, 11.15, -6.3, 6.3, 3.4 - FLOOR, 6.75 - FLOOR],
      [-11.15, G.x - 1.61, -6.3, 6.3, 6.8 - FLOOR, 7.6 - FLOOR], [G.x + 1.61, 11.15, -6.3, 6.3, 6.8 - FLOOR, 7.6 - FLOOR],
      [G.x - 1.6, G.x + 1.6, -6.3, G.z - 0.5, 6.8 - FLOOR, 7.6 - FLOOR], [G.x - 1.6, G.x + 1.6, G.z + 0.5, 6.3, 6.8 - FLOOR, 7.6 - FLOOR],
    ] as const).map(([x0, x1, z0, z1, y0, y1]) => ({ at: hall(MID + (x0 + x1) / 2, FLOOR + (y0 + y1) / 2, (z0 + z1) / 2), half: [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2] as Vec3, yaw: HALL })),
  },
  blocks, keys,
  then: { keys: sinks, cues: [{ t: 0.3, what: 'creak', at: [-6, HIGH, 0], energy: 1 }, { t: 2.8, what: 'crack', at: [-9, HIGH, 1], energy: 0.8 }, { t: 5, what: 'creak', at: [-8, HIGH, 0], energy: 1 }] },
  cues: [
    { t: 0, what: 'crack', at: [0, 0, BACK], energy: 0.7 }, { t: 1.6, what: 'creak', at: [-6, 0, 0], energy: 0.8 }, { t: 3.4, what: 'crack', at: [SX, HIGH, 0], energy: 0.7 },
    // Everybody is inside: the dust of a whole house would hide the windows, and what comes at them.
    { t: T.drops, what: 'hit', at: [0, 0, 0], energy: 1, dust: 0.4 }, { t: 5.7, what: 'creak', at: [0, 0, BACK], energy: 1 }, { t: T.slides, what: 'crack', at: [0, 1, BACK], energy: 1 },
    { t: 8.8, what: 'hit', at: [0, 0, FRONT], energy: 0.8, dust: 0.4 }, { t: 11.1, what: 'hit', at: [0, 0, BAY], energy: 1 }, { t: 14.4, what: 'creak', at: [6, 0, 0], energy: 0.7 },
    { t: 16, what: 'creak', at: [-8, HIGH, 0], energy: 0.8 }, { t: 19.8, what: 'crack', at: [7, HIGH, 0], energy: 0.6 },
  ],
  loose: [
    ...[-9.5, -7.4, 1.5, 3.4, 6.2, 8.8].map((x, i) => ({ model: 'chair', at: [x, 0, i % 2 ? 4.4 : -1.4] as Vec3, half: [0.24, 0.45, 0.24] as Vec3, yaw: i * 1.3, grip: 0.1 })),
    { model: 'sofa', at: [-9.6, 0, 3], half: [0.5, 0.4, 0.95], yaw: 1.57, grip: 0.2 }, { model: 'sofa', at: [9.4, 0, 1.6], half: [0.5, 0.4, 0.95], yaw: 1.57, grip: 0.16 },
    { model: 'desk', at: [5, 0, 5.2], half: [0.8, 0.4, 0.4], grip: 0.14 },
  ],
};
/** The frame of the glass: four lips to hang from, on the inside of the hole. */
const rim = (id: string, a: Vec3, b: Vec3, out: [number, number]): Edge => ({ id, on: 'room', a, b, out, reach: 1.1 });
const [gx0, gx1, gz0, gz1] = [G.x - G.half[0], G.x + G.half[0], G.z - G.half[1], G.z + G.half[1]];
export const course: CourseDef = {
  pieces: [room, theatre, boxes, ...boards, tower, ...cabins],
  // What carries them out of the theatre, and the wave at the end of the boardwalk.
  lines: [
    // Whoever is still in there when it fills goes out with the air.
    { id: 'glass', kind: 'sweep', on: 'room', speed: 3, width: 0.5, points: [[SX + 4, 1.2, 3.4], [SX + 0.5, 1.5, STAND.z + 0.6], [SX, 2.6, STAND.z], [SX + 0.4, TOP + 0.35, STAND.z], [SX + 4.4, TOP + 0.1, 1.6]] },
    ...washed, current, ashore,
  ],
  edges: [
    rim('glassWest', [gx0, TOP, gz0], [gx0, TOP, gz1], [1, 0]), rim('glassEast', [gx1, TOP, gz0], [gx1, TOP, gz1], [-1, 0]),
    rim('glassLake', [gx0, TOP, gz0], [gx1, TOP, gz0], [0, 1]), rim('glassHill', [gx0, TOP, gz1], [gx1, TOP, gz1], [0, -1]),
  ],
};
/** Where the bandstand stands until the room takes it along. */
export const bandstand = solid(30005, 'bandstand', 'wood', [{ at: hall(STAND.x, FLOOR, STAND.z), half: STAND.half, yaw: HALL }]);

// ---- What the building does
/** Panels of the hall by where they are, in its own metres. */
function panels(c: C, test: (kind: string, at: Vec3) => boolean) {
  const w = host(c).world, base = w.panelBase(436)!, list: number[] = [];
  for (let i = base; i < w.boxes.length && w.boxes[i].b === w.boxes[base].b; i++) if (w.hp[i] > 0 && test(w.boxes[i].panel.kind, inHall(w.boxes[i].panel.center as Vec3))) list.push(w.boxes[i].id);
  return list;
}
export function building(c: C) {
  const t = c.piece('room'), g = host(c);
  settle(g.world, g.mission.structures, g.s.props);
  if (t <= 0) return;
  const x = ([a]: Vec3) => Math.abs(a - MID) < HALF - 0.1;
  if (mark(c, 'room/glass')) {
    c.act({ setProp: 'bandstand', active: false });
    c.act({ collapse: 436, panels: panels(c, (kind, p) => kind === 'roof' && Math.hypot(p[0] - STAND.x, p[2] - STAND.z) < 0.6) });
    // What stands on the roof goes over the edge first.
    c.act({ collapse: 436, panels: panels(c, (_, p) => p[1] > 7.3 && Math.abs(p[0] - 0.71) < 4 && Math.abs(p[2] + 1.15) < 3) });
    c.act({ signal: 'glass/falls' });
  }
  // The lobby under it, in the moment it comes down.
  if (t > T.drops - 0.35 && mark(c, 'room/lobby')) c.act({ collapse: 436, panels: panels(c, (kind, p) => x(p) && p[1] > 0.6 && p[1] < 3.3 && kind !== 'stair') });
  if (t > T.slides && mark(c, 'room/slides')) c.act({ signal: 'room/slides' });
  if (t > 11 && mark(c, 'room/splash')) c.act({ signal: 'room/splash' });
  if (t > T.open && mark(c, 'room/out')) {
    const pose = poseOf(c);
    for (const p of c.players) if (p.health > 0 && within(pose, p.position)) c.act({ sweep: 'glass', near: [...p.position], radius: 0.8 });
  }
  // It drops from under them and the wash has them. Whoever has swum off to the lake already is left where he is.
  const w = g.world.course!, leaves = w.state.thens[w.piece('room')];
  if (leaves && g.s.time > leaves + 18 && mark(c, 'room/washed')) {
    const o = go(26, 0);
    for (const [i, p] of c.players.entries()) { const [a, , z] = inHall([p.position[0] - o[0], 0, p.position[2] - o[2]]), x = a - MID; if (p.health > 0 && p.vehicle === null && Math.abs(x) < HALF + 1 && z > -6 && z < BACK + 1) c.act({ sweep: 'washed' + (i % 4), near: [...p.position], radius: 0.45 }); }
  }
  if (t > T.under && mark(c, 'room/drowned')) {
    // Nobody who was in there stays behind in a door frame.
    const v = g.s.army.view, inside = ['choir', 'ushers', 'precentor'].map((id) => g.s.army.groups.indexOf(id));
    const ids: number[] = [];
    eachSoldier(c, (i) => { if (g.s.army.group[i] > 0 && inside.includes(g.s.army.group[i])) ids.push(v.id[i]); });
    for (const id of ids) c.retire(id, true);
  }
  // They stay on their knees. The water closes over them, and their lamps go on burning. Whoever got up has other worries now:
  // the floor goes from under him, and he is down on his knees with the rest and holds on.
  // The slope pushes them together, and nobody lies in somebody else.
  if (t > T.slides && t < T.under) apart(c, 'choir', 'lobbymen', 'ushers', 'precentor');
  if (t > T.slides - 0.6 && t < T.under) { const pose = poseOf(c), a = g.s.army, v = a.view; eachSoldier(c, (i, X, y, z) => { if (!a.boss[i] && !v.pose[i] && within(pose, [X, y, z])) { v.pose[i] = 6; a.wind[i] = 0; } }); }
  if (t > 1) eachSoldier(c, (i, X, y, z) => {
    const v = g.s.army.view, a = g.s.army;
    // Not those who come by boat afterwards to look: they have their own floor under them.
    if (t > T.drops && !v.pose?.[i] && !a.deck[i] && Math.hypot(X - 860, z + 530) < 40) a.panic[i] = Math.max(a.panic[i], 60);
    if (y < LAKE - 1.15 && t > T.floats + 1 && Math.hypot(X - 864, z + 524) < 22 && c.tick % 10 === i % 10) c.retire(v.id[i]);
  });
}

// ---- The moment
const poseOf = (c: C): Pose => { const w = host(c).world.course!; return w.pose(w.piece('room'), host(c).s.time); };
/** Between floor and roof. */
function within(pose: Pose, at: Vec3) {
  const [x, y, z] = toLocal(pose, at);
  return Math.abs(x) < HALF + 0.3 && z > BAY - 0.3 && z < BACK + 0.3 && y > -1 && y < TOP - 0.6;
}
/** Where the arrow points while it lasts: up under the glass, and then to the dry end of the roof. */
export function wayOut(c: C): Vec3 | null {
  if (c.big === 'listen' || c.big === 'sinks') return null;
  const pose = poseOf(c);
  if (c.big === 'below') return toWorld(pose, [9.6, TOP, RISES[2]]);
  return c.players.some((p) => p.health > 0 && within(pose, p.position)) ? toWorld(pose, [SX, 0.84, STAND.z]) : toWorld(pose, [2.4, TOP, 1.4]);
}
const on = (x: number, y: number, z: number) => ({ on: 'room', at: [x, y, z] as Vec3 });
/** Behind the bandstand, with the windows and the lake in front of them. */
const inside = [on(-0.2, 0.05, 3.4), on(1.4, 0.05, 4.2), on(-1, 0.05, 4.6), on(2.8, 0.05, 3.2)];
const floor = inside.map(({ at }) => hall(at[0] + MID, at[1] + FLOOR, at[2]));
const wet = [on(SX + 2.6, 0.1, 1.2), on(SX, 0.9, 2.2), on(SX - 2.6, 0.1, 2), on(SX + 2.8, 0.1, 2.8)];
const above = [on(2.4, TOP + 0.05, 1.4), on(3.4, TOP + 0.05, 3), on(1, TOP + 0.05, 4.2), on(4, TOP + 0.05, -0.4)];
/** At the open end. Whoever has jumped back in through the glass comes up at the other one, eighteen metres from what passes there. */
const near = [on(7.4, TOP + 0.05, 0), on(8.4, TOP + 0.05, 1.8), on(6.4, TOP + 0.05, 1.6), on(8.8, TOP + 0.05, -1.2)];
/** Where the surface rises, in the metres of the room as it lies at last: off the open end, where the water is deep. On all other sides the bank is near. */
export const RISES: Vec3 = [13, 5.1, -1];
/** The view is led to the shaft of grey light with the glass at its upper end. What happens is all round them: the room fills. */
const WATER = { at: [G.x, 2, G.z] as Vec3, half: [5.5, 1.9, 5] as Vec3 };
export const big: Big = {
  place: 'stand',
  late: floor,
  steps: [
    // Everybody in there stops at once. The first thing one hears is the water in the lobby.
    // Everybody holds his breath and looks at the glass, so the lens goes a little closer, also for whoever is on his way out.
    { id: 'listen', matters: { at: hall(MID + 1.6, FLOOR + 1.6, BAY), half: [3.2, 1.7, 0.3], pull: 1, wider: -3 }, actions: [{ signal: 'hall/listen' }, lines.listen], stand: floor, men: 'busy' },
    { id: 'gives', after: 7, matters: { on: 'room', at: [1.6, 1.6, BAY], half: [3.2, 1.7, 0.3], pull: 1, wider: 1 }, actions: [{ piece: 'room', do: 'start' }, lines.gives], late: inside, stand: floor, behind: 'hill', men: 'busy' },
    { id: 'slides', after: 6.7, matters: { on: 'room', at: [1.6, 1.6, BAY], half: [3.2, 1.7, 0.4], pull: 1, wider: 4 }, late: inside, stand: inside, behind: 'hole', men: 'busy' },
    { id: 'flood', after: 6.4, matters: { on: 'room', ...WATER, pull: 0.9, wider: 6 }, actions: [lines.up], late: wet, stand: wet, men: 'busy' },
    // Over the roof to its low end and the lake behind it. With the middle of the roof in the middle it was four seconds of tiles.
    { id: 'out', after: 5, when: outside, atMost: 14, matters: { on: 'room', at: [7, TOP + 0.9, -0.5], half: [4.5, 1.3, 5], pull: 1, wider: 6, back: 0.8 }, actions: [{ signal: 'room/roof' }], late: above, stand: above, lost: 16, men: 'busy' },
    { id: 'below', after: 4, when: (c) => c.piece('room') > T.under - 1, atMost: 12, matters: { on: 'room', at: RISES, half: [2.2, 1.5, 8], pull: 1, wider: -5 }, actions: [{ signal: 'deep/passes' }], late: near, stand: near, lost: 10, men: 'flee' },
    // Its deep end goes down from under their feet. They swim, and the rest of the house stands up out of the water in front of them.
    { id: 'sinks', after: 8, matters: { on: 'room', at: [-6, 2, FRONT], half: [5, 1.5, 0.5], pull: 1, wider: 5, back: 1 }, actions: [{ piece: 'room', do: 'then' }, { signal: 'room/leaves' }], men: 'flee', lasts: SINKS },
  ],
};
/** All who still stand are on the roof. */
function outside(c: C) {
  const pose = poseOf(c);
  return c.piece('room') > T.floats && c.players.every((p) => p.health <= 0 || (!within(pose, p.position) && !p.stunt));
}
