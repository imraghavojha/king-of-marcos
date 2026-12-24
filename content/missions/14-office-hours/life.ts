import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { stepTo } from '../../../src/sim/lure.ts';
import { pose, poses } from '../../../src/sim/roles.ts';
import { anim } from '../../../src/sim/state.ts';
import { host, mark, reach, since } from '../06-home-court/host.ts';
import { bang, cast, doing, engage, hurt, leave, one, play, rise, round, seen, tell, type Step } from '../10-epiphany/cast.ts';
import { flat, slots } from '../10-epiphany/trial.ts';
import { areas, targets } from './places.ts';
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
    const feet = c.players.some((p) => p.health > 0 && Math.abs(p.position[1] - PARTS[1]) < 1.2 && Math.abs(p.position[0] - PARTS[0]) < 1.7 && Math.abs(p.position[2] - PARTS[2]) < 0.95 && Math.hypot(p.velocity[0], p.velocity[2]) > 3.2);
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
      if (has(c, 'life/flag/down')) { if (val(c, key)) { a.steady[i] = 0; if (v.pose[i]) pose(g, i, val(c, key) === 2 ? 'guard' : 'join'); delete c.counters[key]; } continue; }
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
    else cast(c, me).forEach((i) => rise(c, me, i));
    if (s > 1.2) { const [first] = slots(c, me); if (first !== undefined && a.hp[first] > 0 && v.pose[first]) rise(c, me, first); }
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
  if (c.id === 'gun' && t > UP && c.counters['life/flag/times'] !== n && reach(c, FLAGMAN) < 90) { c.counters['life/flag/times'] = n; c.act({ signal: 'life/flag/up' }); }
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
    if (has(c, 'life/stamp/shut')) { for (const i of crew) if (v.pose[i]) { a.steady[i] = 0; pose(host(c), i, 'join'); } }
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
    if (s > 1.4) rise(c, me);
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

const GROUPS = ['life/printer', 'life/flag', 'life/stamp', 'life/stamp/clerk'];
/** Everybody who has something to do here, before anybody looks. */
export const lifeSetup: Action[] = [
  one('life/printer', 'engineer', row(0)), one('life/printer', 'levy', NEXT),
  one('life/flag', 'sergeant', FLAGMAN), ...[0, 1, 2].map((k) => one('life/flag', 'levy', recruit(k))),
  one('life/stamp/clerk', 'priest', CLERK), one('life/stamp', 'engineer', queue(0)), one('life/stamp', 'levy', queue(1)), one('life/stamp', 'engineer', queue(2)),
];
const use = (id: string, at: Vec3, up: number, radius: number, work?: number) => ({ id: 'life/' + id, at: [at[0], at[1] + up, at[2]] as Vec3, via: 'use' as const, radius, ...(work && { work }), actions: [] as Action[] });
/** Behind the props of the mission: where two are in reach, its own come first. */
export const lifeProps = [
  use('printer', SCREW, 0.6, 1.8, 0.3),
  use('wedge', WEDGE, 0.9, 2, 2.4),
  { id: 'life/peg', at: [WEDGE[0], WEDGE[1] + 0.25, WEDGE[2]] as Vec3, via: 'shot' as const, radius: 0.24, actions: [] as Action[] },
  use('flag', SPARE, 1.1, 2, 0.5),
  use('stamp', TABLE, 1, 2, 1.2),
];
export const lifeOff: Action[] = lifeProps.map((p) => ({ setProp: p.id, active: false }));

/** All of it, every tick, in every act. */
export function life(c: C) {
  if (mark(c, 'life')) for (const group of GROUPS) engage(c, group);
  for (const does of [printer, wedge, flag, stamp]) does(c);
}
