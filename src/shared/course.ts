import { TICK_DT as dt } from './constants.ts';
import type { Front } from './gust.ts';
import { flows, type Flow, type Running, type Stream } from './stream.ts';
import type { SurfaceId, Vec3 } from './types.ts';

// The ground of a big moment: large pieces that move, lips to hang from, and lines to climb, squeeze or be
// swept along. Where a piece is depends on nothing but its definition, the tick it started and the tick asked
// about, so host, prediction and renderer always agree and nothing about the motion is ever sent.

/** A solid block of a piece, in metres from the piece's pivot, before the piece itself turns. */
export interface Block {
  at: Vec3;
  half: Vec3;
  yaw?: number;
  pitch?: number;
  surface?: SurfaceId;
  /**
   * What it is drawn as. Default concrete. floor: carpet above, ceiling tiles below. facade: storeys with windows
   * all round, for the mass of a building. window: a row of broken windows. wreck: a heap of beams and boards. none: only there to stand on.
   */
  look?: 'concrete' | 'floor' | 'road' | 'wall' | 'window' | 'facade' | 'brick' | 'steel' | 'wood' | 'pipe' | 'plate' | 'guard' | 'wreck' | 'none';
  /** Sides that have been torn off: rubble edge and reinforcing bars. */
  torn?: ('x0' | 'x1' | 'z0' | 'z1')[];
  /** look 'floor': the paper, tiles and rubble on it slide once it tips, and fall over its torn sides. Only for the eye. */
  litter?: true;
  /** It only holds a body back, like a hand on his belt: nobody can stand on it, pull himself up on it or lean on it, and shots, throws, eyes and the lens pass. With look 'none'. */
  holds?: true;
}
/** What a piece does to the eye and the ear, so many seconds after its start. */
export interface Cue {
  t: number;
  /** creak: under strain. crack: something gives. hit: it strikes something. break: it falls apart and is gone. */
  what: 'creak' | 'crack' | 'hit' | 'break';
  /** In the piece's own metres. Default its pivot. */
  at?: Vec3;
  /** 0 to 1: 0.2 a window, 0.5 a truck, 1 a storey of a building. Default 0.5. */
  energy?: number;
  /** The same for dust and chips alone. Indoors 0 to 0.3, or nobody sees what happens. Default `energy`. */
  dust?: number;
}
/** Where a piece is `t` seconds after its start, measured from where it was built. */
export interface Key {
  t: number;
  move?: Vec3;
  /** Radians: yaw, then pitch (positive lifts the -z end), then roll (positive lifts the +x end). */
  turn?: Vec3;
  /** How it gets here from the key before. fall: ever faster. stop: ever slower. slam: ever faster, stops dead and shudders back a little. Default smooth. */
  ease?: 'smooth' | 'linear' | 'fall' | 'stop' | 'slam';
}
/** Something that lies about on a piece and slides once it tips. */
export interface Loose {
  model: string;
  /** Middle of its foot, in the piece's own metres, on top of a block. */
  at: Vec3;
  half: Vec3;
  yaw?: number;
  /** Radians of tilt it withstands. Default 0.3. */
  grip?: number;
}
export interface Piece {
  id: string;
  /** The pivot. Everything turns around it. */
  at: Vec3;
  yaw?: number;
  /** Rides on this piece, which must be listed before it. at, yaw and all moves are then in that piece's metres. */
  on?: string;
  /**
   * Takes the place of the vehicle with this tag once it starts, from wherever that stands: its body is the vehicle, which
   * nobody can drive any more. Whoever sits in it is on the line `aboard` from then on, the driver first.
   */
  vehicle?: string;
  aboard?: string;
  /**
   * Takes these panels of a real building along: every one whose centre lies in a box, worked out once at load. The boxes
   * are in the world, where the building stands. At its start the panels leave the building without a sound and the piece
   * carries their real meshes. Until then the piece is not there. `blocks` are what it is made of for feet and bullets.
   */
  from?: {
    building: number;
    /** Draw only the new blocks once the piece starts. */
    replace?: true;
    /** A fixed stair can replace seats while keeping the supporting slab for navigation. */
    keepFloor?: true;
    /** Also takes panels that an earlier piece would take. For two ways one part of a house can go, of which only one is ever started. */
    shared?: true;
    boxes: { at: Vec3; half: Vec3; yaw?: number }[];
  };
  blocks: Block[];
  /** A door: how far it swings open, in radians. `{ play: 'hold' }` moves it. */
  hinge?: number;
  /** A door for the eye that nobody ever opens. Whoever tries the key at it is told so. */
  shut?: true;
  /** It pushes whoever is in its way and never crushes him: for ground that jolts under his own feet. */
  gentle?: true;
  /** It does not break across where it strikes: it is made of pieces already, or has torn ends of its own. Without it a piece of 4 m or more does. */
  whole?: boolean;
  /**
   * With `from`: what is drawn of it, its blocks, `dress`, `loose` and `swings`, stands in the building for the eye before it starts, and does not appear in the
   * moment it breaks. Nothing of it is solid until then: what one could walk through needs a structure of its own.
   */
  stands?: true;
  /** With `from`: its panels break into boards, laths and plaster and not into concrete, whatever the building says. */
  light?: true;
  /** Not there before it starts: for a ruin that is suddenly lying there once the dust has gone. */
  late?: true;
  keys: Key[];
  cues?: Cue[];
  /** Point to watch when this floor is about to take a full-force hit. Visual only. */
  braceAt?: Vec3;
  /** What it does when you say so, { piece, do: 'then' }, from wherever it is at that moment. Times count from then. */
  then?: { keys: Key[]; cues?: Cue[] };
  loose?: Loose[];
  /** Things of the same models that belong to it and never slide. Only for the eye. */
  dress?: { model: string; at: Vec3; yaw?: number; pitch?: number }[];
  /** Lamps on cables and open doors. They swing with every jerk and always show where down is. Only for the eye. */
  swings?: { model: 'lamp' | 'door' | 'water' | 'lantern'; at: Vec3; yaw?: number }[];
  /** Walls of dust that run out along the ground from where the piece strikes. They stagger people and take their sight for a moment, and hurt nobody. */
  fronts?: Front[];
  /** Dust that is pressed out of a gap, along a line from `a` to `b` in the piece's metres in second t, towards `out`: between two decks as one strikes the other. Fast, flat and gone in two seconds. Only for the eye.
   * `wide`: for a whole house seen from far away, in clouds so many metres wide that run into each other. With `sinks` they go down with the piece as fast as it falls. */
  blows?: { t: number; a: Vec3; b: Vec3; out: [x: number, z: number]; force?: number; wide?: number; sinks?: true }[];
  /** Water from a burst pipe, from second t on. Only for the eye. */
  jets?: { t: number; at: Vec3; dir: Vec3; lasts?: number }[];
  /** The small signs before anything big. From second t: dust falls in a line from the ceiling, a crack runs along the floor, a thing slides from its place and drops. Only for the eye. */
  signs?: ({ t: number } & ({ dust: [from: Vec3, to: Vec3]; lasts?: number } | { crack: Vec3[]; takes?: number } | { model: string; at: Vec3; to: Vec3; floor: number }))[];
  /** Soldiers near one of these places hold on to it, however steep it gets, until second `until`. Then their grip goes. */
  cling?: { at: Vec3; until: number }[];
}
/** A lip somebody can hang from. */
export interface Edge {
  id: string;
  a: Vec3;
  b: Vec3;
  /** Horizontal, away from the wall, to the side the body hangs on. */
  out: [x: number, z: number];
  /** The piece it belongs to. a, b and out are then in that piece's own metres. */
  on?: string;
  /** A narrowing gap. Somebody sliding off this piece can catch the opposite edge at arm’s length. */
  acrossFrom?: string;
  /** How far from the lip a falling player is still caught. Default 0.85 m, 2.2 m with `hand`. */
  reach?: number;
  /** The person who grabs his wrist here. A friend who holds use comes first. */
  hand?: string;
  /** False: he needs a hand to get up. After eight seconds he manages alone. */
  alone?: false;
  /** After so many seconds he pulls himself up unasked. For edges where hanging has no use and shows him only the wall. */
  climbs?: number;
  /** Ticks he takes to get there, where he comes to it over a rail and not by a jump. Default 8. */
  eases?: number;
  /** The same, but so many seconds after the piece it is on has started: everybody comes up after the jerk, however early he caught it. Until then nobody can. */
  up?: number;
  /** His hands stay where they are: he neither lets go nor jumps off. For a few seconds in which there is nothing below him. */
  holds?: true;
  /** Each of the four has a place of his own on it, and goes there hand over hand: nobody hangs inside somebody else. */
  apart?: true;
  /** Metres he keeps from every piece but the one it is on. Whoever catches it nearer than that goes hand over hand to the next free part, and only there he comes up. */
  clear?: number;
  /** Not usable until { course: id, open: true }. */
  shut?: true;
}
/** A line to be on. The first and last points are places to stand. */
export interface Line {
  id: string;
  kind: 'climb' | 'squeeze' | 'sweep';
  points: Vec3[];
  on?: string;
  /** climb: horizontal, away from the wall. */
  out?: [x: number, z: number];
  /** Metres per second. Default 1.6 climb, 0.9 squeeze, 7 sweep. */
  speed?: number;
  /** At the foot of a ladder: horizontal reach in metres, ticks for hands
   * to take the weight and maximum speed onto it in metres per second. */
  mount?: { reach: number; ticks: number; speed: number };
  /** climb: the ladder he is on, as it is drawn, in the frame of the line: its foot, the height of its first rung over that and from one to the next, half of its width, and how high its rails stand over the foot. The level end of the line is the floor he steps over to. */
  ladder?: { foot: Vec3; rung: [first: number, step: number]; wide: number; rails: number };
  /** The line or edge that he goes over to at its end, without touching the ground. After a sweep he is there where it has left him along it. */
  next?: string;
  /** sweep: he goes on his own feet, bent low, and is not tossed about. */
  foot?: true;
  /** climb: he neither lets go nor jumps off, see Edge. With speed 0 it is a place to hold on to. */
  holds?: true;
  /** climb with speed 0: the bar he braces himself against, from end to end in the frame of its piece. His hands go to it, he looks the way `out` leaves him free to, and leans against the speed of the floor. */
  rail?: [Vec3, Vec3];
  /** What he holds comes up as he pushes: so far has the bar moved, in metres of the piece, once he is at the end of the line. */
  raise?: Vec3;
  /** Each of the four has a place of his own on it, or on a sweep a lane of his own, so that nobody ends inside somebody else. -1 on a sweep: the lanes the other way round, so that they lie as the places on its `next` do and nobody has to pass through somebody else there. */
  apart?: true | -1;
  /** sweep: how far to either side one can steer. Default 1.5. */
  width?: number;
  /** sweep: down a deep river. After the first blow he comes up, with his arms over a beam, instead of going head over heels all the way. */
  afloat?: true;
  /** sweep: how he goes. rungs: hand over hand up a ladder, pulled from above. aloft: on his back on the hands of a crowd, one arm up. Default head over heels. */
  as?: 'rungs' | 'aloft';
  /** Not usable until { course: id, open: true }. */
  shut?: true;
}
export interface CourseDef {
  /** Whoever falls below this height is dead. */
  pit?: number;
  /** Drops over which no grenade, no car and no horse throws anybody: he would land where he cannot come back from. Everywhere else they do, down to six metres. */
  closed?: { at: Vec3; radius: number }[];
  pieces?: Piece[];
  edges?: Edge[];
  lines?: Line[];
  /** What flows, see stream.ts. { stream: id, do: 'start' } sets it going. */
  streams?: Stream[];
}
/** A gentle pull of the view while somebody neither aims nor moves the mouse. */
export interface Gaze {
  /** In the world, or in the metres of the piece `on`. */
  at: Vec3;
  on?: string;
  /** The step of a big moment this belongs to, and half the size of what matters. For the test lab. */
  step?: string;
  half?: Vec3;
  /** 0 to 1. Default 0.5. */
  pull?: number;
  /** Degrees the lens is wider, and metres the camera is further back. */
  wider?: number;
  back?: number;
  /** Metres it stands lower. */
  low?: number;
  /** The lens leaves his shoulder and stands at this place in the world, for something behind him while he has only one way to run. The keys keep the meaning they had. */
  stands?: Vec3;
}
/** Something that comes down and is no piece: water, a stone, a wall of the town. A mission says it with { blow: ... }, see blow.ts. */
export interface Call {
  id: number;
  /** Ticks: told, strikes. */
  from: number;
  at: Vec3;
  hit: number;
  /** Where it comes from. Without it, from straight above. */
  out: Vec3;
  radius: number;
  force: number;
  kind: 'above' | 'floor' | 'wave';
  /** wave: how far it runs from `at`, and metres per second. */
  far?: number;
  speed?: number;
}
/** Something strikes whoever is near, see bodies.ts: with a push in metres per second, or by the piece that meets him. */
export interface Hurl {
  at: number;
  /** piece: the last tick in which it still throws whoever it meets. */
  until?: number;
  near?: Vec3;
  radius: number;
  push?: Vec3;
  /** push: less of it further out, nothing at the radius. */
  fades?: true;
  /** push: he keeps his feet and reels. */
  stands?: true;
  /** Ticks of lost footing on a shaking floor, if longer than a normal shove. */
  reelTicks?: number;
  /** So many ticks longer he stays down. */
  still?: number;
  piece?: number;
  /** Only this player. */
  player?: number;
}
/** All that is ever sent. Indices are positions in the definition. */
export interface CourseState {
  /** Tick each piece starts, 0 while it rests. May lie ahead, so that every machine knows in time. */
  starts: number[];
  /** Tick at which each piece goes over to its `then`, 0 before. */
  thens: number[];
  /** Where the vehicle of a piece stood when it was taken: piece, x, y, z, yaw. */
  held: [piece: number, x: number, y: number, z: number, yaw: number][];
  /** Pieces that are not there. */
  gone: number[];
  /** Pieces that go, and the tick from which they are gone. Told ahead like a start, so that everybody falls in the same tick. */
  ends?: [piece: number, at: number][];
  /** Edges and lines that cannot be used, by id. */
  shut: string[];
  /** What carries people off along which line, at which tick, and whom. Without `near` everybody. */
  /** How far doors are open: piece, 0 to 1. */
  opens?: [piece: number, share: number][];
  /** How often somebody has just failed at this step. Every time the lips catch him from further away. */
  mercy?: number;
  /** Where the big moment is, for the camera. */
  gaze?: Gaze;
  /** What a mission has said that comes down. */
  calls?: Call[];
  sweeps: { on: number; at: number; near?: Vec3; radius: number }[];
  throws?: Hurl[];
  streams?: Running[];
}
/** Column-major rotation and place. */
export interface Pose {
  r: number[];
  p: Vec3;
}
interface Solid {
  /** Horizontal half extents, as used by the downward rays of loose rubble. */
  rx: number;
  rz: number;
  /** Rotation of the block and its middle, in the world. */
  r: number[];
  c: Vec3;
  h: Vec3;
  surface: SurfaceId;
  holds: boolean;
}
interface Placed {
  /** Ticks into its keys and into its `then`, where its vehicle was taken, and the piece it rides on. The same four, the same place. */
  one: number;
  two: number;
  held: CourseState['held'][number] | undefined;
  on: Placed | null;
  open: number;
  pose: Pose;
  solids: Solid[];
  min: Vec3;
  max: Vec3;
}
/** One box around everything that is there at a tick. */
interface Whole {
  tick: number;
  now: number;
  state: CourseState | null;
  held: CourseState['held'] | null;
  opens: CourseState['opens'];
  ends: CourseState['ends'];
  gone: number;
  min: Vec3;
  max: Vec3;
}

/** Ry(yaw) * Rx(pitch) * Rz(roll), like panels. */
export function rotation(yaw: number, pitch: number, roll: number) {
  const a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pitch), d = Math.sin(pitch), e = Math.cos(roll), f = Math.sin(roll);
  return [a * e + b * d * f, c * f, a * d * f - b * e, b * d * e - a * f, c * e, b * f + a * d * e, b * c, -d, a * c];
}
export function multiply(a: number[], b: number[]) {
  const o: number[] = [];
  for (let j = 0; j < 9; j += 3) for (let i = 0; i < 3; i++) o.push(a[i] * b[j] + a[i + 3] * b[j + 1] + a[i + 6] * b[j + 2]);
  return o;
}
export const toWorld = ({ r, p }: Pose, [x, y, z]: Vec3): Vec3 => [
  r[0] * x + r[3] * y + r[6] * z + p[0],
  r[1] * x + r[4] * y + r[7] * z + p[1],
  r[2] * x + r[5] * y + r[8] * z + p[2],
];
export const toLocal = ({ r, p }: Pose, [X, Y, Z]: Vec3): Vec3 => {
  const x = X - p[0], y = Y - p[1], z = Z - p[2];
  return [r[0] * x + r[1] * y + r[2] * z, r[3] * x + r[4] * y + r[5] * z, r[6] * x + r[7] * y + r[8] * z];
};
const EASE = {
  smooth: (k: number) => k * k * (3 - 2 * k),
  linear: (k: number) => k,
  fall: (k: number) => k * k,
  stop: (k: number) => k * (2 - k),
  slam: (k: number) => (k < 0.7 ? (k / 0.7) ** 2 : 1 - 0.09 * Math.sin(((k - 0.7) / 0.3) * Math.PI)),
};
/** A track of keys at second t, beginning at `first`. */
function track(keys: Key[], t: number, first: Key): Key {
  let from = first, to = first;
  for (const key of keys) {
    from = to;
    to = key;
    if (key.t >= t) break;
  }
  const k = to.t > from.t ? EASE[to.ease ?? 'smooth'](Math.max(0, Math.min(1, (t - from.t) / (to.t - from.t)))) : 1;
  const mix = (a?: Vec3, b?: Vec3) => [0, 1, 2].map((n) => (a?.[n] ?? 0) + ((b?.[n] ?? 0) - (a?.[n] ?? 0)) * k) as Vec3;
  return { t: 0, move: mix(from.move, to.move), turn: mix(from.turn, to.turn) };
}
/** Makes three axes out of numbers that are nearly that. */
function upright([a, b, c, d, e, f]: number[]) {
  const l = Math.hypot(a, b, c) || 1, x = [a / l, b / l, c / l], along = d * x[0] + e * x[1] + f * x[2];
  const y = [d - along * x[0], e - along * x[1], f - along * x[2]], m = Math.hypot(...y) || 1, [u, v, w] = y.map((n) => n / m);
  return [...x, u, v, w, x[1] * w - x[2] * v, x[2] * u - x[0] * w, x[0] * v - x[1] * u];
}
const length = (keys?: Key[]) => (keys?.length ? keys[keys.length - 1].t : 0);
const REST: Key = { t: 0 };
/** Steepest surface anybody can have under his feet: 60 degrees. */
const STEEP = 0.5;

const real = (...all: (number | undefined)[]) => all.every((n) => n === undefined || Number.isFinite(n));
/** The keys before the first one that has no place, so that the piece stays where it was in the tick before. */
const until = (keys: Key[]) => { const i = keys.findIndex((k) => !real(k.t, ...(k.move ?? []), ...(k.turn ?? []))); return i < 0 ? keys : keys.slice(0, i); };
/** Not there for anybody, but still in its place in the list. */
const AWAY = { at: [0, -900, 0] as Vec3, half: [0, 0, 0] as Vec3, yaw: 0, pitch: 0, look: 'none' as const };
/**
 * One angle that does not exist has cost a whole crew their mission: whoever asked where the ground was got no answer. So every machine puts
 * right the same way what the definition got wrong, once, before anybody asks. A sound piece comes back as it is.
 */
function mended(p: Piece): Piece {
  const keys = until(p.keys), then = p.then && until(p.then.keys), placed = real(...p.at, p.yaw, p.hinge);
  const blocks = p.blocks.map((b) => (placed && real(...b.at, ...b.half, b.yaw, b.pitch) ? b : { ...b, ...AWAY })), put = (c: Cue) => (real(...(c.at ?? []), c.energy, c.dust) ? c : { t: c.t, what: c.what });
  const cues = p.cues?.map(put), later = p.then?.cues?.map(put), same = <T>(a?: T[], b?: T[]) => !a || a.every((v, i) => v === b![i]) && a.length === b!.length;
  if (placed && keys === p.keys && then === p.then?.keys && same(p.blocks, blocks) && same(p.cues, cues) && same(p.then?.cues, later)) return p;
  return { ...p, ...(!placed && { at: p.at.map((n) => (Number.isFinite(n) ? n : 0)) as Vec3, yaw: 0, hinge: 0 }), blocks, keys: placed ? keys : [], cues, then: p.then && { keys: placed ? then! : [], cues: later } };
}

/** A bar or a post, no thicker than a leg. */
const thin = (h: Vec3) => +(h[0] <= 0.07) + +(h[1] <= 0.07) + +(h[2] <= 0.07) > 1;
/** Ticks ahead at which a part of an edge has to be free as well: what is on its way there counts as there. */
const AHEAD = [0, 45, 90];
/** Whom it has to be free for: [metres out from the lip, metres up]. He who hangs, both on the lip, and the one who kneels and steps back. */
const COLUMN = [[0.4, -1.5], [0.4, -0.6], [0, 0.2], [-0.5, 0.9], [-1.2, 0.9]] as const;
export class Course {
  readonly def: CourseDef;
  /** Pieces with a number in them that is none. They stay where they last had a place, or away if they never had one. */
  readonly broken: string[] = [];
  state: CourseState;
  /** The tick all questions are about. */
  now = 0;
  private index = new Map<string, number>();
  private memo: Placed[][];
  private latest: (Placed | undefined)[] = [];
  /** The last moment between two ticks that somebody drew, by piece. */
  private between: ({ tick: number; start: number; then: number; under: Pose | null; held: number; opens: CourseState['opens']; pose: Pose } | undefined)[] = [];
  /** By piece, how many ticks its keys and its `then` take. */
  private lasts: [number, number][];
  private wholes: Whole[] = [0, 1].map(() => ({ tick: -1, now: -1, state: null, held: null, opens: undefined, ends: undefined, gone: 0, min: [0, 0, 0], max: [0, 0, 0] }));
  private slides = new Map<number, Run>();
  /** Of the last hit. */
  distance = 0;
  normal: Vec3 = [0, 1, 0];
  surface: SurfaceId = 'concrete';

  constructor(def: CourseDef) {
    const pieces = def.pieces?.map(mended);
    pieces?.forEach((p, i) => { if (p !== def.pieces![i]) this.broken.push(p.id); });
    if (this.broken.length) def = { ...def, pieces };
    this.def = def;
    this.state = { starts: (def.pieces ?? []).map(() => 0), thens: (def.pieces ?? []).map(() => 0), held: [], gone: [], shut: [...(def.edges ?? []), ...(def.lines ?? [])].filter((e) => e.shut).map((e) => e.id), sweeps: [] };
    this.memo = (def.pieces ?? []).map(() => []);
    this.lasts = (def.pieces ?? []).map((p) => [Math.max(Math.ceil(length(p.keys) / dt), p.vehicle ? 21 : 0), Math.ceil(length(p.then?.keys) / dt)]);
    def.pieces?.forEach((p, i) => this.index.set(p.id, i));
    for (const e of [...(def.edges ?? []), ...(def.lines ?? [])])
      if (e.on !== undefined && !this.index.has(e.on)) throw new Error(`${e.id} is on no such piece: ${e.on}`);
    for (const e of def.streams ?? []) if (e.on !== undefined && !this.index.has(e.on)) throw new Error(`${e.id} is on no such piece: ${e.on}`);
    def.pieces?.forEach((p, i) => { if (p.on !== undefined && !(this.index.get(p.on)! < i)) throw new Error(`${p.id} rides on ${p.on}, which must be listed before it`); });
    for (const l of def.lines ?? []) if (l.next && ![...(def.edges ?? []), ...def.lines!].some((e) => e.id === l.next)) throw new Error(`${l.id} leads to nothing called ${l.next}`);
  }
  piece(id: string) {
    const i = this.index.get(id);
    if (i === undefined) throw new Error('No such piece: ' + id);
    return i;
  }
  /** Seconds since piece i began to move, never negative. */
  age(i: number, tick = this.now) {
    const start = this.state.starts[i];
    return start && tick > start ? (tick - start) * dt : 0;
  }
  /** The ground it covers at this tick: least x and z, greatest x and z. */
  bounds(i: number, tick = this.now): [number, number, number, number] {
    const { min, max } = this.placed(i, tick);
    return [min[0], min[2], max[0], max[2]];
  }
  /** Metres per second of a point of piece i in the step that leads to this tick. */
  speedAt(i: number, at: Readonly<Vec3>, tick = this.now): Vec3 {
    const from = this.placed(i, tick - 1), to = this.placed(i, tick);
    if (from === to) return [0, 0, 0];
    const was = toWorld(from.pose, toLocal(to.pose, [at[0], at[1], at[2]]));
    return [(at[0] - was[0]) / dt, (at[1] - was[1]) / dt, (at[2] - was[2]) / dt];
  }
  private weights: number[] = [];
  /** Kilograms, from the size of its blocks: 500 for a cubic metre, for nothing here is massive. */
  mass(i: number) {
    return (this.weights[i] ??= this.def.pieces![i].blocks.reduce((n, b) => n + 8 * b.half[0] * b.half[1] * b.half[2] * 500, 20));
  }
  private readonly run_ = { v: [0, 0, 0] as Vec3, level: 0 };
  private lengths: (number[] | null)[] = [];
  /** The strongest stream at a place at this tick, or null. Speeds in the world, with those of the piece it is on. */
  flow(at: Readonly<Vec3>, tick = this.now): Flow | null {
    const all = this.state.streams;
    if (!all?.length) return null;
    let best: Flow | null = null, most = 0;
    for (const [on, from, until, share] of all) {
      const def = this.def.streams?.[on];
      if (!def || tick < from || (until && tick >= until)) continue;
      const i = def.on === undefined ? -1 : this.index.get(def.on)!, out = this.run_, pts = def.points;
      if (i >= 0 && !this.here(i)) continue;
      const pose = i >= 0 ? this.pose(i, tick) : null, [x, y, z] = pose ? toLocal(pose, [at[0], at[1], at[2]]) : at;
      if (pts && !this.lengths[on]) this.lengths[on] = pts.reduce<number[]>((n, p, k) => (n.push(k ? n[k - 1] + Math.hypot(p[0] - pts[k - 1][0], p[1] - pts[k - 1][1], p[2] - pts[k - 1][2]) : 0), n), []);
      if (!flows(def, this.lengths[on] ?? null, x, y, z, (tick - from) * dt, out)) continue;
      let [a, b, c] = out.v, { level } = out;
      // In its last half second it runs out.
      const k = (share / 100) * (until ? Math.min(1, (until - tick) / 15) : 1);
      a *= k; b *= k; c *= k;
      if (pose) {
        const { r } = pose, own = this.speedAt(i, at as Vec3, tick);
        [a, b, c] = [r[0] * a + r[3] * b + r[6] * c + own[0], r[1] * a + r[4] * b + r[7] * c + own[1], r[2] * a + r[5] * b + r[8] * c + own[2]];
        if (level > -Infinity) level = toWorld(pose, [x, level, z])[1];
      }
      const speed = a * a + b * b + c * c;
      if (best && speed <= most) continue;
      most = speed;
      best = { on, kind: def.kind, v: [a, b, c], level, force: def.force ?? 1 };
    }
    return best;
  }
  moving(i: number, tick = this.now) {
    const { keys, then } = this.def.pieces![i], t = this.age(i, tick), second = this.state.thens[i];
    const { on } = this.def.pieces![i];
    if (on !== undefined && this.moving(this.piece(on), tick)) return true;
    if (second && tick > second) return (tick - second) * dt <= length(then?.keys);
    return t > 0 && keys.length > 0 && t <= length(keys);
  }
  pose(i: number, tick = this.now): Pose {
    return this.placed(i, tick).pose;
  }
  /** For drawing between two ticks. */
  poseAt(i: number, tick: number): Pose {
    if (Number.isInteger(tick)) return this.pose(i, tick);
    // Everybody who is drawn on it in this picture asks for the same moment.
    const { between, state } = this, last = between[i], on = this.def.pieces![i].on, under = on === undefined ? null : this.poseAt(this.piece(on), tick), held = state.held.length;
    if (last && last.tick === tick && last.start === state.starts[i] && last.then === state.thens[i] && last.under === under && last.held === held && last.opens === state.opens) return last.pose;
    const pose = this.work(i, tick);
    between[i] = { tick, start: state.starts[i], then: state.thens[i], under, held, opens: state.opens, pose };
    return pose;
  }
  private opened(i: number) {
    return this.state.opens?.find((o) => o[0] === i)?.[1] ?? 0;
  }
  /** Where a piece is at a tick, worked out anew and kept nowhere: for whoever looks through its whole way once. See blow.ts. */
  path(i: number, tick: number): Pose {
    return this.work(i, tick, (k) => this.path(k, tick));
  }
  private work(i: number, tick: number, below = (k: number) => this.poseAt(k, tick)): Pose {
    const { keys, then, at, yaw = 0 } = this.def.pieces![i], second = this.state.thens[i];
    let key = track(keys, this.age(i, second ? Math.min(tick, second) : tick), REST);
    if (second && tick > second && then) key = track(then.keys, (tick - second) * dt, key);
    const door = this.def.pieces![i].hinge;
    if (door) key.turn![0] += door * this.opened(i);
    const [mx, my, mz] = key.move!, turn = rotation(...key.turn!);
    let pose: Pose = { r: yaw ? multiply(rotation(yaw, 0, 0), turn) : turn, p: [at[0] + mx, at[1] + my, at[2] + mz] };
    const { on, vehicle } = this.def.pieces![i];
    if (on !== undefined) {
      const under = below(this.piece(on));
      pose = { r: multiply(under.r, pose.r), p: toWorld(under, pose.p) };
    }
    const held = vehicle === undefined ? undefined : this.state.held.find((h) => h[0] === i), k = held ? Math.min(1, this.age(i, tick) / 0.7) : 1;
    if (held && k < 1) {
      // From where it was driving into where the story wants it.
      const s = k * k * (3 - 2 * k), from = rotation(held[4], 0, 0), r = pose.r.map((v, n) => from[n] + (v - from[n]) * s);
      pose = { r: upright(r), p: [0, 1, 2].map((n) => held[n + 1] + (pose.p[n] - held[n + 1]) * s) as Vec3 };
    }
    return pose;
  }
  /**
   * Where a piece is at a tick. Everybody who walks, looks or shoots asks this, every tick, for ever. So the last answer
   * comes first: a piece at rest gives the same one until the end of the mission. Then the last few ticks, for replays.
   */
  private placed(i: number, tick: number): Placed {
    const def = this.def.pieces![i], { state } = this, start = state.starts[i], second = state.thens[i], [first, then] = this.lasts[i];
    let one = start ? (second && second < tick ? second : tick) - start : 0, two = second ? tick - second : 0;
    one = one < 0 ? 0 : one > first ? first : one;
    two = two < 0 ? 0 : two > then ? then : two;
    const held = def.vehicle === undefined ? undefined : state.held.find((h) => h[0] === i), on = def.on === undefined ? null : this.placed(this.index.get(def.on)!, tick), open = def.hinge ? this.opened(i) : 0;
    const last = this.latest[i];
    if (last && last.one === one && last.two === two && last.held === held && last.on === on && last.open === open) return last;
    const memo = this.memo[i];
    for (let k = memo.length - 1; k >= 0; k--) {
      const m = memo[k];
      if (m.one === one && m.two === two && m.held === held && m.on === on && m.open === open) return (this.latest[i] = m);
    }
    const pose = this.work(i, tick), min: Vec3 = [Infinity, Infinity, Infinity], max: Vec3 = [-Infinity, -Infinity, -Infinity];
    const solids = def.blocks.map((b): Solid => {
      const r = b.yaw || b.pitch ? multiply(pose.r, rotation(b.yaw ?? 0, b.pitch ?? 0, 0)) : pose.r, c = toWorld(pose, b.at), h = b.half;
      let rx = 0, rz = 0;
      for (let n = 0; n < 3; n++) {
        const reach = Math.abs(r[n]) * h[0] + Math.abs(r[n + 3]) * h[1] + Math.abs(r[n + 6]) * h[2];
        if (n === 0) rx = reach;
        if (n === 2) rz = reach;
        min[n] = Math.min(min[n], c[n] - reach);
        max[n] = Math.max(max[n], c[n] + reach);
      }
      return { r, c, h, rx, rz, surface: b.surface ?? 'concrete', holds: !!b.holds };
    });
    if (memo.length > 40) memo.splice(0, 20);
    const slot: Placed = { one, two, held, on, open, pose, solids, min, max };
    memo.push(slot);
    return (this.latest[i] = slot);
  }
  /** Nearly every question in a mission is far away from all of it. This says so at once. Two are kept: this tick and the one before. */
  private whole(tick: number): Whole {
    const { state, now, wholes } = this;
    for (const w of wholes) if (w.tick === tick && w.now === now && w.state === state && w.held === state.held && w.opens === state.opens && w.ends === state.ends && w.gone === state.gone.length) return w;
    const w = wholes[0].tick === now && wholes[0].now === now ? wholes[1] : wholes[0];
    w.tick = tick;
    w.now = now;
    w.state = state;
    w.held = state.held;
    w.opens = state.opens;
    w.ends = state.ends;
    w.gone = state.gone.length;
    w.min[0] = w.min[1] = w.min[2] = Infinity;
    w.max[0] = w.max[1] = w.max[2] = -Infinity;
    for (let i = 0; i < this.count; i++) {
      if (!this.here(i)) continue;
      const { min, max } = this.placed(i, tick);
      for (let n = 0; n < 3; n++) {
        if (min[n] < w.min[n]) w.min[n] = min[n];
        if (max[n] > w.max[n]) w.max[n] = max[n];
      }
    }
    return w;
  }
  private get count() {
    return this.def.pieces?.length ?? 0;
  }
  /** It has started, or starts at this very tick. */
  begun(i: number, tick = this.now) {
    const start = this.state.starts[i];
    // Before the first tick of the game as well, see pieceDone in sim/heave.ts.
    return start !== 0 && tick >= start;
  }
  /** Is it in the world at this tick? */
  here(i: number) {
    // A step that comes late over a bad line belongs to a tick in which the piece was still there.
    const end = this.state.ends?.find((e) => e[0] === i)?.[1];
    return (end === undefined ? !this.state.gone.includes(i) : this.now < end) && ((!this.def.pieces![i].from && !this.def.pieces![i].late) || this.begun(i));
  }
  /** Does it look like a door, and stand shut at this tick? */
  shuts(i: number) {
    const p = this.def.pieces?.[i];
    return !!p && (!!p.shut || (!!p.hinge && !this.begun(i) && this.opened(i) < 0.1));
  }
  /** Metres from its pivot within which all of it is, however far it stands open. */
  span(i: number) {
    return Math.max(0, ...this.def.pieces![i].blocks.map(({ at, half }) => Math.hypot(...at) + Math.hypot(...half)));
  }
  /** Is a piece of it so near, wherever its blocks are exactly? */
  beside(x: number, y: number, z: number, r: number, tick = this.now) {
    const all = this.whole(tick);
    if (x + r < all.min[0] || x - r > all.max[0] || z + r < all.min[2] || z - r > all.max[2]) return false;
    for (let i = 0; i < this.count; i++) {
      if (!this.here(i)) continue;
      const { min, max, solids } = this.placed(i, tick);
      if (x + r < min[0] || x - r > max[0] || z + r < min[2] || z - r > max[2] || y + 2 < min[1] || y - 1 > max[1]) continue;
      // A scoreboard with its cables is as large as its hall.
      for (const s of solids) if (Math.abs(x - s.c[0]) <= s.rx + r && Math.abs(z - s.c[2]) <= s.rz + r) return true;
    }
    return false;
  }
  /** Is this a board or a stair somebody laid there to be walked on? It never moves, so its slope is no floor that tips over. */
  laid(i: number) {
    const p = this.def.pieces?.[i];
    return !!p && !p.keys.length && !p.then && p.on === undefined && p.vehicle === undefined && !p.hinge;
  }
  /** By piece, the panels of its building that it takes along. Filled in by World.install. */
  taken: number[][] = [];

  private sampleTick: number | null = null;
  private readonly sampled: Placed[] = [];
  private readonly sampleIds: number[] = [];
  /** A synchronous batch of queries while the course is read-only at the current tick.
   * Physics may ask about hundreds of points under each body. Share the
   * placed blocks, never a point's answer or a later tick's pose. */
  sampleTops(read: () => void): void {
    if (this.sampleTick !== null) { read(); return; }
    // Keep the original order for ties, even when some pieces have not appeared yet.
    try {
      for (let i = 0; i < this.count; i++) if (this.here(i)) {
        this.sampleIds.push(i);
        this.sampled.push(this.placed(i, this.now));
      }
      this.sampleTick = this.now;
      read();
    } finally {
      this.sampleTick = null;
      this.sampled.length = this.sampleIds.length = 0;
    }
  }

  /** Top of the pieces under a point, below `limit`. Sets `normal` and returns the piece in `found`. */
  found = -1;
  top(x: number, z: number, limit: number, tick = this.now) {
    let best = -Infinity;
    this.found = -1;
    const all = this.whole(tick);
    if (x < all.min[0] || x > all.max[0] || z < all.min[2] || z > all.max[2] || all.min[1] > limit) return best;
    const batch = tick === this.sampleTick ? this.sampled : null;
    for (let k = 0, n = batch ? batch.length : this.count; k < n; k++) {
      const i = batch ? this.sampleIds[k] : k;
      const piece = batch ? batch[k] : this.here(i) ? this.placed(i, tick) : null;
      if (!piece) continue;
      const { min, max, solids } = piece;
      if (x < min[0] || x > max[0] || z < min[2] || z > max[2] || min[1] > limit || max[1] <= best) continue;
      for (const s of solids) {
        if (s.holds) continue;
        // A falling wing has many small blocks. Reject those whose projections
        // miss this point, allowing for the nearly parallel axes below.
        const X = x - s.c[0], Z = z - s.c[2];
        if (Math.abs(X) > s.rx + 0.01 || Math.abs(Z) > s.rz + 0.01) continue;
        let near = -Infinity, far = Infinity, axis = 0, sign = 1;
        for (let k = 0; k < 3; k++) {
          const o = s.r[k * 3] * X + s.r[k * 3 + 2] * Z, d = -s.r[k * 3 + 1];
          if (Math.abs(d) < 1e-6) {
            if (Math.abs(o) > s.h[k]) far = -Infinity;
            continue;
          }
          const q = -o / d, e = s.h[k] / Math.abs(d);
          if (q - e > near) {
            near = q - e;
            axis = k;
            sign = d < 0 ? 1 : -1;
          }
          far = Math.min(far, q + e);
        }
        if (far < near) continue;
        const y = s.c[1] - near, ny = sign * s.r[axis * 3 + 1];
        if (ny < STEEP || y > limit || y <= best) continue;
        best = y;
        this.found = i;
        this.surface = s.surface;
        this.normal[0] = sign * s.r[axis * 3];
        this.normal[1] = ny;
        this.normal[2] = sign * s.r[axis * 3 + 2];
      }
    }
    return best;
  }
  /** Deepest overlap of a body with any piece. `normal` then points the way out. */
  overlap(x: number, y: number, z: number, r: number, h: number, eye = false) {
    let deep = 0;
    const all = this.whole(this.now);
    if (x + r < all.min[0] || x - r > all.max[0] || z + r < all.min[2] || z - r > all.max[2] || y + h < all.min[1] || y > all.max[1]) return deep;
    // From just above a step to the crown of the head.
    const low = Math.min(y + 0.39 + r, y + h - r), high = Math.max(low, y + h - r), n = high - low > r ? 3 : 1;
    const batch = this.now === this.sampleTick ? this.sampled : null;
    for (let k = 0, count = batch ? batch.length : this.count; k < count; k++) {
      const i = batch ? this.sampleIds[k] : k;
      if (!batch && !this.here(i)) continue;
      const { min, max, solids } = batch ? batch[k] : this.placed(i, this.now);
      if (x + r < min[0] || x - r > max[0] || z + r < min[2] || z - r > max[2] || y + h < min[1] || y > max[1]) continue;
      for (const s of solids)
        for (let j = 0; j < n && !(eye && thin(s.h)) && !(s.holds && (eye || h < 0.5)); j++) {
          const Y = (n > 1 ? low + ((high - low) * j) / 2 : low) - s.c[1], X = x - s.c[0], Z = z - s.c[2];
          const o = [0, 1, 2].map((k) => s.r[k * 3] * X + s.r[k * 3 + 1] * Y + s.r[k * 3 + 2] * Z);
          const q = o.map((v, k) => Math.max(-s.h[k], Math.min(s.h[k], v)));
          let d = Math.hypot(o[0] - q[0], o[1] - q[1], o[2] - q[2]), n0: number[];
          if (d >= r) continue;
          if (d > 1e-6) n0 = o.map((v, k) => (v - q[k]) / d);
          else {
            // The middle is inside: out through the nearest side.
            let k = 0;
            for (let m = 1; m < 3; m++) if (s.h[m] - Math.abs(o[m]) < s.h[k] - Math.abs(o[k])) k = m;
            n0 = [0, 0, 0];
            n0[k] = o[k] < 0 ? -1 : 1;
            d = Math.abs(o[k]) - s.h[k];
          }
          if (r - d <= deep) continue;
          deep = r - d;
          this.found = i;
          for (let m = 0; m < 3; m++) this.normal[m] = s.r[m] * n0[0] + s.r[m + 3] * n0[1] + s.r[m + 6] * n0[2];
        }
    }
    return deep;
  }
  /**
   * Every upright block within reach, as a box with a yaw: for bodies that lean on it or run into it. Blocks that have tipped are left out. One that leans a little is the piece of it beside him, as high as it is there: a floor of
   * twenty metres, level at the height of its middle, lay across the chest of whoever stood at its end (mission 9).
   */
  around(x: number, y: number, z: number, reach: number, tick: number, give: (x: number, y: number, z: number, hx: number, hy: number, hz: number, yaw: number) => void) {
    for (let i = 0; i < this.count; i++) {
      if (!this.here(i)) continue;
      const { min, max, solids } = this.placed(i, tick);
      if (x + reach < min[0] || x - reach > max[0] || z + reach < min[2] || z - reach > max[2] || y + 2 < min[1] || y > max[1]) continue;
      for (const { r, c, h, holds } of solids) {
        if (holds || r[4] < 0.97) continue;
        const X = x - c[0], Z = z - c[2];
        if (Math.abs(r[1]) + Math.abs(r[7]) > 0.01) {
          const a = r[0] * X + r[2] * Z, b = r[6] * X + r[8] * Z; if (Math.abs(a) - h[0] >= reach || Math.abs(b) - h[2] >= reach) continue;
          const p = Math.min(0.3, h[0]), q = Math.min(0.3, h[2]), A = Math.max(p - h[0], Math.min(h[0] - p, a)), B = Math.max(q - h[2], Math.min(h[2] - q, b)), Y = c[1] + r[1] * A + r[7] * B, high = h[1] / r[4];
          if (Y + high >= y + 0.3 && Y - high <= y + 1.9) give(c[0] + r[0] * A + r[6] * B, Y, c[2] + r[2] * A + r[8] * B, p, high, q, Math.atan2(r[6], r[8]));
          continue;
        }
        if (c[1] + h[1] < y + 0.3 || c[1] - h[1] > y + 1.9) continue;
        const u = Math.abs(r[0] * X + r[2] * Z) - h[0], w = Math.abs(r[6] * X + r[8] * Z) - h[2];
        if (u < reach && w < reach) give(c[0], c[1], c[2], h[0], h[1], h[2], Math.atan2(r[6], r[8]));
      }
    }
  }
  /** Nearest piece on a line, or -1. The direction must have length 1. Sets distance, normal and surface. `eye`: for a lens, which looks past bars and posts no thicker than a leg. */
  ray(x: number, y: number, z: number, dx: number, dy: number, dz: number, limit: number, eye = false) {
    let hit = -1;
    this.distance = limit;
    const all = this.whole(this.now), endX = x + dx * limit, endY = y + dy * limit, endZ = z + dz * limit;
    if ((x < all.min[0] && endX < all.min[0]) || (x > all.max[0] && endX > all.max[0]) || (z < all.min[2] && endZ < all.min[2]) || (z > all.max[2] && endZ > all.max[2]) || (y < all.min[1] && endY < all.min[1]) || (y > all.max[1] && endY > all.max[1])) return hit;
    const batch = this.now === this.sampleTick ? this.sampled : null;
    for (let k = 0, count = batch ? batch.length : this.count; k < count; k++) {
      const i = batch ? this.sampleIds[k] : k;
      if (!batch && !this.here(i)) continue;
      const { min, max, solids } = batch ? batch[k] : this.placed(i, this.now), X = x + dx * this.distance, Y = y + dy * this.distance, Z = z + dz * this.distance;
      if (Math.max(x, X) < min[0] || Math.min(x, X) > max[0] || Math.max(y, Y) < min[1] || Math.min(y, Y) > max[1] || Math.max(z, Z) < min[2] || Math.min(z, Z) > max[2]) continue;
      for (const s of solids) {
        if (s.holds || (eye && thin(s.h))) continue;
        const a = x - s.c[0], b = y - s.c[1], c = z - s.c[2];
        let near = 0, far = this.distance, axis = -1, sign = 1;
        for (let k = 0; k < 3 && far >= near; k++) {
          const o = s.r[k * 3] * a + s.r[k * 3 + 1] * b + s.r[k * 3 + 2] * c, d = s.r[k * 3] * dx + s.r[k * 3 + 1] * dy + s.r[k * 3 + 2] * dz;
          if (Math.abs(d) < 1e-8) {
            if (Math.abs(o) > s.h[k]) far = -1;
            continue;
          }
          const q = -o / d, e = s.h[k] / Math.abs(d);
          if (q - e > near) {
            near = q - e;
            axis = k;
            sign = d < 0 ? 1 : -1;
          }
          far = Math.min(far, q + e);
        }
        if (axis < 0 || far < near || near >= this.distance) continue;
        hit = i;
        this.distance = near;
        this.surface = s.surface;
        for (let m = 0; m < 3; m++) this.normal[m] = sign * s.r[axis * 3 + m];
      }
    }
    return hit;
  }
  /** Whether a point lies in the solid part of piece i. */
  within(i: number, X: number, Y: number, Z: number) {
    return this.placed(i, this.now).solids.some(({ c, r, h, holds }) => {
      const x = X - c[0], y = Y - c[1], z = Z - c[2];
      return !holds && h.every((v, k) => Math.abs(r[k * 3] * x + r[k * 3 + 1] * y + r[k * 3 + 2] * z) <= v);
    });
  }
  /** The piece somebody stands on at a tick, or -1. */
  under(at: Vec3, tick: number) {
    const y = this.top(at[0], at[2], at[1] + 0.12, tick);
    return y > at[1] - 0.12 ? this.found : -1;
  }
  /** Moves a point with piece i from the tick before, or from `since`, to this one. */
  carry(i: number, at: Vec3, tick = this.now, since = tick - 1) {
    const from = this.placed(i, since), to = this.placed(i, tick);
    if (from === to) return false;
    const [x, y, z] = toWorld(to.pose, toLocal(from.pose, at));
    at[0] = x;
    at[1] = y;
    at[2] = z;
    return true;
  }
  /** The nearest upright side of a block at the height of a chest: something for a hand. See footing.ts. */
  handhold(at: Vec3, tick: number, reach: number): { at: Vec3; n: Vec3; d: number; piece: number } | null {
    const x = at[0], y = at[1] + 1.1, z = at[2];
    let best: ReturnType<Course['handhold']> = null;
    for (let i = 0; i < this.count; i++) {
      if (!this.here(i)) continue;
      const { min, max, solids } = this.placed(i, tick);
      if (x + reach < min[0] || x - reach > max[0] || z + reach < min[2] || z - reach > max[2] || y + 0.2 < min[1] || y - 0.4 > max[1]) continue;
      for (const { r, c, h, holds } of solids) {
        if (holds) continue;
        const dx = x - c[0], dy = y - c[1], dz = z - c[2], near = best?.d ?? reach, far = near + h[0] + h[1] + h[2];
        if (dx * dx + dy * dy + dz * dz > far * far) continue;
        // How far he is outside of it along each of its own axes.
        let u = r[0] * dx + r[1] * dy + r[2] * dz, v = r[3] * dx + r[4] * dy + r[5] * dz, w = r[6] * dx + r[7] * dy + r[8] * dz;
        u -= Math.max(-h[0], Math.min(h[0], u));
        v -= Math.max(-h[1], Math.min(h[1], v));
        w -= Math.max(-h[2], Math.min(h[2], w));
        const q = u * u + v * v + w * w;
        if (q < 1e-8 || q >= near * near) continue;
        const d = Math.sqrt(q), ny = (r[1] * u + r[4] * v + r[7] * w) / d;
        // The floor and the ceiling are no use to him.
        if (Math.abs(ny) > 0.6) continue;
        const nx = (r[0] * u + r[3] * v + r[6] * w) / d, nz = (r[2] * u + r[5] * v + r[8] * w) / d;
        best = { at: [x - nx * d, y - ny * d, z - nz * d], n: [nx, ny, nz], d, piece: i };
      }
    }
    return best;
  }
  open(e: { id: string; on?: string }) {
    return !this.state.shut.includes(e.id) && (e.on === undefined || this.here(this.piece(e.on)));
  }
  /** An edge as it is at this tick. */
  edge(i: number, tick = this.now) {
    const e = this.def.edges![i];
    let { a, b } = e, ox = e.out[0], oz = e.out[1];
    if (e.on !== undefined) {
      const pose = this.pose(this.piece(e.on), tick), r = pose.r;
      a = toWorld(pose, a);
      b = toWorld(pose, b);
      [ox, oz] = [r[0] * ox + r[6] * oz, r[2] * ox + r[8] * oz];
    }
    const l = Math.hypot(ox, oz) || 1, length = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    return { a, b, ox: ox / l, oz: oz / l, length, tx: (b[0] - a[0]) / length, ty: (b[1] - a[1]) / length, tz: (b[2] - a[2]) / length };
  }
  /** Is this part of an edge clear of every other piece (`clear`), from where he hangs to where he stands, now and for the next three seconds? */
  free(i: number, u: number) {
    const def = this.def.edges![i], own = def.on === undefined ? -1 : this.piece(def.on), now = this.now;
    if (!def.clear) return true;
    try {
      for (const ahead of AHEAD) {
        this.now = now + ahead;
        const e = this.edge(i), x = e.a[0] + e.tx * u, y = e.a[1] + e.ty * u, z = e.a[2] + e.tz * u;
        for (let k = 0; k < this.count; k++) if (k !== own && this.here(k) && COLUMN.some(([off, up]) => this.near(k, x + e.ox * off, y + up, z + e.oz * off) < def.clear!)) return false;
      }
      return true;
    } finally { this.now = now; }
  }
  /** The free part of an edge that is nearest to `u`, or null if there is none within `most` metres: further he would hang under it all the way. */
  freeNear(i: number, u: number, most = 1.6): number | null {
    if (!this.def.edges![i].clear) return u;
    const { length } = this.edge(i), rim = Math.min(0.25, length / 2);
    for (let d = 0; d <= most; d += 0.1) for (const at of d ? [u - d, u + d] : [u]) if (at >= rim && at <= length - rim && this.free(i, at)) return at;
    return null;
  }
  /** Metres from a point to the nearest block of a piece, 9 for anything further off. */
  near(i: number, x: number, y: number, z: number) {
    const { min, max, solids } = this.placed(i, this.now);
    let best = 9;
    if (Math.hypot(Math.max(min[0] - x, 0, x - max[0]), Math.max(min[1] - y, 0, y - max[1]), Math.max(min[2] - z, 0, z - max[2])) >= best) return best;
    for (const s of solids) {
      const X = x - s.c[0], Y = y - s.c[1], Z = z - s.c[2];
      best = Math.min(best, Math.hypot(...[0, 1, 2].map((k) => Math.max(0, Math.abs(s.r[k * 3] * X + s.r[k * 3 + 1] * Y + s.r[k * 3 + 2] * Z) - s.h[k]))));
    }
    return best;
  }
  /** Does this line begin in the air: in a vehicle, or at the end of another one? */
  hangs(id: string) {
    return !!this.def.pieces?.some((p) => p.aboard === id) || !!this.def.lines?.some((l) => l.next === id);
  }
  /** Points of a line at this tick, with the distance along it at each. */
  line(i: number, tick = this.now) {
    const l = this.def.lines![i], pose = l.on === undefined ? null : this.pose(this.piece(l.on), tick);
    const points = pose ? l.points.map((p) => toWorld(pose, p)) : l.points, along = [0];
    for (let k = 1; k < points.length; k++) along.push(along[k - 1] + Math.hypot(...points[k].map((v, n) => v - points[k - 1][n])));
    let out = l.out ?? [0, 0];
    if (pose && l.out) {
      const x = pose.r[0] * out[0] + pose.r[6] * out[1], z = pose.r[2] * out[0] + pose.r[8] * out[1], d = Math.hypot(x, z) || 1;
      out = [x / d, z / d];
    }
    return { points, along, length: along[along.length - 1], out };
  }

  /** Where the loose things of a piece are at this tick, in its own metres. Null once one is over the edge. */
  loose(i: number, tick = this.now): Slide[] {
    const start = this.state.starts[i], n = Math.min(1800, start ? Math.max(0, tick - start) : 0), run = this.run(i, start);
    while (run.steps.length <= n) this.slide(i, run);
    return run.steps[n];
  }
  /** What has been worked out so far, as far as it still holds. A checkpoint that starts a piece at another tick changes nothing about how its things slide. */
  private run(i: number, start: number): Run {
    const { on, vehicle, loose = [], blocks } = this.def.pieces![i], second = this.state.thens[i], turn = second ? second - start : Infinity;
    // How the ground under it moves, for a piece that rides on others.
    const under: number[] = [];
    for (let k = on; k !== undefined; k = this.def.pieces![this.piece(k)].on) under.push(this.state.starts[this.piece(k)], this.state.thens[this.piece(k)]);
    let run = this.slides.get(i);
    if (run && run.start === start && run.turn === turn && under.every((v, k) => v === run!.under[k])) return run;
    if (!run || on !== undefined || vehicle !== undefined) {
      const solids = blocks.filter((b) => !b.pitch).map((b) => ({ x: b.at[0], z: b.at[2], c: Math.cos(b.yaw ?? 0), q: Math.sin(b.yaw ?? 0), w: b.half[0], d: b.half[2], top: b.at[1] + b.half[1], foot: b.at[1] - b.half[1] }));
      run = { start, turn, under, solids, by: [], gx: NaN, gz: NaN, steps: [loose.map((l) => ({ at: [...l.at], vx: 0, vz: 0, off: 0 }))] };
      this.slides.set(i, run);
      return run;
    }
    // Up to where it goes over to something else it is the same slide.
    if (run.turn !== turn) run.steps.length = Math.min(run.steps.length, Math.max(1, Math.min(run.turn, turn) + 1));
    if (run.start !== start) {
      const later = start - run.start, moved = new Map<Slide, Slide>();
      const shift = (s: Slide) => { if (!s.off) return s; let t = moved.get(s); if (!t) moved.set(s, (t = { ...s, off: s.off + later })); return t; };
      run.steps = run.steps.map((step) => (step.some((s) => s.off) ? step.map(shift) : step));
    }
    run.start = start;
    run.turn = turn;
    run.gx = run.gz = NaN;
    return run;
  }
  /** One tick more. */
  private slide(i: number, run: Run) {
    const { loose = [] } = this.def.pieces![i], { steps, solids, by } = run, tick = run.start + steps.length, last = steps[steps.length - 1], before = steps[steps.length - 2];
    // Gravity in the piece's own directions. Once it has stopped that is what it was, and 0.7 s is how long a truck takes to glide into its place.
    const stopped = run.gx === run.gx && steps.length > 23 && !this.moving(i, tick) && !this.moving(i, tick - 1), r = stopped ? null : this.work(i, tick).r;
    const gx = r ? -r[1] : run.gx, gz = r ? -r[7] : run.gz, tilt = Math.hypot(gx, gz), same = gx === run.gx && gz === run.gz;
    run.gx = gx;
    run.gz = gz;
    let still = true;
    const next = last.map((s, k): Slide => {
      // Gone, or it lay still a tick ago on the same slope: then it does so again. Once the floor tips on, it is asked anew.
      if (s.off || (same && before && s === before[k])) return s;
      const { half } = loose[k], grip = Math.sin(loose[k].grip ?? 0.3), speed = Math.hypot(s.vx, s.vz), rest = (): Slide => (s.vx || s.vz ? { ...s, vx: 0, vz: 0 } : s);
      if (speed < 0.05 && tilt < grip) return rest();
      const rub = speed > 0.05 ? (9.8 * grip * 0.7 * dt) / speed : 0, keep = Math.max(0, 1 - rub);
      let vx = s.vx * keep + gx * 9.8 * dt, vz = s.vz * keep + gz * 9.8 * dt;
      // Two things do not slide into each other. What it still has of its way goes past the other one.
      for (let j = 0; j < last.length; j++) {
        const o = last[j];
        if (j === k || o.off || Math.abs(o.at[1] - s.at[1]) > half[1] + loose[j].half[1]) continue;
        const X = o.at[0] - s.at[0], Z = o.at[2] - s.at[2], d = Math.hypot(X, Z), room = apart(loose[k], loose[j]);
        if (d < 1e-6 || d > room + 0.2) continue;
        // As fast as it goes away from him he may follow.
        const to = (vx * X + vz * Z) / d, may = Math.max(0, (o.vx * X + o.vz * Z) / d, (d - room) / dt);
        if (to > may) { vx -= ((to - may) * X) / d; vz -= ((to - may) * Z) / d; }
      }
      const x = s.at[0] + vx * dt, z = s.at[2] + vz * dt, y = s.at[1], wide = Math.min(half[0], half[2]);
      const over = (b: Flat, grow: number) => { const u = x - b.x, w = z - b.z; return Math.abs(u * b.c - w * b.q) < b.w + grow && Math.abs(u * b.q + w * b.c) < b.d + grow; };
      const stops = (b: Flat) => b.top > y + 0.15 && b.foot < y + half[1] && over(b, wide);
      // It stops at a block that stands in its way, most likely the one it already leans on, and leaves where no block is under it.
      if (by[k] && stops(by[k]!)) return rest();
      by[k] = solids.find(stops);
      if (by[k]) return rest();
      still = false;
      return { at: [x, y, z], vx, vz, off: solids.some((b) => Math.abs(b.top - y) < 0.1 && over(b, 0)) ? 0 : run.start + steps.length };
    });
    steps.push(still && next.every((s, k) => s === last[k]) ? last : next);
  }
}
/** Metres between the middles of two loose things: about where their sides touch, or as near as they were put, like a chair under its desk. */
const apart = (a: Loose, b: Loose) => Math.min(0.9 * ((a.half[0] + a.half[2] + b.half[0] + b.half[2]) / 2), Math.hypot(a.at[0] - b.at[0], a.at[2] - b.at[2]));
/** A block, seen from above. */
interface Flat { x: number; z: number; c: number; q: number; w: number; d: number; top: number; foot: number }
/** The loose things of a piece, tick by tick. `turn`: ticks after the start at which it went over to `then`. `by`: what each one leans on. */
interface Run { start: number; turn: number; under: number[]; solids: Flat[]; by: (Flat | undefined)[]; gx: number; gz: number; steps: Slide[][] }
export interface Slide {
  at: Vec3;
  vx: number;
  vz: number;
  /** Tick at which it went over the edge, 0 while it has not. */
  off: number;
}
/** The point `u` metres along a line. */
export function along(points: Vec3[], marks: number[], u: number) {
  let k = 1;
  while (k < points.length - 1 && marks[k] < u) k++;
  const a = points[k - 1], b = points[k], l = Math.max(1e-6, marks[k] - marks[k - 1]), t = Math.max(0, Math.min(1, (u - marks[k - 1]) / l));
  return { at: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t] as Vec3, dir: [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l] as Vec3 };
}
