import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { hidden } from '../../../src/sim/director.ts';
import { gesture } from '../../../src/sim/gesture.ts';
import { pose } from '../../../src/sim/roles.ts';
import { anim as A } from '../../../src/sim/state.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { threat } from './ines.ts';
import { bothCars } from './cart.ts';
import { lines } from './lines.ts';

// Two engines run, and that is heard. So the toll comes to them: a clerk, a lantern, and a few men who are in no hurry. Guns down, stand in
// a row, be counted, pay, get a receipt. All of it works, and the receipt is good for people. The cars are the toll.
// Whoever raises a gun, or drives off, has chosen the other way. Without a receipt the men at the gate know what is coming.
type C = MissionContext;
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const Z = -389.4, FRONT = Z - 1.9;
/** In front of the two cars, side by side. The gap in the middle is for the players. */
const PLACES: Record<string, Vec3> = { walt: [2400.4, -29, Z], rosa: [2402.2, -29, Z], teo: [2404, -29, Z], ines: [2413.4, -29.1, Z] };
export const SPOT: Vec3 = [2408.6, -29.05, Z];
/** Where they come from: the first of these that nobody sees. */
const FROM: Vec3[] = [[2450, -30.2, -407], [2456, -30.4, -414], [2468, -30.6, -424]];
/** At the side window of the first car. Eight people lie in there under blankets. */
const WINDOW: Vec3 = [2414.6, -29.3, -388];
const POSTS: Vec3[] = [[2404, -29.5, -396.4], [2412.8, -29.6, -396.6], [2399.4, -29.3, -394.6], [2417.6, -29.7, -394.8], [2408.4, -29.6, -398], [2396.4, -29.2, -392.4]];
const LOCKED = ['one', 'two', 'paid'];
const PACE = 2.6, /** Until he stands before the first of them. */ COMES = 3.4, HEAD = 2.4, KEYS = 93;

/** What one can do with him: pay, and take the receipt. */
export const props = ['fare/pay', 'fare/paper'].map((id) => ({ id, at: SPOT, via: 'use' as const, radius: 2.6, says: id === 'fare/pay' ? 'Empty your pockets' : 'Take the receipt', work: 0.5, actions: [] as Action[] }));
export const closed: Action[] = props.map(({ id }) => ({ setProp: id, active: false }));
export const paid = (c: C) => c.counters['fare/paid'] !== undefined;
const broken = (c: C) => c.counters['fare/broken'] !== undefined;
const over = (c: C) => broken(c) || c.counters['fare/over'] !== undefined;
/** They stand in the row, or the clerk holds something out to them. */
export const fareBeacon = (c: C): Vec3 => props.map(({ id }) => c.prop(id)!).find((p) => p.active)?.position ?? SPOT;
/** Paid is paid. Otherwise the three of them have to be dealt with first, or have had their time. */
export const settled = (c: C) => since(c, 'fare/over') > 3 || (broken(c) && (!c.alive('fare') || since(c, 'fare/broken') > 11));

const inRow = (p: C['players'][number]) => p.vehicle === null && Math.abs(p.position[0] - SPOT[0]) < 3.6 && Math.abs(p.position[2] - Z) < 2.4;
/** Those of a group who are still at it, by their place in it. */
function* men(c: C, group: string) {
  const a = host(c).s.army, code = a.groups.indexOf(group);
  if (code < 0) return;
  for (let i = 0, k = 0; i < a.view.count; i++) if (a.group[i] === code) { if (a.hp[i] > 0 && a.view.pose[i]) yield { i, k }; k++; }
}
/** One step on his way, or he stands there and looks. True when he is there. */
function stands(c: C, i: number, to: Vec3, look: Vec3, does: number = A.idle, pace = c.counters['fare/here'] === undefined ? COMES : PACE) {
  const g = host(c), v = g.s.army.view, dx = to[0] - v.x[i], dz = to[2] - v.z[i], way = Math.hypot(dx, dz);
  if (way > 0.12) {
    const step = Math.min(way, pace / 30);
    v.x[i] += (dx / way) * step; v.z[i] += (dz / way) * step; v.y[i] = g.world.groundHeight(v.x[i], v.z[i], v.y[i] + 0.5);
    v.anim[i] = A.walk; v.phase[i] = (v.phase[i] + 0.04) % 1; v.yaw[i] = Math.atan2(-dx, -dz);
    return false;
  }
  if (v.anim[i] !== does) v.phase[i] = 0;
  v.anim[i] = does; v.phase[i] = (v.phase[i] + 0.024) % 1; v.yaw[i] = Math.atan2(v.x[i] - look[0], v.z[i] - look[2]);
  return true;
}
function come(c: C) {
  const from = FROM.find((at) => hidden(host(c), ...at)) ?? FROM[FROM.length - 1], n = Math.min(POSTS.length, 2 + c.players.length);
  c.counters['fare/guards'] = n;
  const one = (unit: UnitId, k: number, group: string): Action => ({ spawn: { unit, at: [from[0] + 1.3 * Math.floor(k / 2), from[1], from[2] + (k % 2 ? 0.7 : -0.7)], group, yaw: Math.PI / 2, pose: 'guard', wakes: 'hurt', fixed: true } });
  for (const [k, unit] of (['sergeant', 'lantern'] as const).entries()) c.act(one(unit, k, 'fare/clerk'));
  for (let k = 0; k < n; k++) c.act(one((['spearman', 'levy', 'manAtArms'] as const)[k % 3], k + 2, 'fare'));
  c.act({ weaponsLowered: true, allowRaise: true });
  c.act({ signal: 'fare/lanterns' });
  if (bothCars(c)) c.act(lines.fareComes);
}
/** `ends` begins when the one before it is over. Each once, and in this order whatever happens in between. */
function says(c: C, from: string, list: [number, Action][]) {
  list.forEach(([at, line], k) => { if (since(c, from) >= at && mark(c, `${from}/${k}`)) c.act(line); });
}
/** The clerk does not fight, he has a list to bring home. The others do. */
function turns(c: C) {
  if (!mark(c, 'fare/turns')) return;
  c.act({ group: 'fare', pose: 'join' });
  c.act({ group: 'fare/clerk', pose: 'flee' });
}
/** It is over, one way or the other. Whoever has paid is left alone: they stay beside the two cars, which are theirs now, and believe that. */
function ends(c: C) {
  // The receipt is good even if someone interrupts the clerk's last words.
  const how = paid(c) ? 'fare/over' : 'fare/broken';
  if (!mark(c, how)) return;
  c.act({ weaponsLowered: false });
  for (const { id } of props) c.act({ setProp: id, active: false });
  for (const id of LOCKED) { const v = c.vehicle(id); if (v?.held === KEYS) delete v.held; }
  c.act({ signal: how });
  if (how === 'fare/broken') turns(c);
  // Everybody into the cars, whatever the paper says.
  for (const id of Object.keys(PLACES)) { const v = c.vehicle(id === 'walt' || id === 'ines' ? 'one' : 'two'); if (v && c.person(id)) c.act({ person: id, to: v.position, pace: 'run' }); }
  c.act(how === 'fare/broken' ? lines.fareBroken : lines.fareTried);
}

/** Whoever still runs about with an axe is sent away: he spoils the counting. */
function hush(c: C) {
  const g = host(c), a = g.s.army, v = a.view;
  let sent = false;
  for (let i = 0; i < v.count; i++) {
    if (!(a.hp[i] > 0) || v.engine[i] || v.pose[i] || !(Math.hypot(v.x[i] - SPOT[0], v.z[i] - SPOT[2]) < 75)) continue;
    if (hidden(g, v.x[i], v.y[i], v.z[i])) { c.retire(v.id[i]); continue; }
    pose(g, i, 'flee');
    sent ||= !!c.near([v.x[i], v.y[i], v.z[i]], 25);
  }
  if (sent) c.counters['fare/shoos'] ??= c.tick;
  // After what he has shouted first, and only as long as nobody else has begun.
  if (c.counters['fare/shoos'] !== undefined && since(c, 'fare/come') > 4.1 && since(c, 'fare/come') < 4.4 && mark(c, 'said/mine')) c.act(lines.fareMine);
}
/** Lives in its own act, from the first second of it. */
export function fare(c: C) {
  const g = host(c), n = c.counters;
  // Until a chain rattles, a car moves, or somebody shoots.
  if (n['fare/over'] !== undefined && n['fare/turns'] === undefined && (n.heard !== undefined || n['gate/down'] !== undefined || (c.noise > 24 && c.near(SPOT, 45)))) turns(c);
  if (over(c)) return;
  // A friend at the windlass can finish the gate while the clerk has
  // the keys. A shortcut straight into the yard also ends the count.
  if (c.id !== 'fare' || n['gate/down'] !== undefined) {
    if (n['fare/come'] !== undefined) ends(c);
    return;
  }
  // The four of them go and stand there by themselves, they have done it before.
  if (since(c, 'people/board') > 1) for (const [id, at] of Object.entries(PLACES)) {
    const h = c.person(id);
    if (h && flat(h.position, at) > 1 && !g.s.errands[id] && c.tick % 20 === 0) c.act({ person: id, to: at, pace: 'run' });
  }
  if (n['fare/come'] === undefined) {
    // Not into a fight: first whoever is still after them has to be gone.
    if (c.elapsed < 4 || (threat(c, SPOT, 32) && c.elapsed < 15)) return;
    mark(c, 'fare/come');
    return come(c);
  }
  const up = c.players.filter((p) => p.health > 0), clerk = [...men(c, 'fare/clerk')], guards = [...men(c, 'fare')];
  const gone = up.length > 0 && up.every((p) => flat(p.position, SPOT) > 45);
  if (c.tick % 5 === 0) hush(c);
  // The keys are in his hand until he has counted, and whoever has paid already has locked himself in. Their own truck is open: driving off is an answer.
  for (const id of LOCKED) { const v = c.vehicle(id); if (v && v.held === undefined && !v.occupants.length) v.held = KEYS; }
  // One gun up, one of them hurt, the chain on the gate, or nobody left to count.
  if (!g.s.weaponsLowered || clerk.length < 2 || guards.length < (n['fare/guards'] ??= c.alive('fare')) || n.hooked !== undefined || n.towing !== undefined || gone) return ends(c);

  const heads: { at: Vec3; who?: C['players'][number] }[] = [...['walt', 'rosa', 'teo'].map((id) => ({ at: PLACES[id] })), ...[...up].sort((a, b) => a.id - b.id).map((p) => ({ at: inRow(p) ? p.position : SPOT, who: p })), { at: PLACES.ines }];
  const k = n['fare/n'] ?? 0, peeps = n['fare/counted'] !== undefined && n['fare/looked'] === undefined, head = heads[k] ?? { at: peeps ? c.vehicle('one')?.position ?? WINDOW : SPOT }, at: Vec3 = peeps ? WINDOW : [head.at[0], head.at[1], FRONT];
  let there = false;
  for (const { i, k: me } of guards) stands(c, i, POSTS[me], SPOT);
  for (const { i, k: me } of clerk) {
    // He sits down to write. In the rain.
    if (me === 0 && since(c, 'fare/writes') >= 0 && n['fare/paper'] === undefined) { gesture(g, i, 'write', { yaw: Math.PI }); continue; }
    if (me === 0 && !gesture(g, i, null)) continue;
    if (me === 0) there = stands(c, i, at, head.at, A.idle);
    else stands(c, i, [at[0] + 1.3, at[1], at[2] - 0.9], head.at);
    if (me === 0) for (const { id } of props) if (c.prop(id)!.active) c.prop(id)!.position = [host(c).s.army.view.x[i], at[1] + 1.1, host(c).s.army.view.z[i]];
  }

  if (n['fare/counted'] === undefined) {
    if (!there) { delete n['fare/head']; return; }
    mark(c, 'fare/here');
    // Not there, or not still: he looks at them, and waits. After a while he writes that down as well.
    const { who } = head, fidgets = who && (!inRow(who) || Math.hypot(who.velocity[0], who.velocity[2]) > 0.8);
    if (fidgets && (n['fare/waits'] = (n['fare/waits'] ?? 0) + 1) < 180) {
      if (n['fare/waits'] > 45 && mark(c, 'said/still')) c.act(lines.fareStill);
      delete n['fare/head'];
      return;
    }
    if (mark(c, 'fare/head')) {
      c.act({ signal: 'fare/count' });
      const line = who ? lines.fareArmed : [lines.fareOne, lines.fareTwo, lines.fareTeo][k] ?? lines.fareInes;
      // With a brick in his hand nobody gets into a car afterwards: at the driver's door the game takes it for the pedal.
      const p = who && g.s.players.find((q) => q.id === who.id && q.holding === 'brick');
      if (p) { delete p.holding; c.act({ signal: 'fare/brick' }); if (mark(c, 'said/head/armed')) c.act(lines.fareBrick); }
      else if (mark(c, 'said/head/' + (who ? 'armed' : k > 2 ? 'last' : k))) c.act(line);
      if (who) n['fare/armed'] ??= k;
    }
    // He says something longer about the small one, and about whoever carries a gun.
    if (since(c, 'fare/head') < (k === 2 || (who && n['fare/armed'] === k) ? HEAD + 1.1 : HEAD)) return;
    delete n['fare/head'];
    if ((n['fare/n'] = k + 1) >= heads.length) mark(c, 'fare/counted');
    return;
  }
  // He wants to see the wagons as well. It ends sooner if somebody stands in his light.
  if (!bothCars(c)) mark(c, 'fare/looked');
  if (n['fare/looked'] === undefined) {
    says(c, 'fare/counted', [[0.7, lines.fareWagons], [3.6, lines.fareBlankets]]);
    if (there) mark(c, 'fare/peeps');
    const before = c.players.find((p) => p.health > 0 && p.vehicle === null && Math.hypot(p.position[0] - WINDOW[0], p.position[2] - WINDOW[2]) < 1.8);
    if (before && since(c, 'fare/peeps') > 1 && since(c, 'fare/peeps') < 4) { mark(c, 'fare/looked'); mark(c, 'fare/light'); c.act(lines.fareLight); return; }
    says(c, 'fare/peeps', [[4, lines.fareBoot], [7.5, lines.fareMyBoot], [10.5, lines.fareOneBoot]]);
    if (since(c, 'fare/peeps') < 12.5 && since(c, 'fare/counted') < 24) return;
    mark(c, 'fare/looked');
  }
  if (since(c, 'fare/looked') < (n['fare/light'] === undefined ? 1.6 : 4.2)) return;
  mark(c, 'fare/haggle');
  says(c, 'fare/haggle', [[0, lines.fareYesterday], [2.2, lines.farePrice], [5.2, lines.fareCard], [6.7, lines.fareWhat]]);
  if (since(c, 'fare/haggle') < 7.9) return;
  // Somebody empties a pocket into his hand. If nobody does, Ines has an idea.
  if (mark(c, 'fare/asks')) c.act({ setProp: 'fare/pay', active: true });
  if (n['fare/given'] === undefined) {
    if (!c.used('fare/pay') && since(c, 'fare/asks') < 5) return;
    mark(c, 'fare/given');
    c.act(c.used('fare/pay') ? lines.farePocket : lines.fareBurgers);
    c.act({ setProp: 'fare/pay', active: false });
    c.act({ signal: 'fare/given' });
  }
  if (since(c, 'fare/given') < 2.7) return;
  if (mark(c, 'said/taken')) c.act(c.used('fare/pay') ? lines.fareButtons : lines.fareTaken);
  if (since(c, 'fare/given') < 4.6) return;
  mark(c, 'fare/writes');
  says(c, 'fare/writes', [[2, lines.fareWrites]]);
  if (since(c, 'fare/writes') < 4.5) return;
  if (mark(c, 'fare/paper')) { c.act({ setProp: 'fare/paper', active: true }); c.act(lines.farePaper); }
  // Rosa takes it if nobody else wants to have it.
  if (!paid(c) && (c.used('fare/paper') || since(c, 'fare/paper') > 7)) {
    mark(c, 'fare/paid');
    c.act({ setProp: 'fare/paper', active: false });
    c.act({ signal: 'fare/paid' });
  }
  // He finishes his sentence, however fast somebody takes it out of his hand.
  if (!paid(c) || since(c, 'fare/paper') < 4) return;
  if (!bothCars(c)) return ends(c);
  mark(c, 'fare/toll');
  says(c, 'fare/toll', [[0.2, lines.fareStay], [2.4, lines.fareToll], [5.5, lines.fareThanks]]);
  if (since(c, 'fare/toll') > 7.3) ends(c);
}

/** What the receipt is good for: the men under the bridge have heard that these people are done, and look away until the chain rattles. */
export function honoured(c: C) {
  if (!paid(c) || c.id !== 'gate' || c.tick % 15) return;
  const { army, acts } = host(c).s, still = c.counters.heard === undefined && c.counters['fare/void'] === undefined;
  // A shot over there is answered. One at the cars was the clerk's own affair.
  if (still && c.noise > 24 && c.near('mouth', 40)) mark(c, 'fare/void');
  for (const q of acts.squads) if (!q.awake && q.calm !== still && ['fires', 'gap', 'sleepers'].includes(army.groups[army.group[q.first]])) { q.calm = still; army.calm.fill(still ? 1 : 0, q.first, q.first + q.count); }
}
