import { fit } from '../../../src/shared/stride.ts';
import type { Piece } from '../../../src/shared/course.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { host, mark, since, user } from './host.ts';
import { cue, flat, move, nearest, on, pressed, rest, squad, up, type C } from './small.ts';
import { unseen } from './army.ts';
import { DOOR, eight, GATE, waved } from './lead.ts';
import { court } from './places.ts';

// They are not lucky. At the end of the lane stands a man with a dog, and one sees him there before anything has happened. Eight people
// who have not washed for four days run past, and the dog lifts its head and puts its nose down. First one hears it, then it is at the gate,
// then it runs. The door of the pool can be shut: then it goes round by the weights. There is bread on their table. It can be killed, if
// that is quick and quiet. A shot is heard by the others.
export const PACK = 'scent';
// On this side of x 615: there the floor has a crack a millimetre wide, and a patrol that puts a foot in it takes the floor for gone and gets up.
const POST: Vec3 = [613, -36.1, 110.8], HOME: Vec3 = [613, -36.1, 106.5];
export const pack = { id: PACK, kind: 'patrol' as const, at: POST, count: [3, 3, 4, 5], units: ['dog', 'dog', 'lantern', 'levy', 'dog'] as UnitId[], calm: true as const, route: [POST, HOME] };
/** Two leaves in the entrance of the pool, 4.6 m wide. They stand folded back along the wall of the lane; 'open' is what the engine calls the other end of the hinge, and there they are shut. */
const Z = 116.05, WIDE = 2.28;
const leaf = (id: string, x: number, side: 1 | -1): Piece => ({ id, at: [x, -36.13, side > 0 ? Z - 0.1 : Z + 0.1], yaw: 0, hinge: side * Math.PI, keys: [], blocks: [{ at: [(side * WIDE) / 2, 1.2, 0], half: [WIDE / 2, 1.18, 0.045], look: 'wood', surface: 'wood' }] });
export const LEAVES: Piece[] = [leaf('leafWest', 594.7, -1), leaf('leafEast', 599.3, 1)];
/** Where one takes hold of it, on the inside, and out of the way of whoever waves. */
export const LEAF: Vec3 = [595.1, -34.9, 116.9];
/** Their bread, on the table in the middle of the hall. */
export const BREAD: Vec3 = court(0.6, 0.95, -0.9);
/** So long after the last of them is in the pool, and at the latest: whoever stands about in the hall is found there. */
const WINDS = 1.5, LATEST = 45, STARTS = 2, SNIFFS = 1.8, CALLS = 2.5, AGAIN = 9, EATS = 14;
const SIDE: Vec3[] = [[614.6, -36.1, 113.4], [614.6, -36.1, 127], [604, -36.1, 122.6]];
export const shut = (c: C) => c.counters['leaf/shut'] === 1;
const swings = (c: C, to: boolean) => { if (shut(c) === to) return; if (to) c.counters['leaf/shut'] = 1; else delete c.counters['leaf/shut']; for (const l of LEAVES) c.act({ piece: l.id, do: to ? 'open' : 'shut' }); cue(c, to ? 'leaf/shut' : 'leaf/opens'); };

/** They have come so far that the door is behind them. */
const within = (p: Vec3) => p[2] > Z + 0.6 && p[2] < 152;
function goes(c: C, way: Vec3[], calm = false) {
  const q = squad(c, PACK), { land } = host(c);
  if (!q) return;
  const stops = way.map((p) => land.near(p, 5)).filter((i) => i >= 0);
  if (stops.length) Object.assign(q, { going: 'walk', stops, stop: 0, way: [], done: 0, pause: 0, calm });
}
const stands = (c: C, q: { pause: number }, seconds: number) => { q.pause = c.counters['scent/stands'] = c.tick + seconds * 30; };
/** After it with everything it has. Only the man who holds it still walks on two legs. */
const runs = (c: C) => { const q = squad(c, PACK); if (q && !q.awake) { Object.assign(q, { going: 'march', way: [], done: 0, pause: 0, stop: 0, calm: false }); c.counters['scent/last'] = c.tick; } };

/** Those who heard him: first from behind, and then those who had been sent round the house. Later than that the last door is open, or it has been dealt with. */
function comes(c: C, n: number) {
  const more = c.players.length - 1, inside = c.counters['scent/in'] === 1;
  const units: UnitId[] = n ? ['levy', 'crossbowman', ...(more ? ['levy' as const] : []), ...(more > 1 ? ['hookman' as const, 'levy' as const] : [])] : ['levy', 'spearman', 'levy', ...(more ? ['manAtArms' as const] : []), ...(more > 1 ? ['levy' as const, 'spearman' as const] : [])];
  c.act({ send: units, from: inside === (n === 0) ? 'weights' : 'pool', group: 'called/scent' + n });
}
export function scent(c: C) {
  const k = c.counters, { s } = host(c), a = s.army, v = a.view, q = squad(c, PACK);
  if (since(c, 'scent/calls') > AGAIN && !c.used('bar') && mark(c, 'scent/again')) comes(c, 1);
  // ---- The bread and the door, whether there still is a dog or not.
  if (pressed(c, 'bread') && mark(c, 'bread/have')) { cue(c, 'bread/have'); k['bread/by'] = (user(c, 'bread') ?? nearest(c, BREAD))?.id ?? 0; }
  on(c, 'bread', k['bread/have'] === undefined);
  const folk = eight.flatMap((id) => { const h = c.person(id); return h ? [h.position] : []; });
  const clear = ![...folk, ...up(c).map((p) => p.position)].some((p) => p[0] > 592 && p[0] < 602 && p[2] > Z - 2.8 && p[2] < Z + 0.5);
  if (pressed(c, 'leaf') && !(since(c, 'leaf/at') >= 0 && since(c, 'leaf/at') < 1.5)) { k['leaf/at'] = c.tick; swings(c, !shut(c)); }
  // Nobody shuts it in the face of those who are still running for it.
  const behind = folk.length > 0 && waved(c) > 0 && folk.every((p) => p[2] > Z + 0.6);
  if (behind) mark(c, 'out/in');
  on(c, 'leaf', !c.used('bar') && clear && (shut(c) || behind));
  // They have to get back that way, and fast.
  if (c.used('bar')) swings(c, false);
  const alive: number[] = [];
  if (q) for (let i = q.first; i < q.first + q.count; i++) if (a.hp[i] > 0) alive.push(i);
  // It lifts its head when they run past the end of the lane.
  if (waved(c) === 1 && since(c, 'out/waved') > 0.8 && q && !q.awake && mark(c, 'scent/lifts')) cue(c, 'scent/lifts');
  if (!q || !alive.length) { if (k['scent'] !== undefined && mark(c, 'scent/over')) cue(c, 'scent/over'); return on(c, 'throw', false); }
  const at: Vec3 = [v.x[alive[0]], v.y[alive[0]], v.z[alive[0]]], by = up(c).find((p) => p.id === k['bread/by']) ?? up(c)[0];
  // ---- Bread, thrown to it. For as long as he eats he is a dog like any other, and then he has forgotten whose shoes they were.
  const fed = since(c, 'bread/thrown');
  const holds = k['bread/have'] !== undefined && fed < 0 && !!by && k['scent'] !== undefined && flat(by.position, at) < 17;
  if (holds && c.tick % 3 === 0) move(c, 'throw', [by.position[0], by.position[1] + 1.1, by.position[2]]);
  on(c, 'throw', holds);
  if (pressed(c, 'throw') && by && fed < 0) {
    mark(c, 'bread/thrown');
    const x = (at[0] - by.position[0]) * 0.55, z = (at[2] - by.position[2]) * 0.55;
    [k['bread/x'], k['bread/y'], k['bread/z']] = [by.position[0] + x, by.position[1], by.position[2] + z];
    cue(c, 'bread/thrown');
    rest(c, PACK);
    c.act({ group: PACK, pose: 'patrol' });
    goes(c, [[k['bread/x'], k['bread/y'], k['bread/z']]], true);
  }
  if (fed >= 0) {
    const to: Vec3 = [k['bread/x'], k['bread/y'], k['bread/z']];
    if (q.awake) return;
    if (k['bread/eats'] === undefined && (flat(at, to) < 1.7 || fed > 6)) { mark(c, 'bread/eats'); cue(c, 'scent/eats'); }
    if (since(c, 'bread/eats') >= 0 && since(c, 'bread/eats') < EATS) q.pause = Math.max(q.pause, c.tick + 5);
    if (since(c, 'bread/eats') > EATS && mark(c, 'scent/home')) { cue(c, 'scent/over'); goes(c, [HOME, POST], true); }
    return;
  }
  // ---- Somebody has touched it, or it has somebody. The man shouts for the others, unless it was over before he had breath for it.
  if (q.awake || alive.some((i) => !v.pose[i])) {
    mark(c, 'scent');
    if (mark(c, 'scent/up')) cue(c, 'scent/up');
    const loud = up(c).some((p) => c.posture(p.id) === 'fire');
    if ((loud || since(c, 'scent/up') > CALLS) && mark(c, 'scent/calls')) {
      cue(c, 'scent/calls');
      k['scent/in'] = within(at) ? 1 : 0;
      comes(c, 0);
    }
    return;
  }
  // ---- Until then he only stands there, and one can see him.
  if (k['scent'] === undefined) {
    if (!(waved(c) > 1 || since(c, 'out/in') > WINDS) && c.elapsed < LATEST) return;
    mark(c, 'scent');
    cue(c, 'scent/hears');
    q.calm = false;
    q.pause = c.tick + STARTS * 30;
  }
  if (since(c, 'scent') < STARTS) return;
  if (mark(c, 'scent/goes')) goes(c, [GATE]);
  // It pulls. The man behind it does not stop to listen to every shot.
  if (q.going === 'walk' && q.way.length && c.tick >= (k['scent/stands'] ?? 0)) { q.pause = Math.min(q.pause, c.tick); q.done += (fit(1.2) * 0.38) / 30; }
  const t = since(c, 'scent'), nose = flat(at, GATE) < 5;
  if (nose && mark(c, 'scent/gate')) { cue(c, 'scent/gate'); stands(c, q, SNIFFS); }
  if (since(c, 'scent/gate') < SNIFFS && t < 26) return;
  if (within(at) || (at[0] > 600 && at[2] > 119)) { if (mark(c, 'scent/runs')) { cue(c, 'scent/runs'); runs(c); } return; }
  if (!shut(c)) { if (mark(c, 'scent/on')) { cue(c, 'scent/runs'); runs(c); } return; }
  // Shut. It stands up against it, and then it knows another way.
  if (mark(c, 'scent/door')) { delete k['scent/on']; goes(c, [[597, -36.1, Z - 1.6]]); }
  if (flat(at, [597, 0, Z - 1.6]) < 1.8 && mark(c, 'scent/claws')) { cue(c, 'scent/claws'); stands(c, q, 4); }
  if ((since(c, 'scent/claws') > 4 || since(c, 'scent/door') > 12) && mark(c, 'scent/round')) goes(c, [...SIDE, DOOR]);
}
/** Later acts: whoever of them has nothing to do with us goes. */
export function lost(c: C) {
  swings(c, false);
  for (const id of ['bread', 'leaf', 'throw']) on(c, id, false);
  const q = squad(c, PACK), { army } = host(c).s, v = army.view;
  if (c.tick % 15 || !q || q.awake) return;
  for (let i = q.first; i < q.first + q.count; i++) if (army.hp[i] > 0 && unseen(c, v.x[i], v.y[i], v.z[i])) c.retire(v.id[i]);
}
