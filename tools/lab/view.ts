import { ANIMS } from '../../src/shared/constants.ts';
import type { PlayerState, SimEvent, Snapshot, Vec3 } from '../../src/shared/types.ts';
import type { World } from '../../src/sim/world.ts';
import { direction, solidRay } from '../../src/client/core/aim.ts';
import { ChaseCamera } from '../../src/client/core/camera.ts';
import type { Matter } from '../../src/lab/adapter.ts';
import type { Frame } from '../../src/client/stage/score.ts';
import { toLocal } from '../../src/shared/course.ts';
import { inOtherHands } from '../../src/shared/movement.ts';
import { bodies, met, type Body } from './blocked.ts';

const DEATH = ANIMS.indexOf('death');
/** Width of the picture for a height of one. */
export const WIDE = 16 / 9;

export interface Eye { at: Vec3; yaw: number; pitch: number; /** Height of the picture in radians. */ fov: number }

/** One player's camera, moved by the game's own code, in places without a screen. */
export class Lens {
  readonly camera = new ChaseCamera();
  private fov = 56;
  private was: Vec3 | null = null;
  private turned: [number, number] = [0, 0];
  private readonly world: World;
  /** The step that is drawn, for whoever wants the lens to know what comes down. */ tick = -1;
  constructor(world: World) { this.world = world; }
  /** After each step. `look` is where the player means to look. Two pictures for a step, as on a screen. */
  step(s: Snapshot, p: PlayerState, look: readonly [number, number], events: readonly SimEvent[] = [], guide: ChaseCamera['guide'] = null): Eye {
    // `look` has already been drawn towards it. Here it only makes the lens wider and moves it back.
    this.camera.guide = guide && { ...guide, pull: 0 };
    this.camera.army = s.soldiers;
    this.camera.others = s;
    const { camera } = this, me = this, from = this.was ?? p.position, jump = Math.hypot(...p.position.map((v, i) => v - from[i])) > 2.5, [a, b] = this.was ? this.turned : look;
    const glass = { position: { fromArray() {} }, rotation: { set(pitch: number, yaw: number) { me.shown = [yaw, pitch]; } }, get fov() { return me.fov; }, set fov(v: number) { me.fov = v; }, updateProjectionMatrix() {}, updateMatrixWorld() {} } as never;
    // As in core/game.ts, react().
    for (const e of events) {
      if (e.type === 'brought' && e.player === p.id) look = [e.yaw, 0];
      else if (e.type === 'shot' && e.shooter === p.id) camera.shot(e.weapon, p.aiming);
      else if (e.type === 'playerHurt' && e.player === p.id) camera.shake(Math.min(0.6, 0.15 + e.amount / 60));
      else if (e.type === 'explosion') camera.shake(Math.max(0, 0.9 - Math.hypot(...e.position.map((v, i) => v - p.position[i])) / (e.radius * 5)));
    }
    const car = p.vehicle === null ? null : s.vehicles.find((v) => v.id === p.vehicle)?.kind;
    for (const k of jump || !this.was ? [1] : [0.5, 1]) {
      camera.yaw = a + Math.atan2(Math.sin(look[0] - a), Math.cos(look[0] - a)) * k; camera.pitch = b + (look[1] - b) * k;
      const at = p.position.map((v, i) => (jump ? v : from[i] + (v - from[i]) * k)) as Vec3; if (this.tick >= 0) camera.strikes(this.world.course, this.tick - 1 + k, at, 1 / 60);
      camera.update(1 / 60, p, at, this.world, glass, car);
    }
    this.was = [...p.position]; this.turned = [look[0], look[1]];
    return { at: [...camera.position], yaw: this.shown[0], pitch: this.shown[1], fov: (this.fov * Math.PI) / 180 };
  }
  private shown: [number, number] = [0, 0];
}

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Into the picture: x and y from -1 to 1, and metres in front of the lens. */
export function project(eye: Eye, p: Vec3): [x: number, y: number, z: number] {
  const f = direction(eye.yaw, eye.pitch), right: Vec3 = [Math.cos(eye.yaw), 0, -Math.sin(eye.yaw)];
  const up: Vec3 = [right[1] * f[2] - right[2] * f[1], right[2] * f[0] - right[0] * f[2], right[0] * f[1] - right[1] * f[0]], d: Vec3 = [p[0] - eye.at[0], p[1] - eye.at[1], p[2] - eye.at[2]], z = dot(d, f), t = Math.tan(eye.fov / 2) * Math.max(z, 1e-6);
  return [dot(d, right) / (t * WIDE), dot(d, up) / t, z];
}
const world_ = (m: Matter, a: number, b: number, c: number): Vec3 => { const { r, middle: o } = m; return [r[0] * a + r[3] * b + r[6] * c + o[0], r[1] * a + r[4] * b + r[7] * c + o[1], r[2] * a + r[5] * b + r[8] * c + o[2]]; };
const local = (m: Matter, p: Vec3): Vec3 => { const { r, middle: o } = m, x = p[0] - o[0], y = p[1] - o[1], z = p[2] - o[2]; return [r[0] * x + r[1] * y + r[2] * z, r[3] * x + r[4] * y + r[5] * z, r[6] * x + r[7] * y + r[8] * z]; };

/** A box that is the top of a tower has a lower side inside the tower. What is in front of that is the tower itself, close by, and hides nothing. */
function part(m: Matter, hit: Vec3): boolean {
  if (!m.rest) return false;
  const p = local(m, hit), near = Math.max(...m.half);
  return p.every((v, k) => Math.abs(v) < m.half[k] + near) && m.rest.some(([a, b]) => p.every((v, k) => v > a[k] - 0.2 && v < b[k] + 0.2));
}

/** Half width, height and half length of the engines, as in src/client/core/camera.ts. */
const ENGINES = [[1.5, 3, 2.5], [0.7, 1.4, 1], [1.2, 2.2, 2.6], [2.2, 11, 2.65], [1.1, 2.1, 0.3]];
/** How far beside its wheels the floors of a siege tower stand when it lies. Measured in the film of mission 16 of 25 December. */
const FLOORS = [2.9, 5.6, 8.3];
type Army = Snapshot['soldiers'];
/** Metres along the ray into a box, 0 from inside, Infinity past it. */
const into = (o: Vec3, d: Vec3, low: Vec3, high: Vec3) => { let a = 0, b = Infinity; for (let i = 0; i < 3; i++) { if (Math.abs(d[i]) < 1e-9) { if (o[i] < low[i] || o[i] > high[i]) return Infinity; continue; } const u = (low[i] - o[i]) / d[i], v = (high[i] - o[i]) / d[i]; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); } return b >= a ? a : Infinity; };
/**
 * Metres to the boards of an engine, or Infinity. To the simulation they are soldiers, and the wreck of a siege tower is a dead one: no ray of the world meets them, and in the
 * breach of mission 16 two walls of planks as high as a house stood before a tower that counted as seen. The engine that is the thing itself, `m`, hides nothing.
 */
export function boards(army: Army | undefined, o: Vec3, d: Vec3, limit: number, m: Matter): number {
  let best = Infinity;
  if (army?.engine) for (let i = 0; i < army.count; i++) {
    const kind = army.engine[i], x = o[0] - army.x[i], y = o[1] - army.y[i], z = o[2] - army.z[i];
    if (!kind || kind > ENGINES.length || x * x + z * z > (limit + 14) ** 2 || local(m, [army.x[i], army.y[i] + 0.5, army.z[i]]).every((v, k) => Math.abs(v) < m.half[k] + 0.5)) continue;
    const c = Math.cos(army.yaw[i]), s = Math.sin(army.yaw[i]), a: Vec3 = [x * c - z * s, y, x * s + z * c], b: Vec3 = [d[0] * c - d[2] * s, d[1], d[0] * s + d[2] * c], [w, h, l] = ENGINES[kind - 1];
    // Gone over it lies beside its wheels, on its right side. Its front and back have come off, and its floors stand up as walls.
    if (kind === 4 && army.anim[i] === DEATH) for (const floor of FLOORS) best = Math.min(best, into(a, b, [floor - 0.06, 0, -2.4], [floor + 0.06, 4.2, 2.4]));
    else best = Math.min(best, into(a, b, [-w, 0, -l], [w, h, l]));
  }
  return best;
}
const ACROSS = 9, DOWN = 5, /** Of all rays. */ ONE = 0.85, /** Metres. */ PRESSED = 2.2;
/**
 * Is the whole picture one surface? Nearly every ray of it meets the same side of the thing, or whatever stands within two metres of the lens. A wall of planks from edge to edge
 * is nothing one has seen, even if it is the very tower. The ground he stands on is no such surface.
 */
export function oneSurface(world: World, eye: Eye, player: PlayerState, m: Matter, army?: Army): boolean {
  const f = direction(eye.yaw, eye.pitch), right: Vec3 = [Math.cos(eye.yaw), 0, -Math.sin(eye.yaw)], up: Vec3 = [right[1] * f[2] - right[2] * f[1], right[2] * f[0] - right[0] * f[2], right[0] * f[1] - right[1] * f[0]], t = Math.tan(eye.fov / 2), from = local(m, eye.at), within = from.every((v, k) => Math.abs(v) <= m.half[k]);
  const sides = new Map<number, number>(); let close = 0;
  for (let i = 0; i < ACROSS; i++) for (let k = 0; k < DOWN; k++) {
    const u = (((i + 0.5) / ACROSS) * 2 - 1) * t * WIDE, v = (((k + 0.5) / DOWN) * 2 - 1) * t, d = f.map((n, j) => n + right[j] * u + up[j] * v) as Vec3, long = Math.hypot(...d);
    for (let j = 0; j < 3; j++) d[j] /= long;
    const near = Math.min(solidRay(world, eye.at, d, PRESSED), boards(army, eye.at, d, PRESSED, m));
    if (near < PRESSED - 0.01 && eye.at[1] + d[1] * near > player.position[1] + 0.3) close++;
    // Only a piece has sides one can see. The box round a crowd or a place has none.
    if (within || !m.rest) continue;
    const at = local(m, [eye.at[0] + d[0], eye.at[1] + d[1], eye.at[2] + d[2]]), way = at.map((n, j) => n - from[j]) as Vec3, far = into(from, way, m.half.map((n) => -n) as Vec3, m.half);
    if (far === Infinity) continue;
    const hit = way.map((n, j) => Math.abs(from[j] + n * far) / m.half[j]), side = hit.indexOf(Math.max(...hit));
    sides.set(side, (sides.get(side) ?? 0) + 1);
  }
  return close >= ONE * ACROSS * DOWN || Math.max(0, ...sides.values()) >= ONE * ACROSS * DOWN;
}

export interface Sight {
  /** Share of the rays to its near sides that arrive. */
  reached: number;
  /** Share of the picture's height that it takes up. */
  height: number;
  /** Middle of what is in the picture, -1 to 1. Null: nothing of it is in the picture. */
  middle: [number, number] | null;
  /** It lies around the player on two sides, or he is on it. */
  around: boolean;
  /** The whole picture is one surface: see oneSurface(). */
  flat: boolean;
  /** Seen, not at the edge, not a speck, and more than a wall. */
  good: boolean;
}

/** How much of the thing that matters this picture shows. `sent` takes the points of its near sides that are in the picture. With `army` the boards of engines are in the way as well. */
export function sight(world: World, eye: Eye, player: PlayerState, m: Matter, sent?: Vec3[], army?: Army): Sight {
  const from = local(m, eye.at), me = local(m, player.position), N = 5;
  let rays = 0, arrive = 0, x0 = 1, x1 = -1, y0 = 1, y1 = -1;
  const bearings: number[] = [];
  for (let axis = 0; axis < 3; axis++) for (const sign of [-1, 1]) {
    const near = sign * from[axis] > m.half[axis], [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
    for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) {
      const q: Vec3 = [0, 0, 0];
      q[axis] = sign * m.half[axis]; q[u] = ((i + 0.5) / N * 2 - 1) * m.half[u]; q[v] = ((k + 0.5) / N * 2 - 1) * m.half[v];
      const p = world_(m, ...q), away = Math.hypot(p[0] - player.position[0], p[2] - player.position[2]);
      if (away < 14 && away > 0.4) bearings.push(Math.atan2(p[0] - player.position[0], p[2] - player.position[2]));
      const [x, y, z] = project(eye, p);
      if (z > 0.1) { const cx = Math.max(-1, Math.min(1, x)), cy = Math.max(-1, Math.min(1, y)); if (Math.abs(x) < 1.6 && Math.abs(y) < 1.6) { x0 = Math.min(x0, cx); x1 = Math.max(x1, cx); y0 = Math.min(y0, cy); y1 = Math.max(y1, cy); } }
      if (!near) continue;
      if (z > 0.1 && Math.abs(x) <= 1 && Math.abs(y) <= 1) sent?.push(p);
      rays++;
      const d: Vec3 = [p[0] - eye.at[0], p[1] - eye.at[1], p[2] - eye.at[2]], far = Math.hypot(...d) || 1;
      // Its own walls and holes are part of it: whatever stops the ray inside the box is the thing itself.
      const way: Vec3 = [d[0] / far, d[1] / far, d[2] / far], stop = solidRay(world, eye.at, way, far + 1);
      if (boards(army, eye.at, way, far, m) < far - 0.35) continue;
      if (stop > far - 0.35 || part(m, eye.at.map((v, k) => v + (d[k] / far) * stop) as Vec3)) arrive++;
    }
  }
  bearings.sort((a, b) => a - b);
  let gap = bearings.length ? Math.PI * 2 - (bearings.at(-1)! - bearings[0]) : Math.PI * 2;
  for (let i = 1; i < bearings.length; i++) gap = Math.max(gap, bearings[i] - bearings[i - 1]);
  const on = me.every((v, i) => Math.abs(v) < m.half[i] + (i === 1 ? 2.2 : 0.6)), inside = from.every((v, i) => Math.abs(v) <= m.half[i]);
  const around = on || gap < Math.PI, reached = inside ? 1 : rays ? arrive / rays : 0, some = x1 > x0 && y1 > y0, height = some ? (y1 - y0) / 2 : 0;
  const middle: Sight['middle'] = some ? [(x0 + x1) / 2, (y0 + y1) / 2] : null;
  // This also counts for what lies round him on every side.
  const flat = (some || inside) && oneSurface(world, eye, player, m, army);
  return { reached, height, middle, around, flat, good: flat ? false : around ? some || inside : reached >= 0.6 && height > 0.05 && !!middle && Math.abs(middle[0]) <= 0.7 && Math.abs(middle[1]) <= 0.7 };
}

/** Metres from the lens within which something is in the way. */
const NEAR = 1.5, /** Steps between two looks at it: ten pictures a second. */ EVERY = 3;
/** The lead, 24 December: so much of the player, or so much of the rays to the thing that matters. */
export const OF_PLAYER = 1 / 3, OF_THING = 1 / 4;
/** What stops a ray right before the lens. `part` and `at` say where to find it: a block of a piece in the metres of that piece, everything else in the world. */
interface Stop { thing: string; part: string; at: Vec3 }
export interface Way { /** Share of the player and of the thing that something near covers. */ player: number; matter: number; blocked: boolean; /** What does most of it. */ by: Stop | null }

/** The name met() gives, and the piece, block or house to look for. */
function named(world: World, s: Snapshot, o: Vec3, d: Vec3, hit: { what: string; far: number }): Stop {
  const at = o.map((v, k) => v + d[k] * hit.far) as Vec3, limit = hit.far + 0.01;
  if (hit.what.startsWith('piece ')) {
    const course = world.course!, i = course.ray(...o, ...d, limit, true), blocks = course.def.pieces![i].blocks, p = toLocal(course.poseAt(i, s.tick), at);
    // How far outside of a block, 0 on its skin.
    const out = blocks.map((b) => { const c = Math.cos(b.yaw ?? 0), n = Math.sin(b.yaw ?? 0), e = Math.cos(b.pitch ?? 0), f = Math.sin(b.pitch ?? 0), q = toLocal({ r: [c, 0, -n, n * f, e, c * f, n * e, -f, c * e], p: b.at }, p); return Math.max(...q.map((v, k) => Math.abs(v) - b.half[k])); });
    const k = out.reduce((best, v, j) => (Math.abs(v) < Math.abs(out[best]) ? j : best), 0), b = blocks[k];
    return { thing: hit.what, part: b ? `block ${k} at ${b.at.map((v) => +v.toFixed(2)).join(' ')}, ${b.half.map((v) => +(v * 2).toFixed(2)).join(' x ')} m${b.look === 'none' ? ', look none: only in the way if a model is drawn there' : ''}` : '', at: p };
  }
  const i = world.ray(...o, ...d, limit), box = world.boxes[i];
  return box && hit.what.endsWith(`(${box.panel.build})`) ? { thing: `${hit.what} of house ${box.b}`, part: `panel ${world.boxes[box.owner]?.id ?? box.id}, storey ${box.panel.storey}, ${box.panel.half.map((v) => +(v * 2).toFixed(2)).join(' x ')} m`, at } : { thing: hit.what, part: '', at };
}

/**
 * Is something nearer than a metre and a half to the lens in the way? It is when it covers a third of the player (one of head, chest and hip) or a quarter of
 * the rays to what is in the picture of the thing that matters. That thing itself, `own`, never is, nor who or what carries the player.
 */
export function inTheWay(world: World, s: Snapshot, me: PlayerState, eye: Eye, people: readonly Body[], points: readonly Vec3[], own?: string): Way {
  const held = inOtherHands(me), others = people.filter((b) => b.key !== `p${me.draggedBy}` && b.key !== `s${me.hooked}` && !(held && Math.hypot(b.at[0] - me.position[0], b.at[2] - me.position[2]) < 1.2));
  const look = (list: readonly Vec3[], of: number, skin: number) => list.flatMap((p) => {
    const d = p.map((v, k) => v - eye.at[k]) as Vec3, far = Math.hypot(...d) || 1, limit = Math.min(NEAR, far - skin);
    d[0] /= far; d[1] /= far; d[2] /= far;
    const hit = limit > 0 ? met(world, s, me, eye.at, d, limit, others) : null;
    return hit && hit.what !== `piece ${own}` ? [{ d, hit, weight: 1 / of }] : [];
  });
  const low = me.health <= 0 ? 0.25 : me.stance === 'crouch' ? 0.65 : 1, him = [1.55, 1.15, 0.8].map((up): Vec3 => [me.position[0], me.position[1] + up * low, me.position[2]]).filter((p) => { const [x, y, z] = project(eye, p); return z > 0.1 && Math.abs(x) <= 1 && Math.abs(y) <= 1; });
  const hides = look(him, 3, 0.45), covers = look(points, points.length, 0.35), player = hides.length / 3, matter = points.length ? covers.length / points.length : 0;
  const most = new Map<string, { n: number; first: (typeof hides)[number] }>();
  for (const h of [...(player >= OF_PLAYER - 1e-9 ? hides : []), ...(matter >= OF_THING ? covers : [])]) { const m = most.get(h.hit.what); if (m) m.n += h.weight; else most.set(h.hit.what, { n: h.weight, first: h }); }
  const top = [...most.values()].sort((a, b) => b.n - a.n)[0]?.first;
  return { player, matter, blocked: !!top, by: top ? named(world, s, eye.at, top.d, top.hit) : null };
}
/** One thing that was in the way: in how many pictures, in how many of them before the player and before what matters, and where it was worst. */
export interface Culprit { thing: string; part: string; n: number; player: number; matter: number; worst: number; at: Vec3; /** Where the player stood, and the step of the recording. */ me: Vec3; tick: number }
/** Pictures of one step, ten a second: how many had something in the way, how many had the thing that matters in them, and what was in the way. */
export interface Ways { pictures: number; blocked: number; there: number; by: Culprit[] }
export function addCulprit(list: Culprit[], c: Culprit) {
  const o = list.find((x) => x.thing === c.thing && x.part === c.part);
  if (!o) { list.push({ ...c }); return; }
  const n = o.n + c.n, player = o.player + c.player, matter = o.matter + c.matter;
  Object.assign(o, c.worst > o.worst ? c : {}, { n, player, matter });
}

/** What one player got out of one step of a big moment. */
export interface Seen { /** Something near the lens in the way, see inTheWay(). */ ways?: Ways; step: string; player: number; from: number; to: number; good: number; ticks: number; /** Ticks until it was in sight for half a second in one piece, or null if it never was. */ late?: number | null; peak: number; around: number; busy: number; /** Ticks with weapons down. */ calm: number; /** Only a place to look at: its size says nothing. */ point: boolean; worst: { tick: number; eye: Eye; sight: Sight; at: Vec3 } | null }

/** Watches the big moments on every player's screen. */
export class Audience {
  readonly done: Seen[] = [];
  private lenses: Lens[] = [];
  private places: Vec3[] = [];
  private open = new Map<string, Seen & { bad: number; row: number }>();
  readonly eyes: Eye[] = [];
  /** The mission has a lens of its own in its big moment, see OWN in core/strikes.ts. */ own = false;
  private readonly world: World;
  constructor(world: World) { this.world = world; }
  /** `looks`: where each player means to look. `tick` is the step of the recording. */
  after(tick: number, s: Snapshot, events: readonly SimEvent[], looks: readonly (readonly [number, number])[], matters: readonly Matter[], guide: ChaseCamera['guide'] = null, /** The people of the mission's stage script. */ frame: Frame | null = null) {
    const paces = s.players.map((p, i) => { const was = this.places[i] ?? p.position, far = Math.hypot(...p.position.map((v, k) => v - was[k])); this.places[i] = [...p.position]; return far * 30; });
    s.players.forEach((p, i) => { const l = (this.lenses[i] ??= new Lens(this.world)); l.tick = tick; l.camera.own = this.own; this.eyes[i] = l.step(s, p, looks[i], events, guide); });
    const now = new Set<string>(), { world } = this, look = tick % EVERY === 0 && matters.length > 0, people = look ? s.players.map((p) => bodies(s, p, frame, (x, z, y) => world.groundHeight(x, z, y))) : [];
    for (const m of matters) s.players.forEach((p, i) => {
      const key = `${m.step} ${i}`, sent: Vec3[] = [], view = sight(world, this.eyes[i], p, m, sent, s.soldiers);
      now.add(key);
      let seen = this.open.get(key);
      if (!seen) this.open.set(key, (seen = { step: m.step, player: i, from: tick, to: tick, good: 0, ticks: 0, late: null, row: 0, peak: 0, around: 0, busy: 0, calm: 0, point: !!m.point, worst: null, bad: -1 }));
      seen.to = tick; seen.ticks++;
      if (look) {
        const ways = (seen.ways ??= { pictures: 0, blocked: 0, there: 0, by: [] }), way = inTheWay(world, s, p, this.eyes[i], people[i], sent, world.course?.state.gaze ? world.course.state.gaze.on : m.step);
        ways.pictures++;
        if (view.middle) ways.there++;
        if (way.by) { ways.blocked++; addCulprit(ways.by, { ...way.by, n: 1, player: +(way.player >= OF_PLAYER - 1e-9), matter: +(way.matter >= OF_THING), worst: Math.max(way.player, way.matter), me: [...p.position], tick }); }
      }
      if (view.good) seen.good++;
      seen.row = view.good ? seen.row + 1 : 0;
      if (seen.row === 15) seen.late ??= seen.ticks - 15;
      if (view.around) seen.around++;
      if (view.reached >= 0.6) seen.peak = Math.max(seen.peak, view.height);
      // With weapons down people talk, and look, and nod. Whether that asks anything of him no machine can tell.
      if (s.weaponsLowered) seen.calm++;
      // Where he is and where he was: whoever is carried or slides moves as well, although his legs don't.
      else if (paces[i] > 0.8 || p.stunt || p.play || events.some((e) => (e.type === 'shot' && e.shooter === p.id) || (e.type === 'playerHurt' && e.player === p.id))) seen.busy++;
      // The picture for the report: from the middle of the step on, the one that shows the least.
      const bad = view.good ? 0 : 1 - Math.min(0.9, view.reached * view.height * 2) + Math.min(0.2, seen.ticks / 300);
      if (bad > seen.bad) { seen.bad = bad; seen.worst = { tick, eye: this.eyes[i], sight: view, at: [...p.position] }; }
    });
    for (const [key, seen] of this.open) if (!now.has(key)) { this.open.delete(key); this.done.push(seen); }
  }
  /** Parts that are being watched right now. */
  get watching(): Iterable<Seen> { return this.open.values(); }
  finish() { this.done.push(...this.open.values()); this.open.clear(); return this.done; }
}
/** Why a step was missed, in words, or null. */
export function missed(s: Seen): string | null {
  if (s.ticks < 6) return null;
  const share = s.good / s.ticks, all = s.around / s.ticks > 0.5;
  if (share <= 0.5) return `in sight for ${Math.round(share * 100)}% of the ${(s.ticks / 30).toFixed(1)} s, more than half is needed`;
  if (!all && !s.point && s.peak < 0.25) return `never larger than ${Math.round(s.peak * 100)}% of the picture's height, a quarter is needed`;
  return null;
}

/** A plain drawing of what the camera saw: walls, men, and the thing that mattered in red. */
export function drawing(world: World, s: Snapshot, eye: Eye, matters: readonly Matter[], text: string, course = true): string {
  const W = 960, H = 540, shapes: { far: number; svg: string }[] = [], X = (x: number) => ((x + 1) / 2) * W, Y = (y: number) => ((1 - y) / 2) * H;
  const f = direction(eye.yaw, eye.pitch), depth = (p: Vec3) => (p[0] - eye.at[0]) * f[0] + (p[1] - eye.at[1]) * f[1] + (p[2] - eye.at[2]) * f[2];
  /** Cuts a face at the lens and puts it into the picture. */
  const face = (corners: Vec3[], style: string, bias = 0) => {
    const cut: Vec3[] = [];
    corners.forEach((a, i) => { const b = corners[(i + 1) % corners.length], da = depth(a) - 0.12, db = depth(b) - 0.12; if (da > 0) cut.push(a); if (da > 0 !== db > 0) { const t = da / (da - db); cut.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]); } });
    if (cut.length < 3) return;
    const at = cut.map((p) => project(eye, p));
    if (at.every((p) => p[0] < -1) || at.every((p) => p[0] > 1) || at.every((p) => p[1] < -1) || at.every((p) => p[1] > 1)) return;
    shapes.push({ far: cut.reduce((n, p) => n + depth(p), 0) / cut.length + bias, svg: `<path d="M${at.map((p) => `${X(Math.max(-9, Math.min(9, p[0]))).toFixed(1)} ${Y(Math.max(-9, Math.min(9, p[1]))).toFixed(1)}`).join('L')}Z" ${style}/>` });
  };
  const solid = (corner: (a: number, b: number, c: number) => Vec3, style: (axis: number, sign: number, far: number) => string, bias = 0) => {
    const middle = corner(0, 0, 0);
    for (let axis = 0; axis < 3; axis++) for (const sign of [-1, 1]) {
      const pick = (u: number, v: number) => { const q = [0, 0, 0]; q[axis] = sign; q[(axis + 1) % 3] = u; q[(axis + 2) % 3] = v; return corner(q[0], q[1], q[2]); }, o = pick(0, 0);
      const n: Vec3 = [o[0] - middle[0], o[1] - middle[1], o[2] - middle[2]];
      if (dot(n, [eye.at[0] - o[0], eye.at[1] - o[1], eye.at[2] - o[2]]) <= 0) continue;
      face([pick(-1, -1), pick(1, -1), pick(1, 1), pick(-1, 1)], style(axis, sign, Math.hypot(o[0] - eye.at[0], o[2] - eye.at[2])), bias);
    }
  };
  const near = world.around(eye.at[0] + f[0] * 30, eye.at[2] + f[2] * 30, 45).slice();
  for (const i of near) {
    if (!world.active(i)) continue;
    const { panel: { center: o, half: h }, c, s: n, cp, sp } = world.boxes[i];
    solid((a, b, d) => { const v = d * h[2] * cp + b * h[1] * sp; return [o[0] + a * h[0] * c + v * n, o[1] + b * h[1] * cp - d * h[2] * sp, o[2] - a * h[0] * n + v * c]; }, (axis, _, far) => { const g = Math.round(52 + axis * 16 + Math.min(70, far * 0.9)); return `fill="rgb(${g},${g + 2},${g + 6})" stroke="#1c1e21" stroke-width=".5"`; });
  }
  const moving = world.course;
  if (moving && course) moving.def.pieces?.forEach((piece, i) => {
    if (moving.state.gone.includes(i)) return;
    const { r, p: o } = moving.poseAt(i, s.tick);
    for (const b of piece.blocks) { const c = Math.cos(b.yaw ?? 0), n = Math.sin(b.yaw ?? 0); solid((a, u, d) => { const x = a * b.half[0] * c + d * b.half[2] * n + b.at[0], y = u * b.half[1] + b.at[1], z = -a * b.half[0] * n + d * b.half[2] * c + b.at[2]; return [r[0] * x + r[3] * y + r[6] * z + o[0], r[1] * x + r[4] * y + r[7] * z + o[1], r[2] * x + r[5] * y + r[8] * z + o[2]]; }, (axis) => `fill="rgb(${120 + axis * 18},${84 + axis * 12},70)" stroke="#2a1a14" stroke-width=".6"`); }
  });
  const man = (x: number, y: number, z: number, h: number, colour: string) => { const a = project(eye, [x, y, z]), b = project(eye, [x, y + h, z]); if (a[2] > 0.4 && a[2] < 120) { const tall = Y(a[1]) - Y(b[1]); shapes.push({ far: a[2], svg: `<rect x="${(X(a[0]) - tall * 0.15).toFixed(1)}" y="${Y(b[1]).toFixed(1)}" width="${(tall * 0.3).toFixed(1)}" height="${tall.toFixed(1)}" rx="${(tall * 0.12).toFixed(1)}" fill="${colour}"/>` }); } };
  const v = s.soldiers;
  for (let i = 0; i < v.count; i++) if (v.anim[i] !== DEATH) man(v.x[i], v.y[i], v.z[i], 1.8, '#8d8674');
  for (const p of s.players) man(...p.position, p.health > 0 ? 1.8 : 0.6, '#4f78b8');
  shapes.sort((a, b) => b.far - a.far);
  const horizon = Y(Math.tan(-eye.pitch) / Math.tan(eye.fov / 2)), marks = matters.map((m) => {
    const c = (a: number, b: number, d: number) => world_(m, a * m.half[0], b * m.half[1], d * m.half[2]);
    const lines: string[] = [];
    for (const [a, b] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) {
      let p = c(a & 1 ? 1 : -1, a & 2 ? 1 : -1, a & 4 ? 1 : -1), q = c(b & 1 ? 1 : -1, b & 2 ? 1 : -1, b & 4 ? 1 : -1);
      const dp = depth(p) - 0.12, dq = depth(q) - 0.12;
      if (dp < 0 && dq < 0) continue;
      if (dp < 0 || dq < 0) { const t = dp / (dp - dq), e: Vec3 = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]; if (dp < 0) p = e; else q = e; }
      const [x, y] = project(eye, p), [z, w] = project(eye, q);
      lines.push(`M${X(x).toFixed(1)} ${Y(y).toFixed(1)}L${X(z).toFixed(1)} ${Y(w).toFixed(1)}`);
    }
    return `<path d="${lines.join('')}" stroke="#e0452d" stroke-width="2.5" fill="none"/>`;
  }).join('');
  const safe = text.replace(/[<>&"]/g, (c) => `&#${c.charCodeAt(0)};`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#aab2b8"/><rect y="${Math.max(0, Math.min(H, horizon)).toFixed(1)}" width="${W}" height="${H}" fill="#6d6a62"/>${shapes.map((x) => x.svg).join('')}${marks}<rect x="${W * 0.15}" y="${H * 0.15}" width="${W * 0.7}" height="${H * 0.7}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-dasharray="6 6"/><rect y="${H - 34}" width="${W}" height="34" fill="#0b0c0e" fill-opacity=".8"/><text x="12" y="${H - 12}" font-family="sans-serif" font-weight="600" font-size="15" fill="#fff">${safe}</text></svg>`;
}
