import type { CompiledBuilding, Panel } from '../../../src/shared/city.ts';
import { toLocal, type Key, type Piece } from '../../../src/shared/course.ts';
import type { MissionContext } from '../../../src/sim/mission.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { UNITS } from '../../../src/shared/constants.ts';
import { hurt as wound } from '../../../src/sim/combat.ts';
import { openPiece } from '../../../src/sim/heave.ts';
import { knock } from '../../../src/sim/pressure.ts';
import { pose } from '../../../src/sim/roles.ts';
import { anim } from '../../../src/sim/state.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { cast, doing } from '../10-epiphany/cast.ts';

// The house fights on its stairs, with the men it has (blanco.ts). Two of the watch wait one floor further down with the cupboard of the
// officers' mess, and one, the levy, holds the last door with his weight. Who is pushed over with that door has no sword in his hand any
// more. Whoever lets him go has no fight on the roof: he runs ahead and says so. All memory is in the saved counters.
type C = MissionContext;
export type Side = 'west' | 'east';
export const SIDES: Side[] = ['west', 'east'];
const flat = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const FLOOR = 26.53, TOP = 29.39, ROOF = 32.25, FOREVER = 4e9;
const up = (p: PlayerState) => p.health > 0;
const LEVY = UNITS.indexOf('levy'), BOW = UNITS.indexOf('crossbowman');

// ---- Places, measured in the house as built
/** The last flight before the third floor: its middle, and the way it rises (a), with its right hand (b). */
const FLIGHT: Record<Side, { x: number; z: number; yaw: number }> = { west: { x: -1342.5, z: 224.1, yaw: -4.01 }, east: { x: -1275.8, z: 270.6, yaw: -3.08 } };
const beside = (side: Side, a: number, b: number, y = FLOOR): Vec3 => { const f = FLIGHT[side], s = Math.sin(f.yaw), c = Math.cos(f.yaw); return [f.x + s * a + c * b, y, f.z + c * a - s * b]; };
/** The doorways of the two huts on the roof: 1.30 by 2.10 m, in the middle of a wall whose outer side is its -z. */
const DOORWAY: Record<Side, { at: Vec3; yaw: number }> = { west: { at: [-1338.808, ROOF, 223.083], yaw: -0.873 }, east: { at: [-1274.404, ROOF, 266.948], yaw: 0.061 } };
/** Metres out through a doorway (negative: still in the hut), and to its right. */
const through = (side: Side, out: number, right = 0): Vec3 => { const { at, yaw } = DOORWAY[side], s = Math.sin(yaw), c = Math.cos(yaw); return [at[0] - s * out + c * right, at[1], at[2] - c * out - s * right]; };

// ---- Handrails. The house has them on every landing and on no flight, and beside each flight it goes down to the cellar. Somebody who
// steps back from a fight on the last one fell fourteen metres.
const FLIGHTS = [
  { x: -1342.53, z: 224.12, y: 20, yaw: -4.015 }, { x: -1340.57, z: 226.65, y: 18.57, yaw: -0.873 },
  { x: -1275.79, z: 270.56, y: 20, yaw: -3.081 }, { x: -1272.59, z: 270.49, y: 18.57, yaw: 0.061 },
];
/** Metres of a storey, half the length of a flight seen from above, and how fast it rises. */
const STOREY = 2.86, RUN = 1.08, RISE = 0.662;
const WELLS: Vec3[] = [[-1341.35, 0, 225.2], [-1274.25, 0, 270.3]];
const rails: Panel[] = FLIGHTS.flatMap((f, n) => {
  const s = Math.sin(f.yaw), c = Math.cos(f.yaw), [x, , z] = WELLS[n >> 1], side = Math.sign((x - f.x) * c - (z - f.z) * s) * 0.87;
  return [0, 1, 2, 3, 4].flatMap((k) => [-0.75, -0.25, 0.25, 0.75].map((t): Panel => {
    const a = t * RUN;
    return { kind: 'rail', surface: 'metal', build: 'railing', storey: 0, center: [f.x + s * a + c * side, f.y + k * STOREY + a * RISE + 0.62, f.z + c * a - s * side], half: [RUN / 4, 0.52, 0.035], yaw: f.yaw + Math.PI / 2, pitch: 0, health: 300, mass: 30, need: 0, supports: [], outline: null, opening: null };
  }));
});
/** Up at the very top nothing goes on, but the last flight down lies open beside the landing: 1.75 m, and 2.8 down. */
const heads: Panel[] = [0, 2].flatMap((n) => {
  const f = FLIGHTS[n], g = FLIGHTS[n + 1], s = Math.sin(f.yaw), c = Math.cos(f.yaw), far = Math.hypot(g.x - f.x, g.z - f.z), [x, z] = [(g.x - f.x) / far, (g.z - f.z) / far];
  return [2.63, 3.23, 3.83].map((t): Panel => ({ kind: 'rail', surface: 'metal', build: 'railing', storey: 0, center: [f.x + s * (RUN + 0.06) + x * t, ROOF + 0.52, f.z + c * (RUN + 0.06) + z * t], half: [0.3, 0.52, 0.035], yaw: f.yaw, pitch: 0, health: 300, mass: 30, need: 0, supports: [], outline: null, opening: null }));
});
/**
 * A grille from the rail to the ceiling, where nothing lies overhead: beside the last two flights, and across the well at the landing between
 * them and at the top. Further down the flight above is in the way. Here a jump beside the rail became a climb over it, and he fell fourteen metres.
 */
const CEILING = 34.55;
const bars = (x: number, z: number, y: number, wide: number, yaw: number, from: number): Panel[] => [0, 1, 2].filter((n) => n >= from && y + n * 1.04 + 1.04 < CEILING + 0.4).map((n): Panel => {
  const top = Math.min(CEILING, y + n * 1.04 + 1.04), low = y + n * 1.04;
  return { kind: 'rail', surface: 'metal', build: 'railing', storey: 0, center: [x, (top + low) / 2, z], half: [wide, (top - low) / 2, 0.035], yaw, pitch: 0, health: 900, mass: 30, need: 0, supports: [], outline: null, opening: null };
});
const grille: Panel[] = FLIGHTS.flatMap((f, n) => {
  const s = Math.sin(f.yaw), c = Math.cos(f.yaw), [x, , z] = WELLS[n >> 1], over = Math.sign((x - f.x) * c - (z - f.z) * s), y = f.y + 4 * STOREY;
  const beside = [-0.75, -0.25, 0.25, 0.75].flatMap((t) => { const a = t * RUN; return bars(f.x + s * a + c * over * 0.87, f.z + c * a - s * over * 0.87, y + a * RISE + 0.1, RUN / 4, f.yaw + Math.PI / 2, 1); });
  // Where this flight ends, across the well to the other one.
  const g = FLIGHTS[n ^ 1], wide = Math.abs((g.x - f.x) * c - (g.z - f.z) * s) - 1.74, end = RUN + 0.06, b = over * (0.87 + wide / 2);
  return [...beside, ...bars(f.x + s * end + c * b, f.z + c * end - s * b, y + RUN * RISE, wide / 2, f.yaw, 0)];
});
export const handrails: CompiledBuilding = { id: 150010, name: 'Handrails in Blanco Hall', hero: false, enterable: false, min: [-1346, 16, 221], max: [-1269, 34, 274], panels: [...rails, ...heads, ...grille] };

// ---- What moves
const WIDE = 1.1, TALL = 1.9, DEEP = 0.46;
/** Seconds: it rocks, they get it going, it goes over the edge, its head is at the wall of the half landing. */
export const CUPBOARD = { rocks: 1.7, over: 2.35, ends: 3.2, harm: 24, waits: 2.65 };
/** Where its front foot is at second t (a: along the flight, y), and how far it leans. */
const slides: [t: number, a: number, y: number, lean: number, ease?: Key['ease']][] = [
  [0.4, 0, 0, -0.05], [0.8, 0, 0, 0.03], [1.2, 0, 0, -0.08], [1.5, 0, 0, 0.02], [CUPBOARD.rocks, -0.1, 0, -0.06],
  [2.1, -1.35, 0, -0.16, 'fall'], [CUPBOARD.over, -1.75, -0.12, -2.05, 'fall'], [2.9, -2.9, -0.95, -2.05, 'linear'], [CUPBOARD.ends, -3.45, -1.36, -1.62, 'stop'],
];
const cupboard = (side: Side): Piece => {
  const f = FLIGHT[side], s = Math.sin(f.yaw), c = Math.cos(f.yaw), wood = (at: Vec3, half: Vec3) => ({ at, half, look: 'wood', surface: 'wood' }) as const;
  return {
    id: 'cupboard-' + side, at: beside(side, CUPBOARD.waits, 0), yaw: f.yaw,
    blocks: [
      wood([0, TALL / 2, DEEP / 2], [WIDE / 2, TALL / 2, DEEP / 2]),
      // Plinth, cornice, and the rail between its two doors.
      wood([0, 0.06, DEEP / 2 - 0.02], [WIDE / 2 + 0.03, 0.06, DEEP / 2 + 0.02]), wood([0, TALL + 0.03, DEEP / 2 - 0.02], [WIDE / 2 + 0.05, 0.04, DEEP / 2 + 0.04]), wood([0, TALL / 2, -0.015], [0.03, TALL / 2 - 0.1, 0.015]),
    ],
    keys: slides.map(([t, a, y, lean, ease]) => ({ t, move: [s * a, y, c * a], turn: [0, lean, 0], ...(ease && { ease }) })),
    cues: [
      { t: 0.35, what: 'creak', at: [0, 1, 0], energy: 0.22, dust: 0.03 }, { t: 1.1, what: 'creak', at: [0, 1, 0], energy: 0.3, dust: 0.05 }, { t: 1.75, what: 'creak', at: [0, 0, 0], energy: 0.4, dust: 0.1 },
      { t: CUPBOARD.over, what: 'hit', at: [0, 1, 0], energy: 0.4, dust: 0.15 }, { t: 2.75, what: 'hit', at: [0, 1.4, 0], energy: 0.35, dust: 0.15 }, { t: CUPBOARD.ends, what: 'hit', at: [0, TALL, 0], energy: 0.6, dust: 0.3 }, { t: CUPBOARD.ends + 0.05, what: 'break', at: [0, 1, 0], energy: 0.5, dust: 0.35 },
    ],
  };
};
/** It lies against the wall outside when it is open, and is shut only while somebody holds it. */
const door = (side: Side): Piece => ({
  id: 'door-' + side, at: through(side, 0.02, -0.65), yaw: DOORWAY[side].yaw, hinge: 2.75, keys: [],
  blocks: [{ at: [0.65, 1.04, 0], half: [0.63, 1.03, 0.035], look: 'wood', surface: 'wood' }, { at: [1.18, 1.02, 0], half: [0.035, 0.07, 0.075], look: 'steel', surface: 'metal' }],
});
export const housePieces: Piece[] = SIDES.flatMap((side) => [cupboard(side), door(side)]);
/** Before anybody is in the house both doors stand open. */
export const moved = (c: C) => { for (const side of SIDES) c.act({ piece: 'door-' + side, do: 'open' }); };

// ---- Who does it
const man = (c: C, key: string) => { const id = c.counters[key], a = host(c).s.army; if (id === undefined) return -1; const i = a.view.id.indexOf(id); return i >= 0 && i < a.view.count && a.hp[i] > 0 && a.view.pose[i] > 0 ? i : -1; };
const DOOR = 'hall/door/man', PAIR = ['hall/pair/0', 'hall/pair/1'];
/** Everybody is up: the levy to the door, and two who carry no bow down to the cupboard, if somebody is left for the head of the stair. */
export function roles(c: C, watch: number[]) {
  if (!mark(c, 'hall/roles')) return;
  const v = host(c).s.army.view, list = [...watch].sort((a, b) => a - b), holds = list.find((i) => v.unit[i] === LEVY);
  if (holds !== undefined) c.counters[DOOR] = v.id[holds];
  const pair = list.filter((i) => i !== holds && v.unit[i] !== BOW);
  if (pair.length >= 2 && list.length > 3) pair.slice(0, 2).forEach((i, k) => { c.counters[PAIR[k]] = v.id[i]; });
}
/** With his shoulder against something. */
const shoves = (c: C, i: number, to: Vec3) => { doing(c, i, 'salute', to); host(c).s.army.view.anim[i] = anim.shove; };
type March = (c: C, i: number, to: Vec3, pace: number) => boolean;
/** On this stair, between two heights. */
const climbing = (c: C, side: Side, from: number, to: number) => c.players.filter((p) => up(p) && p.position[1] > from && p.position[1] < to && flat(p.position, beside(side, -0.6, -1.4)) < 3.4);

/** The two with the cupboard. True while they have something better to do than to stand at the head of the stair. */
export function pair(c: C, i: number, side: Side | null, march: March): boolean {
  const n = c.counters, id = host(c).s.army.view.id[i], k = PAIR.findIndex((key) => n[key] === id);
  if (k < 0 || !side) return false;
  const key = 'hall/cupboard/' + side, t = since(c, key), stand = beside(side, CUPBOARD.waits + 1.0, k ? 0.42 : -0.42);
  if (t < 0) {
    if (!march(c, i, stand, 3.7)) return true;
    doing(c, i, 'salute', beside(side, -2, 0));
    // When somebody is on the way up, and early enough for him to hear it.
    if (climbing(c, side, 23.9, 26.2).length && mark(c, key)) { c.act({ signal: key }); c.act({ piece: 'cupboard-' + side, do: 'start' }); }
    return true;
  }
  if (t > CUPBOARD.over) return false;
  // They put their shoulders to it, and go with it for the first metre.
  const v = host(c).s.army.view, a = CUPBOARD.waits + 1 - Math.max(0, Math.min(0.75, (t - CUPBOARD.rocks) * 1.9)), at = beside(side, a, k ? 0.42 : -0.42);
  [v.x[i], v.z[i]] = [v.x[i] + (at[0] - v.x[i]) * 0.3, v.z[i] + (at[2] - v.z[i]) * 0.3];
  shoves(c, i, beside(side, -2, 0));
  return true;
}
/** What it does to whoever is on that flight when it comes: down he goes with it, once, and it does not kill anybody who was well. */
export function cupboards(c: C) {
  for (const side of SIDES) {
    const t = since(c, 'hall/cupboard/' + side) - 0.4;
    if (t < 1.8 || t > CUPBOARD.ends + 0.1) continue;
    // From its foot to its head, which is ahead.
    const foot = t < CUPBOARD.over ? CUPBOARD.waits - 1.5 : CUPBOARD.waits - 1.75 - (t - CUPBOARD.over) * 2, head = t < CUPBOARD.over ? foot - 0.4 : foot - TALL, f = FLIGHT[side], s = Math.sin(f.yaw), k = Math.cos(f.yaw);
    for (const p of c.players) {
      const x = p.position[0] - f.x, z = p.position[2] - f.z, a = s * x + k * z, b = k * x - s * z;
      if (!up(p) || p.position[1] < 24.6 || p.position[1] > 27.4 || Math.abs(b) > 0.85 || a > foot || a < head - 0.3 || !mark(c, `hall/cupboard/${side}/${p.id}`)) continue;
      wound(host(c), p, CUPBOARD.harm, beside(side, a + 2, 0));
      knock(p, -s, -k, 4.5, 1.2);
      c.act({ signal: 'hall/cupboard/hit' });
    }
  }
}

// ---- The last door
/** While it is shut the way ends at it. From below the sign stands in front of it, and for whoever is up there on the door itself: then he walks into it, and that is pushing. */
export const before = (c: C, side: Side, p: PlayerState): Vec3 | null => (c.counters['hall/door/' + side] === undefined ? null : through(side, inHut(p) && p.position[1] > ROOF - 0.5 ? 0.45 : -0.75));
/** Seconds one of them has to push. Two push better than one. What is won stays won: he is alone behind it and gets tired, and whoever falls down the stair in between does not begin again. */
export const PUSH = 2.6;
const FALLS = 1.5, ASKS = 3.4, RUNS = 9;
const shutAt = (c: C) => SIDES.find((side) => c.counters['hall/door/' + side] !== undefined);
const swing = (c: C, side: Side, share: number) => openPiece(host(c), 'door-' + side, share);
const roofed = (p: PlayerState) => up(p) && p.position[1] > ROOF - 0.8;
/** Out through a doorway (negative: inside), and to its right. */
const local = (side: Side, p: PlayerState): [number, number] => { const { at, yaw } = DOORWAY[side], x = p.position[0] - at[0], z = p.position[2] - at[2]; return [-x * Math.sin(yaw) - z * Math.cos(yaw), x * Math.cos(yaw) - z * Math.sin(yaw)]; };
/** On the last landing, with four walls round him: that is not the roof yet. */
export const inHut = (p: PlayerState) => SIDES.some((side) => { const [out, right] = local(side, p); return out < 0.15 && out > -7.1 && Math.abs(right) < 2.9; });
/** On the inner side of it, and near enough to lean on it. */
const leaning = (side: Side, p: PlayerState) => { const [out, right] = local(side, p); return roofed(p) && out > -1.8 && out < 0.1 && Math.abs(right) < 1.05; };
function lets(c: C, side: Side) { delete c.counters['hall/door/' + side]; swing(c, side, 1); }
/** He holds it, he is thrown down with it, he asks for his life, he runs. True as long as he is none of the watch any more. */
export function keeper(c: C, i: number, side: Side | null, march: March, mast: Vec3): boolean {
  const g = host(c), n = c.counters, { army } = g.s, v = army.view;
  if (n[DOOR] !== v.id[i]) return false;
  const gone = since(c, 'hall/door/gives');
  if (gone >= 0) {
    if (gone < FALLS) {
      // Whoever has a pose is passed over by the engine, also when he falls. So he falls from here: two and a half metres, on his back.
      const [out, side] = [0.62 + 2.4 * Math.min(1, gone / 0.55) ** 0.6, SIDES[n['hall/door/side']]], [x, , z] = through(side, out, 0.1);
      if (!g.world.blocked(x, v.y[i] + 0.3, z, 0.25, 1)) [v.x[i], v.z[i]] = [x, z];
      [v.anim[i], v.phase[i]] = [anim.knockdown, Math.min(0.99, gone / 0.7)];
      return true;
    }
    const near = c.players.filter(up).sort((a, b) => flat(a.position, [v.x[i], 0, v.z[i]]) - flat(b.position, [v.x[i], 0, v.z[i]]))[0];
    if (gone < FALLS + ASKS) { doing(c, i, 'duck', near?.position); return true; }
    // Nobody has done anything to him. Then he runs, and says it to those at the mast.
    if (mark(c, 'hall/door/runs')) c.act({ signal: 'hall/door/runs' });
    if ((march(c, i, mast, 4.2) || flat([v.x[i], 0, v.z[i]], mast) < 7 || since(c, 'hall/door/runs') > RUNS) && mark(c, 'hall/spared')) c.act({ signal: 'hall/spared' });
    return true;
  }
  const shut = shutAt(c);
  // They have gone somewhere else, or somebody is out on the roof already: then there is nothing left to hold.
  if (!side || c.players.some((p) => roofed(p) && !inHut(p))) { if (shut) lets(c, shut); return false; }
  if (shut && shut !== side) lets(c, shut);
  const stand = through(side, 0.62, 0.1);
  if (!march(c, i, stand, 3.7) && n['hall/door/' + side] === undefined) return true;
  if (n['hall/door/' + side] === undefined) { n['hall/door/' + side] = c.tick; n['hall/door/hp'] = army.hp[i]; swing(c, side, 0); c.act({ signal: 'hall/door/shut' }); }
  const pushing = c.players.filter((p) => leaning(side, p)), level = n['hall/door/level'] ?? 0;
  if (pushing.length) shoves(c, i, through(side, -2)); else doing(c, i, 'salute', through(side, -2));
  if (pushing.length) n['hall/door/level'] = level + (1 + 0.6 * (pushing.length - 1)) / PUSH / 30;
  // It moves under every push, and springs back. That is how one sees that it is a man and not a lock.
  if (pushing.length && (c.tick - n['hall/door/' + side]) % 22 === 0) g.events.push({ type: 'heave', piece: 'door-' + side, what: 'creak', position: [DOORWAY[side].at[0], ROOF + 1, DOORWAY[side].at[2]], energy: 0.2 + 0.15 * level, dust: 0, seed: c.tick });
  if (c.tick % 2 === 0) swing(c, side, pushing.length ? 0.012 + 0.05 * level + 0.035 * Math.max(0, Math.sin((c.tick - n['hall/door/' + side]) * 0.285)) : 0);
  return true;
}
/** Shots through the wood, a charge, or nobody behind it any more: it gives way. */
export function lastDoor(c: C) {
  const g = host(c), n = c.counters, side = shutAt(c);
  if (side) {
    const at = DOORWAY[side].at, i = man(c, DOOR);
    let level = n['hall/door/level'] ?? 0;
    const course = g.world.course!, piece = course.piece('door-' + side);
    // Several pellets can hit the same leaf. Count the shot once, and
    // only when its impact is on the moving door or its handle.
    let shot = false;
    for (const e of g.events) {
      if (e.type === 'shot') shot = e.weapon !== 'knife' && c.players.some(p => p.id === e.shooter && up(p));
      else if (shot && e.type === 'impact' && flat(e.position, at) < 2) {
        const hit = toLocal(course.pose(piece, c.tick), e.position);
        if (course.def.pieces![piece].blocks.some(b => b.surface === e.surface && b.half.every((h, k) => Math.abs(hit[k] - b.at[k]) <= h + 0.01))) {
          level += 0.09;
          shot = false;
        }
      } else if (e.type === 'explosion' && flat(e.position, at) < 4.5 && Math.abs(e.position[1] - ROOF) < 3) level = 1;
    }
    n['hall/door/level'] = level;
    if (level >= 1 || i < 0) {
      mark(c, 'hall/door/gives');
      n['hall/door/side'] = SIDES.indexOf(side);
      delete n['hall/door/' + side];
      c.act({ signal: 'hall/door/gives' });
      g.events.push({ type: 'heave', piece: 'door-' + side, what: 'hit', position: [at[0], ROOF + 1, at[2]], energy: 0.45, dust: 0.1, seed: c.tick });
      if (i >= 0) {
        const { army } = g.s;
        pose(g, i, 'patrol');
        [army.steady[i], army.calm[i]] = [FOREVER, 1];
      }
    }
  }
  const t = since(c, 'hall/door/gives');
  if (t >= 0 && t < 0.4) swing(c, SIDES[n['hall/door/side']], Math.min(1, 0.1 + t * 3));
  else if (t >= 0.4 && mark(c, 'hall/door/open')) swing(c, SIDES[n['hall/door/side']], 1);
  // Somebody has done something to him after all.
  if (t > 0.5 && n['hall/spared'] === undefined && n['hall/door/dead'] === undefined && (man(c, DOOR) < 0 || g.s.army.hp[man(c, DOOR)] < (n['hall/door/hp'] ?? 0))) { mark(c, 'hall/door/dead'); const i = man(c, DOOR); if (i >= 0) pose(g, i, 'flee'); c.act({ signal: 'hall/door/dead' }); }
}
/** Those at the mast see one of theirs on his knees before somebody. They wait how that ends. */
export const waiting = (c: C) => since(c, 'hall/door/gives') >= 0 && c.counters['hall/spared'] === undefined && c.counters['hall/door/dead'] === undefined;
/** He has said it. Whoever is left up there puts his weapon down, and nobody touches it again. */
export function yielded(c: C, groups: string[]): boolean {
  if (c.counters['hall/spared'] === undefined) return false;
  const g = host(c), { army } = g.s, v = army.view;
  for (const name of groups) {
    const k = army.groups.indexOf(name);
    if (k > 0) for (let i = 0; i < v.count; i++) {
      if (army.group[i] !== k || !(army.hp[i] > 0) || v.y[i] < TOP - 1 || army.stun[i]) continue;
      const key = 'hall/yields/' + v.id[i];
      if (c.counters[key] === undefined) { c.counters[key] = army.hp[i]; pose(g, i, 'patrol'); [army.steady[i], army.calm[i]] = [FOREVER, 1]; }
      // Shot at all the same: then they run.
      if (army.hp[i] < c.counters[key]) { pose(g, i, 'flee'); continue; }
      if (cast(c, name).includes(i)) doing(c, i, 'duck', c.players.find(up)?.position);
    }
  }
  return true;
}
