import { toLocal, toWorld, type Block, type Key, type Piece, type Pose } from '../../../src/shared/course.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { calm, cue, flat, on, pressed, up, type C } from '../06-home-court/small.ts';
import { areas, LAKE, ROPE, TOWER } from './places.ts';
import { hush } from './quiet.ts';
import { call, calls, descend, FRIENDS, talks } from './call.ts';
import { say, still, told } from './talk.ts';

// The old sky ride. Three Brothers took it on New Year's Eve because it looked like the way up, and it has been hanging out there with
// them ever since: it only moves when there is weight on this side. The old man keeps a lamp for them, so that they see where home is.
// Two ways to put it out. Go and be the weight. Or shoot an old man, and then they hang there in the dark.

const wood = { surface: 'wood', look: 'wood' } as const, steel = { surface: 'metal', look: 'steel' } as const;
/** Metres of the platform over the ground at its foot. */
export const HIGH = 5.6;
const slab = (x0: number, x1: number, z0: number, z1: number, top: number): Block => ({ at: [(x0 + x1) / 2, top - 0.08, (z0 + z1) / 2], half: [(x1 - x0) / 2, 0.08, (z1 - z0) / 2], ...wood });
/** A landing, boarded up down to the ground. */
const solidTo = (x0: number, x1: number, top: number): Block => ({ at: [(x0 + x1) / 2, top / 2 - 0.4, 6.35], half: [(x1 - x0) / 2, top / 2 + 0.4, 1.65], ...wood });
/** Tops of the landings, and in front of each a crate that somebody has put there since: a full pull up is more than an old man manages. */
const STEPS = [1.7, 3.3, 4.9];
const CRATES: [x: number, top: number][] = [[5.15, 0.85], [2.1, 2.5], [-0.9, 4.1]];
/** The whole way up, in the order in which one stands on it: across, and how high. */
const STAIR: [x: number, top: number][] = [CRATES[0], [3.5, STEPS[0]], CRATES[1], [0.5, STEPS[1]], CRATES[2], [-2.8, STEPS[2]]];
/** The stairs are gone, and what held them is not: three landings, each as high as somebody can pull himself up. */
export const tower: Piece = {
  id: 'tower', at: TOWER, yaw: ROPE, keys: [],
  blocks: [
    slab(-4.5, 4.5, 0, 4.6, HIGH), solidTo(1.5, 4.5, STEPS[0]), solidTo(-1.5, 1.5, STEPS[1]), solidTo(-4.5, -1.5, STEPS[2]),
    ...CRATES.map(([x, top], i): Block => ({ at: [x, top - 0.45, 6.3], half: [i ? 0.6 : 0.65, 0.45, 0.75], ...wood })),
    // The house of the engine under it, nailed up since the fall.
    { at: [0, HIGH / 2 - 0.5, 2.45], half: [4.4, HIGH / 2 + 0.2, 2.35], ...wood },
    // A rail on both sides and at the back, open where one comes up and where the cabins stand.
    ...[-4.45, 4.45].map((x): Block => ({ at: [x, HIGH + 0.95, 2.5], half: [0.05, 0.05, 2.5], ...steel })),
    { at: [1.5, HIGH + 0.95, 4.5], half: [3, 0.05, 0.05], ...steel },
    { at: [0, STEPS[1] + 0.95, 7.95], half: [1.5, 0.05, 0.05], ...steel }, { at: [-3, STEPS[2] + 0.95, 7.95], half: [1.5, 0.05, 0.05], ...steel }, { at: [-4.45, STEPS[2] + 0.95, 6.5], half: [0.05, 0.05, 1.5], ...steel },
    ...[-3.6, 0, 3.6].map((x): Block => ({ at: [x, HIGH + 0.95, 0.05], half: [0.75, 0.05, 0.05], ...steel })),
    // The wheel with the rope on it.
    { at: [0, HIGH + 3.1, 1], half: [1.7, 0.08, 0.9], ...steel }, { at: [0, HIGH + 1.6, 1.9], half: [0.12, 1.6, 0.12], ...steel },
  ],
};
/** Metres from here to the mast in the lake, how far the rope hangs through, and how far apart the two cabins pass. */
export const SPAN = 112;
const SAG = 3.7, SIDE = 1.65;
/** Out: seconds until the rope slips and they hang side by side, until it takes hold again, and until they are at the mast. */
export const GO = { slips: 19, holds: 27, there: 39 };
/** And back, wound by hand. */
export const HOME = 20;
/** The way of a cabin over the lake. `from` and `to` in shares of it, 0 is here. Six stretches, because a rope is not a line. */
function way(t0: number, t1: number, from: number, to: number): Key[] {
  // The first and the last stretch are half as long as the others: a rope that has got going at the end of one goes on just as fast in the next.
  return Array.from({ length: 6 }, (_, i) => {
    const k = i === 5 ? 1 : (i + 0.5) / 5, u = from + (to - from) * k, fx = Math.sin(ROPE), fz = Math.cos(ROPE);
    return { t: t0 + (t1 - t0) * (i + 1) / 6, move: [-fx * SPAN * u, -4 * SAG * u * (1 - u), -fz * SPAN * u] as Vec3, turn: [0, (i % 2 ? 1 : -1) * 0.02 * (i < 5 ? 1 : 0), 0] as Vec3, ease: i === 0 ? 'fall' : i === 5 ? 'stop' : 'linear' };
  });
}
/** The other one goes the same way the other way round. It was built where it hangs, out at the mast. */
const back = (keys: Key[]): Key[] => keys.map((k) => ({ ...k, move: [k.move![0] + Math.sin(ROPE) * SPAN, k.move![1], k.move![2] + Math.cos(ROPE) * SPAN] }));
const out = (from: number, to: number) => {
  const mid = (from + to) / 2, hang = way(0, GO.slips, from, mid), last = hang[5];
  // It hangs, and swings.
  const swing: Key[] = [0.05, -0.05, 0.035, -0.02].map((roll, i) => ({ t: GO.slips + 1.6 * (i + 1), move: last.move, turn: [0, roll / 2, roll] }));
  return [...hang, ...swing, { t: GO.holds, move: last.move }, ...way(GO.holds, GO.there, mid, to)];
};
const cabin = (id: string, side: number, u: number, keys: Key[], then: Key[]): Piece => ({
  id, at: toWorld({ r: turn(ROPE), p: TOWER }, [side, HIGH, -1.5 - SPAN * u]), yaw: ROPE, keys, then: { keys: then },
  blocks: [
    { at: [0, -0.08, 0], half: [1, 0.08, 1.4], ...wood },
    // Waist high round three sides. The fourth is where one gets in.
    ...[-0.97, 0.97].map((x): Block => ({ at: [x, 0.55, 0], half: [0.04, 0.5, 1.4], ...steel })), { at: [0, 0.55, -1.37], half: [1, 0.5, 0.04], ...steel },
    // And a rail at the chest, or whoever hops in there for fun goes over the side into the lake.
    ...[-0.97, 0.97].map((x): Block => ({ at: [x, 1.36, 0], half: [0.03, 0.04, 1.4], ...steel })), { at: [0, 1.36, -1.37], half: [1, 0.04, 0.03], ...steel },
    { at: [0, 2.35, 0], half: [1.05, 0.05, 1.45], ...steel }, { at: [0, 2.65, 0], half: [0.05, 0.3, 0.05], ...steel },
    ...[-0.94, 0.94].flatMap((x) => [-1.34, 1.34].map((z): Block => ({ at: [x, 1.2, z], half: [0.035, 1.15, 0.035], ...steel }))),
  ],
  cues: [{ t: 0, what: 'creak', energy: 0.4, dust: 0 }, { t: GO.slips, what: 'crack', at: [0, 2.4, 0], energy: 0.5, dust: 0 }, { t: GO.slips + 1, what: 'creak', at: [0, 2.4, 0], energy: 0.5, dust: 0 }, { t: GO.holds, what: 'creak', at: [0, 2.4, 0], energy: 0.4, dust: 0 }],
});
function turn(yaw: number) { const a = Math.cos(yaw), b = Math.sin(yaw); return [a, 0, -b, 0, 1, 0, b, 0, a]; }
/** Two ropes, a chord for every stretch of the way, and the mast they go round out there. */
const chords = 12, hangs = (u: number) => HIGH + 2.95 - 4 * SAG * u * (1 - u), out_ = (u: number) => -1.5 - SPAN * u;
const ropes: Piece = {
  id: 'ropes', at: TOWER, yaw: ROPE, keys: [],
  blocks: [
    ...[-SIDE, SIDE].flatMap((x) => Array.from({ length: chords }, (_, i): Block => {
      const a = i / chords, b = (i + 1) / chords, up = hangs(b) - hangs(a), long = out_(a) - out_(b);
      return { at: [x, (hangs(a) + hangs(b)) / 2, (out_(a) + out_(b)) / 2], half: [0.03, 0.03, Math.hypot(up, long) / 2 + 0.03], pitch: Math.atan2(up, long), ...steel };
    })),
    { at: [0, 1.5, out_(1) - 1.9], half: [0.22, 7.6, 0.22], ...steel }, { at: [0, HIGH + 3.1, out_(1) - 1], half: [1.75, 0.08, 1.1], ...steel },
  ],
};
export const cabins: Piece[] = [
  ropes,
  cabin('ours', -SIDE, 0, out(0, 1), way(0, HOME, 1, 0)),
  // The bar behind whoever has got in. It comes down when it goes, and up again when it is back.
  { id: 'bar', on: 'ours', at: [0, 2.3, 1.37], blocks: [0, 0.54].map((y): Block => ({ at: [0, y, 0], half: [0.94, y ? 0.04 : 0.1, 0.04], ...steel })), keys: [{ t: 0.5, move: [0, -1.5, 0], ease: 'slam' }], then: { keys: [{ t: 0.6, move: [0, 0, 0] }] } },
  cabin('theirs', SIDE, 1, back(out(1, 0)), back(way(0, HOME, 0, 1))),
];
export const poseOf = (c: C, id: string): Pose => { const w = host(c).world.course!; return w.pose(w.piece(id), host(c).s.time); };
const spot = (x: number, y: number, z: number): Vec3 => toWorld({ r: turn(ROPE), p: TOWER }, [x, y, z]);
export const LEVER: Vec3 = spot(-SIDE, HIGH + 0.9, -2.5);
export const DECKED = [spot(3.4, HIGH, 1.6), spot(3.5, HIGH, 2.9), spot(2.4, HIGH, 4)];
/** Seconds they need from their cabin to there. */
export const OUTSIDE = 1.6;
export const FOOT: Vec3 = spot(3, 0, 9);

const aboard = (c: C, p: PlayerState) => { const { p: at } = poseOf(c, 'ours'); return flat(p.position, at) < 1.9 && Math.abs(p.position[1] - at[1]) < 1.6; };
/** With both feet in it, and not only at its door. */
const inside = (c: C, p: PlayerState) => { const [x, y, z] = toLocal(poseOf(c, 'ours'), p.position); return Math.abs(x) < 1 && Math.abs(z) < 1.45 && Math.abs(y) < 1.6; };
/** Friends on the stairs or on the platform get this long, anew with each one who gets in and with every step somebody comes nearer: the crates take one at a time. Longer, and whoever is in gets bored and climbs out. Nobody is waited for who is further off. */
const WAITS = 10;
/** What the old man wants. He has his hand on the hood, and shows with the other. */
export function wants(c: C) {
  const k = c.counters, man = calm(c, 'keeper');
  if (k['keeper/gone'] === undefined && since(c, 'keeper') > 1 && !man) { mark(c, 'keeper/gone'); if (since(c, 'cable/there') < 0) { cue(c, 'keeper/gone'); } }
  if (since(c, 'keeper/gone') > 0.8 && k['cable/goes'] === undefined && since(c, 'cable/there') < 0) say(c, 'dark', { fresh: 4 });
  if (!man || k['cable/goes'] !== undefined) return;
  if (up(c).some((p) => flat(p.position, man.at) < 7) && mark(c, 'keeper/shows')) { cue(c, 'keeper/shows'); quiet(c); }
  if (since(c, 'keeper/shows') > 0.6) say(c, 'home', { fresh: 99 });
  if (told(c, 'home')) say(c, 'cable', { fresh: 99 });
}
export const asksUs = (c: C) => since(c, 'say/cable') > 2 || since(c, 'keeper/shows') > 10 || c.counters['keeper/gone'] !== undefined;

/** The two boats in the narrows have learnt it as well: no sound, and a hand over the lamp. */
const quiet = (c: C) => hush(c, ['gate0', 'gate1']);
export function rides(c: C) {
  const k = c.counters;
  on(c, 'lever', k['cable/goes'] === undefined && k['keeper/gone'] === undefined && up(c).some(p => aboard(c, p)));
  // It only goes with somebody in it. That is all that is wrong with it.
  if (pressed(c, 'lever') && k['cable/goes'] === undefined && up(c).some((p) => aboard(c, p))) { mark(c, 'cable/pulled'); cue(c, 'cable/pulled'); }
  const pulled = since(c, 'cable/pulled');
  if (pulled >= 0 && k['cable/goes'] === undefined) {
    const seats = up(c).filter((p) => inside(c, p)).length;
    // Another one in, or another step higher on the stairs than anybody behind them has been.
    const come = seats * 100 + up(c).reduce((sum, p) => sum + (inside(c, p) || flat(p.position, TOWER) > 9 ? 0 : Math.max(0, Math.floor((p.position[1] - TOWER[1]) / 0.8))), 0);
    if (come > (k['cable/seats'] ?? 0)) { k['cable/pulled'] = c.tick; k['cable/seats'] = come; }
    // Whoever is on the stairs is waited for. With two in it already, whoever is still on the ground is not: there is something for him to do down there.
    const late = up(c).some((p) => flat(p.position, TOWER) < 14 && !p.swimming && !inside(c, p) && (seats < 2 || p.position[1] > TOWER[1] + 1));
    if (!up(c).some((p) => aboard(c, p))) delete k['cable/pulled'];
    else if (late && since(c, 'cable/pulled') < WAITS) {
      if (pulled > 0.3) say(c, 'room', { fresh: 4 });
      // The arrow is up here with the first of them. Whoever is still at the foot is told.
      if (pulled > 3 && up(c).some((p) => flat(p.position, TOWER) < 14 && p.position[1] < TOWER[1] + 1)) say(c, 'idleRide', { fresh: 6 });
    }
    else mark(c, 'cable/goes');
  }
  if (k['cable/goes'] === c.tick) {
    cue(c, 'cable/goes');
    quiet(c);
    c.act({ piece: 'bar', do: 'start' }); c.act({ piece: 'ours', do: 'start' }); c.act({ piece: 'theirs', do: 'start' }); }
  if (k['cable/goes'] === undefined) climbs(c);
  const t = since(c, 'cable/goes');
  if (t < 0) return;
  const riding = up(c).some((p) => aboard(c, p));
  if (t > 4 && riding) say(c, 'goes', { fresh: 6 });
  if (t > GO.slips && mark(c, 'cable/slips')) cue(c, 'cable/slips');
  if (t > GO.slips + 0.8 && riding) say(c, 'meets', { fresh: 1 });
  // The third time, and the first time all of it. It is right below them and longer than the rope is high.
  if (t > GO.slips + 4.6 && mark(c, 'cable/whole')) { still(c, 4.2); const at = poseOf(c, 'ours').p; k['deep/x'] = at[0]; k['deep/z'] = at[2]; c.act({ moveProp: 'taken', at: [at[0], LAKE, at[2]] }); cue(c, 'deep/whole'); }
  if (t > GO.slips + 9 && riding) say(c, 'whole', { fresh: 4 });
  if (t > GO.holds && mark(c, 'cable/holds')) cue(c, 'cable/holds');
  if (t > GO.there + 0.5 && mark(c, 'cable/there')) {
    cue(c, 'cable/there');
  }
  // They step out of their cabin (the stage draws that), and are men like any other where they stop.
  if (since(c, 'cable/there') > OUTSIDE && mark(c, 'cable/out')) {
    for (const at of DECKED) c.act({ spawn: { unit: 'lantern', at: [at[0], at[1] + 0.05, at[2]], group: 'home', pose: 'guard', wakes: 'hurt', fixed: true, yaw: ROPE, contingent: 'lantern' } });
  }
  const h = since(c, 'cable/there');
  if (h > 1.2 && riding) say(c, 'leaves', { fresh: 1.5 });
  // Nobody has to tell them. They go to the wheel.
  if (h > 6.5 && mark(c, 'cable/back')) {
    cue(c, 'cable/back');
    c.act({ group: 'home', pose: 'work' });
    c.act({ piece: 'ours', do: 'then' });
    c.act({ piece: 'theirs', do: 'then' });
  }
  if (since(c, 'cable/back') > 0.8 && riding) say(c, 'winds', { fresh: 2 });
  if (since(c, 'cable/back') > HOME && mark(c, 'cable/home')) { cue(c, 'cable/home'); c.act({ piece: 'bar', do: 'then' }); c.act({ group: 'home', pose: 'spectate' }); }
}
/** The lamp, while the cabin is out: see call.ts. With friends he is heard before anybody has climbed up, and whoever stays below has the lamp to
 *  himself for as long as it takes. When all have gone it waits, and they hear the knocking on the way back, as somebody does who is alone: from
 *  up there one sees who it is and where one has to run. */
const below = (c: C) => up(c).some((p) => !aboard(c, p) && flat(p.position, areas.lamp.center) < 45 && !(flat(p.position, TOWER) < 9 && p.position[1] > TOWER[1] + 1));
export function meanwhile(c: C) {
  const down = below(c), back = since(c, 'cable/back') > HOME - 12;
  if (c.players.length > 1 && down && told(c, 'cable')) calls(c, FRIENDS);
  if (back && !down) descend(c);
  call(c, down || back);
  talks(c);
}
/** Everybody who can be home is home. */
export const home = (c: C) => (c.counters['keeper/gone'] !== undefined && c.counters['cable/goes'] === undefined) || since(c, 'cable/home') > 0.5 || (since(c, 'cable/there') > 1 && !up(c).some((p) => aboard(c, p)));
/** Up to the empty cabin, and then in it for as long as somebody is. Nobody in it needs an arrow, so whoever has stayed below has it: the lamp. */
export const wayUp = (c: C): Vec3 | null => (c.counters['cable/goes'] !== undefined && below(c) ? areas.lamp.center : c.counters['cable/goes'] !== undefined ? (up(c).some((p) => aboard(c, p)) ? [poseOf(c, 'ours').p[0], poseOf(c, 'ours').p[1] + 0.1, poseOf(c, 'ours').p[2]] : null) : step(c));
/** One landing after the other: whoever stands right under the cabin sees no way up from there. As far as the first of them has got, and not
 *  back down for a hop. All of them see the same arrow, and whoever waits in the cabin would follow it out again. */
function climbs(c: C) {
  const k = c.counters, p = up(c).filter((q) => flat(q.position, TOWER) < 16).sort((a, b) => b.position[1] - a.position[1])[0];
  if (!p) { delete k['cable/landing']; return; }
  if (p.stance === 'air' || p.stance === 'mantle') return;
  const y = p.position[1] - TOWER[1], next = STAIR.findIndex(([, top]) => y < top - 0.2);
  const high = next < 0 ? STAIR.length : next;
  // He has slipped, and nobody else is up there: after two seconds it comes down to him, or it would hang in the air over his head.
  if (high >= (k['cable/landing'] ?? 0)) { k['cable/landing'] = high; k['cable/high'] = c.tick; }
  else if (since(c, 'cable/high') > 2) k['cable/landing'] = high;
}
function step(c: C): Vec3 {
  const k = c.counters['cable/landing'];
  if (k === undefined) return FOOT;
  const next = STAIR[k];
  return next ? toWorld({ r: turn(ROPE), p: TOWER }, [next[0], next[1] + 0.02, 6.3]) : LEVER;
}
