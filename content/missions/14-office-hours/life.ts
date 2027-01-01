import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import { UNITS, WEAPONS } from '../../../src/shared/constants.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { lure, stepTo } from '../../../src/sim/lure.ts';
import { pose, poses } from '../../../src/sim/roles.ts';
import { anim } from '../../../src/sim/state.ts';
import { fit } from '../../../src/shared/stride.ts';
import { host, mark, reach, since } from '../06-home-court/host.ts';
import { bang, cast, doing, engage, hurt, leave, one, play, rise, round, seen, tell, type Step } from '../10-epiphany/cast.ts';
import { flat, slots } from '../10-epiphany/trial.ts';
import { areas, targets } from './places.ts';
import { rest } from './bench.ts';
import { way, wayMen } from './way.ts';
import { fired } from './works.ts';

// Ten small things that go on in these offices whether anybody comes or not. docs/LIFE.md says what they are for, NOTES.md has a line for
// each. An army that has found paper: it queues, stamps, counts and does as the sign says. Three of the ten stand around the gun, and
// each of them is a way to be done with it without a fight. The men are the groups life/<id>, the clock is the tick, all memory is in the
// saved counters, and whatever the picture has to know is said once as a signal life/<id>/<what>. src/client/stage/missions/14-life.ts
// draws what they have in their hands.
type C = MissionContext;
const by = ([x, y, z]: Vec3, dx: number, dz: number): Vec3 => [x + dx, y, z + dz];
const has = (c: C, key: string) => c.counters[key] !== undefined;
/** Two seconds of `now` after `key` was marked, and the like. */
const within = (c: C, key: string, seconds: number) => { const t = since(c, key); return t >= 0 && t < seconds; };
/** Broken off for good. True in the tick in which it happens. */
const ends = (c: C, id: string, when: boolean) => when && !has(c, `life/${id}/over`) && (tell(c, `life/${id}/over`), true);
const val = (c: C, key: string) => c.counters[key] ?? 0;
/** His own scene is over. After the shot he does not fight but runs with everybody else, until regroup() in works.ts brings them back. */
function frees(c: C, i: number, as: 'join' | 'guard' = 'join') {
  const g = host(c), a = g.s.army, away = fired(c) && has(c, 'regroup');
  if (away && a.view.pose[i] === poses.indexOf('flee')) return;
  a.steady[i] = 0;
  pose(g, i, away ? 'flee' : as);
}
const over = (c: C, id: string) => has(c, `life/${id}/over`);
/** Seconds since its prop was used, or -1. */
const used = (c: C, id: string) => { if (c.used(`life/${id}`)) mark(c, `life/${id}/used`); return since(c, `life/${id}/used`); };
/** Somebody comes near and is looked at. Not again before `rest` seconds have passed. */
function met(c: C, id: string, at: Vec3, r: number, rest: number) {
  const key = `life/${id}/met`, t = since(c, key);
  if ((t < 0 || t > rest) && seen(c, at, r)) { c.counters[key] = c.tick; c.act({ signal: key }); return 0; }
  return t < 0 ? Infinity : t;
}
/** Is it being offered? Never while something big is going on, and never when it is over. */
function offer(c: C, id: string, on: boolean) {
  const q = c.prop(id), want = on && (!c.big || c.big === 'over') && !c.used(id);
  if (q && q.active !== want) c.act({ setProp: id, active: want });
}
/** Whoever has a walk of more than a few steps before him goes round corners. True when he is there. */
function goes(c: C, i: number, to: Vec3, pace = 1.6) {
  const g = host(c), v = g.s.army.view, d = Math.hypot(to[0] - v.x[i], to[2] - v.z[i]);
  if (d < 0.35) return true;
  stepTo(g, i, to, Math.min(d, pace / 30), 2);
  [v.pose[i], v.anim[i]] = [poses.indexOf('patrol'), anim.walk];
  v.phase[i] = (v.phase[i] + 0.036) % 1;
  return false;
}
const living = (c: C, group: string) => slots(c, group).filter((i) => host(c).s.army.hp[i] > 0);

// ---- 1. Ingram, inside the courtyard doors. An engineer has taken a printer apart to the last screw and laid it out in order of size.
export const PARTS: Vec3 = [-638, 4.83, 204], SCREW: Vec3 = [-641.4, 4.83, 199.4], STACK: Vec3 = [-635.4, 4.83, 206.4];
/** Along the front row. The sizes go down towards the courtyard. */
const row = (k: number): Vec3 => by(PARTS, -1.5 + k, 1.25);
const NEXT = by(STACK, -0.75, -0.6), OUT_OF_IT: Vec3[] = [[-642.6, 4.83, 204], [-645.4, 4.83, 204.4], [-645.4, 4.83, 210], [-647, 4.83, 213.2]];
const PRINTER = 46;
function printer(c: C) {
  const id = 'printer', [t] = round(c, 'life/printer/clock', PRINTER), who = 'life/' + id;
  offer(c, who, !over(c, id));
  if (!over(c, id)) {
    // On tiptoe one gets across. Whoever runs through it has ordered it anew.
    const feet = c.players.some((p) => p.health > 0 && Math.abs(p.position[1] - PARTS[1]) < 1.2 && Math.abs(p.position[0] - PARTS[0]) < 1.7 && Math.abs(p.position[2] - PARTS[2]) < 0.95 && Math.hypot(p.velocity[0], p.velocity[2]) > fit(3.2));
    ends(c, id, feet || hurt(c, who) || bang(c, PARTS, 15));
  }
  if (over(c, id)) {
    // Six days of work. He cannot get up at once.
    if (since(c, 'life/printer/over') < 3.4) { for (const [k, i] of cast(c, who).entries()) doing(c, i, k ? 'stand' : 'duck', PARTS); return; }
    leave(c, who, OUT_OF_IT, 3);
    return;
  }
  if (used(c, id) > 5 && mark(c, 'life/printer/box')) c.act({ reward: 'ammo', at: by(PARTS, -1.9, 1.9) });
  const look = met(c, id, PARTS, 5.5, 14), guest = c.nearest(PARTS)?.position, whole = used(c, id);
  if (whole >= 0 && whole < 9) {
    // It has been under the door all the time. The box is yours.
    play(c, who, 0, [[0, 'stand', undefined, guest], [0.8, 'cheer', undefined, guest], [3.4, 'work', by(PARTS, -1.9, 1.35), by(PARTS, -1.9, 2.4)], [6.5, 'salute', undefined, guest]], whole);
    play(c, who, 1, [[0, 'cheer', undefined, PARTS]], whole);
    return;
  }
  if (look < 2.2) { cast(c, who).forEach((i, k) => doing(c, i, k ? 'stand' : 'point', k ? guest : PARTS)); return; }
  const found = whole >= 0;
  play(c, who, 0, [[0, 'kneel', row(0), PARTS], [6, 'work', row(1), PARTS], [12, 'kneel', row(2), PARTS], [18, 'work', row(3), PARTS], [24, 'point', undefined, PARTS],
    // One is missing. He counts again, he looks under the next machine, and he counts again.
    [30, found ? 'cheer' : 'stand', undefined, PARTS], [33, found ? 'salute' : 'kneel', by(STACK, -1.1, 0.6), STACK], [40, 'stand', row(1.5), PARTS]], t);
  // The next machine has been waiting its turn since noon.
  play(c, who, 1, [[0, 'sit', NEXT, PARTS], [25, 'stand', by(NEXT, -0.5, -0.5), PARTS], [31, 'sit', NEXT, PARTS]], t);
}

// ---- 2. The gun. Somebody has sat beside it all night and worked out where it has to point. A wedge under the platform holds it there.
export const WEDGE: Vec3 = [-731.3, 15.8, 78.3], SUMS: Vec3 = [-730.4, 15.56, 79.8];
/** Until the barrel rests on the powder wagons, in ticks of the hoist, and how many seconds it takes to roll there by itself. */
const REST = (targets[0].from + 1.2) * 30, ROLL = 13;
function wedge(c: C) {
  const n = c.counters, open = c.id === 'gun' && !fired(c), out = c.used('life/wedge'), split = c.used('life/peg');
  // Whoever starts the hoist drags it out anyway.
  if (has(c, 'gun/first') && !out && !split) tell(c, 'life/wedge/over');
  offer(c, 'life/wedge', open && !split && !over(c, 'wedge'));
  offer(c, 'life/peg', open && !out && !over(c, 'wedge'));
  if (!out && !split) return;
  // A shot does the same, and everybody hears three tons of bronze go round.
  if (split && mark(c, 'life/wedge/split')) for (const g of ['gunners', 'feet']) c.act({ group: g, pose: 'join' });
  if (!open || n['gun/runs'] === 1 || (n['gun/turn'] ?? 0) >= REST) { if ((n['gun/turn'] ?? 0) >= REST) tell(c, 'life/wedge/rests'); return; }
  n['gun/turn'] = Math.min(REST, (n['gun/turn'] ?? 0) + REST / ((split ? 6 : ROLL) * 30));
}

// ---- 3. Beside the gun. When the red flag is up everybody lies down. They have been practising it since the morning, and one is always late.
export const FLAGMAN: Vec3 = [-720.6, 15, 85], SPARE: Vec3 = [-724.6, 15, 90];
export const recruit = (k: number): Vec3 => [-725.4 + k * 1.7, 15, 86.6 + k * 0.5];
const FLAG = 24, UP = 6, OBEY = 26, FAR = 46;
/** Is it up, by whatever hand? */
export const raised = (seconds: number) => { const t = seconds % FLAG; return t > UP && t < 13; };
function flag(c: C) {
  const id = 'flag', me = 'life/flag', [t, n] = round(c, 'life/flag/clock', FLAG), g = host(c), a = g.s.army, v = a.view, [gx, , gz] = areas.gun.center;
  offer(c, me, c.id === 'gun' && !fired(c) && !over(c, id));
  // Somebody else has put up the flag, and a rule is a rule. It lasts until they hear that this is not a practice.
  const up = used(c, id);
  if (up >= 0 && !has(c, 'life/flag/down')) {
    if (up > OBEY || (up > 0.7 && c.noise > 24) || since(c, 'gun/hits') > 1.5) tell(c, 'life/flag/down');
    for (let i = 0; i < v.count; i++) {
      if (a.hp[i] <= 0 || a.boss[i] || v.engine[i]) continue;
      const key = 'life/flag/' + v.id[i];
      if (has(c, 'life/flag/down')) { if (val(c, key)) { a.steady[i] = 0; if (v.pose[i]) frees(c, i, val(c, key) === 2 ? 'guard' : 'join'); delete c.counters[key]; } continue; }
      if (!val(c, key)) {
        if (Math.hypot(v.x[i] - gx, v.z[i] - gz) > FAR || a.climb[i] || a.vy[i] || a.stun[i]) continue;
        // 1: he was after somebody. 2: he had not noticed anything.
        c.counters[key] = v.pose[i] ? 2 : 1;
        pose(g, i, 'patrol');
        a.steady[i] = 4e9;
      }
      if (up > 0.25 + ((v.id[i] * 7) % 10) / 12) doing(c, i, 'duck', areas.gun.center);
    }
  }
  if (up >= 0 && !has(c, 'life/flag/down')) return;
  if (!over(c, id) && (hurt(c, me) || bang(c, recruit(1), 24))) ends(c, id, true);
  if (over(c, id)) {
    const s = since(c, 'life/flag/over');
    // For once all three of them are down in time. The one with the flag is a sergeant, and gets up.
    if (s < 5) cast(c, me).forEach((i, k) => k && doing(c, i, 'duck', areas.gun.center));
    else for (const i of cast(c, me)) frees(c, i);
    if (s > 1.2) { const [first] = slots(c, me); if (first !== undefined && a.hp[first] > 0 && v.pose[first]) frees(c, first); }
    return;
  }
  // Four men in a row, and he takes you for the fifth. Whoever ducks when he is told to belongs to them.
  const late = met(c, id, recruit(2), 7.5, 1e9), guest = c.nearest(FLAGMAN)?.position;
  if (late < 9 && !has(c, 'life/flag/good')) {
    if (c.players.some((p) => p.health > 0 && p.stance === 'crouch' && flat(p.position, recruit(1)) < 9)) tell(c, 'life/flag/good');
    else if (late > 7 && seen(c, recruit(2), 9)) { ends(c, id, true); return; }
    play(c, me, 0, [[0, 'shout', FLAGMAN, guest], [2.4, 'point', undefined, guest]], late);
  } else if (within(c, 'life/flag/good', 2.5)) play(c, me, 0, [[0, 'salute', FLAGMAN, guest]], since(c, 'life/flag/good'));
  else play(c, me, 0, [[0, 'stand', FLAGMAN, recruit(1)], [4.5, 'point', undefined, areas.gun.center], [UP, 'shout', undefined, recruit(1)], [8.6, 'point', undefined, recruit(n % 3)], [13, 'stand', undefined, recruit(1)], [16, 'talk', by(recruit(n % 3), 0.9, -1.1), recruit(n % 3)], [21, 'stand', FLAGMAN, recruit(1)]], t);
  for (const k of [0, 1, 2]) {
    const slow = k === n % 3 ? 2.4 : 0.15 * k;
    play(c, me, k + 1, [[0, 'stand', recruit(k), areas.gun.center], [UP + 0.3 + slow, 'duck', undefined, areas.gun.center], [13.2 + 0.3 * k, 'stand'], [14.5, 'work', undefined, FLAGMAN], [18, 'stand', undefined, areas.gun.center]], t);
  }
  if (c.id === 'gun' && t > UP && c.counters['life/flag/times'] !== n && reach(c, FLAGMAN) < 90) { c.counters['life/flag/times'] = n; c.counters['life/flag/shown'] = c.tick; c.act({ signal: 'life/flag/up' }); }
}

// ---- 4. Between the gun and the camp. Nobody touches the gun without a stamp. The stamp is right, the date is wrong, and the queue is long.
export const TABLE: Vec3 = [-750.4, 16.69, 90.6], CLERK: Vec3 = [-751.3, 16.6, 91.3];
/** The k-th in the queue. It leads up to the table, and it bends, as queues do. */
export const queue = (k: number): Vec3 => [-749.2 + k * 0.95, 16.6 - 0.07 * k, 89.6 - k * 0.5 + 0.35 * Math.sin(k * 1.3)];
const STAMP = 30, WAIT = 55;
function stamp(c: C) {
  const id = 'stamp', me = 'life/stamp', [t, n] = round(c, 'life/stamp/clock', STAMP), a = host(c).s.army, v = a.view;
  offer(c, me, c.id === 'gun' && !fired(c) && !over(c, id));
  const stamped = used(c, id), called = stamped >= 0 && !has(c, 'life/stamp/shut');
  // Whoever has a stamp is somebody. "Work on this gun has ended": the whole crew has to have that on paper.
  if (called) {
    if (stamped > WAIT || (stamped > 1 && c.noise > 24) || over(c, id) || fired(c)) tell(c, 'life/stamp/shut');
    const crew = living(c, 'gunners');
    if (has(c, 'life/stamp/shut')) { for (const i of crew) if (v.pose[i]) frees(c, i); }
    else if (stamped > 1.8) for (const [k, i] of crew.entries()) {
      if (mark(c, 'life/stamp/' + v.id[i])) { pose(host(c), i, 'patrol'); [a.steady[i], a.calm[i]] = [4e9, 1]; }
      // The flag comes before the stamp.
      if (!v.pose[i] || a.stun[i] || a.vy[i] || val(c, 'life/flag/' + v.id[i])) continue;
      if (goes(c, i, queue(3 + k), 2.1)) doing(c, i, (c.tick / 30 + k * 5) % 19 < 3 ? 'point' : 'stand', queue(2 + k));
    }
  }
  ends(c, id, !over(c, id) && (hurt(c, me) || hurt(c, 'life/stamp/clerk') || bang(c, TABLE, 20)));
  if (over(c, id)) {
    const s = since(c, 'life/stamp/over');
    if (s > 1.4) for (const i of cast(c, me)) frees(c, i);
    // He has dived under his table, and stays there until it is over.
    if (s < 12) for (const i of cast(c, 'life/stamp/clerk')) doing(c, i, 'duck'); else leave(c, 'life/stamp/clerk', [[-757, 16.6, 96], [-764, 16.3, 104]], 2.4);
    return;
  }
  const look = met(c, id, by(TABLE, 1, -1), 5, 16), guest = c.nearest(TABLE)?.position, end = queue(3);
  if (called && stamped < 5) play(c, 'life/stamp/clerk', 0, [[0, 'work', CLERK, TABLE], [1.2, 'shout', undefined, areas.gun.center], [3.4, 'point', undefined, end]], stamped);
  // To the end of the queue, like everybody else.
  else if (look < 3) play(c, 'life/stamp/clerk', 0, [[0, 'stand', CLERK, guest], [0.7, 'point', undefined, end]], look);
  else play(c, 'life/stamp/clerk', 0, [[0, 'work', CLERK, TABLE], [11, 'stand', undefined, queue(0)], [12.5, 'work', undefined, TABLE], [15, 'shout', undefined, queue(0)], [17, 'point', undefined, queue(2)], [20, 'work', undefined, TABLE]], t);
  if (t > 14 && c.counters['life/stamp/round'] !== n && reach(c, TABLE) < 60) { c.counters['life/stamp/round'] = n; c.act({ signal: 'life/stamp/down' }); }
  for (const k of [0, 1, 2]) {
    // The first goes round to the back, and the others move up.
    const slot = (k + 3 - (n % 3)) % 3, next = (slot + 2) % 3;
    const steps: Step[] = slot
      ? [[0, slot === 1 ? 'stand' : 'talk', queue(slot), queue(slot - 1)], [12 + slot, 'stand', undefined, TABLE], [18.5 + slot, 'stand', queue(next), queue(next - 1)]]
      : [[0, 'work', queue(0), TABLE], [3, 'stand', undefined, TABLE], [14.4, 'cheer', undefined, TABLE], [16.4, 'stand', undefined, TABLE], [17.6, 'stand', by(queue(1), -1.1, -1.2)], [21, 'stand', queue(2), queue(1)]];
    play(c, me, k, steps, t);
  }
}

/** A shot in this tick, and not what blows up as planned. */
const shot = (c: C, at: Vec3, r: number) => host(c).events.some((e) => e.type === 'shot' && flat(e.origin, at) < r && Math.abs(e.origin[1] - at[1]) < 12);

// ---- 5. On the way to the crane, under the open sky. A waiting room. The number that is called is never the number that anybody has.
export const DESK: Vec3 = [-761, -3.21, 296];
/** Five chairs in a row, the last two of them free. */
export const chair = (k: number): Vec3 => [-762.4 + k * 1.15, -3.28, 299.2];
const CALLS = 22;
function wait(c: C) {
  const id = 'wait', me = 'life/wait', [t, n] = round(c, 'life/wait/clock', CALLS);
  offer(c, me, c.id === 'site' && !over(c, id));
  const done = used(c, id);
  if (done > 1.5 && mark(c, 'life/wait/left')) { c.act({ reward: 'heal', at: by(chair(0), 0, -0.9) }); c.act({ reward: 'phone', at: by(chair(2), 0.1, -0.8) }); }
  ends(c, id, hurt(c, me) || bang(c, DESK, 30));
  if (over(c, id)) { leave(c, me, [[-761.2, -3.3, 301.6], [-765, -3.3, 305.4], [-764.4, -3.3, 310.4], [-760.1, -3.5, 318]], 3.4); return; }
  const look = met(c, id, by(DESK, 0.5, 1), 6, 18), guest = c.nearest(DESK)?.position, post = by(DESK, 0, -0.9);
  // Everything is stamped, nobody is left, and there is still a pile of numbers. He goes on calling them.
  if (done >= 0 && done < 6) { play(c, me, 0, [[0, 'stand', post, guest], [1.2, 'salute', undefined, guest], [4, 'stand', undefined, chair(1)]], done); return; }
  if (look < 3.2) { play(c, me, 0, [[0, 'stand', post, guest], [0.8, 'point', undefined, chair(4)]], look); return; }
  play(c, me, 0, [[0, 'work', post, DESK], [5, 'shout', undefined, chair(1)], [7.5, 'stand', undefined, chair(1)], [11, 'point', undefined, chair(n % 3)], [13.5, 'work', undefined, DESK]], t);
  if (t > 5 && val(c, 'life/wait/round') !== n + 1 && reach(c, DESK) < 60) { c.counters['life/wait/round'] = n + 1; c.act({ signal: 'life/wait/call' }); c.act({ signal: 'life/wait/call/' + (n % 3) }); }
}

// ---- 6. By the street gate. Days without an accident: the number has been wiped off this morning. Somebody has left a candle, and the hats.
export const HATS: Vec3 = [-760, -2.88, 285.4];
/** Whoever wears one of these is from the site, and nobody on it has looked at the face under a hat for a week. */
const BUILDERS = ['yardmen', 'gatemen', 'hoisters', 'boardmen', 'glaziers', 'scaffolders'];
function hats(c: C) {
  const id = 'hats', open = c.id === 'site' && !over(c, id);
  offer(c, 'life/hats', open);
  // The shelf comes down with a shot. Then there is no telling whose hat is whose.
  ends(c, id, !c.used('life/hats') && shot(c, HATS, 9));
  if (used(c, id) < 0 || has(c, 'life/hats/off')) return;
  const off = c.noise > 24 || (!!c.big && c.big !== 'over') || c.id !== 'site', { army, acts } = host(c).s;
  if (off) tell(c, 'life/hats/off');
  for (const q of acts.squads) if (!q.awake && !q.wary && q.calm === off && BUILDERS.includes(army.groups[army.group[q.first]])) { q.calm = !off; army.calm.fill(off ? 0 : 1, q.first, q.first + q.count); }
}

// ---- 7. The lobby of Ingram. A levy on the gallery folds what he should have filed, and three floors of offices look on as it comes down.
export const FOLDER: Vec3 = [-621.4, 4.83, 213], FORMS: Vec3 = [-621, 4.83, 214.4], LANDS: Vec3 = [-629.4, -5.07, 215.4], FILES: Vec3 = [-627, -5.07, 212.6], FAR_END: Vec3 = [-626, -5.07, 207];
const PLANE = 24, FLIES = 6, DOWN = 9;
function planes(c: C) {
  const id = 'planes', me = 'life/planes', clerk = 'life/planes/clerk', [t, n] = round(c, 'life/planes/clock', PLANE);
  offer(c, me, c.id === 'forge' && !over(c, id));
  ends(c, id, hurt(c, me) || hurt(c, clerk) || bang(c, FOLDER, 16));
  const mine = used(c, id);
  // Yours goes further than any of his. Whoever stands in the lobby wants to see where it comes down.
  if (mine > 4 && mark(c, 'life/planes/seen')) lure(host(c), FAR_END, 24);
  if (over(c, id)) {
    leave(c, me, [[-621.9, 4.83, 214.8], [-624, 4.83, 217], [-626.6, 4.83, 219.4], [-629, 4.83, 221.4]], 3.4);
    if (since(c, 'life/planes/over') < 9) { for (const i of cast(c, clerk)) doing(c, i, 'duck'); } else leave(c, clerk, [[-630, -5.07, 210.4], [-633, -5.07, 206.6]], 2.4);
    return;
  }
  if (t > FLIES && val(c, 'life/planes/round') !== n + 1 && reach(c, FOLDER) < 45) { c.counters['life/planes/round'] = n + 1; c.act({ signal: 'life/planes/fly' }); }
  const look = met(c, id, FOLDER, 4, 20), guest = c.nearest(FOLDER)?.position;
  if (mine >= 0 && mine < 9) play(c, me, 0, [[0, 'stand', FOLDER, FAR_END], [4.5, 'cheer', undefined, FAR_END], [7.5, 'salute', undefined, guest]], mine);
  // Caught. He hides it behind his back, sees who it is, and offers one.
  else if (look < 4.5) play(c, me, 0, [[0, 'stand', FOLDER, guest], [1.6, 'point', undefined, FORMS]], look);
  else play(c, me, 0, [[0, 'work', FOLDER, FORMS], [5, 'point', undefined, LANDS], [6.6, 'stand', undefined, LANDS], [FLIES + DOWN, 'cheer', undefined, LANDS], [18, 'talk', undefined, FORMS]], t);
  // Below it is a document. It is picked up, unfolded, read, stamped and filed.
  play(c, clerk, 0, [[0, 'work', by(FILES, 0, 0.9), FILES], [4, 'stand', undefined, FILES], [FLIES + 2, 'stand', undefined, LANDS], [FLIES + DOWN + 0.4, 'kneel', by(LANDS, 0.6, 0), LANDS], [19, 'work', by(FILES, 0, 0.9), FILES]], t);
}

// ---- 8. Room 2203. The professor has office hours, and has them for everybody. Weapons stay outside the door.
export const PROF: Vec3 = [-653, 0.03, 212.8], CLOCK: Vec3 = [-649.1, 0.03, 209.7], BOWS: Vec3 = [-646.7, 0.03, 212.9], GUESTS: Vec3[] = [[-651.2, 0.03, 213], [-649.9, 0.03, 211.1]], IN_DOOR: Vec3 = [-649.5, 0.03, 212.3];
const LESSON = 40, HOME: Vec3[] = [[-648.4, 0.03, 212], [-644.8, 0.03, 212.2], [-641, 0.03, 212.2]];
function hours(c: C) {
  const id = 'hours', me = 'life/hours', [t, n] = round(c, 'life/hours/clock', LESSON), g = host(c), a = g.s.army;
  offer(c, me, c.id === 'forge' && !over(c, id));
  if (c.id === 'forge' && reach(c, PROF) < 40 && !over(c, id) && mark(c, 'life/hours/bows')) c.act({ reward: 'crossbow', at: BOWS });
  const five = used(c, id), armed = () => g.s.pickups.findIndex((p) => flat(p.position, BOWS) < 1 && Math.abs(p.position[1] - BOWS[1]) < 1.5);
  if (five > 5 && mark(c, 'life/hours/thanks')) c.act({ reward: 'heal', at: by(PROF, 1, -0.2) });
  // "Same time next week." It is five by his clock, and they are well brought up.
  if (five >= 0) { if (five < 2.2) cast(c, me).forEach((i) => doing(c, i, five < 1 ? 'stand' : 'salute', five < 1 ? CLOCK : PROF)); else leave(c, me, HOME, 1.9); return; }
  ends(c, id, hurt(c, me) || bang(c, PROF, 14));
  if (over(c, id)) {
    // Out to the door for what they have left there. If it is not there any more, they are two boys with a spring in their hands.
    if (!has(c, 'life/hours/how')) c.counters['life/hours/how'] = has(c, 'life/hours/bows') && armed() < 0 ? 1 : 2;
    if (val(c, 'life/hours/how') === 1) { leave(c, me, HOME, 3.4); return; }
    // Only one of them fits beside it. The other is up as soon as the first has it.
    const taken = armed() < 0;
    // The squares of the map do not know this door, it stands aslant between them: into it first, and then out to the sign.
    for (const i of cast(c, me)) if (goes(c, i, g.s.army.view.x[i] < IN_DOOR[0] - 0.36 ? IN_DOOR : by(BOWS, -0.4, -0.7), 3.6) || taken || since(c, 'life/hours/over') > 6) { rise(c, me, i); const k = armed(); if (k >= 0) g.s.pickups.splice(k, 1); }
    return;
  }
  const look = met(c, id, by(PROF, 2, 0), 4.5, 25), guest = c.nearest(PROF)?.position, [first, second] = n % 2 ? [1, 0] : [0, 1];
  // They have got up because a lady or a gentleman has come in.
  if (look < 3) { cast(c, me).forEach((i, k) => doing(c, i, k ? 'stand' : 'salute', guest)); return; }
  play(c, me, first, [[0, 'stand', GUESTS[0], PROF], [2, 'talk', undefined, PROF], [8, 'point', undefined, PROF], [11, 'stand', undefined, PROF], [20, 'work', undefined, PROF], [26, 'cheer', undefined, PROF], [29, 'salute', undefined, PROF], [31.5, 'stand', by(GUESTS[0], 1.3, -0.4), PROF], [34, 'sit', GUESTS[1], PROF]], t);
  play(c, me, second, [[0, 'sit', GUESTS[1], PROF], [31, 'stand', undefined, PROF], [33.5, 'stand', by(GUESTS[0], 0.2, 0), PROF]], t);
}

// ---- 9. Beside the burning laboratory. Somebody carries the fish out of the aquarium, one bucket after another.
export const SIDE_DOOR: Vec3 = [-731, 9.56, 167.6];
export const bucket = (k: number): Vec3 => [-736.4 - k * 1.05, 9.59 + 0.0155 * k, 170 - 0.35 * Math.sin(k * 1.7)];
export const BUCKETS = 9;
const CARRY = 26;
function fish(c: C) {
  const id = 'fish', me = 'life/fish', [t, n] = round(c, 'life/fish/clock', CARRY), k = 3 + (n % (BUCKETS - 3)), spot = by(bucket(k), 0.2, -0.9), a = host(c).s.army;
  offer(c, me, c.id === 'store' && !over(c, id) && !fell(c));
  ends(c, id, hurt(c, me) || shot(c, bucket(3), 20));
  if (over(c, id)) { leave(c, me, [[-744, 9.3, 175], [-750, 9, 182]], 3.6); return; }
  // The house behind him goes up. First on the ground, then every bucket, then all of them are alive.
  const gone = since(c, 'store/gone');
  if (gone >= 0 && gone < 24) { play(c, me, 0, [[0, 'duck'], [5, 'kneel', by(bucket(2), 0.2, -0.9), bucket(2)], [10, 'kneel', by(bucket(5), 0.2, -0.9), bucket(5)], [15, 'cheer', undefined, bucket(5)]], gone); return; }
  const helped = used(c, id);
  // He will not leave before the last of them is out. So the men with the tanks come and carry too.
  if (helped > 1.5 && gone < 0) {
    const hands = living(c, 'tanks');
    if (has(c, 'life/fish/done') || c.noise > 24 || helped > 70) { tell(c, 'life/fish/done'); for (const i of hands) if (val(c, 'life/fish/' + a.view.id[i])) { delete c.counters['life/fish/' + a.view.id[i]]; if (a.view.pose[i]) { a.steady[i] = 0; pose(host(c), i, 'join'); } } }
    else for (const [m, i] of hands.entries()) {
      const key = 'life/fish/' + a.view.id[i];
      if (!a.view.pose[i] || a.stun[i] || a.vy[i]) continue;
      if (mark(c, key)) { [a.steady[i], a.calm[i]] = [4e9, 1]; }
      if (goes(c, i, by(bucket(2 * m + 2), 0.6, -1.1), 2.2)) doing(c, i, (c.tick / 30 + m * 4) % 13 < 9 ? 'kneel' : 'stand', bucket(2 * m + 2));
    }
  }
  if (helped > 2 && mark(c, 'life/fish/thanks')) c.act({ reward: 'heal', at: by(bucket(1), 0.3, 1) });
  const look = met(c, id, bucket(3), 7, 22), guest = c.nearest(bucket(3))?.position;
  if (helped >= 0 && helped < 5) { play(c, me, 0, [[0, 'cheer', undefined, guest], [2, 'shout', undefined, SIDE_DOOR]], helped); return; }
  // That window. Then this: down, and hands over the ears.
  if (look < 5) { play(c, me, 0, [[0, 'stand', undefined, guest], [0.7, 'point', undefined, SIDE_DOOR], [2.6, 'duck', undefined, guest], [4.2, 'stand', undefined, guest]], look); return; }
  play(c, me, 0, [[0, 'work', SIDE_DOOR, by(SIDE_DOOR, 2, -0.6)], [4, 'carry', spot, bucket(k)], [12.5, 'kneel', undefined, bucket(k)], [16.5, 'talk', undefined, bucket(k)], [19, 'stand', SIDE_DOOR, by(SIDE_DOOR, 2, -0.6)]], t, 1.7);
  if (t > 12.6 && val(c, 'life/fish/round') !== n + 1) { c.counters['life/fish/round'] = n + 1; tell(c, 'life/fish/down/' + k); }
}
const fell = (c: C) => since(c, 'store/gone') >= 0;

// ---- 10. Behind Comanche. Three who have found a rifle each teach one another to shoot. The paper has not been hit yet.
export const MARK: Vec3 = [-642.4, 6.16, 109.6], CARTRIDGES: Vec3 = [-632.7, 5.75, 110.4];
export const shooter = (k: number): Vec3 => [-635 + (k === 1 ? 0 : 0.5), 5.9, 108 + k * 1.6];
const TURN = 9, OFF: Vec3[] = [[-639.9, 6.1, 108.6], [-645.3, 6.5, 105.2], [-654.3, 7.5, 96.7]];
function aim(c: C) {
  const id = 'aim', me = 'life/aim', [t, n] = round(c, 'life/aim/clock', TURN), a = host(c).s.army, v = a.view, empty = c.used(me);
  offer(c, me, c.id === 'learned' && !over(c, id));
  if (used(c, id) >= 0 && mark(c, 'life/aim/box')) c.act({ give: 'ammo', by: 'life/aim', at: by(CARTRIDGES, 0, 0.8) });
  const near = seen(c, shooter(1), 6.5), loud = hurt(c, me) || bang(c, shooter(1), 30);
  if (ends(c, id, !!near || loud)) c.counters['life/aim/how'] = loud && !empty ? 2 : 1;
  if (over(c, id)) {
    const s = since(c, 'life/aim/over');
    if (val(c, 'life/aim/how') === 2) { if (s > 0.8) rise(c, me); }
    // Down with the thing, up with the hands, and away.
    else if (s < 1.8) cast(c, me).forEach((i) => doing(c, i, 'cheer', c.nearest(shooter(1))?.position)); else leave(c, me, OFF, 3.7);
    return;
  }
  const turn = n % 3;
  for (const k of [0, 1, 2]) {
    if (k !== turn) { play(c, me, k, [[0, k === 1 ? 'stand' : 'talk', shooter(k), shooter(turn)], [2, 'stand', undefined, MARK], [3.6, 'duck', undefined, MARK], [5.2, empty ? 'stand' : 'cheer', undefined, shooter(turn)], [7.5, 'point', undefined, MARK]], t); continue; }
    play(c, me, k, [[0, 'work', shooter(k), MARK], [2.2, 'stand', undefined, MARK]], t);
    // Eyes shut, and then he lies on his back. Without cartridges he only looks into the barrel.
    const i = slots(c, me)[k];
    if (i === undefined || a.hp[i] <= 0 || t < 2.2 || t > 7.6) continue;
    v.anim[i] = t < 4 ? anim.brace : empty ? anim.operate : t < 4.3 ? anim.shoot : t < 6.4 ? anim.knockdown : anim.getUp;
  }
  if (!empty && t > 4 && val(c, 'life/aim/round') !== n + 1 && reach(c, MARK) < 70) { c.counters['life/aim/round'] = n + 1; c.act({ signal: 'life/aim/shot' }); c.counters['life/aim/turn'] = turn; }
}

const GROUPS = ['life/printer', 'life/flag', 'life/stamp', 'life/stamp/clerk', 'life/wait', 'life/planes', 'life/planes/clerk', 'life/hours', 'life/fish', 'life/aim'];
/** Everybody who has something to do here, before anybody looks. */
export const lifeSetup: Action[] = [
  one('life/printer', 'engineer', row(0)), one('life/printer', 'levy', NEXT),
  one('life/flag', 'sergeant', FLAGMAN), ...[0, 1, 2].map((k) => one('life/flag', 'levy', recruit(k))),
  one('life/stamp/clerk', 'priest', CLERK), one('life/stamp', 'engineer', queue(0)), one('life/stamp', 'levy', queue(1)), one('life/stamp', 'engineer', queue(2)),
  one('life/wait', 'priest', by(DESK, 0, -0.9)), one('life/planes', 'levy', FOLDER), one('life/planes/clerk', 'priest', by(FILES, 0, 0.9)),
  one('life/hours', 'levy', GUESTS[0]), one('life/hours', 'levy', GUESTS[1]), one('life/fish', 'levy', SIDE_DOOR), ...[0, 1, 2].map((k) => one('life/aim', 'levy', shooter(k))),
  ...wayMen,
];
const use = (id: string, says: string, at: Vec3, up: number, radius: number, work?: number) => ({ id: 'life/' + id, at: [at[0], at[1] + up, at[2]] as Vec3, via: 'use' as const, radius, says, ...(work && { work }), actions: [] as Action[] });
/** The radius is measured from the feet to a point at chest height, so on the ground it is a good third of a metre less.
 * Behind the props of the mission: where two are in reach, its own come first. */
export const lifeProps = [
  use('printer', 'Take the screw', SCREW, 0.6, 1.8, 0.3),
  use('wedge', 'Hold: pull the wedge', WEDGE, 0.9, 2.5, 1.5),
  { id: 'life/peg', at: [WEDGE[0], WEDGE[1] + 0.25, WEDGE[2]] as Vec3, via: 'shot' as const, radius: 0.24, actions: [] as Action[] },
  use('flag', 'Raise the flag', SPARE, 1.1, 2.4, 0.5),
  use('stamp', 'Stamp it', TABLE, 1, 2.4, 0.8),
  use('wait', 'Stamp them all', DESK, 0.9, 2.3, 0.8),
  use('hats', 'Put on a hat', HATS, 1.1, 2.3),
  use('planes', 'Let one fly', FORMS, 0.7, 2, 0.4),
  use('hours', 'Turn the clock', CLOCK, 1.5, 2.3, 0.5),
  use('fish', 'Lend a hand', bucket(4), 0.5, 2.2, 0.8),
  use('aim', 'Take the cartridges', CARTRIDGES, 0.4, 1.8),
];
export const lifeOff: Action[] = lifeProps.map((p) => ({ setProp: p.id, active: false }));

/** All of it, every tick, in every act. */
/** The way home. What the printers have made is in their hands by now, and it is the first time that they shoot back: badly, and many of them. A looter only shoots with what he has found lying about (src/sim/specialists.ts), and there nothing lies about. */
const PRINTED = WEAPONS.indexOf('battleRifle') + 1;
function guns(c: C) {
  if (c.id !== 'learned' || c.tick % 15) return;
  const a = host(c).s.army, v = a.view, looter = UNITS.indexOf('looter');
  // Every second one, counted as they come. The three behind Comanche have a rifle of their own.
  for (let i = 0; i < v.count; i++) if (v.unit[i] === looter && a.hp[i] > 0 && !a.groups[a.group[i]].startsWith('life/') && mark(c, 'printed/' + v.id[i])) {
    c.counters['printed/of'] = (c.counters['printed/of'] ?? 0) + 1; if (c.counters['printed/of'] % 2 && !a.loot[i] && !a.disabled[i]) a.loot[i] = PRINTED;
  }
}
export function life(c: C) {
  if (mark(c, 'life')) for (const group of GROUPS) engage(c, group);
  for (const does of [printer, wedge, flag, stamp, wait, hats, planes, hours, fish, aim]) does(c);
  // The way through the gun. It comes last, so that a red flag goes before it.
  way(c);
  guns(c);
  rest(c);
}
