import { ANIMS } from '../../../src/shared/constants.ts';
import { lure } from '../../../src/sim/lure.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { fit } from '../../../src/shared/stride.ts';
import { host, mark, since, user } from './host.ts';
import { unseen } from './army.ts';
import { beat, calm, cue, does, faces, flat, heal, move, nearest, on, pressed, squad, up, violence, type C } from './small.ts';
import { areas, benches, building, court, held, inHall, mess, PART, seat } from './places.ts';
import { lines } from './lines.ts';
import { tread } from '../../../src/sim/tread.ts';

// Ten small things that go on in a prison on its fourth afternoon. Each runs by itself, none is needed, and none of these men begins a
// fight. NOTES.md has one line for each: why, what goes on, what one can do, what stays.
const awake = (c: C) => c.counters.wake !== undefined;
const joins = (c: C, id: string) => { if (calm(c, id)) c.act({ group: id, pose: 'join' }); };
const goes = (c: C, id: string, to: Vec3, pace: 'walk' | 'run' = 'walk') => c.act({ person: id, to, pace });

// ---- 1 The laces. He has never had any, the prisoner behind the bars has nothing else to do, and it is fourteen steps to the corner.
export const BEAT: Vec3[] = [[589.6, -36.05, 70], [590.2, -36.05, 74.7], [590, -36.05, 82]], BARS: Vec3 = [590.2, -36.05, 74.7], TUTOR: Vec3 = [592.6, -36.055, 74.7];
/** So long he stands at the bars with one foot up. */
const LESSON = 12;
export function laces(c: C) {
  const k = c.counters, man = calm(c, 'jailer');
  if (!man) return;
  // Somebody has blown a horn, and he has gone with the others. See horn.ts.
  if (k['shoe/out'] !== undefined && k['shoe/home'] === undefined) { if (violence(c, man.at, 30)) joins(c, 'jailer'); return; }
  const t = since(c, 'laces/at'), taught = t >= 0 && t < LESSON;
  if (awake(c) || violence(c, BARS, 40)) {
    // Both shoes, one bow. Whoever waits until he stands at the bars has one man less to fight, for a while.
    if (taught && t > 2 && mark(c, 'laces/tied')) { cue(c, 'laces/falls'); does(c, 'jailer', 'sit'); }
    if (k['laces/tied'] === undefined || since(c, 'laces/tied') > 14) joins(c, 'jailer');
    return;
  }
  if (t < 0 && flat(man.at, BARS) < 1) {
    k['laces/at'] = c.tick;
    k['laces/n'] = (k['laces/n'] ?? 0) + 1;
    cue(c, 'laces/up');
    man.q.pause = Math.max(man.q.pause, c.tick + LESSON * 30);
  }
  if (taught) {
    does(c, 'jailer', 'work');
    faces(c, 'jailer', TUTOR);
    acts(c, 'jailer', KNEELS);
    if (Math.round(t * 30) === 60) cue(c, 'laces/bow');
    if (Math.round(t * 30) === 90 && up(c).some((p) => flat(p.position, BARS) < 24)) { if (mark(c, 'laces/said')) c.act(lines.laces); }
  }
  // Five steps, and it is open again. He is taught it wrongly, a little, every time.
  if (t > LESSON && t < LESSON + 0.05) cue(c, 'laces/count');
  if (t > LESSON + 4 && t < LESSON + 4.05) cue(c, 'laces/open');
  if (t > LESSON + 7) delete k['laces/at'];
}

// ---- 2 The names. He cannot read them, and she cannot bear to hear it.
export const REGISTER: Vec3 = [605.6, -35.1, 82.6];
export function names(c: C) {
  const k = c.counters;
  if (awake(c)) return;
  const n = Math.floor(c.tick / 270), t = c.tick % 270;
  if (t === 60) cue(c, 'names/' + (n % 8));
  // The first time round nobody says anything. From then on she does, and he says it again, better.
  if (n >= 4 && t === 126) { k['names/better'] = n; cue(c, 'names/right'); }
  if (n >= 4 && t === 186) cue(c, 'names/again');
}
/** The book lies there when he has gone. Whoever takes it along gives them all back their names, under the star. */
export function register(c: C) {
  const k = c.counters, zero = since(c, 'zero');
  if (pressed(c, 'register')) { mark(c, 'names/book'); cue(c, 'names/book'); }
  on(c, 'register', awake(c) && k['names/book'] === undefined && !['dark', 'zero', 'roof'].includes(c.id) && c.big === '');
  if (k['names/book'] !== undefined && zero > 0) for (let i = 0; i < 8; i++) if (zero > 5 + i * 1.7 && mark(c, 'names/true/' + i)) cue(c, 'names/true/' + i);
}

// ---- 3 The pilgrim. The machine counts miles. So it is a road.
export const BELT: Vec3 = [613.6, -36.11, 119.4], BEADLE: Vec3 = [614.9, -36.11, 121.2];
export function pilgrim(c: C) {
  const k = c.counters, man = calm(c, 'pilgrim'), beadle = calm(c, 'beadle');
  if (!man) { if (since(c, 'pilgrim') >= 0 && k['mill/arrived'] === undefined && mark(c, 'mill/empty')) { cue(c, 'mill/empty'); joins(c, 'beadle'); } return on(c, 'belt', false); }
  k.pilgrim ??= c.tick;
  const { s } = host(c), v = s.army.view, stopped = since(c, 'mill/arrived');
  if (pressed(c, 'belt') && mark(c, 'mill/arrived')) {
    // It says 26.2, and the ground stands still. He has arrived.
    cue(c, 'mill/arrived');
    c.act({ give: 'heal', by: 'belt', at: [BELT[0] - 0.9, BELT[1], BELT[2] + 1.4] });
    does(c, 'pilgrim', 'sit');
    does(c, 'beadle', 'spectate');
  }
  on(c, 'belt', stopped < 0);
  if (stopped >= 0) {
    faces(c, 'beadle', BELT);
    if (stopped < 9) acts(c, 'pilgrim', PRAYS);
    if (stopped > 9) does(c, 'pilgrim', 'talk');
    if (stopped > 9 && beadle) does(c, 'beadle', 'talk');
    return;
  }
  // He walks and stays where he is.
  v.anim[man.i] = WALK;
  v.yaw[man.i] = Math.PI;
  if (c.tick % 2) v.phase[man.i] = (v.phase[man.i] + (since(c, 'mill/slow') >= 0 && since(c, 'mill/slow') < 6 ? 0.018 : 0.034)) % 1;
  if (beat(c, 'pilgrim', 44, 6)) { k['mill/miles'] = (k['mill/miles'] ?? 0) + 1; cue(c, 'mill/mile'); }
  if (beat(c, 'pilgrim', 44, 25)) { k['mill/slow'] = c.tick; cue(c, 'mill/slows'); }
  if (beat(c, 'pilgrim', 44, 31)) cue(c, 'mill/verse');
  const t = ((c.tick - k.pilgrim) / 30) % 44;
  faces(c, 'beadle', BELT);
  does(c, 'beadle', t > 5 && t < 10 ? 'work' : t > 27 && t < 36 ? 'talk' : 'guard');
}
const WALK = ANIMS.indexOf('walk'), RUN = ANIMS.indexOf('flee'), KNEELS = ANIMS.indexOf('kneel'), PRAYS = ANIMS.indexOf('pray');
/** What he does with his body, for as long as this is called. Never for somebody who has got up. */
const acts = (c: C, id: string, anim: number) => { const m = calm(c, id); if (m) host(c).s.army.view.anim[m.i] = anim; };

// ---- 4 The saint with the round head. He was the mascot, and he was in the locker room when they came. He has not dared to take it off.
export const SAINT: Vec3 = [613.4, -36.06, 139.3], ALTAR: Vec3[] = [[607.4, -36.06, 137.2], [612, -36.06, 138.4]];
export function saint(c: C) {
  const k = c.counters, server = calm(c, 'server');
  if (k['saint/gone'] !== undefined) return on(c, 'saint', false);
  k.saint ??= c.tick;
  const watched = (server !== undefined && flat(server.at, SAINT) < 4.4) || up(c).some((p) => flat(p.position, SAINT) < 7);
  if (violence(c, SAINT, 11)) { mark(c, 'saint/gone'); cue(c, 'saint/bolts'); goes(c, 'mascot', areas.passage.center, 'run'); joins(c, 'server'); return on(c, 'saint', false); }
  // Somebody brings bread, kneels, and goes backwards out of the door. Then he eats it.
  if (server) {
    const there = flat(server.at, ALTAR[1]) < 0.8, t = since(c, 'saint/bread');
    if (there && (t < 0 || t > 20)) { k['saint/bread'] = c.tick; cue(c, 'saint/bread'); server.q.pause = Math.max(server.q.pause, c.tick + 240); }
    if (t >= 0 && t < 7) { does(c, 'server', 'sit'); faces(c, 'server', SAINT); acts(c, 'server', PRAYS); }
  }
  if (!watched && since(c, 'saint/bread') > 9 && since(c, 'saint/ate') < 0) { k['saint/ate'] = c.tick; cue(c, 'saint/eats'); }
  if (since(c, 'saint/ate') > 16 || (watched && since(c, 'saint/ate') >= 0)) { delete k['saint/ate']; k['saint/bread'] = -99 * 30; cue(c, 'saint/still'); }
  if (pressed(c, 'saint')) {
    mark(c, 'saint/gone');
    cue(c, 'saint/speaks');
    c.act(lines.saint);
    c.act({ give: 'heal', by: 'saint', at: [SAINT[0] - 1.3, SAINT[1], SAINT[2] + 0.6] });
    c.act({ give: 'ammo', by: 'saint', at: [SAINT[0] - 1.3, SAINT[1], SAINT[2] - 0.8] });
    goes(c, 'mascot', areas.passage.center);
    // A saint has got up and walked. Whoever still sits in the next room does not lift a hand today.
    for (const id of ['server', 'pool']) { const m = calm(c, id); if (!m) continue; m.q.calm = true; host(c).s.army.calm.fill(1, m.q.first, m.q.first + m.q.count); does(c, id, 'spectate'); }
  }
  on(c, 'saint', !(server && flat(server.at, SAINT) < 4.4));
}

// ---- 5 The father. She was at the game. He has brought her coat every day.
export const FRONT: Vec3 = [647.4, -36.17, 86.6];
export const WALL: Vec3 = [627, -36.1, 147.4], ROPE: Vec3 = [614, -36.1, 152.4];
/** He left his water where he waits. Out of reach of the coat prompt at the wall. */
export const water: Vec3 = [627, -36.11, 150.5];
export function father(c: C) {
  const k = c.counters, him = c.person('father');
  if (!him) return;
  k.father ??= c.tick;
  const zero = since(c, 'zero'), near = flat(him.position, ROPE) < 1;
  if (zero >= 0) {
    if (zero > 1 && mark(c, 'father/comes')) goes(c, 'father', [areas.star.center[0] + 1.6, areas.star.center[1], areas.star.center[2] + 2.4], flat(him.position, areas.star.center) > 16 ? 'run' : 'walk');
    const her = c.person('student');
    if (zero > 4 && her && flat(her.position, him.position) < 5 && mark(c, 'father/meets')) cue(c, 'father/meets');
    return on(c, 'coat', false);
  }
  // While it is night in there he goes round to the front: that is the way out they will take.
  if (since(c, 'night') > 5 && mark(c, 'father/round')) goes(c, 'father', FRONT);
  if (pressed(c, 'coat') && mark(c, 'father/gives')) { cue(c, 'father/gives'); c.act(lines.father); goes(c, 'father', WALL); }
  if (violence(c, him.position, 40) || since(c, 'host/early') >= 0 || since(c, 'out/opens') >= 0) { if (mark(c, 'father/hides')) { cue(c, 'father/hides'); goes(c, 'father', WALL, 'run'); } }
  on(c, 'coat', k['father/gives'] === undefined);
  if (k['father/gives'] !== undefined || k['father/hides'] !== undefined || k['father/round'] !== undefined) return;
  // Up, to the doors, sent back, and he writes one more line on the parcel. Forty seconds.
  if (beat(c, 'father', 46, 8)) { cue(c, 'father/goes'); goes(c, 'father', ROPE); }
  if (near && !(since(c, 'father/turned') >= 0 && since(c, 'father/turned') < 30)) { k['father/turned'] = c.tick; cue(c, 'father/turned'); }
  if (since(c, 'father/turned') > 5 && since(c, 'father/turned') < 5.05) { cue(c, 'father/back'); goes(c, 'father', WALL); }
  if (beat(c, 'father', 46, 34)) cue(c, 'father/writes');
  if (c.tick % 5 === 0) move(c, 'coat', [him.position[0], him.position[1] + 0.9, him.position[2]]);
}

// ---- 6 Row fourteen. Somebody had planned something for half-time.
export const BOX: Vec3 = (([x, y, z]) => [x, y + 0.5, z] as Vec3)(seat(-23.4, -2.2));
/** The two whose seats they were, each in a pen of his own for four days. */
export const PAIR = [held.NW[1], held.NE[1]] as const;
export function ring(c: C) {
  const k = c.counters, zero = since(c, 'zero');
  if (pressed(c, 'ringBox') && mark(c, 'ring/found')) cue(c, 'ring/found');
  on(c, 'ringBox', k['ring/found'] === undefined && c.big === '');
  if (k['ring/found'] === undefined || zero < 6) return;
  const [a, b] = PAIR.map((id) => c.person(id));
  if (a && b && flat(a.position, areas.star.center) < 5 && flat(b.position, areas.star.center) < 5 && mark(c, 'ring/asks')) cue(c, 'ring/asks');
  if (since(c, 'ring/asks') > 4 && mark(c, 'ring/yes')) cue(c, 'ring/yes');
}

// ---- 7 Eleven to nine. Last night the jailers played the prisoners, on half a court, and whoever lost his helmet in the net has not got it back.
export const HOOP: Vec3 = court(0, 3.05, 12.9), LINE: Vec3 = court(0.4, 0.3, 8.7);
/** How long the ball flies, and how long until it has rolled back. */
export const FLIES = 1.1, ROLLS = 3.4;
export function ball(c: C) {
  const k = c.counters, t = since(c, 'ball/thrown');
  if (pressed(c, 'ball')) {
    const who = user(c, 'ball') ?? nearest(c, LINE);
    if (who) {
      const off = Math.atan2(who.position[0] - HOOP[0], who.position[2] - HOOP[2]) - who.yaw, wide = Math.abs(Math.atan2(Math.sin(off), Math.cos(off)));
      // Whoever looks at the ring hits it. Whoever looks at the ball does not.
      k['ball/thrown'] = c.tick;
      k['ball/in'] = wide < 0.12 && who.pitch > 0.08 ? 1 : 0;
      k['ball/turns'] = (k['ball/last'] ?? -1) === who.id ? 1 : (k['ball/turns'] ?? 0) + 1;
      k['ball/last'] = who.id;
      cue(c, k['ball/in'] ? 'ball/goes' : 'ball/misses');
    }
  }
  if (t >= FLIES && t < FLIES + 0.04) {
    cue(c, k['ball/in'] ? 'ball/in' : 'ball/rim');
    lure(host(c), LINE, 18);
    if (k['ball/in'] && mark(c, 'ball/helmet')) { cue(c, 'ball/helmet'); c.act({ reward: 'ammo', at: court(0.8, 0, 12) }); }
    // Two who take turns, and it goes in: that was the game.
    if (k['ball/in'] && k['ball/turns'] > 1 && mark(c, 'ball/game')) { cue(c, 'ball/game'); heal(c, LINE, 9, 40); }
  }
  // The line lies between two gates. Nobody throws a ball who wanted to open one.
  on(c, 'ball', !['yard', 'doors', 'keys'].includes(c.id) && c.big === '' && c.used('cell/SW') && c.used('cell/SE') && (t < 0 || t > ROLLS));
}

// ---- 8 The coach's dog. They took his dogs. This one has come back every time, so they have tied him up.
/** Further from the gate than both hands reach: whoever wanted to chain it untied the dog. */
export const LEASH: Vec3 = [602.35, -36.29, 38.98], PLACE: Vec3 = [benches.coach[0] + 1.1, benches.coach[1], benches.coach[2] - 1.2];
const INTO: Vec3[] = [[599.6, -36.11, 44], court(-2.4, 0, -20), [597.6, -36.05, 73]], ABOVE: Vec3[] = [court(-2.4, 0, -2.6), court(-9.6, 0, -2.6), court(-10, 0, 8.6), seat(-18, 8.6), PLACE];
/** Along a way that is known to be free. True once he is there. A herd would push at the players, and stumbles on the steps. */
function runs(c: C, dog: NonNullable<ReturnType<typeof calm>>, key: string, way: Vec3[], after: string): boolean {
  const k = c.counters, { s, world } = host(c), v = s.army.view, { i } = dog, n = k[key] ?? 0;
  if (n >= way.length) return true;
  if (since(c, after) < 0) return false;
  const to = way[n], d = flat(dog.at, to), step = fit(5.2) / 30;
  if (d <= step) { k[key] = n + 1; if (n + 1 === way.length) { does(c, 'hound', 'sit'); v.anim[i] = 0; } return n + 1 === way.length; }
  does(c, 'hound', 'guard');
  [v.x[i], v.z[i]] = tread(host(c), { key: 'man' + v.id[i], at: dog.at, man: i }, to, step);
  v.y[i] = world.groundHeight(v.x[i], v.z[i], v.y[i] + 0.5);
  v.yaw[i] = Math.atan2(dog.at[0] - to[0], dog.at[2] - to[2]);
  v.anim[i] = RUN;
  v.phase[i] = (v.phase[i] + 0.07) % 1;
  return false;
}
export function hound(c: C) {
  const k = c.counters, dog = calm(c, 'hound');
  if (!dog) return on(c, 'leash', false);
  k.hound ??= c.tick;
  if (pressed(c, 'leash') && mark(c, 'hound/free')) { cue(c, 'hound/free'); }
  on(c, 'leash', k['hound/free'] === undefined);
  if (k['hound/free'] === undefined) {
    // He hears one of the names, every time.
    if (c.tick % (270 * 8) === 75 && !awake(c)) { cue(c, 'hound/hears'); k['hound/hears'] = c.tick; }
    if (beat(c, 'hound', 31, 12)) cue(c, 'hound/scratches');
    return faces(c, 'hound', since(c, 'hound/hears') >= 0 && since(c, 'hound/hears') < 9 ? areas.northGate.center : [603, -36, 30]);
  }
  // The gate is chained and he is outside: he runs as far as that and waits there. He ran through the steel. Once they have forced it, he comes.
  if (c.used('chain') && k['chain/gives'] === undefined && inHall(dog.at)[2] < -39.7) return void runs(c, dog, 'hound/gate', [court(2.4, 0, -40.7)], 'hound/free');
  // Beside his pen, and when he is out, beside him.
  if (c.used('cell/NW') && k.back !== undefined && since(c, 'back') > 6 && since(c, 'hound/free') > 9 && mark(c, 'hound/up')) { cue(c, 'hound/up'); }
  if (runs(c, dog, 'hound/m0', INTO, 'hound/free') && k['hound/up'] !== undefined) runs(c, dog, 'hound/m1', ABOVE, 'hound/up');
}
/** In the dark he knows three seconds before anybody else which door it will be. */
export function growls(c: C, from: 'lobby' | 'northGate' | 'weights') {
  if (c.counters['hound/up'] === undefined || !calm(c, 'hound')) return;
  faces(c, 'hound', areas[from].center);
  cue(c, 'hound/growls');
}

// ---- 9 The horn. It rains into it, and it says nothing but spit. So he dries it at the fire.
export const HORN: Vec3 = [636.4, -35.2, 109.8], FIRE: Vec3 = [635.6, -36.1, 110.8];
export function horn(c: C) {
  const k = c.counters, man = calm(c, 'hornman');
  const his = user(c, 'horn');
  // Whoever falls with it in his hand goes on from here. He used to wake in the first hall without it, and had the whole way once more.
  if (pressed(c, 'horn') && mark(c, 'horn/have')) { cue(c, 'horn/have'); if (his) k['horn/by0'] = his.id; if (c.id === 'yard') c.act({ checkpoint: true }); }
  // It hangs on the post for as long as nobody has taken it, whatever the man beside it does, and whether he lives: what is seen there can be taken.
  on(c, 'horn', k['horn/have'] === undefined && (!!man || c.id === 'yard'));
  if (!man) return;
  k.horn ??= c.tick;
  const t = ((c.tick - k.horn) / 30) % 38, hangs = t > 6 && t < 27;
  if (k['horn/have'] !== undefined) {
    // He turns round, and looks under everything there is. He tells nobody. How could he.
    if (t > 27 && mark(c, 'horn/looks')) cue(c, 'horn/looks');
    if (k['horn/looks'] !== undefined) does(c, 'hornman', Math.floor(since(c, 'horn/looks') / 5) % 2 ? 'work' : 'spectate');
    return;
  }
  if (beat(c, 'horn', 38, 6)) cue(c, 'horn/hangs');
  if (beat(c, 'horn', 38, 29)) cue(c, 'horn/toot');
  if (beat(c, 'horn', 38, 32)) cue(c, 'horn/answer');
  // He warms his hands with his back to it.
  faces(c, 'hornman', hangs ? FIRE : areas.camp.center);
  does(c, 'hornman', hangs ? 'talk' : t > 27 ? 'work' : 'guard');
}
/** Nobody has a horn, so nobody calls the yard. */
export const mute = (c: C) => c.counters['horn/have'] !== undefined;

// ---- 10 The box of small lights. They took them from the eight. Since then somebody calls every one of them, all day.
export const PHONES: Vec3 = [629.4, -35.6, 86.8];
// On the lobby side of the post. Both can be reached from the door without going around it.
export const loosePhones: Vec3[] = [[627.7, -36.093, 87.7], [627.7, -36.093, 88.4]];
export function phones(c: C) {
  const k = c.counters, man = calm(c, 'keeper');
  if (pressed(c, 'phones') && mark(c, 'phones/have')) {
    cue(c, 'phones/have');
    for (const at of loosePhones) c.act({ reward: 'phone', at });
  }
  if (violence(c, PHONES, 13)) joins(c, 'keeper');
  on(c, 'phones', k['phones/have'] === undefined);
  if (!man || k['phones/have'] !== undefined) return man && does(c, 'keeper', 'sit');
  k.phones ??= c.tick;
  const n = Math.floor((c.tick - k.phones) / 390) % 8, t = ((c.tick - k.phones) % 390) / 30;
  if (t === 2) cue(c, 'phones/lights/' + n);
  // He holds his helmet over it, and it shines through the holes. The eighth time he picks one up, and it speaks.
  if (t === 4) cue(c, n === 7 ? 'phones/answers' : 'phones/covers');
  faces(c, 'keeper', PHONES);
  does(c, 'keeper', t > 4 && t < 9 ? (n === 7 ? 'talk' : 'work') : 'sit');
}

/** The horn from the west. Whoever of these is still at his small business drops it, and is out of the house before the others are in it. */
const SMALL = ['jailer', 'keeper', 'server', 'pilgrim', 'beadle', 'hornman'];
export function dropped(c: C) {
  if (c.tick % 15) return;
  for (const id of SMALL) {
    const q = squad(c, id), { army } = host(c).s;
    if (!q) continue;
    if (mark(c, 'dropped/' + id)) c.act({ group: id, pose: 'flee' });
    for (let i = q.first; i < q.first + q.count; i++) if (army.hp[i] > 0 && unseen(c, army.view.x[i], army.view.y[i], army.view.z[i])) c.retire(army.view.id[i]);
  }
}

/** The benches of the mess table are solid as soon as nobody sits on them or stands in them, and as long as the part of the table they belong to is whole. */
export function seats(c: C) {
  if (c.tick % 5) return;
  const { s, world } = host(c), v = s.army.view, base = world.panelBase(building)!;
  [-1, 0, 1].forEach((j, n) => {
    if (c.counters['bench/gone' + j] !== undefined) return;
    if (!(world.hp[base + mess[n]] > 0)) { mark(c, 'bench/gone' + j); return c.act({ piece: 'bench' + j, do: 'remove' }); }
    if (c.counters['bench/firm' + j] !== undefined) return;
    const on = (p: ArrayLike<number>) => { const [x, y, z] = inHall([p[0], p[1], p[2]]); return Math.abs(x - j * PART) < 1.7 && Math.abs(z) < 1.5 && y < 1.4; };
    if (c.players.some((p) => on(p.position))) return;
    for (let i = 0; i < v.count; i++) if (s.army.hp[i] > 0 && on([v.x[i], v.y[i], v.z[i]])) return;
    mark(c, 'bench/firm' + j); c.act({ piece: 'bench' + j, do: 'start' });
  });
}
