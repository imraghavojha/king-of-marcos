import { sleds } from '../../../../content/missions/04-new-year/gear.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { LADDER } from '../../../../content/missions/04-new-year/moment.ts';
import { GATES } from '../../../../content/missions/04-new-year/camp.ts';
import { COVERS } from '../../../../content/missions/04-new-year/evening.ts';
import { DECK, ladders } from '../../../../content/missions/04-new-year/camp.ts';
import { DOWN as STAYS, WALKS } from '../../../../content/missions/04-new-year/king.ts';
import { bowl, east, local, north, south, start, west, yaw } from '../../../../content/missions/04-new-year/places.ts';
import { torches } from '../bowl/lanes.ts';
import { clamp, face, mix, shift, type Frame, type Score } from '../score.ts';
import { SWITCH, WHEEL } from '../levers.ts';
import { concourse } from '../bowl/concourse.ts';
import { life } from './04-life.ts';
import { road } from './04-road.ts';

/** venues.ts warms these four banks for a mission that switches them on by hand. This one does not. */
export const banks = ['westLow', 'westHigh', 'north', 'south', 'eastLow', 'eastHigh'];

const arc = (a: Vec3, b: Vec3, t: number, rise: number): Vec3 => {
  const p = mix(a, b, t);
  return [p[0], p[1] + rise * 4 * t * (1 - t), p[2]];
};
/** A number for a thing, the same every time. */
const some = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
/** Under the stand. Everything you know about the evening comes through the ceiling. */
function under(f: Frame) {
  const dark = f.has('stadium/dark');
  // He stands within reach of the bars. Show where to rattle them,
  // then turn his arm down the passage when the guard opens the gate.
  if (f.is('Below') && (f.active('bars') || f.recent('gate/opens', 7))) {
    // Let the bars cast their shadow across the floor. Once the gate
    // opens the spill and the pointing hand lead out into the passage.
    const shut = f.active('bars');
    f.light('cellLatch', bowl(59.55, 13.4, 1.85), shut ? 140 : 140 * (1 - clamp(f.age('gate/opens') / 7)), 4.5, 0xffc781);
    const man = f.notes.find(n => n.key === 'person:ours/6');
    if (man?.pose === 'wait') {
      man.yaw = face(man.position, shut ? f.at('bars') : bowl(57.4, 22));
      if (f.t % 5 < 2.5 || !shut) man.pose = 'point';
    }
  }
  if (f.active('cut')) f.put('edge', 'tornEdge', 'cut', { yaw: south });
  // On the road "prisoner" is one of those who walk. Without this his words would come from an empty cell behind them.
  if (!f.is('The road')) f.actor('oldhand', 'prisoner', f.at('oldHand', 0, 0, 0), 'sit', west);
  for (const [i, [x, z, a]] of ([[66.6, 15.6, 0.3], [67.6, 16.25, 1.5], [63.8, 16.3, 0.1], [62.4, 11.8, 2], [66, 31.4, 0.5], [63.4, 34.4, 1.2]] as const).entries())
    f.put('straw' + i, 'straw', bowl(x, z, 0.28), { yaw: a });
  // What he has under his head when he wakes, film/scenes/gladiator.ts. Somebody has folded a coat into a heap for him.
  if (!f.is('The road')) f.put('pillow', 'coatHeap', f.at(start, 0.66, -0.04, 0.02, west), { yaw: west + 0.5, size: 0.5 });
  // The end of the tunnel. There is nothing else to look at.
  const shut = f.active('mouth');
  if (shut) f.put('mouthBoards', 'mouthBoards', bowl(41, 46, 0.18), { yaw: west });
  else if (f.recent('mouth/opens', 1.2)) f.put('mouthBoards', 'mouthBoards', bowl(41, 46, 0.18 + 3.4 * clamp(f.age('mouth/opens') / 0.7) ** 2), { yaw: west });
  // Once the masts are out the only light is the burning ring, and it comes in from outside, low and along the walls. A lamp in here,
  // however weak, turns the walls white for an eye that is used to the night.
  if (!shut) {
    if (dark || f.has('crowd/flood')) f.light('mouth', bowl(37.6, 46, 1.5), 24 * (0.84 + 0.1 * Math.sin(f.t * 9.7) + 0.06 * Math.sin(f.t * 21.3)), 15, 0xff7a2e);
    // Before that it is the masts' light, from above the mouth. It comes up while the eye gets used to it.
    else f.light('mouth', bowl(37.6, 46, 4.4), 190 * (f.has('mouth/opens') ? clamp(f.age('mouth/opens') / 1.2) : 1), 15, 0xe8efff);
  }
  // Whoever still sits in the tunnel when the tower comes sees neither it nor its ladder, only a black hole. The fire of
  // the evening stands in the mouth for him, and goes when the last of them has come out.
  if (f.is('The tower') && f.s.players.some((p) => { const [x, y, z] = local(p.position); return p.health > 0 && x > 39.5 && x < 60 && y < 3 && z > 38 && z < 50; }))
    f.light('mouthCall', bowl(38.9, 46, 2.1), 620 + 60 * Math.sin(f.t * 7.3), 9, 0xff7a2e);
  // The grilles come down out of the ceiling, and whoever lifts one shoves it back up there, over his head.
  for (const [id, x, z, turn] of [['grilleA', 42.4, -6, west], ['grilleB', 42.4, 46, west], ['grilleS', 0, 88.4, north]] as const) {
    const cue = 'grille/' + id.slice(-1).toLowerCase(), up = f.has(cue), wide = id === 'grilleS'; if (!f.active(id) && !up) continue;
    const falls = up || !f.has('grille/falls') ? 0 : 1 - clamp(f.age('grille/falls') / 0.35) ** 2;
    f.handled(id, wide ? 'grilleWide' : 'cageDoor', { use: id, done: up, hold: [[wide ? -3 : -1.4, 1.2, -0.05], [wide ? 3 : 1.4, 1.2, -0.05]], rail: true, round: [1, 0, 0], under: true, part: 0.24, seconds: 0.9, pose: (k) => ({ position: bowl(x, z, 0.2 + 2.3 * Math.max(k, falls)), yaw: turn }) });
  }
  // The next ones, in the pens by the other tunnel.
  // Not once the evening is over, also when somebody begins later than that: on the road they would stand there a second time.
  const waits = !f.is('Out') && !f.is('The road') && !f.has('stadium/salvo');
  if (waits)
    for (const [i, [x, z]] of ([[31.6, 2], [32.4, 4.4], [33.8, 1.6], [34.6, 3.8], [33.2, 3.1], [31.8, -9.4], [33.4, -7.6], [34.6, -9.2]] as const).entries())
      f.actor('penned' + i, 'held' + ((i * 5 + 3) % 8), bowl(x, z, 0.17), (['sit', 'wait', 'hide', 'sit'] as const)[i % 4], west + i * 1.3 + 0.15 * Math.sin(f.t * 0.27 + i));
  // The queue, six people whom one passes at arm's length and then stands beside until the boards open. They have the only light behind them,
  // so each of them is an outline first. The middle of the tunnel stays free between the two pairs. Nobody turns round; what changes, changes slowly.
  if (waits) {
    const called = f.has('mouth/wait'),
      gone = f.has('mouth/opens') ? f.age('mouth/opens') : -1,
      burns = f.has('ring/burns'),
      roar = f.recent('below/roar', 5) && !called && !burns;
    // Whoever comes from the cells passes these two first: one lies along the wall, the other kneels and will not stop. Every now and then
    // there is a piece of bread, and the larger half is for the one who lies there.
    f.actor('queue/hurt', 'held6', bowl(51.1, 44.92, 0.18), 'lie', west, { ground: true });
    f.actor('queue/helps', 'held2', bowl(51.2, 45.45, 0.18), burns || f.t % 34 < 23 ? 'tend' : 'bread', north, { ground: true });
    // This one has stopped waiting for anything. The boards go up, and nothing changes. And somebody sleeps on their shoulder all the same.
    // Both have their backs to the wall. The boards going up wakes the sleeper.
    f.actor('queue/alone', 'held4', bowl(54.4, 47.1, 0.18), 'floorHug', north, { ground: true });
    f.actor('queue/sleeps', 'held0', bowl(54.8, 47.1, 0.18), gone > 0.8 || burns ? 'floor' : 'asleep', north, { ground: true });
    // The next one, and whoever will not let them go. Both look up when they roar above. When the boards go up the hands open.
    f.actor('queue/next', 'held1', bowl(46.9, 47.1, 0.18), roar ? 'hark' : 'stand', called ? west : west + 2.2, { ground: true });
    f.actor('queue/holds', 'held5', bowl(47.4, 47.1, 0.18), gone < 0.5 ? 'clutch' : gone < 2.2 ? 'stand' : 'mouth', west, { ground: true });
  }
  // On the other side of the boards the first of them walks past, and then he walks back.
  if (shut && f.has('mouth/wait')) {
    const t = f.age('mouth/wait');
    for (const [k, from] of [[0, 5], [1, 14]] as const) if (t > from && t < from + 6) f.route('stalker', 'soldier', bowl(37.6, k ? 49.6 : 42.4), bowl(37.6, k ? 42.4 : 49.6), (t - from) / 6);
  }
  {
    // Against its wall, and it looks at whoever comes in. It stays there with its lever down, until their lanterns burn and somebody has put it up again.
    const p = f.at('breaker', 0, -1.18, -0.336, north);
    f.put('breakerBox', 'switchGear', p, { yaw: south });
    f.handled('breakerLever', 'switchLever', { use: 'breaker', done: f.has('breaker/pulled') && !f.active('breaker'), ...SWITCH, pose: (k) => ({ position: f.at(p, 0, 1.18, -0.186, south), yaw: south, pitch: 0.9 - 1.8 * k }) });
    if (f.active('breaker') && !f.is('The road')) f.light('breakerLamp', f.at('breaker', 0, 0.26, 1.26, north), 60, 4, 0xffb45e);
  }
  concourse(f);
}

/**
 * He sits. He gets up twice in an evening: when the Champion looks at him, and, if somebody has stood in front of him and
 * waited, to come down. Then he is seen leaving the box while everybody else looks at the man on his knees.
 */
/** From his chair to the head of the southern ladder, down it, round the front of the seats and to the middle of the ring: seconds and places. */
const KINGS: [number, Vec3][] = (() => {
  const [x, , z] = local(ladders[1].foot);
  return [[0, bowl(-46, 27, DECK)], [2.4, bowl(x - 0.95, z, DECK)], [5, bowl(x, z, 0.3)], [6.4, bowl(-38.6, 29.7, 0.2)], [16.5, bowl(-12, 25.4, 0.18)], [WALKS, bowl(4.6, 27.6, 0.18)]];
})();
// A change in the crowd can send him back to his chair halfway to the rail.
// The timeline owns this walk, including where he set off for the ladder or the exit.
const seats = new WeakMap<object, { tick: number; out: number }>();
const rail = bowl(-43.2, 28.4, DECK);
function onHisWay(f: Frame, t: number, start: Vec3) {
  const back = t > STAYS, u = back ? WALKS - (t - STAYS) : Math.min(t, WALKS), k = Math.max(0, KINGS.findIndex((q, i) => i > 0 && u <= q[0]) - 1),
    [from, fromAt] = KINGS[k], a = !back && k === 0 ? start : fromAt, [to, b] = KINGS[k + 1], s = clamp((u - from) / (to - from)), at = mix(a, b, s);
  if (u >= WALKS) f.actor('king', 'king', at, 'wait', east, { ground: true });
  else if (k === 1) f.actor('king', 'king', at, 'pull', east);
  else if (back) f.route('king', 'king', b, a, 1 - s, k > 1 ? 'run' : 'walk');
  else f.route('king', 'king', a, b, s, k > 1 ? 'run' : 'walk');
  if (!back) f.put('loaf', 'bread', f.at(at, 0.3, 1.05, 0.25, east), { yaw: 0.6 });
  if (k > 1) f.light('kingsWay', f.at(at, 0, 4.6), 1500, 9, 0xffd9a0);
}
/** Past the arm of the chair, across behind it and into the curtained wings, still on the boards. */
function wing(f: Frame, who: 'king' | 'herald', start: Vec3, t: number) {
  const side = who === 'king' ? 1 : -1, clear = bowl(-44.8, 27, DECK), turn = bowl(-47.1, 27 + side * 1.85, DECK);
  if (who === 'king' && t < 1.6) return f.route(who, who, start, clear, t / 1.6);
  if (who === 'king') t -= 1.6;
  const aisle = bowl(-44.8, 27 + side * 1.85, DECK);
  if (t < 1) f.route(who, who, who === 'king' ? clear : start, aisle, t);
  else if (t < 2.4) f.route(who, who, aisle, turn, (t - 1) / 1.4);
  else f.route(who, who, turn, bowl(-47.1, 27 + side * 4.5, DECK), (t - 2.4) / 2);
}
function king(f: Frame) {
  const seat = bowl(-46, 27, DECK),
    down = f.has('king/down') ? f.age('king/down') : -1,
    home = STAYS + WALKS, last = seats.get(f.cues), out = last?.out ?? 0,
    start = mix(seat, rail, out);
  // Out into the light with the loaf in his own hand, and back the same way. Whatever breaks meanwhile, he is on his feet and not in his chair.
  if (down >= 0 && down < home) return onHisWay(f, down, start);
  if (f.has('king/leaves') || (down >= 0 && f.has('stadium/salvo'))) {
    const t = Math.min(f.has('king/leaves') ? f.age('king/leaves') : f.age('stadium/salvo'), down >= 0 ? down - home : 99);
    if (t < 7) wing(f, 'king', down >= 0 ? seat : start, t);
    return;
  }
  if (f.has('king/gone')) return;
  // Whoever is held up there is a metre and a half from him, and he does not lean back.
  const asked = f.recent('king/guests', 20) && !f.has('king/nods') && !f.has('king/struck'),
    rises = f.recent('moment/yield', 30);
  // What he thinks of it, for whoever looks up. Bored, he has his side to them and his supper in his hand. When the stand
  // likes them he comes to the edge and looks down.
  const love = f.at('love')[0] || 0,
    held = f.has('king/guests') && !f.has('king/nods') && !f.has('king/struck'),
    edge = !held && !rises && love >= 24, step = last ? Math.max(0, f.s.tick - last.tick) / 66 : 1,
    at = down >= home ? 0 : clamp(out + (edge ? step : -step));
  seats.set(f.cues, { tick: f.s.tick, out: at });
  if (at > 0 && at < 1) f.route('king', 'king', edge ? seat : rail, edge ? rail : seat, edge ? at : 1 - at);
  else if (at === 1) f.actor('king', 'king', rail, 'wait', east);
  else if (!held && !rises && love < -4) f.actor('king', 'king', seat, 'eat', north);
  else f.actor('king', 'king', seat, rises ? 'wait' : 'sit', east);
  f.light('kingLight', bowl(-43.8, 27.6, 7.8), rises ? 900 : asked ? 700 : 420, 8, 0xffd18a);
}
/** What he has asked for, carried across the whole ring, so that everybody can see it and one of them can think about it. */
function squire(f: Frame) {
  for (const [name, model, n] of [['shield', 'shield', 1], ['stakes', 'staff', 3], ['cloak', 'warBanner', 1], ['lance', 'staff', 1]] as const) {
    const cue = 'champion/choice/' + name;
    if (!f.recent(cue, 11)) continue;
    // Round the wreck that stands in there, and he waits at the fence when he has given it to him.
    const from = bowl(-7, 24.4, 0.18), by = bowl(6.5, 33, 0.18), to = bowl(12, 49, 0.18), first = 0.44,
      t = clamp(f.age(cue) / 9), one = t < first, a = one ? from : by, b = one ? by : to, s = one ? t / first : (t - first) / (1 - first);
    f.route('squire', 'soldier', a, b, s);
    for (let i = 0; i < n; i++) f.put('carried' + i, model, f.at(mix(a, b, s), 0.34 + i * 0.09, 1.25, 0.1, east), { roll: name === 'shield' ? 0 : 0.9, yaw: i * 0.2, size: name === 'lance' ? 1.9 : 1.2 });
  }
}

/** The box, and the two men in it who matter. */
function box(f: Frame) {
  const front = bowl(-42.7, 25.4, DECK),
    speaking = ['round/1', 'round/2', 'round/3', 'champion/enters', 'round/over'].some((c) => f.recent(c, 7)) || f.recent('The bowl', 14);
  if (!f.has('stadium/salvo')) {
    f.put('desk', 'heraldDesk', front, { yaw: west });
    f.actor('herald', 'herald', bowl(-43.4, 25.4, DECK), speaking ? 'read' : 'wave', east);
    f.light('heraldLight', bowl(-42.4, 25.4, 7.4), 210, 6, 0xffdca8);
  }
  // At midnight he puts the paper down and goes, behind the cloth at his side of the box.
  else if (f.recent('stadium/salvo', 6)) {
    f.put('desk', 'heraldDesk', front, { yaw: west });
    wing(f, 'herald', bowl(-43.4, 25.4, DECK), f.age('stadium/salvo'));
  }
  king(f);
}

function furniture(f: Frame) {
  for (const { key, model, position, yaw } of sleds) f.put(key, model, position, { yaw });
  f.put('striper', 'lineMachine', bowl(22, 13, 0.15), { yaw: yaw + 0.5, roll: f.has('striper/burst') ? 1.5 : 0 });
  if (f.recent('striper/burst', 5))
    for (let i = 0; i < 9; i++) {
      const t = f.age('striper/burst');
      f.put('paint' + i, 'dust', bowl(22 + Math.cos(i * 0.7) * (1 + t * 1.6), 13 + Math.sin(i * 0.7) * (1 + t * 1.6), 0.8 + 0.7 * some(i) + t * 0.12), { size: 1 + t * 0.5, yaw: i });
    }
  f.put('cannon', 'shirtCannon', bowl(29.4, 31, 0.15), { yaw: west });
  if (f.recent('cannon/fire', 2.2)) {
    const t = f.age('cannon/fire') / 2.2;
    for (let i = 0; i < 3; i++) f.put('shirt' + i, 'shirt', arc(bowl(28.6, 31, 1.3), bowl(-50, 24 + i * 11, 6), t, 13), { roll: 9 * t + i, yaw: i });
  }
  for (const [name, x, z, turn] of [['a', 35.4, -2, 0.35], ['b', 35.4, 62, -0.35]] as const) {
    const open = f.recent('sprinkler/' + name, 7);
    f.put('valve' + name, 'valve', bowl(x, z, 0.95), { yaw: west });
    f.handled('wheel' + name, 'valveWheel', { ...WHEEL, use: name === 'a' ? 'valveA' : 'valveB', done: open, pose: (k) => ({ position: bowl(x, z, 0.95), yaw: west, roll: WHEEL.turn * k }) });
    if (!open) continue;
    const swell = clamp(f.age('sprinkler/' + name) * 2) * clamp((7 - f.age('sprinkler/' + name)) * 1.5);
    for (let i = 0; i < 5; i++)
      f.put('jet' + name + i, 'waterJet', bowl(i % 2 ? 24 : 9, z + (name === 'a' ? 1 : -1) * (i * 9 - 2), 0.15), { yaw: yaw + f.t * 0.9 + i * 1.3 + turn, size: 0.2 + 0.8 * swell });
  }
  if (!f.has('mast/falls') && !f.has('mast/down')) f.put('winch', 'mastWinch', bowl(-71.6, 66.4, 13.12), { yaw: east });
}

/** The Guild under the grass. A clank, a square of black, and a chain that tells you exactly how far. */
function floor(f: Frame) {
  for (const [k, [x, z]] of COVERS.entries()) {
    const at = bowl(x, z, 0.14),
      open = f.has('cover/' + k);
    if (!open) {
      f.put('cover' + k, 'drainCover', at, { yaw });
      continue;
    }
    const t = clamp(f.age('cover/' + k) / 0.7);
    f.put('hole' + k, 'drainHole', at, { yaw });
    f.put('cover' + k, 'drainCover', f.at(at, 1.1 * t, 0.35 * Math.sin(t * Math.PI), 0, yaw), { yaw: yaw + 0.5 * t, roll: -0.5 * Math.sin(t * Math.PI) });
    const v = f.s.soldiers;
    for (let i = 0; i < v.count; i++) {
      if (v.unit[i] !== 10 || Math.hypot(v.x[i] - at[0], v.z[i] - at[2]) > 6.4) continue;
      const neck: Vec3 = [v.x[i], v.y[i] + 0.55, v.z[i]];
      for (let j = 0; j < 18; j++) f.put('link' + k + j, 'chainLink', arc(at, neck, (j + 0.5) / 18, -0.06), { yaw: j * 1.57, pitch: 1.3 });
      break;
    }
  }
}

/** The poles of a rider's lane, and his horse, which does not want to stand still. The fire on them is bowl/lanes.ts. */
function lanes(f: Frame) {
  for (const [i, { at, fall, yaw: turn }] of torches(f).entries()) f.put('lanePole' + i, 'pole', at, { pitch: 1.4 * fall + (1 - fall) * 5, yaw: turn, size: 0.5 });
  for (const L of [0, 1]) {
    const t = f.age('rider/lane' + L);
    if (!f.active('laneA' + L) || t < 0 || t > 2.6) continue;
    const a = f.at('laneA' + L);
    for (let k = 0; k < 4; k++) {
      const p = (t * 1.4 + k * 0.27) % 1;
      f.put('stamp' + L + k, 'dust', [a[0] + (some(k + L) - 0.5) * 1.8, a[1] + 0.2 + p * 0.8, a[2] + (some(k + 5) - 0.5) * 1.8], { size: 0.5 + p * 1.5, yaw: k });
    }
  }
}

/** What the stand thinks, thrown. */
function overTheWall(f: Frame) {
  const me = f.s.players.find((p) => p.health > 0)?.position;
  for (let i = 0; i < 5; i++) {
    if (!f.active('gift' + i)) continue;
    const t = clamp(f.age('gift/' + i) / 1.4),
      land = f.at('gift' + i),
      z = local(land)[2];
    const p = arc(bowl(-44, z + 6, 3), land, t, 9);
    f.put('gift' + i, (['knife', 'staff', 'bow', 'rockets', 'ammo'] as const)[i], p, { roll: 11 * t, yaw: 5 * t, gives: true });
    f.light('giftGlow' + i, p, 60, 4, 0xffe0b0);
  }
  if (!me) return;
  for (const [cue, model, n] of [['crowd/coins', 'bread', 8], ['crowd/boo', 'rock', 6], ['crowd/bottles', 'bottle', 9]] as const) {
    if (!f.recent(cue, 6)) continue;
    const age = f.age(cue),
      [x, , z] = local(me);
    if (x > 40) continue;
    for (let i = 0; i < n; i++) {
      const t = clamp((age - some(i) * 1.6) / (1.3 + some(i + 9) * 0.5));
      if (!t) continue;
      const land = bowl(Math.max(-38, x + (some(i + 3) - 0.5) * 7), z + (some(i + 5) - 0.5) * 8, 0.2);
      const from = bowl(-44 - some(i) * 6, z + (some(i + 7) - 0.5) * 26, 3 + some(i) * 3);
      if (model !== 'rock') { f.put(cue + i, model, arc(from, land, t, 7), { roll: 13 * t + i, yaw: i }); continue; }
      // Stones of 26 to 38 cm. They stay in the mud, a third of them deep, and one in three breaks.
      const size = 0.45 + 0.2 * some(i + 11), lies = shift(land, 0, 0.09 * size - 0.2), broken = t === 1 && i % 3 === 1;
      f.put(cue + i, broken ? 'rockBroken' : 'rock', arc(from, lies, t, 7), broken ? { yaw: i * 2.1, size } : { roll: 13 * t + i, yaw: i * 2.1, size });
    }
  }
}

/** After midnight. One building, going out by every door it has. */
function ending(f: Frame) {
  if (f.has('crowd/turns'))
    for (let k = 0; k < 7; k++) {
      if (!f.has('marshal/' + k)) continue;
      const p = bowl(-43, 26.5 + (k - 3) * 13, 1.7);
      f.put('torch' + k, 'flame', p, { size: 1.1 });
      f.light('torchLight' + k, p, 420 + 90 * Math.sin(f.t * 9 + k), 9, 0xff9a4a);
    }
  // The watch tower and the falling mast are drawn by bowl/tower.ts, from the same course that moves them.
  if (!f.has('stadium/salvo')) {
    // While they climb, what the first second of midnight needs is made and drawn once, at no size at all: some of it is always in view.
    if (!f.is('The tower')) return;
    for (let i = 0; i < 6; i++) f.put('mine' + i, 'flash', bowl(-30 + 9 * Math.cos(i * 1.05), 40 + 9 * Math.sin(i * 1.05), 9), { yaw: i, size: 0 });
    f.light('sky', bowl(-6, 27, 27), 0.001, 95, 0xffb35c);
    return;
  }
  for (let i = 0; i < 6; i++) {
    const t = f.age('stadium/salvo') - 0.2 * i;
    if (t > 0 && t < 0.8) f.put('mine' + i, 'flash', bowl(29 - 8 * t, 55.6 + (i - 2.5) * 2.4, 1.4 + 11 * t), { yaw: i, size: 3.4 * Math.sin((Math.PI * t) / 0.8) });
  }
  // The shells light the bowl. Four of them, then the smoke has it.
  const s = f.age('stadium/salvo');
  if (s < 7) f.light('sky', bowl(-6, 27, 27), 70000 * Math.abs(Math.sin(s * 2.9)) * clamp((7 - s) / 3), 95, [0xffb35c, 0xff5a4a, 0xfff0d0][Math.floor(s * 1.4) % 3]);
}

export const newYear: Score = (f) => {
  // He shakes them, and they rattle. Then they run aside into the wall, which is 28 cm thick and longer than they are wide: nothing is left standing in the way.
  const rattle = f.recent('bars/rattle', 0.7) && f.active('bars') ? Math.sin(f.age('bars/rattle') * 42) * (0.7 - f.age('bars/rattle')) * 0.05 : 0;
  for (const [id, model, x, z, opens] of [['bars', 'cageDoor', 60.5, 14, 'gate/opens'], ['farBars', 'cageDoor', 60.5, 32, 'far/open'], ['farBack', 'cageDoor', 69.5, 32, ''], ['back', 'plankDoor', 69.5, 14, 'back/open']] as const) {
    // The prop is gone one step before the word of it arrives.
    if (f.active(id) || (opens && f.is('Below') && !f.has(opens))) f.put(id, model, bowl(x, z, 0.24), { yaw: west + (id === 'bars' ? rattle : 0) });
    else if (opens && f.recent(opens, 0.9)) { const u = clamp(f.age(opens) / 0.9); f.put(id + 'Runs', model, bowl(x, z + 3.05 * u * u * (3 - 2 * u), 0.24), { yaw: west }); }
  }
  if (!f.is('complete')) under(f);
  if (f.is('complete')) return;
  box(f);
  furniture(f);
  // Where the tower is only tied together. Its own crew has hung a lamp there, to see what they were doing.
  for (const [k, id] of (['lashing0', 'lashing1'] as const).entries())
    if (f.active(id)) {
      f.put(id, 'towerLashing', f.at(id, 0, -0.56), { yaw: k ? 0.5 : -0.3 });
      f.light(id + 'light', f.at(id, 0, 0.45, 0.3), (f.active('lashing' + (1 - k)) ? 430 : 740) + 45 * Math.sin(f.t * 8 + k * 2), 8, 0xffa138);
    } else if (f.has('tower/cut' + k)) f.put(id + 'cut', 'cutLashing', f.at(id, 0, -0.55), { yaw: k * 2 });
  // The field lamps pick up the challengers as they come in. Light the open west gate
  // and the rungs beyond it only when the ring catches fire.
  if (f.is('The bowl') && !f.has('evening/breaks')) {
    const focus = f.s.objective?.target;
    if (!f.has('round/1')) {
      // Cool front light separates the waiting fighters from the fires.
      f.light('arenaSpot', bowl(29.6, 41.1, 3.7), 1700, 9, 0xe0efff);
    } else if (focus && !f.has('tower/stands') && !f.has('round/3'))
      f.light('arenaSpot', shift(focus, 0, 4), 1150, 10, 0xffe5b7);
    if (f.has('champion/enters') && focus) f.light('duelSpot', shift(focus, 0, 5), 1900, 12, 0xffe5b7);
  }
  if (f.is('The tower') && !f.has('stadium/salvo')) {
    const gap = GATES.find((g) => g.name === 'west')!;
    f.light('openGate', bowl(gap.x, gap.z, 3), 1050, 9, 0xffcf84);
    f.light('rungs', shift(LADDER, 1, 2.8, 0, yaw), 1800, 10, 0xffcf84);
    f.light('platform', shift(LADDER, 1, 12, 0, yaw), 2600, 13, 0xffcf84);
  }
  squire(f);
  lanes(f);
  floor(f);
  overTheWall(f);
  ending(f);
  // A yielding man, and a very bright field with nobody else on it.
  if (f.recent('moment/yield', 11) && f.s.objective) f.light('judgement', bowl(9, 27, 14), 9000, 30, 0xfff1d4);
  life(f);
  road(f);
};
