import { Button as B, type PlayerState, type Thing, type UseAction, type Vec3 } from '../shared/types.ts';
import { eyeHeight } from '../shared/movement.ts';
import { handling, hull } from '../shared/vehicle.ts';
import { isJunk } from '../shared/toss.ts';
import { level, NEAR as STANDS } from '../shared/nears.ts';
import { throughHull } from '../shared/under.ts';
import { fainted } from './burden.ts';
import { canReach } from './drag.ts';
import { ownGun, usefulGun } from './guns.ts';
import { hanging } from './heave.ts';
import { alone, canFree } from './hook.ts';
import { receive } from './pack.ts';
import { pedal, STUCK } from './truck.ts';
import { board } from './vehicles.ts';
import { boxGives } from './players.ts';
import { dist, type Car, type Inventory } from './state.ts';
import type { Game } from './index.ts';
import type { Prop } from './mission.ts';

// What the use key does. offer() is the only place that decides it: the prompt on the screen is drawn from its answer (`use`, `on` and `done` of a player),
// the press does its answer (interact() in players.ts), and whatever is held asks grips() whether it is this thing he has hold of. So the screen cannot
// promise one thing while the key does another.
//
// Of all that is in reach it takes what he looks at, and of two in the same direction the nearer one. The order of a list decides nothing. A friend who
// needs a hand comes before everything else, all round him, unless he squarely faces something else and the friend lies well aside.

export interface Offer {
  use: UseAction;
  /** Null: it is about himself. He gets up, gets out, tears himself loose. */
  on: Thing | null;
  /** Wants to be held and not pressed. */
  held: boolean;
}

/** Radians to the side from which on something is behind him. There he has it only at arm's length, squared metres. */
const BEHIND = 1.9, ARM = 2.25;
/** What a radian beside his look costs, in the same measure as a metre of way, and how much better something else has to be before the prompt goes over to it. */
const ASIDE = 2, UPWARD = 0.45, METRE = 0.35, STAYS = 0.16;
/** What his look goes right through, within this many metres, is meant before anything beside it, and by so much. */
const THROUGH = 0.25, MEANT = 0.5, LARGE = 1.1;
/** So near under his feet that a direction means nothing. */
const FEET = 0.6;
/** Whatever is in reach within this many radians of his look, he means before the boat he stands on. */
const FACES = 0.7, SWAYS = 0.1;
/** Radians: what lies within SQUARE of his look he faces, and means it before a friend on the ground who lies more than ASTRAY beside it. A car fills half the
 * view, and is meant before him only when he lies behind. WAVERS keeps it from changing to and fro. INSIDE, metres: he stands on it, as on
 * the deck of a boat, and it has no direction. */
const SQUARE = 0.35, ASTRAY = 0.9, WAVERS = 0.08, INSIDE = 0.2;
/** From how far away the marks of what can be used are seen, metres, and to which side: near things pass out of the picture later. A car is wanted from further off. */
const SEEN = 9, CAR_SEEN = 24, SIDE = 0.8, NEAR = 5, WIDE = 1.5, MOST = 4, EVERY = 5;

const turned = (a: number) => Math.abs(a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI);
const same = (a: Thing | null | undefined, b: Thing | null | undefined) => !!a && !!b && a[0] === b[0] && a[1] === b[1];

const beside = (p: PlayerState, at: Vec3) => turned(Math.atan2(p.position[0] - at[0], p.position[2] - at[2]) - p.yaw);

/** How well a place answers to where he stands and looks: less is better. Infinity: behind his back, unless he means it `round` himself. */
export function answers(p: PlayerState, at: Vec3, round = false) {
  const x = at[0] - p.position[0], z = at[2] - p.position[2], flat = Math.sqrt(x * x + z * z);
  if (flat < FEET) return flat * METRE + 0.25 * ASIDE;
  const aside = beside(p, at);
  if (!round && aside > BEHIND && flat * flat > ARM) return Infinity;
  const rise = at[1] - p.position[1] - eyeHeight(p) + 0.09, up = Math.abs(Math.atan2(rise, flat) - p.pitch);
  const f = Math.cos(p.pitch), X = -Math.sin(p.yaw) * f, Y = Math.sin(p.pitch), Z = -Math.cos(p.yaw) * f, far = x * X + rise * Y + z * Z,
    off = (x - X * far) ** 2 + (rise - Y * far) ** 2 + (z - Z * far) ** 2;
  // Close by he looks past what lies at his feet, and still means it.
  return flat * METRE + aside * ASIDE + up * UPWARD * Math.min(1, flat / 2) - (far > 0 && off < THROUGH * THROUGH ? MEANT : 0);
}

/** In his way: he has this in his hands already, or somebody has him. Then there is no choice. `undefined`: his hands are free. */
function bound(g: Game, p: PlayerState, k: Inventory): Offer | null | undefined {
  const own = (use: UseAction, held = false): Offer => ({ use, on: null, held });
  if (!p.health) return p.stance === 'downed' && g.s.players.length === 1 && k.self ? own('help', true) : null;
  if (p.dragging !== undefined) return own('drag', true);
  // On his way to the door of a car he has what he asked for. The key only lets it be (boarding() in vehicles.ts), and nothing on the screen offers it a second time.
  if (p.boards) return null;
  // With both hands on something that he is raising, the key is still what raises it.
  if (p.stunt?.kind === 'climb' && g.world.course?.def.lines?.[p.stunt.on]?.raise) {
    const i = nearestProp(g, p);
    return i < 0 ? null : { use: 'work', on: ['prop', i], held: true };
  }
  if (p.stunt && p.stunt.kind !== 'skid') return p.stunt.kind === 'grip' ? own('help', true) : null;
  if (hanging(g, p)) return own('help', true);
  // Use and melee both tear at the hook. With a friend about, only he can help.
  if (p.hooked !== undefined) return alone(g, p) ? own('pull') : null;
  // Knocked off his feet he has nothing to press until he stands again. What he had hold of waits for him.
  if (p.floored) return null;
}
/** A line that is raised carries him along with it, and he looks anywhere while he hangs there. */
function nearestProp(g: Game, p: PlayerState) {
  let best = -1, near = Infinity;
  g.s.props.forEach((q, i) => {
    const d = dist(q.position, p.position);
    if (d < near && propInReach(g, p, i)) { near = d; best = i; }
  });
  return best;
}
/** He has his already, and there is one for each. */ const served = (g: Game, p: PlayerState, def: Prop) => !!def.each && g.s.counters[def.each + p.id] !== undefined;
/** The same reach for the prompt, the press and the work. */
export function propInReach(g: Game, p: PlayerState, i: number, more = 0) {
  const def = g.mission.props![i], prop = g.s.props[i];
  if (!prop?.active || def.via !== 'use' || served(g, p, def)) return false;
  const [x, y, z] = p.position, at = prop.position, r = (def.radius ?? 2) + more;
  // What is dragged or held open has its mark at its foot.
  if (dist(at, p.position) >= r * r || (p.swimming && throughHull(g.world, x, y + 1, z, at))) return false;
  // His chest or his eyes: he reaches over the back of a chair to what stands on the table behind it. Through a wall neither of them comes.
  const foot = at[1] + (def.heavy || def.hold ? 0.5 : 0);
  return !g.world.covered(x, y + 1, z, at[0], foot, at[2]) || !g.world.covered(x, y + eyeHeight(p), z, at[0], foot, at[2]);
}
const wounded = (h: Game['s']['people'][number]) => h.kind === 'wounded' && h.health !== 0 && h.mode !== 'carry' && h.mode !== 'drag';

/** What the use key does for him, here and now. Changes nothing. */
export function offer(g: Game, p: PlayerState, k: Inventory): Offer | null {
  const has = bound(g, p, k);
  if (has !== undefined) return has;
  let best: Offer | null = null, least = Infinity, first = false, faces = Infinity, friend: Offer | null = null, astray = 0, square = false;
  /** `urgent`: somebody needs him. Then nothing that lies about is meant. */
  const may = (use: UseAction, on: Thing, at: Vec3, held = false, urgent = false, dear = 0) => {
    if (first && !urgent) return;
    let worth = answers(p, at) + dear;
    if (worth === Infinity) return;
    const aside = beside(p, at);
    if (use !== 'drive') faces = Math.min(faces, aside);
    if (same(on, k.on)) worth -= STAYS;
    if (worth < least || (urgent && !first)) {
      best = { use, on, held }; least = worth; first = urgent;
      const flat = (at[0] - x) ** 2 + (at[2] - z) ** 2, wavers = friend && same(friend.on, k.on) ? WAVERS : -WAVERS;
      square = flat > INSIDE * INSIDE && aside < SQUARE - wavers && astray > (use === 'drive' ? BEHIND : ASTRAY) + wavers;
    }
  };
  /** A friend on the ground, wherever he lies. The camera stands over the shoulder: he is seen in the picture also where he is behind the back. */
  let closest = Infinity;
  const saves = (use: UseAction, q: PlayerState, held: boolean) => {
    const on: Thing = ['player', q.id], worth = answers(p, q.position, true) - (same(on, k.on) ? STAYS : 0);
    if (worth < closest) { closest = worth; friend = { use, on, held }; astray = beside(p, q.position); }
  };
  const { s } = g, back = k.frame.moveY < -0.3, [x, y, z] = p.position;
  const free = canFree(g, p);
  s.players.forEach((q) => {
    if (q === p) return;
    if (free && s.hook?.player === q.id) saves('free', q, true);
    else if (canRevive(g, p, q)) saves(back && canReach(g, p, q.position) ? 'drag' : 'help', q, true);
    else if (q.netTicks && dist(q.position, p.position) < 5 && !g.world.covered(x, y + 1, z, q.position[0], q.position[1] + 1, q.position[2])) saves('help', q, false);
  });
  if (friend && (p.vehicle !== null || p.carrying)) return friend;
  // `stays/<vehicle>`, the counterpart of `shut/`: a mission keeps him in the saddle until this tick, and the key does not offer what would be taken back at once.
  if (p.leaves) return null;
  if (p.vehicle !== null) return g.s.counters['stays/' + g.s.vehicles[p.vehicle].id] >= g.s.time ? null : { use: 'drive', on: null, held: false };
  if (p.carrying) return { use: 'drop', on: null, held: false };
  s.people.forEach((h, i) => {
    if (fainted(g, p, h)) may('help', ['person', i], h.position, true, true);
    else if (wounded(h) && dist(h.position, p.position) < 5 && g.runtime.canCarry(p, h.position)) may(back ? 'drag' : 'carry', ['person', i], h.position);
  });
  if (first) return friend && !square ? friend : best;
  const giver = receive(g, p, false);
  if (giver) may('take', ['player', giver.id], giver.position, false, true);
  if (first) return friend && !square ? friend : best;
  s.props.forEach((q, i) => {
    const def = g.mission.props![i];
    if (propInReach(g, p, i) && (def.work || def.hold || def.heavy || g.runtime.activate(i, false))) may(def.heavy ? 'drag' : 'work', ['prop', i], q.position, !!(def.work || def.hold || def.heavy));
  });
  // Of two rifles side by side he takes his own.
  const own = s.pickups.length ? ownGun(g, p, k) : -1;
  s.pickups.forEach((q, i) => { if (i === own || (wants(g, p, k, i) && reachable(g, p, q.position))) may('take', ['pickup', i], q.position, false, false, i === own ? -0.5 : 0); });
  const { army: a } = s, b = a.view;
  for (let i = 0; i < b.count; i++) if (mans(g, p, i)) may('work', ['engine', b.id[i]], [b.x[i], b.y[i] + 1.2, b.z[i]]);
  const jams = pedal(g, p);
  // Who gets in, and from where, is for board() to say. Asked for one car after the other, so that he gets into the one he looks at.
  for (const v of s.vehicles) if (v === jams || board(g, p, false, v)) {
    const at = hull(v, p.position), under = (at[0] - x) ** 2 + (at[2] - z) ** 2 < FEET * FEET;
    // On the deck of a boat, or against its side, it is the nearest thing in every direction. He means it only if he faces nothing else: somebody in the
    // water is reached from six metres, and by distance alone the wheel under his feet would win against him every time.
    if (under && v !== jams && faces < FACES + (same(k.on, ['car', v.id]) ? -SWAYS : SWAYS)) continue;
    // And it reaches him with its nearest edge: whatever lies on its bed or leans on it is a smaller thing, and meant before it.
    may(v === jams ? 'jam' : 'drive', ['car', v.id], at, v === jams, false, under ? 0.7 : LARGE);
  }
  if (friend && !square) return friend;
  return best ?? (g.runtime.canWork(p) ? { use: 'work', on: null, held: true } : null);
}
/** Square metres: 96 units, as far as one helps a friend in Left 4 Dead. At 2.3 m, with him right before the feet, the key took the rifle beside him. */
const HELPS = 6;
export function canRevive(g: Game, p: PlayerState, other: PlayerState) {
  const [x, y, z] = other.position;
  return p.health > 0 && other.stance === 'downed' && dist(p.position, other.position) < HELPS && !g.world.covered(x, y + 0.6, z, p.position[0], p.position[1] + 1, p.position[2]);
}
export function reachable(g: Game, p: PlayerState, pos: Vec3) {
  const [x, y, z] = p.position;
  return dist(p.position, pos) <= 4 && !g.world.covered(x, y + 1, z, pos[0], pos[1] + 0.16, pos[2]);
}
function wants(g: Game, p: PlayerState, k: Inventory, i: number) {
  const { reward: r } = g.s.pickups[i];
  return p.holding !== 'tray' && r !== 'heal' && r !== 'repair' && r !== 'ammo' && r !== p.holding && (isJunk(r) || usefulGun(g, p, k, r));
}
/** A trebuchet of theirs, or one that is his already and has been wound. */
function mans(g: Game, p: PlayerState, i: number) {
  const a = g.s.army, b = a.view;
  return a.hp[i] > 0 && b.engine[i] === 1 && (b.x[i] - p.position[0]) ** 2 + (b.z[i] - p.position[2]) ** 2 <= 9 && Math.abs(b.y[i] - p.position[1]) <= 2 && !(b.flags[i] & 16 && a.delay[i]);
}

/**
 * His hand, once per tick after his own step. What the prompt showed when he pressed is what he has hold of until he lets go, however the crowd pushes him about
 * and whatever comes nearer meanwhile. Whoever holds the key as he walks up to something that wants to be held has it too. A press that did something at once is
 * spent: the gun is on his back, and the same press does not go on to open the door behind it. So is one whose object is gone. A press that finds nothing counts for a moment longer: whoever runs up to a car presses
 * half a step too soon, and means it.
 */
export function grasp(g: Game, p: PlayerState, k: Inventory, pressed: boolean): Offer | null {
  if (p.boards) { delete k.early; k.grip = 'spent'; return null; }
  const down = !!(k.frame.buttons & B.use), early = !pressed && k.early !== undefined;
  if (early && g.s.time > k.early!) delete k.early;
  if (!down) delete k.grip;
  if (!down && k.early === undefined) return null;
  // It is gone from under his hands: this press is over. Pushed out of reach he keeps hold of it, and goes on when he is back.
  if (k.grip && k.grip !== 'spent' && !lasts(g, p, k.grip)) k.grip = 'spent';
  if (!pressed && k.grip) return null;
  const found = offer(g, p, k);
  if (pressed) {
    const why = found ? undefined : refusal(g, p);
    // The step that is missing he takes himself, if the floor is good.
    if (why === 'far') { const on = ahead(g, p); if (on >= 0 && waits(g, p, k, on, true)) { delete k.no; delete k.early; return null; } }
    if (why) k.no = { why, until: g.s.time + SAYS_NO }; else delete k.no;
    if (found || (why && why !== 'far')) delete k.early; else k.early = g.s.time + EARLY;
  }
  if (found?.held) { if (down && found.on) k.grip = found.on; else if (pressed) delete k.grip; return pressed ? found : null; }
  if (found?.on && k.early !== undefined) { delete k.early; delete k.no; if (down) k.grip = 'spent'; return found; }
  if (pressed) k.grip = found ? 'spent' : undefined;
  return pressed ? found : null;
}
/** Why nobody gets into it now. The same reasons as in enter(). */
function refuses(g: Game, v: Car): 'locked' | 'wreck' | 'full' | 'dead' | undefined {
  if (!(v.health > 0)) return 'wreck';
  // His own truck with its hood up is not locked, it does not run.
  if (v.held !== undefined || g.s.counters['shut/' + v.id] >= g.s.time) return v.throttleLocked ? 'dead' : 'locked';
  if (v.occupants.length >= handling[v.kind].seats) return 'full';
}
const SAYS_NO = 36, BEFORE = 1.5, EARLY = 8;
/** So much further than his hands reach, metres, and so squarely before him, radians, a thing is meant that he does not get. */
const SHORT = 0.9, MEANS = 0.45;
const before = (p: PlayerState, at: Vec3) => beside(p, at) < MEANS;
/** He faces something the key is for and stands a step too far from it: which of them, or -1. */
const ahead = (g: Game, p: PlayerState) => g.s.props.findIndex((q, i) => (g.mission.props![i].radius ?? 2) >= 0.5 && before(p, q.position) && propInReach(g, p, i, SHORT) && !propInReach(g, p, i) && (!!g.mission.props![i].work || g.runtime.activate(i, false)));
/** The same for a friend on the ground. */
function short(g: Game, p: PlayerState) {
  return ahead(g, p) >= 0
    || g.s.players.some((q) => q !== p && q.stance === 'downed' && before(p, q.position) && dist(q.position, p.position) < 10 && !canRevive(g, p, q) && !g.world.covered(q.position[0], q.position[1] + 0.6, q.position[2], p.position[0], p.position[1] + 1, p.position[2]));
}
/** Radians: he looks at the bag. One that lies beside his foot while he tries the counter before him is not what he has asked about. */
const ASKS = 0.6;
/** He stands at a box or a bag that he takes by walking up to it, and it gives him nothing. */
function nothingLeft(g: Game, p: PlayerState): PlayerState['no'] {
  let near = Infinity, why: PlayerState['no'];
  g.s.pickups.forEach((q, i) => {
    const d = dist(q.position, p.position);
    if ((q.reward !== 'ammo' && q.reward !== 'heal') || d >= near || !reachable(g, p, q.position) || beside(p, q.position) > ASKS) return;
    const gives = q.reward === 'heal' ? 'well' : boxGives(g, p, g.s.kit[g.s.players.indexOf(p)], i);
    if (typeof gives === 'string') { near = d; why = gives; }
  });
  return why;
}
/** Nothing here for the key, and yet he has tried it at something that looks as if there were: a car nobody gets into, a door that is shut for good. */
function refusal(g: Game, p: PlayerState): PlayerState['no'] {
  if (!p.health || p.vehicle !== null || p.stunt || p.floored) return;
  if (short(g, p)) return 'far';
  const [x, y, z] = p.position, X = x - Math.sin(p.yaw) * BEFORE, Z = z - Math.cos(p.yaw) * BEFORE;
  // A horse is no wreck and has no lock. One sees that it is dead, or held.
  for (const v of g.s.vehicles) { const no = refuses(g, v), why = v.kind === 'horse' && no !== 'full' ? undefined : no, [a, , c] = hull(v, p.position); if (why && (a - x) ** 2 + (c - z) ** 2 < 4 && Math.abs(v.position[1] - y) < 1.6 && answers(p, [a, y, c]) < Infinity) return why; }
  const parked = g.world.parkedAt(X, y, Z, 0.5);
  if (parked >= 0) return (g.s.parked.find((b) => b.id === parked)?.health ?? 1) > 0 ? 'locked' : 'wreck';
  const dx = -Math.sin(p.yaw), dz = -Math.cos(p.yaw), c = g.world.course, panel = g.world.ray(x, y + 1, z, dx, 0, dz, BEFORE), far = panel < 0 ? BEFORE : g.world.distance;
  // Many doors stand in the way of a mission and belong to no house.
  let leaf = -1;
  // A gate is bars with gaps between them: a hand's width, and one of these meets a bar.
  for (const o of [0.025, -0.025, 0.07, -0.07]) if (c && leaf < 0) leaf = c.ray(x - dz * o, y + 1, z + dx * o, dx, 0, dz, far);
  if (leaf >= 0 ? c!.shuts(leaf) : panel >= 0 && g.world.boxes[panel].panel.kind === 'door') return 'locked';
  return nothingLeft(g, p);
}
/** Is it still there, and still in reach? Half a step more than where it was offered, so that nobody loses it by leaning back. */
function still(g: Game, p: PlayerState, [kind, id]: Thing) {
  if (kind === 'prop') return typeof p.dragging === 'string' || propInReach(g, p, id, 0.3);
  if (kind === 'player') { const q = g.s.players[g.playerIndex(id)]; return !!q && (p.dragging === id || canRevive(g, p, q) || (g.s.hook?.player === id && canFree(g, p))); }
  if (kind === 'person') { const h = g.s.people[id]; return !!h && (p.dragging === h.id || fainted(g, p, h)); }
  return kind !== 'car' || pedal(g, p)?.id === id;
}
/** Is it still a thing to have hold of, however far he has been pushed from it? */
function lasts(g: Game, p: PlayerState, [kind, id]: Thing) {
  if (kind === 'prop') return typeof p.dragging === 'string' || !!g.s.props[id]?.active;
  if (kind === 'player') { const q = g.s.players[g.playerIndex(id)]; return !!q && (q.stance === 'downed' || p.dragging === id || g.s.hook?.player === id); }
  if (kind === 'person') { const h = g.s.people[id]; return !!h && (p.dragging === h.id || (h.health === 0 && h.mode === 'wait')); }
  return kind === 'car' && pedal(g, p)?.id === id;
}
/** Has he hold of just this? For whatever counts how long he does. */
export const grips = (g: Game, p: PlayerState, kind: Thing[0], id: number) => {
  const k = g.s.kit[g.s.players.indexOf(p)];
  return !!k && p.health > 0 && !p.floored && !!(k.frame.buttons & B.use) && k.grip !== 'spent' && same(k.grip, [kind, id]);
};

/** How far his hands have got with it, 0 to 1. Whoever is being helped up sees it as well. */
function done(g: Game, p: PlayerState, k: Inventory, o: Offer | null) {
  if (k.rescue) return k.rescue / (g.s.players.length > 1 ? 42 : 60);
  if (!o?.held || !(k.frame.buttons & B.use)) return 0;
  if (o.use === 'jam') return k.jam / STUCK;
  if (!o.on) return 0;
  const [kind, id] = o.on;
  if (kind === 'player') return (g.s.kit[g.playerIndex(id)]?.rescue ?? 0) / 42;
  if (kind === 'person') return k.tend / 42;
  if (kind !== 'prop') return 0;
  const def = g.mission.props![id];
  return def.work ? g.runtime.work(def.id) : def.hold ? Math.min(1, (g.s.counters[`hold/${def.id}/sum`] ?? 0) / ((def.hold.wedge ?? 8) * 30)) : 0;
}

/** What he could use a few steps on, the best first: small marks, so that a door that opens can be told from one that is painted on. */
function around(g: Game, p: PlayerState, k: Inventory): Thing[] {
  if (!p.health || p.vehicle !== null || p.boards || p.carrying || p.dragging !== undefined || p.hooked !== undefined || p.stunt || p.floored) return [];
  const found: [number, Thing][] = [], { s } = g, [x, y, z] = p.position;
  const see = (on: Thing, at: Vec3, far: number) => {
    const dx = at[0] - x, dz = at[2] - z, d = Math.sqrt(dx * dx + dz * dz);
    if (d > far || Math.abs(at[1] - y) > 4 || (d > FEET && turned(Math.atan2(-dx, -dz) - p.yaw) > (d < NEAR ? WIDE : SIDE))) return;
    found.push([answers(p, at), on]);
  };
  s.props.forEach((q, i) => { const def = g.mission.props![i]; if (q.active && def.via === 'use' && (def.radius ?? 2) >= 0.5 && !served(g, p, def)) see(['prop', i], q.position, SEEN); });
  s.pickups.forEach((q, i) => { if (wants(g, p, k, i)) see(['pickup', i], q.position, SEEN); });
  s.people.forEach((h, i) => { if (wounded(h) || h.health === 0) see(['person', i], h.position, SEEN); });
  for (const v of s.vehicles) if (!refuses(g, v)) see(['car', v.id], hull(v, p.position), CAR_SEEN);
  const out: Thing[] = [];
  for (const [, on] of found.sort((a, b) => a[0] - b[0] || a[1][1] - b[1][1])) {
    if (out.length === MOST) break;
    // Walls are asked last: a ray costs more than everything before it.
    const at = placeOf(g, on);
    if (at && !g.world.covered(x, y + 1.5, z, at[0], at[1] + (on[0] === 'prop' ? 0.1 : 0.3), at[2])) out.push(on);
  }
  return out;
}
export function placeOf(g: Game, [kind, id]: Thing): Vec3 | undefined {
  const { s } = g;
  if (kind === 'car') return s.vehicles.find((v) => v.id === id)?.position;
  return (kind === 'prop' ? s.props[id] : kind === 'pickup' ? s.pickups[id] : kind === 'person' ? s.people[id] : kind === 'player' ? s.players[g.playerIndex(id)] : undefined)?.position;
}

/** Further than this he does not walk by himself: such a thing is meant from where he stands. */ const WALKS = 2.8;
/** Ticks he has for the walk, to begin with and for every metre: who slides along a pile comes nearer all the time and still is not there after two seconds. */ const [SETS_OUT, A_METRE] = [12, 18];
/** Ticks without coming nearer after which he stays where he is. */ const STUCK_AT = 6;
/** While he works at a thing that his hands do not reach from here he walks up to it, see shared/nears.ts. Never over an edge, a step or into water, and never to what he drags or holds open. */
function walksUp(g: Game, p: PlayerState, k: Inventory, o: Offer | null) {
  if (k.goes) return;
  const on = o?.held && o.use === 'work' && o.on?.[0] === 'prop' && k.frame.buttons & B.use && p.health > 0 && p.stance === 'stand' && p.vehicle === null && !p.boards && !p.stunt && !p.floored && !p.swimming && !p.carrying && p.dragging === undefined ? o.on[1] : -1;
  const def = on < 0 ? undefined : g.mission.props?.[on], at = g.s.props[on]?.position;
  if (!def?.work || def.heavy || def.hold || !at) { delete p.nears; delete k.nears; return; }
  const dx = at[0] - p.position[0], dz = at[2] - p.position[2], far = Math.sqrt(dx * dx + dz * dz), was = k.nears;
  if (!was) {
    if (far < STANDS + 0.1 || far > WALKS || Math.abs(at[1] - p.position[1]) > 2.2) return;
    // The floor is the same all the way, or he stays.
    if (!level(g.world, p.position, dx / far, dz / far, far - STANDS)) return void (k.nears = [0, STUCK_AT]);
    k.nears = [far, 0]; p.nears = [at[0], at[2]]; return;
  }
  // A drum that rolls, a cart that is pulled: he goes after it.
  if (p.nears) p.nears = [at[0], at[2]];
  if (far < was[0] - 0.01) { was[0] = far; was[1] = 0; } else if (++was[1] >= STUCK_AT) delete p.nears;
}

/** From here his arm and his back reach it, metres, as in client/core/uses.ts. */ const REACHES = 0.75;
/** So near is an enemy who fights, metres, or so long ago was a shot, ticks, and nobody is made to walk anywhere first. */ const CLOSE = 6, LATELY = 60;
function fights(g: Game, p: PlayerState) {
  const { army: a, kit, time } = g.s, v = a.view;
  if (kit.some((k) => { const last = Math.max(k.fireTick, k.meleeTick); return last >= 0 && time - last < LATELY; })) return true;
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && !a.passive[i] && !a.panic[i] && !a.calm[i] && (v.x[i] - p.position[0]) ** 2 + (v.z[i] - p.position[2]) ** 2 < CLOSE * CLOSE) return true;
  return false;
}
/** His own stick: towards the thing it takes him there, and anywhere else it says that he will not. */
function strays({ frame: f }: Inventory, dx: number, dz: number) {
  const l = Math.sqrt(f.moveX * f.moveX + f.moveY * f.moveY); if (l < 0.1) return false;
  const s = Math.sin(f.yaw), c = Math.cos(f.yaw); return ((f.moveX * c - f.moveY * s) * dx + (-f.moveX * s - f.moveY * c) * dz) / l < 0.7 * Math.sqrt(dx * dx + dz * dz);
}
/** One press at something farther off than his arm: true if it waits until he has walked up to it. arrives() says when. `short`: from where he stands it was not offered yet. */
export function waits(g: Game, p: PlayerState, k: Inventory, on: number, short = false, gun = false): boolean {
  if (!gun && (g.mission.props![on].heavy || g.mission.props![on].hold)) return false;
  const at = (gun ? g.s.pickups : g.s.props)[on].position, dx = at[0] - p.position[0], dz = at[2] - p.position[2], far = Math.sqrt(dx * dx + dz * dz);
  if (far < REACHES || far > WALKS || Math.abs(at[1] - p.position[1]) > 2.2 || p.stance !== 'stand' || p.vehicle !== null || p.boards || p.stunt || p.floored || p.swimming || p.carrying || p.dragging !== undefined || p.hooked !== undefined
    || k.frame.buttons & HASTE || strays(k, dx, dz) || fights(g, p) || !level(g.world, p.position, dx / far, dz / far, far - STANDS)) return false;
  k.goes = { on, far, stuck: 0, left: Math.round(SETS_OUT + A_METRE * (far - REACHES)), ...(short && { short }), ...(gun && { gun: { reward: g.s.pickups[on].reward, at: [...at] as Vec3 } }) }; p.nears = [at[0], at[2], 1]; return true;
}
const HASTE = B.aim | B.fire | B.jump | B.melee | B.throwItem;
/** In every tick of that walk. The press is never lost: when he is there it is done, and also as soon as he comes no nearer, goes elsewhere, presses again or has to fight. */
export function arrives(g: Game, p: PlayerState, k: Inventory, pressed: boolean): ['prop' | 'pickup', number] | undefined {
  const { goes } = k; if (!goes) return;
  const { gun } = goes; if (gun) { goes.on = g.s.pickups.findIndex((q) => q.reward === gun.reward && dist(q.position, gun.at) < 1); if (goes.on < 0) { delete k.goes; delete p.nears; return; } gun.at = [...g.s.pickups[goes.on].position]; }
  const at = gun?.at ?? g.s.props[goes.on].position, dx = at[0] - p.position[0], dz = at[2] - p.position[2], far = Math.sqrt(dx * dx + dz * dz);
  if (far < goes.far - 0.01) { goes.far = far; goes.stuck = 0; } else goes.stuck++;
  if (goes.left !== undefined && --goes.left <= 0) goes.stuck = STUCK_AT;
  // What wants to be held he walks up to only as long as he holds the key, and from where it is offered it goes on as always.
  const work = !gun && !!g.mission.props![goes.on].work, there = gun ? reachable(g, p, at) && wants(g, p, k, goes.on) : !goes.short || propInReach(g, p, goes.on);
  if (work && (there || !(k.frame.buttons & B.use))) { delete k.goes; delete p.nears; return; }
  if (p.health > 0 && p.stance === 'stand' && !p.floored && !p.stunt && !pressed && far >= REACHES && goes.stuck < STUCK_AT && !(k.frame.buttons & HASTE) && !strays(k, dx, dz) && !fights(g, p)) { p.nears = [at[0], at[2], 1]; return; }
  delete k.goes; delete p.nears; if (p.health > 0 && there && !work) return [gun ? 'pickup' : 'prop', goes.on];
  if (p.health > 0 && goes.stuck >= STUCK_AT) k.no = { why: 'far', until: g.s.time + SAYS_NO };
}

/** At the end of a tick: what everybody is told about his own hands. */
export function tellOffer(g: Game, i: number) {
  const p = g.s.players[i], k = g.s.kit[i], o = offer(g, p, k);
  // What he has hold of stays on the screen, also while something else has come nearer.
  const grip = k.grip && k.grip !== 'spent' ? k.grip : undefined;
  const now = grip && o && !same(o.on, grip) && still(g, p, grip) && p.dragging === undefined ? { use: grip[0] === 'car' ? 'jam' as const : grip[0] === 'prop' ? 'work' as const : 'help' as const, on: grip, held: true } : o;
  p.use = now?.use ?? null;
  const on = now?.on ?? null;
  if (on) k.on = p.on = on; else { delete k.on; delete p.on; }
  if (now?.held) p.holds = true; else delete p.holds;
  walksUp(g, p, k, now);
  const far = Math.min(1, done(g, p, k, now));
  if (far > 0) p.done = far; else delete p.done;
  // How long he still has, alone only as long as he can help himself. The simulation leaves him no more than that alone (actTick() in acts.ts).
  const only = g.s.players.length === 1;
  if (p.stance === 'downed' && k.bleed > 0 && (!only || k.self)) p.bleeds = Math.min(1, k.bleed / (only ? 114 : 600)); else delete p.bleeds;
  // At the wheel of something that does not run: the pedal answers, or he waits for a truck that never moves. A horse that goes its own way runs, and has no starter.
  const v = p.vehicle === null ? undefined : g.s.vehicles.find((c) => c.id === p.vehicle);
  if (v?.throttleLocked && v.kind !== 'horse' && v.occupants[0] === p.id && !v.settles && Math.abs(k.frame.moveY) > 0.3) k.no = { why: 'dead', until: g.s.time + SAYS_NO };
  // He has taken the half step: what was said about it is over, also when the thing is done and gone.
  if (p.use && k.no?.why === 'far') delete k.no;
  if (k.no && g.s.time < k.no.until && (v ? k.no.why === 'dead' && v.throttleLocked : !p.use)) p.no = k.no.why; else delete p.no;
  if ((g.s.time + p.id) % EVERY) return;
  const marks = around(g, p, k);
  if (marks.length) p.around = marks; else delete p.around;
}
