import { footOf, PIECE, SET_ID, stands, TIPPED, type SetState, type SetThing } from '../shared/stage-set.ts';
import { outline } from '../shared/vehicle.ts';
import { leadsOn } from './fine.ts';
import type { Game } from './index.ts';
import type { Mission } from './mission.ts';
import { anim } from './state.ts';
import type { World } from './world.ts';

// Puts the things of a stage into the world, and takes them out when the score draws them no more. See shared/stage-set.ts.

/** By world: which of them stood when the map of the soldiers was made. */
const first = new WeakMap<World, Uint8Array>();
const told = new Map<string, number>();
/** The pieces of the course whose beginning takes something off this stage or leaves something on it: a deck comes down on a camp, a scoreboard tears out rows of seats. By mission, worked out once. */
const watched = new WeakMap<Mission, number[]>();
function moving({ mission, world }: Game) {
  let list = watched.get(mission);
  if (!list) {
    const ids = new Set(mission.set?.things.flatMap((t) => t.when.flatMap((w) => [...(w.until ?? []), ...(w.from ? [w.from[0]] : [])])).filter((c) => c.startsWith(PIECE)));
    watched.set(mission, (list = [...ids].map((c) => world.course!.piece(c.slice(PIECE.length)))));
  }
  return list;
}
function stateOf(g: Game): SetState {
  const { s } = g;
  told.clear();
  for (const t of s.told) told.set(t.id, t.at);
  const { course } = g.world;
  if (course) for (const i of moving(g)) { const at = course.state.starts[i]; if (at > 0 && s.time >= at) told.set(PIECE + course.def.pieces![i].id, at); }
  return { act: Math.min(s.step, (g.mission.acts?.length ?? 1) - 1), tick: s.time, told, prop: (id) => s.props.find((p) => p.id === id), held: (id) => s.players.some((p) => p.dragging === id) };
}
/** Is a rectangle on the ground, `high` metres from `y` up, in one of its boxes? */
const inside = (t: SetThing, x: number, y: number, z: number, wide: number, long: number, turn: number, high: number) => t.boxes.some(([X, Y, Z, u, h, w, yaw, pitch = 0]) => {
  // Far off costs nothing: whole ranks are asked about here.
  const reach = u + h + w + wide + long;
  if (Math.abs(x - X) > reach || Math.abs(z - Z) > reach) return false;
  const v = Math.abs(Math.cos(pitch)) * h + Math.abs(Math.sin(pitch)) * w;
  if (y + high < Y - v || y > Y + v) return false;
  // Apart as soon as they are on one of the four axes.
  for (const a of [yaw, yaw + Math.PI / 2, turn, turn + Math.PI / 2]) {
    const c = Math.cos(a), s = -Math.sin(a), of = (r: number, half: number, deep: number) => Math.abs(Math.cos(a - r)) * half + Math.abs(Math.sin(a - r)) * deep;
    if (Math.abs((x - X) * c + (z - Z) * s) >= of(yaw, u, w) + of(turn, wide, long)) return false;
  }
  return true;
});
const FLEE = 7;
/** Is this soldier on his way somewhere on foot? Who sits or stands guard is not: his chair is solid under him. */
function goes({ s: { army: a, time } }: Game, i: number) {
  if (!(a.hp[i] > 0) || a.aboard[i] || a.climb[i]) return false;
  return a.view.pose[i] === FLEE || (time - a.goAt[i] <= 2 + a.goFor[i] && a.goX[i] ** 2 + a.goZ[i] ** 2 > 0.25) || (time - a.ledAt[i] <= 2 && a.ledV[i] > 0.5);
}
/**
 * Is a player in it, or a friend, or a car, or a soldier who walks or runs through? It stands in the picture already, but it becomes solid only once they are out.
 * The rubble of the tower in mission 9 came down over ranks that were running away, and twelve of them stood in it for the rest of the game.
 * The same for the people of a story: the canvas of mission 10 came down where she begins to run, and she stood in it until somebody gave up.
 */
function taken(g: Game, t: SetThing) {
  const { view: b } = g.s.army;
  for (let i = 0; i < b.count; i++) if (goes(g, i) && inside(t, b.x[i], b.y[i], b.z[i], 0.3, 0.3, 0, 1.7)) return true;
  return g.s.players.some((p) => p.vehicle === null && p.health > 0 && inside(t, ...p.position, 0.32, 0.32, 0, 1.75)) ||
    g.s.people.some((h) => (h.health ?? 1) > 0 && inside(t, ...h.position, 0.3, 0.3, 0, 1.7)) ||
    g.s.vehicles.some((v) => {
      if (!(v.health > 0)) return false;
      const { wide, front, back } = outline[v.kind], off = (front - back) / 2, [x, y, z] = v.position;
      return inside(t, x - Math.sin(v.yaw) * off, y, z - Math.cos(v.yaw) * off, wide, (front + back) / 2, v.yaw, 1.4);
    });
}
/**
 * Whoever stood on it comes down, soldier or friend. In a pose he may hang up to 0.6 m over his floor (authority.ts), so on the slope of a tent that was taken away between two acts a man stayed in the air for the rest of
 * mission 2. The beginning of a fall is all that is given here; the rest is the one rule for falls.
 */
function comeDown(g: Game, t: SetThing) {
  const { army: a, people } = g.s, b = a.view;
  const hangs = (x: number, y: number, z: number) => inside(t, x, y - 0.3, z, 0.34, 0.34, 0, 0.7) && y - g.world.groundHeight(x, z, y + 0.41) > 0.03;
  for (let i = 0; i < b.count; i++) if (a.hp[i] > 0 && !a.aboard[i] && !a.climb[i] && !a.deck[i] && !a.cling[i] && !a.thrown[i] && hangs(b.x[i], b.y[i], b.z[i])) a.vy[i] = Math.min(a.vy[i], -0.01);
  for (const h of people) if ((h.health ?? 1) > 0 && hangs(...h.position)) h.falls ??= 0.01;
}
/** What stands when the mission begins: before the map of the soldiers is made, and in the same way on every machine that predicts. */
export function beginSet(world: World, mission: Mission) {
  const base = world.panelBase(SET_ID), things = mission.set?.things;
  if (base === undefined || !things) return;
  const props = new Map((mission.props ?? []).map((p) => [p.id, { active: !p.phase, position: typeof p.at === 'string' ? mission.areas[p.at].center : p.at }]));
  const state = { act: 0, tick: 0, told: new Map<string, number>(), prop: (id: string) => props.get(id) }, up = new Uint8Array(things.length);
  things.forEach((t, i) => { if (stands(t, state)) up[i] = 1; else world.hp[base + i] = 0; });
  world.revision++;
  first.set(world, up);
}
/** At the end of a tick, when everybody has said what has happened in it. Nothing here is kept: the same state gives the same things. */
export function setTick(g: Game) {
  const { world: w } = g, base = w.panelBase(SET_ID), things = g.mission.set?.things;
  if (base === undefined || !things) return;
  const state = stateOf(g), gone: number[] = [], back: number[] = [];
  for (let i = 0; i < things.length; i++) {
    const want = stands(things[i], state) && !lies(g, i);
    if (want === w.hp[base + i] > 0 || (want && taken(g, things[i]))) continue;
    w.setPanel(base + i, want);
    (want ? back : gone).push(i);
  }
  if (!gone.length && !back.length) return;
  for (const i of gone) comeDown(g, things[i]);
  g.events.push({ type: 'walls', building: SET_ID, gone, back });
}
const lies = (g: Game, i: number) => { const l = g.s.tipped ?? []; for (let k = 0; k < l.length; k += TIPPED) if (l[k] === i) return true; return false; };
/** A car at so many metres a second knocks this panel of the stage over: it falls and slides ahead of the car and to the side on which it was met, out of its way, and is a wall for nobody from now on. The picture reads the same list. */
export function tip(g: Game, panel: number, vx: number, vz: number, at?: readonly [number, number]): boolean {
  const { world: w, s } = g, base = w.panelBase(SET_ID), i = base === undefined ? -1 : panel - base, t = g.mission.set?.things[i], fast = Math.hypot(vx, vz);
  if (!t || !(w.hp[panel] > 0) || lies(g, i)) return false;
  const { foot: [x, y, z] } = footOf(t), from = at ?? [x - vx, z - vz], side = (x - from[0]) * vz - (z - from[1]) * vx, way = Math.atan2(vx, vz) + (side >= 0 ? 0.5 : -0.5), far = Math.min(7, 0.5 + fast * 0.35),
    down = w.groundHeight(x + Math.sin(way) * far, z + Math.cos(way) * far, y + 0.6, false, 0.4, SET_ID) - y;
  (s.tipped ??= []).push(i, Math.round(way * 100), s.time, Math.round(far * 100), Math.round(Math.max(-3, Math.min(1, down)) * 100));
  w.setPanel(panel, false);
  comeDown(g, t);
  return true;
}
/** After a checkpoint the map is the one from the beginning again. Whatever has come or gone since is looked at anew. */
export function remapSet(g: Game) {
  const base = g.world.panelBase(SET_ID), up = first.get(g.world);
  if (base === undefined || !up) return;
  for (let i = 0; i < up.length; i++) if (!!up[i] !== g.world.hp[base + i] > 0) { g.world.markStale(base + i); g.world.staleThing(base + i); }
}

/**
 * The last step onto a chair. It has a body, so whoever only walks there stands beside it and treads on the spot (mission 13, the six chairs of the drill).
 * From a step away he lets himself down onto it, with his feet on the floor and not up on the seat: sitting, the engine leaves him where he is.
 * False: he is not there yet, or nothing solid stands there, and he walks on as he would.
 */
export function ontoSeat(g: Game, i: number, at: ArrayLike<number>, pace: number): boolean {
  const { world: w } = g,
    v = g.s.army.view,
    dx = at[0] - v.x[i],
    dz = at[2] - v.z[i],
    d = Math.hypot(dx, dz);
  if (d > 0.95 || !w.inThing(at[0], v.y[i] + 0.1, at[2])) return false;
  const k = Math.min(1, pace / 30 / Math.max(d, 0.001));
  v.x[i] += dx * k;
  v.z[i] += dz * k;
  const y = w.groundHeight(v.x[i], v.z[i], v.y[i] + 0.2);
  v.y[i] += Math.max(-0.12, Math.min(0.12, y - v.y[i]));
  [v.pose[i], v.anim[i]] = [1, anim.idle];
  return true;
}

/** How he may turn while he gets up, in radians beside the way he wants to go, and the metres he looks at on the way out. */
const OUTS = Array.from({ length: 32 }, (_, k) => ((k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI) / 16),
  LOOK = 0.1,
  FAR = 1.35,
  /** The same once his middle is out of it, and only what is round him still touches it: then it is a matter of centimetres. */
  EDGE = 0.05;
/**
 * The counterpart of ontoSeat: up from a chair, on the side where neither its back nor a table is, with his feet on the floor and never over the seat.
 * `dx, dz`: where he wants to go. One step of it, or nothing when he is in no chair or all sides are shut, and then he walks on as he would.
 * `gap`: he knows no way on from here. If it is a gap between chairs, hardly larger than he is, he is still getting up, and goes on to the side that is open.
 * `wide`: how much room whoever leads him asks for at the end of a step. He is let go only where that next step is allowed: with his middle out and 24 centimetres of room a man
 * of 3 stood for 26 seconds at the edge of his chair, because every step asked for 28.
 */
export function offSeat(g: Pick<Game, 'world'>, at: ArrayLike<number>, dx: number, dz: number, pace: number, wide = 0.24, gap = false): [x: number, y: number, z: number] | undefined {
  const { world: w } = g, [x, y, z] = [at[0], at[1], at[2]];
  // Between the feet of a rail or under a cloth he is in nothing that holds him.
  // From the floor, as the step asks: three centimetres higher a crate of 43 is one he could step on, and was no obstacle here and one there.
  const feet = w.groundHeight(x, z, y + 0.2);
  const caught = gap && !leadsOn(w, x, feet, z, wide);
  if (!caught && !w.blocked(x, feet, z, Math.max(0.24, wide), 1.6)) return;
  const inside = caught || w.inThing(x, y + 0.1, z), look = inside ? LOOK : EDGE, room = Math.max(0.24, wide + 0.01);
  // Out of it he may still touch it, or the table beside it, a wall or a post.
  if (!inside && !w.blocked(x, feet, z, wide, 1.6)) return;
  const want = Math.atan2(dx, dz);
  // The side on which it goes on from there. If there is none, the first on which he can stand.
  let first: [number, number, number] | undefined;
  for (const turn of OUTS) {
    const ux = Math.sin(want + turn), uz = Math.cos(want + turn);
    for (let d = look; d <= FAR; d += look) {
      const X = x + ux * d, Z = z + uz * d, floor = w.groundHeight(X, Z, y + 0.2);
      // Over the seat only his hips and what is above them pass: the back of the chair and a table stop those.
      if (Math.abs(floor - y) > 0.3 || w.blocked(X, y + 0.62, Z, 0.12, 0.9)) break;
      // Whoever is out of it, or only walks by, goes away from it and never across.
      if (!inside && w.blocked(X, y + 0.1, Z, 0.03, 1.5)) break;
      if (w.blocked(X, floor, Z, room, 1.6)) continue;
      // He does not linger in it.
      const go = Math.min(d, Math.max(pace, 1.8) / 30), h = w.groundHeight(x + ux * go, z + uz * go, y + 0.2);
      const to: [number, number, number] = [x + ux * go, y + Math.max(-0.12, Math.min(0.12, h - y)), z + uz * go];
      if (!inside || leadsOn(w, X, floor, Z, room)) return to;
      first ??= to;
      break;
    }
  }
  return first;
}
