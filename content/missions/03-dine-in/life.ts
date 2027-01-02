import type { Action, MissionContext, Prop } from '../../../src/sim/mission.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { anim, unit } from '../../../src/sim/state.ts';
import { restless } from '../../../src/sim/pastime.ts';
import { pose, poses } from '../../../src/sim/roles.ts';
import { stepTo, turnTo } from '../../../src/sim/lure.ts';
import { ontoSeat } from '../../../src/sim/stage-set.ts';
import { hidden } from '../../../src/sim/director.ts';
import { wound } from '../../../src/sim/combat.ts';
import { grips } from '../../../src/sim/offers.ts';
import { exit } from '../../../src/sim/vehicles.ts';
import { carries, gesture, gestures } from '../../../src/sim/gesture.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { bay, bowls, campYaw, doors, glow, laundry, leavers, letter, nets, off, room, speaker, stew, till, tins, tooth, wagon } from './places.ts';
import { alive, flat, over } from './table.ts';
import { lines } from './lines.ts';
import { BELT, tries } from './ride.ts';
import { tellers } from './fires.ts';
import { FILES } from './lane.ts';

// What goes on in the camp whether anybody comes or not (docs/LIFE.md). Each situation is a timetable: from this second
// on, this man is here and does this. Nobody waits for a player. NOTES.md says what each of the ten is about. All memory
// is in the saved counters: `life/<id>` is the part it is in, `life/<id>/t` the ticks since that began.
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });

/** What a man does while he stands there. The first five are poses of the simulation, the rest single movements. */
type Doing = 'sit' | 'eat' | 'guard' | 'work' | 'talk' | 'idle' | 'kneel' | 'carry' | 'operate' | 'cheer' | 'pray' | 'shout' | 'shove' | 'cower' | 'spot' | 'point' | 'throw' | 'stagger' | Hands;
/** With his hands, and up out of it like a person. See src/sim/gesture.ts. */
const HANDS = ['write', 'mend', 'nap', 'chat'] as const;
type Hands = (typeof HANDS)[number];
/** Where, doing what, looking where, and how many metres a second on the way there. */
type Stand = [at: Vec3, doing: Doing, look?: Vec3, pace?: number];
/** From second `t` on. Whoever is not named goes on with what he was doing. */
interface Key { t: number; who: Record<number, Stand>; cue?: string }
interface Part { seconds: number; then?: string; keys: Key[] }
export interface Scene {
  id: string;
  /** Soldiers, by number. */
  men: UnitId[];
  /** Somebody from the town, who comes after the soldiers in the numbers. */
  person?: { id: string; kind: 'neighbour' | 'student' };
  first: Record<number, Vec3>;
  parts: Record<string, Part>;
  /** What somebody has done, and what follows from it. */
  watch?(c: C, s: Stage): void;
  /** Shots, or the end of supper. True: they do not run away from it. */
  keeps?(c: C, s: Stage): boolean;
  /** What somebody can do here, and as long as what it gives him something. After that it is not offered any more. */
  hands?: Record<string, (c: C, s: Stage) => boolean>;
}
/** They are still there, and nobody has frightened them. */
const calmly = (c: C, s: Stage) => c.counters[s.key + '/off'] === undefined && s.slots.every((i) => i !== undefined);
const PACE = 1.25, WALKS = poses.indexOf('patrol');
const POSED: readonly Doing[] = ['sit', 'eat', 'guard', 'work', 'talk'];
export const group = (id: string, k: number) => `life/${id}/${k}`;
/** One situation while it runs. */
class Stage {
  readonly c: C;
  readonly s: Scene;
  readonly slots: number[];
  constructor(c: C, s: Scene, slots: number[]) { this.c = c; this.s = s; this.slots = slots; }
  get key() { return 'life/' + this.s.id; }
  get part() { return Object.keys(this.s.parts)[this.c.counters[this.key] ?? 0]; }
  /** Seconds in this part. */
  get t() { return (this.c.counters[this.key + '/t'] ?? 0) / 30; }
  go(part: string) { this.c.counters[this.key] = Object.keys(this.s.parts).indexOf(part); this.c.counters[this.key + '/t'] = 0; }
  /** Where number k is, or null if he is not there any more. */
  at(k: number): Vec3 | null {
    const { s, c } = this;
    if (k >= s.men.length) return c.person(s.person!.id)?.position ?? null;
    const i = this.slots[k], v = host(c).s.army.view;
    return i === undefined ? null : [v.x[i], v.y[i], v.z[i]];
  }
  get size() { return this.s.men.length + (this.s.person ? 1 : 0); }
  say(name: string) { this.c.act(cue(`life/${this.s.id}/${name}`)); }
}
const near = (c: C, at: Vec3, far: number) => alive(c).some((p) => flat(p.position, at) < far && Math.abs(p.position[1] - at[1]) < 2.4);
/** Once, as soon as it is true. */
const once = (c: C, key: string, now: boolean) => now && mark(c, key);

/** Takes number k one step further. False: somebody stands in his way, and he waits for that. */
function perform(s: Stage, k: number, [to, doing, look, pace = PACE]: Stand) {
  const { c } = s, g = host(c), at = s.at(k);
  if (!at) return true;
  const far = flat(at, to), dx = (to[0] - at[0]) / Math.max(far, 0.01), dz = (to[2] - at[2]) / Math.max(far, 0.01), going = far > 0.2;
  const blocked = going && alive(c).some((p) => { const x = p.position[0] - at[0], z = p.position[2] - at[2], ahead = x * dx + z * dz; return ahead > 0 && ahead < 1.2 && Math.abs(x * dz - z * dx) < 0.6; });
  if (k >= s.s.men.length) {
    const h = c.person(s.s.person!.id)!;
    if (going && !blocked) { const step = Math.min(far, pace / 30), X = at[0] + dx * step, Z = at[2] + dz * step; h.position = [X, g.world.groundHeight(X, Z, at[1] + 0.6), Z]; }
    else if (c.tick % 30 === 0) h.position = [at[0], g.world.groundHeight(at[0], at[2], at[1] + 0.8), at[2]];
    return !blocked;
  }
  const i = s.slots[k], a = g.s.army, v = a.view, posed = POSED.includes(doing), walks = going && !blocked;
  // Sent away in this very tick. Nobody puts him back on his feet: he would stand there for good.
  if (!(a.hp[i] > 0)) return false;
  a.passive[i] = a.calm[i] = 1;
  a.startle[i] = a.flinch[i] = 0;
  // Until he is up and has laid it aside he goes nowhere.
  if (!gesture(g, i, !going && HANDS.includes(doing as Hands) ? (doing as Hands) : null, { yaw: look && Math.atan2(at[0] - look[0], at[2] - look[2]) })) return !blocked;
  const want = !going && posed ? poses.indexOf(doing as 'sit') : WALKS, move = walks ? anim.walk : blocked ? anim.idle : posed ? [anim.kneel, anim.kneel, anim.brace, anim.operate, anim.idle][POSED.indexOf(doing)] : (anim[doing as 'idle'] ?? anim.idle);
  if (v.pose[i] !== want) v.pose[i] = want;
  if (v.anim[i] !== move) { v.anim[i] = move; v.phase[i] = 0; }
  if (walks) { if (doing !== 'sit' || !ontoSeat(g, i, to, pace)) stepTo(g, i, to, pace / 30, i); }
  else if (look) turnTo(g, i, Math.atan2(at[0] - look[0], at[2] - look[2]), 0.2);
  return !blocked;
}
/** Runs the timetable. */
function run(s: Stage) {
  const { c } = s, part = s.s.parts[s.part], now = c.counters[s.key + '/t'] ?? 0;
  let clear = true;
  for (let k = 0; k < s.size; k++) {
    let stand: Stand | undefined;
    for (const q of part.keys) if (q.t * 30 <= now && q.who[k]) stand = q.who[k];
    if (stand && !perform(s, k, stand)) clear = false;
  }
  // Somebody in the way holds up all of them, so that nobody acts to an empty place.
  if (!clear) return;
  for (const k of part.keys) if (k.cue && Math.round(k.t * 30) === now) s.say(k.cue);
  c.counters[s.key + '/t'] = now + 1;
  if (now + 1 >= part.seconds * 30) s.go(part.then ?? s.part);
}

// ---- 1 The speaker of the drive-through answers
const HEARS = 13;
const order = (k: number): Key[] => {
  const t = k * 22, [a, b, d] = [k % 3, (k + 1) % 3, (k + 2) % 3], { post, front, line } = speaker;
  return [
    { t, who: { [a]: [front, 'talk', post], [b]: [line[0], 'idle', front], [d]: [line[1], 'idle', front] } },
    { t: t + 4, who: { [a]: [front, 'pray', post] }, cue: 'order' },
    { t: t + 7, who: { [a]: [front, 'spot', post] } },
    // It answers. He is two steps back before it has finished.
    { t: t + 9, who: { [a]: [off(front, 0.5, 1), 'cower', post, 3], [b]: [line[0], 'cheer', front], [d]: [line[1], 'cheer', front] }, cue: 'answer' },
    { t: t + 14, who: { [a]: [off(front, 0.5, 1), 'point', post], [b]: [line[0], 'talk', front], [d]: [line[0], 'idle', front] } },
    { t: t + 17, who: { [b]: [line[0], 'idle', post], [d]: [line[1], 'shove', line[0]] } },
  ];
};
const speakerScene: Scene = {
  id: 'speaker', men: ['levy', 'spearman', 'levy'], first: { 0: speaker.front, 1: speaker.line[0], 2: speaker.line[1] },
  parts: { first: { seconds: 66, keys: [...order(0), ...order(1), ...order(2)] } },
  watch(c, s) {
    // She has been telling them all evening how the bolt goes. They bow.
    const t = s.t % 22, asked = c.used('speak');
    if (once(c, 'knows/bolt', (asked || (t > 9 && t < 9.5 && near(c, speaker.post, HEARS))) && !['hide', 'home', 'kitchen'].includes(c.id))) c.act(lines.bolt);
    if (once(c, 'till/open', asked)) { s.say('till'); c.act({ reward: 'ammo', at: till.front }); }
  },
};

// ---- 2 Last night's bags, paid for
/** No people: somebody has kept the bags for whoever ordered them, and somebody else has paid for every one he took. */
const tillScene: Scene = {
  id: 'till', men: [], first: {}, parts: { first: { seconds: 26, keys: [{ t: 0, who: {}, cue: 'ticket' }] } },
  hands: { pennies: (c) => !over(c) },
  watch(c) { if (once(c, 'took/pennies', c.used('pennies') && !over(c))) c.counters.unease = Math.max(0, c.counters.unease ?? 0) + 1; },
};

// ---- 3 Eleven bowls
const porter = (k: number): Vec3 => off(bowls[k], 0.35, 0.7);
const bowlScene: Scene = {
  id: 'bowls', men: ['porter'], first: { 0: porter(0) },
  parts: {
    first: { seconds: 52, keys: [
      ...[0, 2, 4, 6, 8, 10].map((k, n): Key => ({ t: n * 5, who: { 0: [porter(k), 'work', bowls[k], 0.9] }, cue: n % 2 ? undefined : 'wipe' })),
      // He looks down the road they went.
      { t: 31, who: { 0: [porter(10), 'spot', [2760, -32, -386]] } },
      { t: 37, who: { 0: [porter(10), 'pray', [2760, -32, -386]] } },
      { t: 43, who: { 0: [porter(5), 'guard', bowls[5]] } },
    ] },
    kicked: { seconds: 9, then: 'first', keys: [{ t: 0, who: { 0: [porter(5), 'shout', bowls[5], 2.4] } }, { t: 3, who: { 0: [porter(5), 'work', bowls[5]] } }] },
    turned: { seconds: 14, then: 'first', keys: [{ t: 0, who: { 0: [porter(6), 'guard', bowls[5]] } }, { t: 3, who: { 0: [porter(6), 'pray', bowls[5]] } }] },
  },
  hands: { turnBowl: (c) => !over(c) && c.id === 'among' },
  watch(c, s) {
    if (over(c) || c.id !== 'among') return;
    if (once(c, 'bowls/kicked', near(c, bowls[5], 4.5) && bowls.some((b) => near(c, b, 0.4)))) { c.counters.unease = Math.max(0, c.counters.unease ?? 0) + 0.7; s.say('kick'); s.go('kicked'); }
    // One turned over: somebody knows that he is not coming. It will be told at the table.
    if (once(c, 'bowls/turned', c.used('turnBowl'))) { c.counters.unease = (c.counters.unease ?? 0) - 1; s.say('turned'); s.go('turned'); }
  },
};

// ---- 4 Light in a bowl
const { under, beside, friend, pole } = glow, FACE: Vec3 = off(pole, 0, 0, 6);
const glowScene: Scene = {
  id: 'glow', men: ['levy', 'levy'], first: { 0: under, 1: friend },
  parts: {
    first: { seconds: 42, keys: [
      { t: 0, who: { 0: [under, 'kneel', pole], 1: [friend, 'sit', under] }, cue: 'fill' },
      { t: 6, who: { 0: [off(friend, -0.9, -0.5), 'kneel', friend, 0.65] }, cue: 'carry' },
      // It was violet under the sign. Here it is water.
      { t: 22, who: { 1: [friend, 'talk', off(friend, -1, -0.5)] }, cue: 'show' },
      { t: 26, who: { 0: [off(friend, -0.9, -0.5), 'point', pole] } },
      { t: 30, who: { 0: [under, 'idle', pole], 1: [friend, 'sit', under] }, cue: 'pour' },
    ] },
    lift: { seconds: 14, then: 'both', keys: [{ t: 0, who: { 0: [under, 'idle', friend], 1: [beside, 'spot', pole, 0.75] }, cue: 'lift' }, { t: 9, who: { 0: [under, 'cheer', beside] } }] },
    both: { seconds: 30, keys: [{ t: 0, who: { 0: [under, 'spot', FACE], 1: [beside, 'sit', FACE] } }, { t: 14, who: { 0: [under, 'talk', beside] } }, { t: 20, who: { 0: [under, 'sit', FACE] } }] },
    hide: { seconds: 30, keys: [{ t: 0, who: { 0: [off(friend, -0.8, -0.3), 'cower', pole, 3.2], 1: [friend, 'cower', pole] } }] },
  },
  hands: { liftFriend: (c, s) => s.part === 'first' && calmly(c, s) },
  watch(c, s) { if (once(c, 'glow/lifted', c.used('liftFriend') && s.part === 'first')) s.go('lift'); },
  // One of them cannot run, and the other does not.
  keeps(c, s) { if (s.part !== 'hide') s.go('hide'); return true; },
};

// ---- 5 The letter
const { desk, says, holds } = letter;
const page = (from: number, w: number, d: number, h: number): Key[] => [
  { t: from, who: { [w]: [desk, 'write', says], [d]: [says, 'chat', desk], [h]: [holds, 'carry', desk] }, cue: 'write' },
  // His arms get tired. It rains on the paper, and both of them look up.
  { t: from + 13, who: { [h]: [holds, 'idle', desk] }, cue: 'drip' },
  { t: from + 15, who: { [w]: [desk, 'point', holds], [d]: [says, 'shout', holds] } },
  { t: from + 18, who: { [w]: [desk, 'write', says], [d]: [says, 'chat', desk], [h]: [holds, 'carry', desk] }, cue: 'hold' },
];
const letterScene: Scene = {
  id: 'letter', men: ['priest', 'levy', 'spearman'], first: { 0: desk, 1: says, 2: holds },
  parts: {
    // Then it is the other one's turn to have a mother.
    first: { seconds: 64, keys: [...page(0, 0, 1, 2), ...page(32, 0, 2, 1)] },
    three: { seconds: 24, keys: [{ t: 0, who: { 0: [desk, 'write', says], 1: [says, 'chat', desk], 2: [off(holds, 0.4, -0.4), 'sit', desk] }, cue: 'write' }, { t: 12, who: { 1: [says, 'sit', desk], 2: [off(holds, 0.4, -0.4), 'talk', desk] } }] },
    wrongWay: { seconds: 30, keys: [{ t: 0, who: { 0: [desk, 'guard', off(desk, -9, 2)], 1: [says, 'point', off(desk, -9, -4)], 2: [holds, 'point', off(desk, -9, -4)] }, cue: 'point' }] },
  },
  hands: { holdShield: (c, s) => s.part === 'first' && calmly(c, s) },
  watch(c, s) { if (once(c, 'letter/held', c.used('holdShield') && s.part === 'first')) s.go('three'); },
  // Nobody shoots at somebody who has held his shield for him.
  keeps(c, s) { if (c.counters['letter/held'] === undefined) return false; if (c.id === 'lane' && s.part !== 'wrongWay') s.go('wrongWay'); return true; },
};
export const kindness = (c: C) => c.counters['letter/held'] !== undefined;

// ---- 6 Two men and a net
const spots = [nets.a, nets.b];
/** Each throws from his own place. */
const throwing = (t: number, a: number, b: number): Key[] => {
  const from = spots[a], to = spots[b], beside = off(to, (from[0] - to[0]) * 0.24, (from[2] - to[2]) * 0.24);
  return [
    { t, who: { [a]: [from, 'idle', to], [b]: [to, 'guard', from] } },
    { t: t + 3, who: { [a]: [from, 'throw', to] } },
    { t: t + 3.7, who: { [b]: [to, 'cower', from] }, cue: 'throw/' + b },
    { t: t + 6, who: { [a]: [from, 'cheer', to], [b]: [to, 'stagger', from] } },
    // How it goes on is easy. How it comes off is another matter.
    { t: t + 9, who: { [a]: [beside, 'mend', to], [b]: [to, 'kneel', from] } },
    { t: t + 19, who: { [a]: [beside, 'talk', to], [b]: [to, 'idle', from] }, cue: 'free' },
  ];
};
const netScene: Scene = {
  id: 'nets', men: ['netter', 'netter'], first: { 0: nets.a, 1: nets.b },
  parts: {
    first: { seconds: 52, keys: [...throwing(0, 0, 1), ...throwing(26, 1, 0)] },
    torn: { seconds: 11, then: 'first', keys: [{ t: 0, who: { 0: [nets.a, 'spot', nets.heap], 1: [nets.b, 'spot', nets.heap] }, cue: 'torn' }, { t: 3, who: { 0: [nets.a, 'shout', nets.b], 1: [nets.b, 'shout', nets.a] } }, { t: 7, who: { 0: [nets.a, 'point', nets.b], 1: [nets.b, 'point', nets.a] } }] },
  },
  watch(c, s) { if (once(c, 'nets/cut', c.used('cutCords'))) s.go('torn'); },
};
/** The first net that falls on each of them was cut an hour ago. It gives them one more run, not the way out. */
export function cutNets(c: C) {
  if (c.counters['nets/cut'] === undefined) return;
  host(c).s.players.forEach((p, i) => { if (p.netTicks && p.health > 0 && c.counters.caught === undefined && c.elapsed < 50 && mark(c, 'nets/gave/' + i)) { p.netTicks = 0; c.act(cue('life/nets/gives')); } });
}

// ---- 7 Two who have had enough
const { bundle, corner, wall, road } = leavers;
const leaveScene: Scene = {
  id: 'leave', men: ['levy', 'levy'], first: { 0: bundle, 1: corner },
  parts: {
    first: { seconds: 96, then: 'go', keys: [
      ...[0, 48].flatMap((t): Key[] => [
        { t, who: { 0: [bundle, 'work', wall], 1: [corner, 'spot', room(9, -8)] }, cue: 'pack' },
        { t: t + 14, who: { 1: [off(bundle, 1, 0.5), 'talk', bundle] } },
        { t: t + 20, who: { 0: [wall, 'sit', bundle] } },
        { t: t + 26, who: { 1: [off(wall, 0.9, 0.4), 'shove', wall] } },
        { t: t + 32, who: { 0: [wall, 'talk', off(wall, 1, 0.4)] } },
        { t: t + 38, who: { 0: [bundle, 'kneel', wall], 1: [corner, 'spot', room(9, -8)] } },
      ]),
    ] },
    seen: { seconds: 6, then: 'go', keys: [{ t: 0, who: { 0: [bundle, 'cower', corner], 1: [off(bundle, 1, 0.5), 'cower', bundle] }, cue: 'seen' }, { t: 3, who: { 0: [bundle, 'guard', corner], 1: [off(bundle, 1, 0.5), 'guard', corner] } }] },
    go: { seconds: 40, keys: [{ t: 0, who: { 0: [road[0], 'spot', bundle, 1.7], 1: [road[0], 'idle', road[1], 1.8] }, cue: 'go' }, { t: 7, who: { 0: [road[1], 'idle', road[1], 2], 1: [off(road[1], 1, 0.6), 'idle', road[1], 2] } }] },
  },
  watch(c, s) {
    if (s.part === 'first' && near(c, bundle, 5) && mark(c, 'leave/seen')) { s.go('seen'); c.act(lines.leavers); }
    if (s.part !== 'go' || s.t < 0.5) return;
    // What they do not need where they are going.
    if (mark(c, 'leave/gone')) c.act({ reward: 'crossbow', at: bundle });
    const g = host(c);
    s.slots.forEach((i, k) => { const at = s.at(k); if (i !== undefined && at && s.t > 14 && (hidden(g, ...at) || !near(c, at, 48))) c.retire(g.s.army.view.id[i]); });
  },
  keeps: (_, s) => s.part === 'go',
};

// ---- 8 Soup for two
const { pot, door, car } = wagon;
const carScene: Scene = {
  id: 'car', men: [], person: { id: 'old', kind: 'neighbour' }, first: { 0: pot },
  parts: {
    first: { seconds: 52, keys: [
      { t: 0, who: { 0: [pot, 'idle'] }, cue: 'served' },
      { t: 6, who: { 0: [door, 'idle', undefined, 0.95] }, cue: 'carry' },
      { t: 22, who: {}, cue: 'handed' },
      { t: 33, who: { 0: [pot, 'idle', undefined, 0.95] }, cue: 'empty' },
    ] },
    // Somebody else carries the second bowl.
    helped: { seconds: 40, then: 'first', keys: [{ t: 0, who: { 0: [door, 'idle', undefined, 1.1] } }] },
    together: { seconds: 30, keys: [{ t: 0, who: { 0: [door, 'idle'] } }] },
    hide: { seconds: 30, keys: [{ t: 0, who: { 0: [off(car, -1.3, -2.2), 'cower', undefined, 3.4] } }] },
  },
  watch(c, s) {
    const n = c.counters;
    // Full on the way there, and empty under his arm on the way back.
    carries(c, 'old', s.part === 'first' && s.t > 5 && s.t < 22 ? 'bowl' : null);
    if (c.used('secondBowl') && n['bowl/by'] === undefined && n['bowl/given'] === undefined) {
      const g = host(c), prop = g.s.props.findIndex(p => p.id === 'secondBowl');
      const carrier = alive(c).find(p => grips(g, p, 'prop', prop) && flat(p.position, pot) < 2.3) ?? c.near(pot, 2.3);
      if (!carrier) return;
      n['bowl/by'] = c.tick;
      n['bowl/carrier'] = carrier.id;
      n['bowl/version'] = g.slotVersion(carrier.id);
      s.go('helped');
      s.say('yours');
    }
    if (n['bowl/by'] !== undefined && n['bowl/given'] === undefined) {
      const carrier = c.players.find(p => p.id === n['bowl/carrier'] && host(c).slotVersion(p.id) === n['bowl/version']);
      if (carrier && carrier.health > 0 && flat(carrier.position, door) < 2.8 && Math.abs(carrier.position[1] - door[1]) < 2.4) { mark(c, 'bowl/given'); s.say('given'); s.go('together'); c.act({ reward: 'ammo', at: off(door, 0.9, 0.6) }); }
      // Eaten on the way. He gets himself another one.
      else if (!carrier || since(c, 'bowl/by') > 38) { delete n['bowl/by']; s.say('lost'); host(c).s.used = host(c).s.used.filter((id) => id !== 'secondBowl'); c.act({ setProp: 'secondBowl', active: true }); }
    }
    if (once(c, 'said/old', s.part === 'first' && s.t < 6 && near(c, pot, 9) && c.id === 'among')) c.act(lines.old);
    // Locked, and the battery has been flat since noon.
    const v = c.vehicle('wagon'), g = host(c);
    if (v) g.s.counters['shut/' + v.id] = c.tick + 2;
    for (const p of g.s.players) if (v && p.vehicle === v.id) exit(g, p);
    if (v && tries(c, v) && once(c, 'said/flat', true)) s.say('locked');
  },
  keeps(_, s) { if (s.part !== 'hide') s.go('hide'); return true; },
};

// ---- 9 Toothache
const { chair, she, next, last } = tooth;
const pull = (k: number): Key[] => {
  const t = k * 26, [a, b, d] = [k % 3, (k + 1) % 3, (k + 2) % 3], HER = 3;
  return [
    { t, who: { [a]: [chair, 'sit', next], [b]: [next, 'idle', chair], [d]: [last, 'idle', chair], [HER]: [she, 'idle'] }, cue: 'next' },
    { t: t + 5, who: { [d]: [tooth.holds, 'operate', chair] }, cue: 'open' },
    { t: t + 11, who: { [a]: [off(chair, -0.8, -0.6), 'shout', next], [b]: [next, 'cower', chair] }, cue: 'out' },
    { t: t + 14, who: { [a]: [off(chair, -0.8, -0.6), 'idle', she], [d]: [tooth.holds, 'cheer', chair] } },
    // An onion. She has eleven by now.
    { t: t + 17, who: { [a]: [off(chair, -0.8, -0.6), 'carry', she] }, cue: 'paid' },
    { t: t + 20, who: { [a]: [last, 'talk', next], [d]: [off(next, -0.6, -0.6), 'shove', next] } },
  ];
};
const toothScene: Scene = {
  id: 'tooth', men: ['levy', 'spearman', 'levy'], person: { id: 'dentist', kind: 'student' }, first: { 0: chair, 1: next, 2: last, 3: she },
  parts: {
    first: { seconds: 78, keys: [...pull(0), ...pull(1), ...pull(2)] },
    hide: { seconds: 30, keys: [{ t: 0, who: { 3: [off(she, 1.6, 1.4), 'cower', undefined, 3.4] } }] },
  },
  hands: { holdLight: (c) => !over(c) },
  watch(c, s) {
    if (once(c, 'said/tooth', s.part === 'first' && s.t % 26 > 5 && s.t % 26 < 6 && near(c, chair, 10))) c.act(lines.tooth);
    if (once(c, 'tooth/lit', c.used('holdLight') && !over(c))) { s.say('thanks'); c.act({ give: 'heal', by: 'holdLight', at: off(she, -0.4, 1.3) }); }
  },
  keeps(_, s) {
    if (s.part !== 'hide') s.go('hide');
    // She stays. The three with the teeth do not.
    return false;
  },
};

// ---- 10 The man at the pot
const stewScene: Scene = {
  id: 'stew', men: ['levy'], first: { 0: stew.man },
  parts: {
    first: { seconds: 40, keys: [
      { t: 0, who: { 0: [stew.man, 'operate', stew.pot] }, cue: 'stir' },
      { t: 11, who: { 0: [stew.man, 'carry', stew.pot] }, cue: 'taste' },
      { t: 14, who: { 0: [stew.shelf, 'work', room(6, 4.9)] } },
      { t: 21, who: { 0: [stew.man, 'operate', stew.pot] }, cue: 'salt' },
      { t: 30, who: { 0: [stew.man, 'spot', room(0, 0)] } },
    ] },
    share: { seconds: 6, then: 'first', keys: [{ t: 0, who: { 0: [stew.man, 'guard', stew.shelf] }, cue: 'share' }] },
    // Somebody has been given the ladle, and he can get on with the rest of it.
    away: { seconds: 26, keys: [{ t: 0, who: { 0: [stew.shelf, 'work', room(6, 4.9)] }, cue: 'away' }, { t: 17, who: { 0: [stew.shelf, 'spot', stew.pot] } }] },
  },
  watch(c, s) {
    // The roof is down, they are fighting in the next room, and he was told: it must not burn.
    if (once(c, 'said/stew', c.id === 'house' && near(c, stew.pot, 5) && s.slots[0] !== undefined)) c.act(lines.stew);
    const lent = c.id === 'kitchen' && c.counters['pot/at'] !== undefined;
    if (!lent && c.counters['pot/at'] !== undefined && c.counters['stew/shared'] === undefined && c.counters['stew/spilt'] === undefined && mark(c, 'taste/back')) c.act({ setProp: 'taste', active: true });
    if (s.slots[0] === undefined && c.prop('taste')?.active) c.act({ setProp: 'taste', active: false });
    if (lent !== (s.part === 'away')) s.go(lent ? 'away' : 'first');
    if (once(c, 'stew/shared', c.used('taste') && s.slots[0] !== undefined)) { s.go('share'); c.act({ give: 'heal', by: 'taste', at: off(stew.man, 0, 0) }); }
    if ((c.used('spill') || c.counters['dust/lit'] !== undefined) && mark(c, 'stew/spilt')) {
      s.say('spilt');
      c.act({ setProp: 'taste', active: false });
      const g = host(c), a = g.s.army, v = a.view;
      for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !a.boss[i] && !s.slots.includes(i) && flat([v.x[i], 0, v.z[i]], stew.pot) < 3.2 && Math.abs(v.y[i] - stew.pot[1]) < 1.5) wound(g, i, 45, [0, 0, 0], 'fire');
      frighten(s);
    }
  },
  keeps: () => true,
};

// ---- 11 A dog on the label
/** They cannot read it, so they go by the picture. Whoever turns the tin round has saved tomorrow's soup. */
const tinScene: Scene = {
  id: 'tins', men: ['levy', 'porter'], first: { 0: tins.shelf, 1: tins.clerk },
  parts: {
    first: { seconds: 34, keys: [
      { t: 0, who: { 0: [tins.shelf, 'operate', tins.pile], 1: [tins.clerk, 'work', tins.shelf] }, cue: 'tin' },
      { t: 6, who: { 0: [tins.shelf, 'spot', tins.clerk] }, cue: 'dog' },
      { t: 11, who: { 1: [tins.clerk, 'point', tins.pile] } },
      { t: 16, who: { 0: [tins.shelf, 'kneel', tins.pile], 1: [tins.clerk, 'idle', tins.shelf] }, cue: 'open' },
      { t: 22, who: { 0: [tins.shelf, 'stagger', tins.pile] }, cue: 'taste' },
      { t: 25, who: { 1: [tins.clerk, 'cheer', tins.shelf], 0: [tins.shelf, 'idle', tins.clerk] } },
      { t: 29, who: { 1: [tins.clerk, 'work', tins.shelf] } },
    ] },
    sorted: { seconds: 24, then: 'first', keys: [
      { t: 0, who: { 0: [tins.shelf, 'pray', tins.pile], 1: [tins.clerk, 'work', tins.shelf] } },
      { t: 4, who: { 0: [tins.shelf, 'carry', tins.clerk] }, cue: 'apart' },
      { t: 9, who: { 0: [tins.shelf, 'operate', tins.pile] } },
    ] },
  },
  hands: { turnTin: (c, s) => !over(c) && calmly(c, s) },
  watch(c, s) {
    if (once(c, 'said/dog', s.part === 'first' && s.t > 6.5 && s.t < 9 && near(c, tins.shelf, 6) && !over(c))) c.act(lines.dog);
    if (once(c, 'tins/turned', c.used('turnTin') && !over(c))) { s.say('shown'); s.go('sorted'); c.counters.unease = Math.max(0, (c.counters.unease ?? 0) - 0.5); }
  },
};

// ---- 12 A receipt under every door
/** What has been taken is written down, whether anybody is there to read it or not. They have not been told about the light. */
const knock = (k: number): Key[] => {
  const t = k * 24, d = doors[k], by = off(d, 1.4, 1.2), shop = off(d, 0, 6);
  return [
    { t, who: { 0: [by, 'operate', shop, 1.1], 1: [d, 'idle', shop, 1.2] } },
    { t: t + 12, who: { 1: [d, 'operate', shop] }, cue: 'knock' },
    { t: t + 15, who: { 0: [by, 'spot', shop] } },
    { t: t + 17, who: { 1: [d, 'work', by] } },
    { t: t + 20, who: { 1: [d, 'kneel', shop] }, cue: 'slip/' + k },
  ];
};
/** From the man with the shopping cart to its middle. */
const AHEAD = 0.95;
const doorScene: Scene = {
  id: 'doors', men: ['porter', 'levy'], first: { 0: off(doors[0], 1.4, 1.2), 1: doors[0] },
  parts: { first: { seconds: 80, keys: [...knock(0), ...knock(1), ...knock(2)] } },
  hands: { cart: (_, s) => s.slots[0] !== undefined },
  watch(c, s) {
    const i = s.at(0), cart = host(c).s.props.find((p) => p.id === 'cart');
    // Before him, on the side of the shops, and not round him.
    if (i && cart) cart.position = [i[0], i[1] + 0.6, i[2] + AHEAD];
    if (once(c, 'said/home', s.t % 24 > 15 && s.t % 24 < 17 && near(c, s.at(1) ?? doors[0], 14))) c.act(lines.home);
    // He gives what is asked for. It is written down.
    if (i && once(c, 'cart/taken', c.used('cart'))) { s.say('receipt'); c.act({ give: 'ammo', by: 'cart', at: off(i, 0.8, -0.9) }); }
  },
  keeps: () => true,
};

// ---- 13 Warm water
/** One of them has found out what the thing with the brushes is for. */
const shirtScene: Scene = {
  id: 'shirts', men: ['levy'], first: { 0: laundry.tub },
  parts: {
    first: { seconds: 36, keys: [
      { t: 0, who: { 0: [laundry.tub, 'kneel', laundry.line] }, cue: 'wring' },
      { t: 9, who: { 0: [laundry.line, 'operate', laundry.warm] }, cue: 'hang' },
      { t: 16, who: { 0: [laundry.warm, 'cower', bay(0)] } },
      { t: 24, who: { 0: [laundry.warm, 'spot', bay(0)] }, cue: 'warm' },
      { t: 30, who: { 0: [laundry.tub, 'idle', laundry.line] } },
    ] },
    thanks: { seconds: 14, then: 'first', keys: [{ t: 0, who: { 0: [laundry.line, 'pray'] } }, { t: 4, who: { 0: [laundry.line, 'operate', laundry.warm] } }] },
  },
  hands: { otherEnd: calmly },
  watch(c, s) {
    if (once(c, 'said/warm', near(c, laundry.line, 13) && s.t > 3 && s.t < 30 && s.slots[0] !== undefined)) c.act(lines.warm);
    // Somebody has held the other end for him. He has seen nobody, if anybody should ask.
    if (once(c, 'shirts/held', c.used('otherEnd') && s.slots[0] !== undefined)) { s.say('held'); s.go('thanks'); }
    if (since(c, 'wash/in') > BELT.out - 2) frighten(s);
  },
  keeps: () => true,
};

export const scenes: readonly Scene[] = [speakerScene, tillScene, bowlScene, glowScene, letterScene, netScene, leaveScene, carScene, toothScene, stewScene, tinScene, doorScene, shirtScene];

function frighten(s: Stage) {
  if (!mark(s.c, s.key + '/off')) return;
  s.say('off');
  const g = host(s.c);
  for (const i of s.slots) if (i !== undefined) { pose(g, i, 'flee'); g.s.army.calm[i] = 1; }
}
/** Every tick, in every act but the last. */
export function life(c: C) {
  gestures(c);
  if (['hide', 'home'].includes(c.id)) return;
  const a = host(c).s.army, v = a.view, slots = new Map<string, number>(), names = a.groups;
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && a.group[i] && names[a.group[i]]?.startsWith('life/')) slots.set(names[a.group[i]], i);
  // A gun up in the camp, or the roof coming down.
  const loud = c.counters.rude !== undefined || since(c, 'truce/end') > 0.6;
  // Four files that were told to stand and wait. That is long: now and then one sees to his boot, drinks, or has a word with his neighbour. Not the sergeants.
  if (c.id === 'among' && !loud) restless(host(c), FILES, campYaw + Math.PI, undefined, (i) => v.unit[i] !== unit.sergeant);
  for (const scene of [...scenes, ...tellers]) {
    const s = new Stage(c, scene, scene.men.map((_, k) => slots.get(group(scene.id, k))!));
    const hurt = s.slots.some((i) => i !== undefined && a.hp[i] < a.max[i]), gone = c.counters[s.key + '/off'] !== undefined;
    if (!gone && (hurt || (loud && !scene.keeps?.(c, s)))) frighten(s);
    scene.watch?.(c, s);
    for (const id in scene.hands) { const q = c.prop(id), on = scene.hands[id](c, s); if (q && !c.used(id) && q.active !== on) c.act({ setProp: id, active: on }); }
    // Shot, or a long way off by now.
    if (s.size && !s.slots.some((i) => i !== undefined) && !scene.person) continue;
    if (c.counters[s.key + '/off'] === undefined) { run(s); continue; }
    // Gone, except whoever is from here.
    if (scene.person) for (const k of s.s.parts[s.part].keys) { const stand = k.who[scene.men.length]; if (stand && s.part === 'hide') perform(s, scene.men.length, stand); }
    if (c.tick % 20 === 0) for (const i of s.slots) if (i !== undefined && !alive(c).some((p) => flat(p.position, [v.x[i], 0, v.z[i]]) < 32)) c.retire(v.id[i]);
  }
}

/** Everybody in his place before anybody comes. */
export const peopled: Action[] = [
  { vehicle: 'sedan', at: car, yaw: wagon.yaw, tag: 'wagon' },
  { throttle: 'wagon', enabled: false },
  ...[...scenes, ...tellers].flatMap((s): Action[] => [
    ...s.men.map((unit, k): Action => ({ spawn: { unit, at: s.first[k], count: 1, group: group(s.id, k), pose: 'guard', fixed: true, contingent: unit === 'netter' ? 'orsola' : k % 2 ? 'pilgrims' : 'redBoar' } })),
    ...(s.person ? [{ person: s.person.id, kind: s.person.kind, at: s.first[s.men.length] } satisfies Action] : []),
  ]),
];
const hand = (id: string, says: string, at: Vec3, work: number, radius = 1.9): Prop => ({ id, says, via: 'use', at: off(at, 0, 0, 0.6), radius, work, actions: [] });
/** What somebody can do in each of them. None of it is needed. */
export const handles: Prop[] = [
  hand('speak', 'Press the button', speaker.front, 0.8, 1.7),
  hand('pennies', 'Take the pennies', till.front, 1.5, 1.8),
  hand('turnBowl', 'Turn the bowl over', bowls[5], 2.5, 1.9),
  hand('liftFriend', 'Help him up', friend, 3, 2.1),
  hand('holdShield', 'Hold the shield', holds, 4, 2),
  hand('cutCords', 'Cut the cords', nets.heap, 4, 1.9),
  hand('secondBowl', 'Carry the second bowl', pot, 0.8, 2),
  hand('holdLight', 'Hold the light', tooth.light, 4, 1.6),
  hand('taste', 'Taste the stew', stew.man, 1, 1.9),
  hand('turnTin', 'Turn the tin round', tins.shelf, 1.2, 1.8),
  hand('cart', 'Take something', off(doors[0], 1.4, 1.2 + AHEAD), 0.8, 2),
  hand('otherEnd', 'Hold the line', laundry.line, 3, 2),
  { id: 'spill', via: 'shot', at: off(stew.pot, 0, 0, 0.9), radius: 0.5, actions: [] },
];
