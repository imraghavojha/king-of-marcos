import type { Action, MissionContext, Prop } from '../../../src/sim/mission.ts';
import type { Contingent } from '../../../src/shared/look.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { wound } from '../../../src/sim/combat.ts';
import { pose } from '../../../src/sim/roles.ts';
import { anim } from '../../../src/sim/state.ts';
import { fit } from '../../../src/shared/stride.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { bang, cast, doing, engage, hurt, leave, play, rise, round, seen, tell, towards, type Step } from '../10-epiphany/cast.ts';
import { ringed, things } from './camp.ts';
import { clear, please } from './crowd.ts';
import { bowl, local, south } from './places.ts';

// Ten small things that go on under and around the stadium this evening, whether anybody comes or not. See NOTES.md, "Life".
// They read the evening (round, field, broken) and never write it. Two of them send a signal that evening.ts already knows.
type C = MissionContext;
type P = readonly [x: number, z: number];
const at = ([x, z]: P, y?: number): Vec3 => bowl(x, z, y);
const off = ([x, z]: P, dx: number, dz: number): P => [x + dx, z + dz];
const flat = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const man = (group: string, unit: UnitId, p: P, contingent: Contingent = 'household'): Action => ({ spawn: { at: at(p), unit, group: 'life/' + group, contingent, pose: 'guard', fixed: true, yaw: 0 } });
/** This tick, and not only at some time. */
const heard = (c: C, signal: string) => host(c).events.some((e) => e.type === 'mission' && e.phase === signal);
/** The tick in which something was last said, whoever said it, or -1. */
const last = (c: C, signal: string) => host(c).s.told.find((t) => t.id === signal)?.at ?? -1;
/** A shot, a blast, or a bottle on the concrete. */
const loud = (c: C, p: Vec3, r: number) => bang(c, p, r) || host(c).events.some((e) => e.type === 'clatter' && flat(e.position, p) < r * 0.6);
const pace = (p: { velocity: Vec3 }) => Math.hypot(p.velocity[0], p.velocity[2]);
const where = (c: C, i: number): Vec3 => { const v = host(c).s.army.view; return [v.x[i], v.y[i], v.z[i]]; };
/** Whoever stands on his feet next to a place, however far away that is. */
const closest = (c: C, p: Vec3) => c.players.filter((q) => q.health > 0).sort((a, b) => flat(a.position, p) - flat(b.position, p))[0];
/** It is still a show. */
const show = (c: C) => c.counters.broken === undefined;
/** Where each of them goes when it is over. Nobody goes through the lists. */
const WAYS: Record<string, P[]> = {
  'life/falls': [[59.4, 2.2], [52, -5.6], [38, -5.6]],
  'life/dogs': [[52, -10], [50, -6], [38, -5.6]],
  'life/keeper': [[52, -10], [50, -6], [38, -5.6]],
  // Along the low wall before the seats as far as the mouth of the tunnel, not through it.
  'life/odds': [[38.8, 30], [38.8, 46], [48, 45.6]],
  'life/groom': [[26.6, 70.4], [12, 76]],
  'life/ankles': [[48, 44], [48, 60]],
  'life/waltz': [[70.2, 8], [66, 3.4], [59.4, 2.2], [52, -5.6], [38, -5.6]],
};
const home = (c: C, group: string, pace = 2.6) => leave(c, group, WAYS[group].map((p) => at(p)), pace);
/** One movement of a man who follows his steps, from its beginning (0) to its end (1). */
function move(c: C, i: number | undefined, name: 'attackHigh' | 'knockdown' | 'getUp' | 'stagger', k: number) {
  const v = host(c).s.army.view;
  if (i === undefined || !v.pose[i] || k < 0) return;
  [v.pose[i], v.anim[i], v.phase[i]] = [8, anim[name], Math.min(0.98, k)];
}

// ---- 1. The walk under the east stand. It is Thursday, and there is a game on Saturday. So the line is painted again.
/** Along x, from the first place to the last. It runs past both cells and ends where the team would line up. */
export const LINE = { x: 52.4, from: -2, to: 42 };
/** He walks this far behind the place where the paint comes out. */
export const ARM = 1.85;
const PAINTS = 0.55, BACK = 2.1, DONE = (LINE.to - LINE.from) / PAINTS, TURNS = DONE + 8, HOME = TURNS + (LINE.to - LINE.from) / BACK, AGAIN = HOME + 4;
export const PEG: Vec3 = bowl(LINE.x, LINE.to + 0.8, 0.9);
/** Round the wall of tunnel A and out of it, between the pens and round to the fence, from where a string reaches the other machine. */
const ERRAND: P[] = [[59.4, -3.6], [59.4, -5.6], [39.5, -5.6], [29, -4], [28.5, 6]];
const painting = (t: number) => (t < DONE ? LINE.from + PAINTS * t : t < TURNS ? LINE.to : t < HOME ? LINE.to - BACK * (t - TURNS) : LINE.from);
/** Slowly, on his own two feet. True when he is there. */
function stroll(c: C, h: { position: Vec3; mode: string }, [X, , Z]: Vec3, metres: number) {
  const [x, y, z] = h.position, d = Math.hypot(X - x, Z - z), k = Math.min(1, metres / 30 / Math.max(d, 0.001)), nx = x + (X - x) * k, nz = z + (Z - z) * k;
  h.mode = 'wait';
  if (d > 0.02) h.position = [nx, host(c).world.groundHeight(nx, nz, y + 0.7), nz];
  return d < 0.15;
}
function line(c: C) {
  const h = c.person('painter'), n = c.counters;
  if (!h) return;
  // He has seen better crowds go home.
  if (!show(c)) {
    const [x, , z] = local(h.position);
    // Down the line first, round the end of the tunnel's wall, and then through the door, and only outside it aside, where the trainer does not stand. Once he is in the hall he does not turn back.
    if (x <= 45 || Math.abs(z - ERRAND[1][1]) < 0.4) mark(c, 'line/leaves');
    stroll(c, h, n['line/leaves'] === undefined ? at(ERRAND[x < 58.5 || z > -3 ? 0 : 1]) : x < 74.6 ? bowl(75, -5.6) : bowl(76.4, -7), 2.6);
    return;
  }
  if (heard(c, 'life/string')) { n['line/friend'] = c.tick; c.act({ signal: 'line/string' }); }
  if (loud(c, h.position, 22)) {
    if (since(c, 'line/shy') < 0 || since(c, 'line/shy') > 8) {
      c.act({ moveProp: 'life/blot', at: bowl(LINE.x, painting((n['line/t'] ?? 0) / 30)) });
      c.act({ signal: 'line/blot' });
    }
    n['line/shy'] = c.tick;
    delete n['line/friend'];
    c.act({ setProp: 'life/string', active: true });
  }
  // One does not go on where it went wrong. One begins again.
  if (since(c, 'line/shy') >= 0 && since(c, 'line/shy') < 8) { h.mode = 'hide'; n['line/t'] = AGAIN * 30; return; }
  const friend = n['line/friend'] !== undefined, legs = n['line/leg'] ?? 0, goes = friend && (n.round ?? 0) >= 1 && (n.round ?? 0) < 3 && n['line/pull'] === undefined;
  if (goes || legs) {
    // Somebody has held the other end for him. He has a second machine, and it stands in the ring.
    if (goes && legs === ERRAND.length) return pull(c);
    if (goes ? stroll(c, h, at(ERRAND[legs]), 2.4) : legs < 2 || stroll(c, h, at(ERRAND[legs - 2]), 1.6)) n['line/leg'] = legs + (goes ? 1 : -1);
    if (!n['line/leg']) n['line/t'] = AGAIN * 30;
    return;
  }
  // In the dark he waits with the brush in the air, and whoever has just helped him is looked at for a while.
  if ((n.flicker ?? 0) > c.tick || (friend && since(c, 'line/friend') < 2.5)) return;
  const t = (n['line/t'] ?? 0) / 30, z = painting(t);
  if (n['line/t'] === undefined || t > AGAIN) { n['line/t'] = 0; c.act({ signal: 'line/begins' }); }
  // Straight through it while it is wet. He looks at the shoes, and then he goes back two metres.
  const shoes = t < DONE && since(c, 'line/step') !== 0 && !(since(c, 'line/step') >= 0 && since(c, 'line/step') < 12) && c.players.find((p) => {
    const [x, y, pz] = local(p.position);
    return p.health > 0 && y < 1.6 && Math.abs(x - LINE.x) < 0.4 && pz > LINE.from && pz < z - ARM - 0.4 && pz > z - ARM - 4;
  });
  if (shoes) {
    n['line/step'] = c.tick;
    n['line/t'] = Math.max(0, n['line/t'] - (2 / PAINTS) * 30);
    c.act({ moveProp: 'life/step', at: [...shoes.position] });
    c.act({ signal: 'line/step' });
  }
  if (since(c, 'line/step') >= 0 && since(c, 'line/step') < 1.4) return;
  stroll(c, h, bowl(LINE.x, z - ARM), t < DONE ? PAINTS * 2.4 : BACK * 1.2);
  n['line/t']++;
  // How far it is dry behind him, for whoever comes later.
  if (t < DONE && z > (n['line/end'] ?? LINE.from) + 1) { n['line/end'] = z; c.act({ moveProp: 'life/end', at: bowl(LINE.x, z) }); }
  if (n['line/t'] === Math.ceil(DONE * 30)) c.act({ signal: 'line/done' });
}
/** The horses have not been told about paint. evening.ts has: it asks for nothing but this signal. */
function pull(c: C) {
  const n = c.counters;
  const horn = Math.max(last(c, 'rider/lane0'), last(c, 'rider/lane1'));
  if (horn > (n['line/horn'] ?? 0)) { n['line/horn'] = horn; n['line/horns'] = (n['line/horns'] ?? 0) + 1; }
  if (n.round !== 2 || !c.alive('r2')) return;
  // Not at the first one. He wants to see how it goes, and he sees it.
  if ((n['line/horns'] ?? 0) >= 2 ? since(c, 'line/horn') < 1.1 : since(c, 'r2') < 45) return;
  mark(c, 'line/pull');
  if (!c.prop('striper')?.active) return;
  c.act({ setProp: 'striper', active: false });
  c.act({ signal: 'line/pull' });
  c.act({ signal: 'striper/burst' });
}

// ---- 2. The bay behind the north cell. Two of the levy are up there tonight, and one of them has heard that it is all in how you fall.
export const FALLS: P[] = [[64.4, 5.2], [66.3, 5.2]];
const STAGGERS: P = [69, 6.2], REHEARSAL = 30;
function falls(c: C) {
  const n = c.counters, [t] = round(c, 'falls', REHEARSAL), [a, b] = cast(c, 'life/falls'), [A, B] = FALLS, mid = at(B), deal = since(c, 'falls/deal');
  if (heard(c, 'life/fall')) tell(c, 'falls/deal');
  taken(c);
  if (n['falls/over'] === undefined) {
    if (hurt(c, 'life/falls') || loud(c, mid, 18)) { mark(c, 'falls/over'); if (deal < 0) mark(c, 'falls/cross'); }
    else if (n.field !== undefined || !show(c) || deal > 9) mark(c, 'falls/over');
    if (n['falls/over'] !== undefined) c.act({ setProp: 'life/fall', active: false });
  }
  const over = since(c, 'falls/over');
  if (over >= 0) {
    // The one on the floor needs longer. Nobody who has just been shown how to fall is anybody's enemy.
    if (n['falls/cross'] === undefined) home(c, 'life/falls');
    else if (over > 1.8) rise(c, 'life/falls');
    else if (over > 0.8 && a !== undefined && mark(c, 'falls/first')) rise(c, 'life/falls', a);
    return;
  }
  if (a === undefined || b === undefined) return;
  const who = seen(c, mid, 8), face = who?.position;
  if (deal >= 0) {
    // For somebody who asks he does the long one.
    if (deal < 5.6) { if (deal > 1) doing(c, a, 'cheer', at(B)); else doing(c, a, 'stand', at(B)); move(c, b, deal < 0.8 ? 'stagger' : deal < 4.4 ? 'knockdown' : 'getUp', deal < 0.8 ? deal / 0.8 : deal < 4.4 ? (deal - 0.8) / 1.6 : (deal - 4.4) / 1.2); }
    else for (const i of [a, b]) doing(c, i, 'salute', face);
    return;
  }
  // Caught, he stands guard over a prisoner, and the prisoner is dead. After a while he opens one eye.
  const looked = since(c, 'falls/look');
  if (who && (looked < 0 || looked > 16)) { n['falls/look'] = c.tick; if (looked < 0) c.act({ signal: 'falls/caught' }); }
  const caught = who && since(c, 'falls/look') < 2.6;
  n['falls/with'] = who ? (n['falls/with'] ?? 0) + 1 : 0;
  if (caught) { doing(c, a, 'salute', face); move(c, b, 'knockdown', 1); return; }
  // Whoever stays is asked: him, and then a finger on the chest.
  if (n['falls/with'] > 12 * 30) { tell(c, 'falls/asks'); if (c.tick % 240 < 100) { doing(c, a, 'point', c.tick % 240 < 50 ? face : at(B)); doing(c, b, 'stand', face); return; } }
  const teacher: Step[] = [[0, 'talk', at(A), at(B)], [3, 'stand', undefined, at(B)], [10, 'point', undefined, at(B)], [13, 'stand'], [18.4, 'point', undefined, at(B)], [20.4, 'stand', undefined, at(B)], [26.8, 'cheer', undefined, at(STAGGERS)]];
  const pupil: Step[] = [[0, 'stand', at(B), at(A)], [9, 'talk', undefined, at(A)], [16, 'cheer'], [18.4, 'stand', undefined, at(A)], [23, 'stand', at(STAGGERS), at(A)], [25.4, 'pray', undefined, at(A)]];
  play(c, 'life/falls', 0, teacher, t);
  play(c, 'life/falls', 1, pupil, t, 1.1);
  // First the way everybody falls. Then his friend shows him. Then once more, with three steps, a prayer, and the arm.
  const part = (i: number, name: Parameters<typeof move>[2], from: number, long: number, till = from + long) => { if (t >= from && t < till) move(c, i, name, (t - from) / long); };
  part(a, 'attackHigh', 3, 0.9);
  part(b, 'knockdown', 3.6, 1, 7.4);
  part(b, 'getUp', 7.4, 1.3);
  part(a, 'knockdown', 13.4, 1.8, 16.8);
  part(a, 'getUp', 16.8, 1.3);
  part(a, 'attackHigh', 21.6, 0.9);
  part(b, 'stagger', 22.2, 0.8);
  part(b, 'knockdown', 26.4, 1.7, 28.7);
  part(b, 'getUp', 28.7, 1.3);
  if (Math.abs(t - 26.4) < 0.02) c.act({ signal: 'falls/long' });
}
/** Two of the first round go down at the first blow, and stay down very well. */
function taken(c: C) {
  const n = c.counters;
  if (n['falls/deal'] === undefined || n.round !== 1 || (n['falls/lie'] ?? 0) >= 2) return;
  const a = host(c).s.army, k = a.groups.indexOf('r1');
  for (let i = 0; i < a.view.count && (n['falls/lie'] ?? 0) < 2; i++) if (a.group[i] === k && a.view.unit[i] === LEVY && a.hp[i] > 1 && !a.view.pose[i]) { a.hp[i] = a.max[i] = 1; n['falls/lie'] = (n['falls/lie'] ?? 0) + 1; }
}
const LEVY = 0;

// ---- 3. Behind the planks. Somebody called Walter has lived here for eleven nights, and tonight he has gone up without his shirt.
export const WALL: Vec3 = bowl(71.55, 22.6, 1.5), SHIRT: Vec3 = bowl(71.4, 24.6, 1.45), BED: P = [70.4, 21.4];
/** What the cross on the wall is. The wagon that nobody has driven out again. */
const [, WAGON] = things.filter((t) => t.kind === 'wreck');
export const HIDDEN: P = [WAGON.x, WAGON.z];
function walter(c: C) {
  const n = c.counters, close = c.players.filter((p) => p.health > 0 && flat(p.position, WALL) < 2.4 && Math.abs(p.position[1] - WALL[1] + 1.4) < 1.5);
  if (n['wall/gone'] === undefined) {
    // The candle does not like people who are in a hurry, and the plaster does not like anything.
    if (close.some((p) => pace(p) > fit(5))) tell(c, 'wall/dark');
    if (heard(c, 'life/wall') || close.some((p) => c.melee(p.id) && flat(p.position, WALL) < 1.9)) tell(c, 'wall/gone');
    else if (n['wall/read'] === undefined && c.looks(WALL, 4.5) && (n['wall/look'] = (n['wall/look'] ?? 0) + 1) > (n['wall/dark'] === undefined ? 75 : 200)) tell(c, 'wall/read');
  }
  if (heard(c, 'life/shirt')) tell(c, 'wall/shirt');
  if (n.field === undefined) return;
  if (mark(c, 'wall/ring')) c.act({ setProp: 'life/hidden', active: true });
  if (heard(c, 'life/hidden')) {
    c.act({ signal: 'wall/found' });
    c.act({ reward: 'poleaxe', at: clear(c, HIDDEN[0] + 1.6, HIDDEN[1] + 1) });
    c.act({ reward: 'heal', at: clear(c, HIDDEN[0] + 2.6, HIDDEN[1] - 0.6) });
  }
  // The families have watched that number for eleven nights.
  if (n['wall/shirt'] !== undefined && show(c) && since(c, 'field') > 4 && c.players.some((p) => p.health > 0 && local(p.position)[0] < 38) && mark(c, 'shirt/seen')) { c.act({ signal: 'shirt/seen' }); please(c, 'bleed', 1.2); }
}

// ---- 4. The north end. The Guild keeps something under the grass. It has three names, and it is hungry.
export const KENNEL: P[] = [[46.8, -17.2], [48.4, -19.4], [51, -19.8]], TABLE: P = [50.6, -16.2], SCRAPS: Vec3 = bowl(51.6, -15.4, 0.8);
const MEAL = 46;
const inFront = (k: number): P => { const [x, z] = KENNEL[k], d = Math.hypot(TABLE[0] - x, TABLE[1] - z); return [x + ((TABLE[0] - x) / d) * 1.3, z + ((TABLE[1] - z) / d) * 1.3]; };
function dogs(c: C) {
  const n = c.counters, [t] = round(c, 'dogs', MEAL), here = at(KENNEL[1]), pack = cast(c, 'life/dogs'), [keeper] = cast(c, 'life/keeper');
  tame(c);
  if (heard(c, 'life/scraps')) tell(c, 'dogs/fed');
  if (n['dogs/over'] === undefined) {
    if (hurt(c, 'life/dogs') || hurt(c, 'life/keeper') || loud(c, here, 20)) { mark(c, 'dogs/over'); mark(c, 'dogs/cross'); c.act({ signal: 'dogs/loose' }); }
    // Before the last round they are taken down to where they work.
    else if (!show(c) || n.round === 4) mark(c, 'dogs/over');
    if (n['dogs/over'] !== undefined) c.act({ setProp: 'life/scraps', active: false });
  }
  const over = since(c, 'dogs/over');
  if (over >= 0) {
    if (n['dogs/cross'] === undefined) for (const group of ['life/keeper', 'life/dogs']) home(c, group);
    // Whoever has fed them has nothing to fear from them. From him, yes.
    else { if (n['dogs/fed'] === undefined) rise(c, 'life/dogs'); else pack.forEach((i) => doing(c, i, 'sit', keeper === undefined ? undefined : where(c, keeper))); if (over > 2) rise(c, 'life/keeper'); }
    return;
  }
  const guest = seen(c, here, 11), fed = since(c, 'dogs/fed'), barked = since(c, 'dogs/barked');
  if (guest && pace(guest) > fit(4.6) && fed < 0 && (barked < 0 || barked > 12)) { n['dogs/barked'] = c.tick; c.act({ signal: 'dogs/bark' }); }
  n['dogs/still'] = guest && pace(guest) < 0.4 ? (n['dogs/still'] ?? 0) + 1 : 0;
  if (n['dogs/still'] > 8 * 30 && fed < 0) tell(c, 'dogs/sniffs');
  const sniffs = since(c, 'dogs/sniffs'), nosy = sniffs >= 0 && sniffs < 7 && guest, stare = n['dogs/barked'] !== undefined && since(c, 'dogs/barked') < 3;
  if (fed >= 0 && fed < 8) {
    // Out of a stranger's hand it tastes better.
    pack.forEach((i, k) => { if (towards(c, i, at(off([51.6, -15.4], [-1.1, -0.9, 0.5][k], [-0.3, -1.2, -1.3][k])), 3.4)) doing(c, i, 'stand', SCRAPS); });
    if (keeper !== undefined) doing(c, keeper, fed < 3 ? 'stand' : 'salute', guest?.position ?? SCRAPS);
    return;
  }
  if (keeper !== undefined) {
    if (stare) doing(c, keeper, 'point', here);
    else if (nosy) doing(c, keeper, sniffs > 4 ? 'point' : 'stand', at(KENNEL[2]));
    else {
      const call = (k: number, from: number): Step[] => [[from, 'point', at(inFront(k)), at(KENNEL[k])], [from + 4, 'work', undefined, at(KENNEL[k])], [from + 7, 'stand', undefined, at(KENNEL[k])]];
      // Two get theirs. For the smallest one the bucket is empty, every evening, and he goes and cuts his own bread in half.
      play(c, 'life/keeper', 0, [[0, 'work', at(TABLE), at(off(TABLE, 1, 0.3))], ...call(0, 5), ...call(1, 14), [23, 'point', at(inFront(2)), at(KENNEL[2])], [26, 'stand'], [28.5, 'work', at(TABLE), at(off(TABLE, 1, 0.3))], [35, 'work', at(inFront(2)), at(KENNEL[2])], [41, 'stand', undefined, at(KENNEL[2])]], t);
      if (Math.abs(t - 35) < 0.02) c.act({ signal: 'dogs/bread' });
    }
  }
  pack.forEach((i, k) => {
    const master = keeper === undefined ? undefined : where(c, keeper), turn = 5 + 9 * k;
    if (stare) doing(c, i, 'salute', guest?.position);
    else if (nosy && k === 2) { if (sniffs > 5 ? towards(c, i, at(KENNEL[2]), 2) : flat(guest.position, where(c, i)) < 1.5 || towards(c, i, guest.position, 1.6)) doing(c, i, 'stand', guest.position); }
    // The smallest one cannot wait.
    else if (k === 2 && t < 23) { if (towards(c, i, at(off(KENNEL[2], Math.floor(t / 2.4) % 2 ? 1.7 : 0, 0.2)), 1.5)) doing(c, i, 'stand', master); }
    else if (towards(c, i, at(KENNEL[k]), 1.5)) doing(c, i, t > turn && t < turn + 3 ? 'sit' : 'stand', master);
  });
}
/** In the last round they come up through the lids. A dog does not forget who has fed it. */
function tame(c: C) {
  const n = c.counters, friends = n['dogs/fed'] !== undefined ? 3 : n['dogs/sniffs'] !== undefined ? 1 : 0, g = host(c), a = g.s.army;
  if (!friends || n.round !== 4) return;
  for (let k = 0; k < 6; k++) {
    const group = 'chain/' + k, code = a.groups.indexOf(group);
    if (code < 0) continue;
    if (n['tame/' + k] === undefined) {
      const nth = (n['tame/n'] = (n['tame/n'] ?? 0) + 1);
      n['tame/' + k] = nth <= friends ? 1 : 0;
      if (nth > friends) continue;
      c.act({ signal: 'dogs/knows' });
      for (let i = 0; i < a.view.count; i++) if (a.group[i] === code && a.hp[i] > 0) pose(g, i, 'patrol');
      engage(c, group);
    }
    if (!n['tame/' + k]) continue;
    if (!show(c) || hurt(c, group)) { n['tame/' + k] = 0; c.act({ group, pose: show(c) ? 'join' : 'flee' }); continue; }
    for (const i of cast(c, group)) {
      const p = closest(c, where(c, i));
      if (!p) continue;
      if (flat(p.position, where(c, i)) < 1.8 || towards(c, i, p.position, 3)) doing(c, i, 'sit', p.position);
    }
  }
}

// ---- 5. By the barrels, outside the lists. The Boar will bet on anything, and tonight it bets on you. Not much, and not for you.
export const BARREL: P = [37.4, 19.4];
const BOOKS: P[] = [[36.9, 20.9], [38.8, 20.3]], PAYS: P = [36, 17.6],
  // As close as two stand who count coins into each other's palms.
  CLOSE: P[] = [[37.3, 20.77], [38.4, 20.43]];
function odds(c: C) {
  const n = c.counters, [t] = round(c, 'odds', 44), men = cast(c, 'life/odds'), here = at(BARREL), bet = n['odds/bet'];
  if (n['odds/over'] === undefined) {
    // There is shooting beside them all evening. It has to be meant for them.
    if (hurt(c, 'life/odds') || loud(c, here, 5)) { mark(c, 'odds/over'); mark(c, 'odds/cross'); c.act({ signal: 'odds/spilt' }); }
    else if (!show(c)) mark(c, 'odds/over');
    if (n['odds/over'] !== undefined) c.act({ setProp: 'life/bet', active: false });
  }
  if (n['odds/over'] !== undefined) {
    if (n['odds/cross'] === undefined) home(c, 'life/odds');
    else if (since(c, 'odds/over') > 0.7) rise(c, 'life/odds');
    return;
  }
  const open = (n.round ?? 0) < 4;
  if (!open && c.prop('life/bet')?.active) c.act({ setProp: 'life/bet', active: false });
  if (open && heard(c, 'life/bet') && bet === undefined) {
    // On himself, on the next one, and on not going down in it.
    n['odds/bet'] = (n.round ?? 0) + 1;
    n['odds/laid'] = c.tick;
    c.act({ setProp: 'life/bet', active: false });
    c.act({ signal: 'odds/bet' });
  }
  if (bet !== undefined && n['over/' + bet] !== undefined) {
    const fell = Object.keys(n).some((k) => k.startsWith('fell/'));
    delete n['odds/bet'];
    n['odds/paid'] = c.tick;
    c.act({ signal: fell ? 'odds/lost' : 'odds/won' });
    if (!fell) { please(c, 'crash'); c.act({ reward: 'heal', at: at(PAYS) }); }
    if (open && bet < 4) c.act({ setProp: 'life/bet', active: true });
  }
  const near = seen(c, here, 7), laid = since(c, 'odds/laid'), paid = since(c, 'odds/paid'), ring: Vec3 = bowl(14, 28);
  // Somebody goes down in there, theirs or ours: one of the two has to pay, and the other one laughs. Not for every man.
  if (since(c, 'odds/fall') < 0 || since(c, 'odds/fall') > 24) for (const e of host(c).events) if (e.type === 'playerDowned' || (e.type === 'soldierDeath' && flat(e.position, ring) < 24)) n['odds/fall'] = c.tick;
  const opens = since(c, 'r' + (n.round ?? 0)), fall = since(c, 'odds/fall'), pays = fall >= 0.6 && fall < 5.5;
  men.forEach((i, k) => {
    if (laid >= 0 && laid < 4) doing(c, i, laid < 1.4 ? 'stand' : k ? 'cheer' : 'work', k && near ? near.position : here);
    else if (paid >= 0 && paid < 5) doing(c, i, 'cheer', ring);
    // Somebody comes by, and he is looked over like a horse.
    else if (near && pace(near) > 1.2) doing(c, i, k ? 'point' : 'stand', near.position);
    // A round begins. Nobody has an eye for anything else.
    else if (opens >= 0 && opens < 5) doing(c, i, 'stand', ring);
    else if (pays) doing(c, i, k ? 'cheer' : 'work', where(c, men[1 - k] ?? i));
  });
  if ((laid >= 0 && laid < 4) || (paid >= 0 && paid < 5) || (near && pace(near) > 1.2) || (opens >= 0 && opens < 5) || pays) return;
  play(c, 'life/odds', 0, [[0, 'talk', at(BOOKS[0]), at(BOOKS[1])], [6, 'point', undefined, ring], [9, 'stand', undefined, ring], [12, 'work', undefined, here], [18, 'bet', at(CLOSE[0]), at(CLOSE[1])], [27, 'argue', undefined, at(CLOSE[1])], [36, 'point', undefined, ring], [39, 'stand', at(BOOKS[0]), ring]], t);
  play(c, 'life/odds', 1, [[0, 'stand', at(BOOKS[1]), at(BOOKS[0])], [4, 'talk', undefined, at(BOOKS[0])], [9, 'point', undefined, ring], [13, 'stand', undefined, here], [18, 'bet', at(CLOSE[1]), at(CLOSE[0])], [27, 'answer', undefined, at(CLOSE[0])], [36, 'cheer', undefined, at(CLOSE[0])], [39, 'talk', at(BOOKS[1]), at(BOOKS[0])]], t);
}

// ---- 6. The saddle rack, behind the south gate. Four girths have to hold tonight, and one groom has a needle.
export const RACK: P = [25.6, 66.2];
export const TROUGH: P = [27.2, 60.4];
const SEWS: P = [27, 65.4];
function girths(c: C) {
  const n = c.counters, [t] = round(c, 'girths', 40), [groom] = cast(c, 'life/groom'), sits = t < 18 || t > 32;
  slips(c);
  if (n['girth/over'] === undefined) {
    if (hurt(c, 'life/groom') || loud(c, at(SEWS), 8)) { mark(c, 'girth/over'); c.act({ signal: 'girth/runs' }); }
    // When the horses have been called for, he goes with them.
    else if (!show(c) || since(c, 'r2') > 5) mark(c, 'girth/over');
    if (n['girth/over'] !== undefined) c.act({ setProp: 'life/girth', active: false });
  }
  if (n['girth/over'] !== undefined) { home(c, 'life/groom', 4.2); return; }
  if (groom === undefined) return;
  if (heard(c, 'life/girth')) {
    const thief = closest(c, at(RACK)), him = where(c, groom);
    // He sees what is in front of him. If somebody else stands closer, he looks at that one.
    const busy = !sits || c.players.some((p) => p.id !== thief?.id && p.health > 0 && flat(p.position, him) < 3);
    c.act({ setProp: 'life/girth', active: false });
    c.act({ signal: busy ? 'girth/loose' : 'girth/caught' });
    mark(c, busy ? 'girth/loose' : 'girth/caught');
  }
  const caught = since(c, 'girth/caught'), near = seen(c, where(c, groom), 6);
  if (caught >= 0 && caught < 9) { if (caught < 3 && near) doing(c, groom, 'point', near.position); else if (towards(c, groom, at(off(RACK, 0.9, 0.6)), 2)) doing(c, groom, 'work', at(RACK)); return; }
  // He looks up from the needle for whoever comes close, and goes on. He has two more to do.
  if (near && sits && (n['girth/look'] === undefined || since(c, 'girth/look') > 12)) n['girth/look'] = c.tick;
  if (near && since(c, 'girth/look') >= 0 && since(c, 'girth/look') < 2) { doing(c, groom, 'stand', near.position); return; }
  play(c, 'life/groom', 0, [[0, 'work', at(SEWS), at(RACK)], [15, 'stand'], [18, 'stand', at(TROUGH), at(off(TROUGH, 1, -0.6))], [22, 'duck', undefined, at(off(TROUGH, 1, -0.6))], [28, 'stand'], [29, 'stand', at(SEWS), at(RACK)], [34, 'eat', undefined, at(RACK)]], t);
}
/** On the way from the door to the gate the saddle goes one way and the rider the other. What happens inside the lists is not ours. */
function slips(c: C) {
  const n = c.counters, g = host(c), a = g.s.army, code = a.groups.indexOf('r2');
  if (n['girth/loose'] === undefined || n['girth/slips'] !== undefined || n.round !== 2 || code < 0) return;
  const i = [...Array(a.view.count).keys()].find((k) => {
    if (a.group[k] !== code || a.hp[k] <= 0) return false;
    const [x, , z] = local(where(c, k)), out = ringed(x, z);
    return out > 1.15 && out < 1.75;
  });
  if (i === undefined) return;
  tell(c, 'girth/slips');
  wound(g, i, 9999, [0, 0, 0], 'fall');
}

// ---- 7. On the way up, by the wall. The home team's trainer. They have told him to do his work, so he does it, for whoever sits down.
export const COUCH: P = [46.8, 32], PATIENTS: P[] = [[45.9, 34], [47.8, 34.2]];
/** Out of the tunnel, round the end of the fence along the wall, and behind it: he hands the bottle over. */
const SPONGE: P[] = [[56, 42.8], [59, 44.4], [57.6, 46], [39.2, 46], [37.4, 41.2]], BOTTLE: P = [35, 43.2];
/** When it is over: back the way he came, and down the hall to the door like everybody else, not through its walls. */
const LEAVES: P[] = [[39.2, 43.2], [39.2, 46], [57.6, 46], [59, 44.4], [56, 30], [59.6, -3], [76, -5.6]];
// The basin is behind the table. Keep the path round the west end on
// the way there and back. The call to the ring can interrupt either leg.
export function trainerMark(position: Vec3, goal: P): P {
  const [x, , z] = local(position);
  if (x > 48.25 || z > 34 || z < 30) return goal;
  if (goal[1] > COUCH[1]) {
    if (x > 45.45 && z < 31.25) return [45.35, 30.9];
    if (z < 32.85) return [45.35, 32.95];
  } else {
    // Leaving the stadium from the patients' side, he passes the east end.
    if (goal[0] > 48.25 && z > 32.75) return [48.4, 32.95];
    if (x > 45.45 && z > 32.75) return [45.35, 32.95];
    if (z > 31) return [45.35, 30.9];
  }
  return goal;
}
function ankles(c: C) {
  const h = c.person('trainer'), n = c.counters, men = cast(c, 'life/ankles');
  if (!h) return;
  const here = at(COUCH), t = (n['tape/t'] ?? 0) / 30, over = since(c, 'tape/over');
  if (over < 0 && (hurt(c, 'life/ankles') || loud(c, here, 15))) { mark(c, 'tape/over'); c.act({ signal: 'tape/over' }); c.act({ setProp: 'life/tape', active: false }); }
  if (over >= 0) {
    // One of them has his boot off.
    if (men[0] !== undefined && over > 1.2 && mark(c, 'tape/first')) rise(c, 'life/ankles', men[0]);
    if (over > 2.8) rise(c, 'life/ankles');
  } else if (!show(c)) home(c, 'life/ankles');
  else men.forEach((i, k) => {
    const guest = seen(c, here, 5);
    if (n['tape/asks'] !== undefined && since(c, 'tape/asks') < 3 && guest) doing(c, i, k ? 'point' : 'sit', here);
    else if (towards(c, i, at(PATIENTS[k]), 1.2)) doing(c, i, 'sit', k === (t < 22 ? 0 : 1) ? h.position : guest?.position ?? here);
  });
  if (over >= 0 && over < 14) { h.mode = 'hide'; return; }
  if (!show(c)) {
    const [x, , z] = local(h.position), leg = (n['tape/leaves'] ??= x > 40 && x < 58.4 && z > 44.5 && z < 47.5 ? 2 : x > 42 ? 4 : z > 44.6 ? 1 : 0);
    const target = trainerMark(h.position, LEAVES[leg]);
    if (stroll(c, h, at(target), 2.4) && target === LEAVES[leg]) n['tape/leaves'] = Math.min(leg + 1, LEAVES.length - 1);
    return;
  }
  if (heard(c, 'life/tape')) { c.act({ setProp: 'life/tape', active: false }); mark(c, 'tape/done'); c.act({ signal: 'tape/done' }); c.act({ give: 'heal', by: 'life/tape', at: at(COUCH, 0.95) }); }
  const friend = n['tape/done'] !== undefined && over < 0;
  // He has never let anybody go up alone. After that he stands behind the lists with a bottle, between the rounds.
  if (friend && n.field !== undefined) {
    const leg = Math.min(n['tape/leg'] ?? 0, SPONGE.length - 1);
    // Forty metres, round the end of the tunnel's wall and out through it. They are up there already, so he runs.
    const target = trainerMark(h.position, SPONGE[leg]);
    if (stroll(c, h, at(target), 3.9) && target === SPONGE[leg]) n['tape/leg'] = Math.min(leg + 1, SPONGE.length);
    if (n['tape/leg'] === SPONGE.length) for (const k of [1, 2, 3]) if (since(c, 'over/' + k) > 1.5 && n.round === k && mark(c, 'tape/bottle' + k)) { c.act({ signal: 'tape/bottle' }); c.act({ reward: 'heal', at: at(BOTTLE) }); }
    return;
  }
  const guest = seen(c, here, 4.5);
  n['tape/with'] = guest && pace(guest) < 0.6 ? (n['tape/with'] ?? 0) + 1 : 0;
  if (n['tape/with'] > 9 * 30 && over < 0 && !friend) tell(c, 'tape/asks');
  const goal: P = over >= 0 || t >= 44 ? [46.2, 30.4] : off(PATIENTS[t < 22 ? 0 : 1], 0, -0.85);
  stroll(c, h, at(trainerMark(h.position, goal)), 1.1);
  n['tape/t'] = t >= 50 ? 0 : (n['tape/t'] ?? 0) + 1;
}

// ---- 8. The passage behind the cell, two metres wide. Nobody comes here, and there is a ball at the new year.
export const HALL: P = [70.2, 13.8];
const DANCE = 36;
function waltz(c: C) {
  const n = c.counters, [t] = round(c, 'waltz', DANCE), [a, b] = cast(c, 'life/waltz'), here = at(HALL), v = host(c).s.army.view;
  salutes(c);
  if (n['waltz/over'] === undefined) {
    if (hurt(c, 'life/waltz') || loud(c, here, 14)) { mark(c, 'waltz/over'); if (n['waltz/bowed'] === undefined) mark(c, 'waltz/cross'); }
    else if (!show(c) || (n.round ?? 0) >= 3) mark(c, 'waltz/over');
    if (n['waltz/over'] !== undefined) c.act({ setProp: 'life/bow', active: false });
  }
  if (n['waltz/over'] !== undefined) {
    if (n['waltz/cross'] === undefined) home(c, 'life/waltz');
    // Three seconds in which nobody has seen anything.
    else if (since(c, 'waltz/over') > 3) rise(c, 'life/waltz');
    else for (const i of [a, b]) if (i !== undefined) doing(c, i, 'stand', bowl(72, 13.8));
    return;
  }
  if (a === undefined || b === undefined) return;
  if (heard(c, 'life/bow')) { c.act({ setProp: 'life/bow', active: false }); tell(c, 'waltz/bowed'); }
  const guest = seen(c, here, 6.5), bowed = since(c, 'waltz/bowed'), was = since(c, 'waltz/seen');
  if (guest && bowed < 0 && (was < 0 || was > 20)) { n['waltz/seen'] = c.tick; if (was < 0) c.act({ signal: 'waltz/seen' }); }
  if (guest && bowed >= 0 && bowed < 3) { for (const i of [a, b]) doing(c, i, 'salute', guest.position); return; }
  // Caught: two men who look at a wall. One of them whistles.
  if (guest && bowed < 0 && since(c, 'waltz/seen') < 3.4) { if (towards(c, a, bowl(70.2, 12.4), 2.4)) doing(c, a, 'stand', bowl(72, 12.4)); if (towards(c, b, bowl(70.2, 15.2), 2.4)) doing(c, b, 'stand', bowl(72, 15.2)); return; }
  // Whoever has bowed to them has made it a ball. No more feet are stepped on.
  const good = bowed >= 0, turns = good ? 0.36 : 0.26, dances = good || t < 22;
  if (dances) {
    const mid = 14 + 2.1 * Math.sin((t / DANCE) * Math.PI * 4), turn = t * turns * Math.PI * 2, slip = !good && ((t > 7 && t < 8.2) || (t > 15 && t < 16.2));
    [a, b].forEach((i, k) => {
      const s = k ? -1 : 1, spot = bowl(70.55 + s * 0.38 * Math.cos(turn), mid + s * 0.4 * Math.sin(turn));
      if (slip) { if (k) move(c, i, 'stagger', (t - (t > 12 ? 15 : 7)) / 1.2); else doing(c, i, 'stand', where(c, b)); return; }
      towards(c, i, spot, 2.2);
      const other = where(c, k ? a : b);
      v.yaw[i] = Math.atan2(v.x[i] - other[0], v.z[i] - other[2]);
    });
    if (!good && Math.abs(t - 7) < 0.02) c.act({ signal: 'waltz/foot' });
    return;
  }
  // One, two, three. He shows it with his fingers, and then they bow, because that is the part they can do.
  play(c, 'life/waltz', 0, [[22, 'talk', bowl(70.2, 13), bowl(70.2, 14.6)], [26, 'point', undefined, bowl(70.2, 14.6)], [31, 'salute', undefined, bowl(70.2, 14.6)], [34, 'stand', undefined, bowl(70.2, 14.6)]], t);
  play(c, 'life/waltz', 1, [[22, 'stand', bowl(70.2, 14.6), bowl(70.2, 13)], [28, 'talk', undefined, bowl(70.2, 13)], [31, 'salute', undefined, bowl(70.2, 13)], [34, 'stand', undefined, bowl(70.2, 13)]], t);
}
/** They come up in the last round with a mace and a spear, and then they see who it is. They stay outside the gate. */
function salutes(c: C) {
  const n = c.counters, a = host(c).s.army;
  if (n['waltz/bowed'] === undefined || n.round !== 4 || n['waltz/done'] !== undefined) return;
  const code = a.groups.indexOf('squires'), men = [...Array(a.view.count).keys()].filter((i) => code >= 0 && a.group[i] === code && a.hp[i] > 0);
  if (!men.length && n['waltz/salutes'] === undefined) return;
  if (mark(c, 'waltz/salutes')) { for (const i of men) pose(host(c), i, 'patrol'); engage(c, 'squires'); c.act({ signal: 'waltz/salutes' }); }
  if (!show(c) || n.yield !== undefined || hurt(c, 'squires') || since(c, 'waltz/salutes') > 45) { mark(c, 'waltz/done'); if (!show(c)) c.act({ group: 'squires', pose: 'flee' }); else if (n.yield === undefined) rise(c, 'squires'); return; }
  for (const i of cast(c, 'squires')) { const p = closest(c, where(c, i)); if (p) doing(c, i, 'salute', p.position); }
}

// ---- 9. The east gate. He has let people in and out here for thirty-one seasons, and the two numbers have always been the same.
export const DESK: P = [76, -4.4], OUTSIDE: P = [86, -5];
function clicker(c: C) {
  const h = c.person('usher'), n = c.counters, late = c.id === 'Out';
  if (!h) return;
  if (heard(c, 'life/lamp')) { c.act({ setProp: 'life/lamp', active: false }); tell(c, 'count/lamp'); }
  if (loud(c, h.position, 14)) { if (since(c, 'count/shy') < 0 || since(c, 'count/shy') > 6) { n['count/n'] = 0; c.act({ signal: 'count/lost' }); } n['count/shy'] = c.tick; }
  // Everybody who goes through is one, whichever way.
  for (const p of [...c.players.map((q) => ({ key: 'p' + q.id, position: q.position, ok: q.health > 0 })), ...host(c).s.people.filter((q) => !['usher', 'painter', 'trainer'].includes(q.id)).map((q) => ({ key: q.id, position: q.position, ok: true }))]) {
    const [x, , z] = local(p.position), was = n['count/' + p.key], now = x > 73 ? 1 : 0;
    if (!p.ok || Math.abs(z + 6) > 6 || Math.abs(x - 73) > 6) continue;
    if (was !== undefined && was !== now) { n['count/n'] = (n['count/n'] ?? 0) + 1; n['count/click'] = c.tick; c.act({ signal: 'count/one' }); }
    n['count/' + p.key] = now;
  }
  if (since(c, 'count/shy') >= 0 && since(c, 'count/shy') < 6) { h.mode = 'hide'; return; }
  // A lamp that is held up at a door is something everybody understands: they do not wait to be told (evening.ts). They used to be led by two
  // hands at once, by this lamp and by their own way to the yard, and nobody came out at all.
  if (late && n['count/lamp'] !== undefined && host(c).s.people.some((q) => n['yard/' + q.id] !== undefined) && mark(c, 'call')) c.act({ signal: 'count/come' });
  if (late && host(c).s.people.filter((q) => q.kind === 'prisoner' && local(q.position)[0] > 82).length >= 7) tell(c, 'count/fits');
  const [t] = round(c, 'clicker', 26);
  if (t < 0.03) c.act({ signal: 'count/again' });
  // He goes to the door and looks in, and comes back, and it is still not the same.
  stroll(c, h, t > 12 && t < 20 && n['count/fits'] === undefined ? bowl(74.2, -5) : at(DESK), 1);
}

// ---- 10. Outside, in the dark under the wall. He had got out. He had a cart, and four blankets. And then he counted them, and went back in.
export const PARKED: P = [79.4, 30], BLANKETS: P = [75.6, 31.4], WENT: P[] = [[78.6, 33], [77.4, 40], [76.4, 50], [75, 60], [73.6, 69]];
function cart(c: C) {
  const n = c.counters, car = c.vehicle('walter'), here = at(PARKED, 1);
  if (heard(c, 'life/blanket')) {
    n['cart/n'] = (n['cart/n'] ?? 0) + 1;
    c.act({ signal: 'cart/blanket' });
    c.act({ give: 'heal', by: 'life/blanket', at: at(off(BLANKETS, 0.9, 0.4 * n['cart/n'])) });
    // One for each. The others are for whoever he went back for.
    c.act({ setProp: 'life/blanket', active: n['cart/n'] < Math.min(4, c.players.length) });
  }
  if (n['cart/lamps'] === undefined && c.looks(here, 7) && (n['cart/look'] = (n['cart/look'] ?? 0) + 1) > 70) tell(c, 'cart/lamps');
  // The horn has a loose wire. Whoever hits the thing has it going for ten seconds, and the old man at the gate has to begin again.
  if (car && n['cart/whole'] === undefined) n['cart/whole'] = car.health;
  if (car && car.health < n['cart/whole'] - 1 && mark(c, 'cart/horn')) { c.act({ signal: 'cart/horn' }); n['count/n'] = 0; n['count/shy'] = c.tick; c.act({ signal: 'count/lost' }); }
}

const GROUPS = ['life/falls', 'life/dogs', 'life/keeper', 'life/odds', 'life/groom', 'life/ankles', 'life/waltz'];
/** Not there before somebody is there to see it. An act of the fall that is begun by itself has none of them, and nothing in it is different. */
const PEOPLE: Action[] = [
  { person: 'painter', kind: 'neighbour', at: bowl(LINE.x, LINE.from - ARM) },
  man('falls', 'levy', FALLS[0], 'pilgrims'), man('falls', 'levy', FALLS[1], 'pilgrims'),
  ...KENNEL.map((p) => man('dogs', 'dog', p, 'guild')), man('keeper', 'engineer', TABLE, 'guild'),
  ...BOOKS.map((p) => man('odds', 'manAtArms', p, 'redBoar')), man('groom', 'levy', SEWS, 'orsola'),
  { person: 'trainer', kind: 'neighbour', at: bowl(PATIENTS[0][0], PATIENTS[0][1] - 0.85) },
  man('ankles', 'spearman', PATIENTS[0], 'household'), man('ankles', 'levy', PATIENTS[1], 'orsola'),
  man('waltz', 'spearman', [70.2, 13], 'household'), man('waltz', 'manAtArms', [70.2, 14.6], 'household'),
  { person: 'usher', kind: 'neighbour', at: at(DESK, -0.09) },
  { vehicle: 'golfCart', at: at(PARKED), yaw: south, tag: 'walter' },
];
/** What can be used as long as it is a show. Whoever is running for his life is not asked to hold a string. */
const OFFERS = ['string', 'fall', 'wall', 'shirt', 'scraps', 'bet', 'girth', 'tape', 'bow'];
/** And what is there for whoever gets out. */
const OUTDOORS = ['lamp', 'blanket'];
export const lifeSetup: Action[] = [...OFFERS, ...OUTDOORS, 'hidden'].map((id) => ({ setProp: 'life/' + id, active: false }));
const thing = (id: string, p: Vec3, more: Partial<Prop> = {}): Prop => ({ id: 'life/' + id, at: p, via: 'use', radius: 2, actions: [], ...more });
export const lifeProps: Prop[] = [
  thing('string', PEG, { says: 'Hold the string', work: 1.2 }),
  // Where somebody has walked through it, where he was frightened, and how far it goes. Never touched.
  thing('step', bowl(LINE.x, LINE.from), { via: 'shot', radius: 0.01 }),
  thing('blot', bowl(LINE.x, LINE.from), { via: 'shot', radius: 0.01 }),
  thing('end', bowl(LINE.x, LINE.from), { via: 'shot', radius: 0.01 }),
  thing('fall', at(FALLS[1], 1), { says: 'Tap his chest', radius: 2.4 }),
  thing('wall', WALL, { via: 'shot', radius: 0.7 }),
  thing('shirt', SHIRT, { says: 'Take the shirt', radius: 1.8 }),
  thing('hidden', at(HIDDEN, 1.7), { says: 'Look under the wagon', radius: 3, work: 1 }),
  thing('scraps', SCRAPS, { says: 'Feed the dogs', work: 1 }),
  thing('bet', at(BARREL, 1.1), { says: 'Place a bet', radius: 2.4 }),
  thing('girth', at(RACK, 1), { says: 'Loosen the girth', work: 1.4 }),
  thing('tape', at(COUCH, 0.95), { says: 'Sit down', work: 2 }),
  thing('bow', at(HALL, 1.2), { says: 'Bow', radius: 2.4 }),
  thing('lamp', at(off(DESK, 0.9, 0.5), 1), { says: 'Put the lamp up' }),
  thing('blanket', at(BLANKETS, 0.8), { says: 'Take a blanket' }),
];
/** All of them, every tick, in every act. Before the evening, which listens for one of their signals. */
export function life(c: C) {
  if (c.counters.life === undefined && c.id !== 'Below' && c.id !== 'The bowl') return;
  if (mark(c, 'life')) { for (const a of PEOPLE) c.act(a); for (const group of GROUPS) engage(c, group); for (const id of [...OFFERS, ...OUTDOORS]) c.act({ setProp: 'life/' + id, active: true }); }
  if (!show(c) && mark(c, 'life/late')) for (const id of OFFERS) c.act({ setProp: 'life/' + id, active: false });
  // The tower is a scene of its own. Whoever has been borrowed for the last round is given back, those who were on their way home go on
  // with it, and nothing else of this is heard or moves until it is over.
  if (c.id === 'The tower') {
    tame(c);
    salutes(c);
    for (const group in WAYS) home(c, group);
    return;
  }
  for (const does of [line, falls, walter, dogs, odds, girths, ankles, waltz, clicker, cart]) does(c);
}
