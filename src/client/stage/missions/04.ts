import type { Vec3 } from '../../../shared/types.ts';
import { COVERS } from '../../../../content/missions/04-new-year/evening.ts';
import { bowl, east, local, north, south, west, yaw } from '../../../../content/missions/04-new-year/places.ts';
import { clamp, mix, type Frame, type Score } from '../score.ts';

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
/** Feet, all together, a little under twice a second. 1 on the beat, falling off fast. */
const stomp = (f: Frame) => Math.exp(-7 * ((f.t * 1.7) % 1));

/** Under the stand. Everything you know about the evening comes through the ceiling. */
function under(f: Frame) {
  const beat = f.has('evening/breaks') ? 0 : stomp(f),
    dark = f.has('stadium/dark'),
    lit = dark ? 0.25 : 1;
  void lit;
  if (f.active('cut')) f.put('edge', 'tornEdge', 'cut', { yaw: south });
  f.actor('oldhand', 'prisoner', f.at('oldHand', 0, 0, 0), 'sit', west);
  for (const [i, [x, z, a]] of ([[66.6, 15.6, 0.3], [67.6, 17.6, 1.5], [63.8, 16.6, 0.1], [62.4, 11.8, 2], [66, 31.4, 0.5], [63.4, 34.4, 1.2]] as const).entries())
    f.put('straw' + i, 'straw', bowl(x, z, 0.28), { yaw: a });
  // Bars of light between the seats, and what the feet shake out of them.
  for (const [i, [x, z]] of ([[63.4, 14.6], [59.2, 20], [59.2, 29], [59, 38], [54, 45.4], [59.2, 8], [59, -4], [47, 46.6]] as const).entries()) {
    const fall = (f.t * 1.7 + some(i) * 0.3) % 1;
    if (!f.has('evening/breaks')) f.put('sift' + i, 'dust', bowl(x + some(i) - 0.5, z, 3.3 - 3 * fall * fall), { size: 0.55, yaw: i });
  }
  // The end of the tunnel. There is nothing else to look at.
  const shut = f.active('mouth');
  if (shut) f.put('mouthBoards', 'mouthBoards', bowl(41, 46, 0.18), { yaw: west });
  else if (f.recent('mouth/opens', 1.2)) f.put('mouthBoards', 'mouthBoards', bowl(41, 46, 0.18 + 3.4 * clamp(f.age('mouth/opens') / 0.7) ** 2), { yaw: west });
  if (!shut) f.light('mouth', bowl(43, 46, 3), dark ? 40 : 520, 11, 0xe8efff);
  for (const [id, x, z, turn] of [['grilleA', 42.4, -6, west], ['grilleB', 42.4, 46, west], ['grilleS', 0, 88.4, north]] as const) if (f.active(id)) f.put(id, id === 'grilleS' ? 'grilleWide' : 'cageDoor', bowl(x, z, 0.2), { yaw: turn });
  // The next ones, in the pens by the other tunnel.
  if (!f.is('Out') && !f.has('stadium/salvo'))
    for (const [i, [x, z]] of ([[31.6, 2], [32.4, 4.4], [33.8, 1.6], [34.6, 3.8], [33.2, 3.1], [31.8, -9.4], [33.4, -7.6], [34.6, -9.2]] as const).entries())
      f.actor('penned' + i, 'held' + ((i * 5 + 3) % 8), bowl(x, z, 0.17), (['sit', 'wait', 'hide', 'sit'] as const)[i % 4], west + i * 1.3 + 0.15 * Math.sin(f.t * 0.27 + i));
  // The queue. Everybody has found something to look at that is not the gate.
  if (!f.is('Out') && !f.has('stadium/salvo'))
    for (const [i, [x, z, a, pose]] of ([[44.6, 47.1, 1.9, 'wait'], [46.2, 44.9, 4.3, 'sit'], [48, 47.1, 1.2, 'hide'], [50.2, 44.8, 5, 'wait'], [52.4, 47.2, 2.2, 'sit'], [55, 44.8, 4.4, 'wait']] as const).entries())
      f.actor('queue' + i, 'held' + ((i * 3 + 1) % 8), bowl(x, z, 0.18), pose, yaw + a + 0.12 * Math.sin(f.t * 0.3 + i));
  // On the other side of the boards the first of them walks past, and then he walks back.
  if (shut && f.has('mouth/wait')) {
    const t = f.age('mouth/wait');
    for (const [k, from] of [[0, 5], [1, 14]] as const) if (t > from && t < from + 6) f.route('stalker', 'survivor', bowl(37.6, k ? 49.6 : 42.4), bowl(37.6, k ? 42.4 : 49.6), (t - from) / 6);
  }
  if (f.active('breaker')) {
    const p = f.at('breaker', 0, -0.05, -0.3, north);
    f.put('breakerBox', 'breaker', p, { yaw: south });
    f.put('breakerLever', 'lever', f.at(p, 0, 0, 0.16, south), { yaw: south, pitch: -0.96 });
    f.light('breakerLamp', f.at('breaker', 0, 0.5, 0.4, north), 60, 4, 0xffb45e);
  }
}

/** The box, and the two men in it who matter. */
function box(f: Frame) {
  const front = bowl(-42.7, 25.4, 5.12),
    speaking = ['round/1', 'round/2', 'round/3', 'champion/enters', 'round/over'].some((c) => f.recent(c, 7)) || f.recent('The bowl', 14);
  if (!f.has('stadium/salvo')) {
    f.put('desk', 'heraldDesk', front, { yaw: west });
    f.actor('herald', 'herald', bowl(-43.4, 25.4, 5.12), speaking ? 'read' : 'wave', east);
    f.light('heraldLight', bowl(-42.4, 25.4, 7.4), 210, 6, 0xffdca8);
  }
  if (!f.has('king/leaves') && !f.has('king/gone')) {
    f.actor('king', 'king', bowl(-46, 27, 5.12), f.recent('moment/yield', 12) ? 'wait' : 'sit', east);
    f.light('kingLight', bowl(-43.8, 27.6, 7.8), f.recent('moment/yield', 12) ? 900 : 420, 8, 0xffd18a);
  } else if (f.recent('king/leaves', 9)) f.route('king', 'king', bowl(-46, 27, 5.12), bowl(-48.2, 32.4, 5.12), f.age('king/leaves') / 7);
}

function furniture(f: Frame) {
  for (const [i, [x, z, a]] of ([[15, 67, 0.2], [20.6, 71, -0.3]] as const).entries()) f.put('sled' + i, 'tackleSled', bowl(x, z, 0.15), { yaw: yaw + a });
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
    f.put('valve' + name, 'valve', bowl(x, z, 0.95), { yaw: west });
    if (!f.recent('sprinkler/' + name, 7)) continue;
    const swell = clamp(f.age('sprinkler/' + name) * 2) * clamp((7 - f.age('sprinkler/' + name)) * 1.5);
    for (let i = 0; i < 5; i++)
      f.put('jet' + name + i, 'waterJet', bowl(i % 2 ? 24 : 9, z + (name === 'a' ? 1 : -1) * (i * 9 - 2), 0.15), { yaw: yaw + f.t * 0.9 + i * 1.3 + turn, size: 0.2 + 0.8 * swell });
  }
  if (!f.has('mast/falls') && !f.has('mast/down')) f.put('winch', 'guyWinch', bowl(-71.6, 66.4, 13.12), { yaw: east });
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

/** What the stand thinks, thrown. */
function overTheWall(f: Frame) {
  const me = f.s.players.find((p) => p.health > 0)?.position;
  for (let i = 0; i < 4; i++) {
    if (!f.active('gift' + i)) continue;
    const t = clamp(f.age('gift/' + i) / 1.4),
      land = f.at('gift' + i),
      z = local(land)[2];
    const p = arc(bowl(-44, z + 6, 3), land, t, 9);
    f.put('gift' + i, (['knife', 'staff', 'bow', 'rockets'] as const)[i], p, { roll: 11 * t, yaw: 5 * t });
    f.light('giftGlow' + i, p, 60, 4, 0xffe0b0);
  }
  if (!me) return;
  for (const [cue, model, n] of [['crowd/boo', 'bread', 7], ['crowd/bottles', 'bottle', 9]] as const) {
    if (!f.recent(cue, 6)) continue;
    const age = f.age(cue),
      [x, , z] = local(me);
    if (x > 40) continue;
    for (let i = 0; i < n; i++) {
      const t = clamp((age - some(i) * 1.6) / (1.3 + some(i + 9) * 0.5));
      if (!t) continue;
      const land = bowl(Math.max(-38, x + (some(i + 3) - 0.5) * 7), z + (some(i + 5) - 0.5) * 8, 0.2);
      f.put(cue + i, model, arc(bowl(-44 - some(i) * 6, z + (some(i + 7) - 0.5) * 26, 3 + some(i) * 3), land, t, 7), { roll: 13 * t + i, yaw: i });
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
  const foot = bowl(-73, 68, 13.1);
  if (f.has('mast/falls') || f.has('mast/down')) {
    // Slow, then not slow. It lies down along the slope of the seats with its lamps on the grass.
    const t = f.has('mast/falls') ? f.age('mast/falls') : 9,
      lean = Math.min(2.02, 0.02 * Math.exp(Math.max(0, t) * 1.86) - 0.02),
      turn = yaw + 0.42;
    f.put('stump', 'lampStump', foot, { yaw: turn });
    f.put('mast', 'lampMast', foot, { yaw: turn, roll: -lean });
    if (t > 2.4) {
      const after = t - 2.4;
      for (const [i, [x, z, y]] of ([[-60, 62.5, 10.6], [-50, 58, 5.6], [-39, 53.4, 1.5]] as const).entries()) {
        if (after < 5) for (let j = 0; j < 4; j++) f.put('fallDust' + i + j, 'dust', bowl(x + (some(i * 4 + j) - 0.5) * 5, z + (some(j + 7) - 0.5) * 6, y + 1 + after * (0.6 + some(j))), { size: 1.4 + after * 0.6, yaw: j });
        f.light('arcing' + i, bowl(x, z, y + 1), after < 14 && Math.sin(f.t * 31 + i * 9) > 0.55 ? 2600 : 0, 14, 0xa9ccff);
      }
    }
  }
  if (!f.has('stadium/salvo')) return;
  for (let i = 0; i < 6; i++) {
    const t = f.age('stadium/salvo') - 0.2 * i;
    if (t > 0 && t < 0.8) f.put('mine' + i, 'flash', bowl(29 - 8 * t, 55.6 + (i - 2.5) * 2.4, 1.4 + 11 * t), { yaw: i, size: 3.4 * Math.sin((Math.PI * t) / 0.8) });
  }
  // The shells light the bowl. Four of them, then the smoke has it.
  const s = f.age('stadium/salvo');
  if (s < 7) f.light('sky', bowl(-6, 27, 27), 160000 * Math.abs(Math.sin(s * 2.9)) * clamp((7 - s) / 3), 95, [0xffb35c, 0xff5a4a, 0xfff0d0][Math.floor(s * 1.4) % 3]);
}

export const newYear: Score = (f) => {
  if (f.active('bars')) f.put('bars', 'cageDoor', bowl(60.5, 14, 0.24), { yaw: west });
  if (f.active('farBars')) f.put('farBars', 'cageDoor', bowl(60.5, 32, 0.24), { yaw: west });
  f.put('farBack', 'cageDoor', bowl(69.5, 32, 0.24), { yaw: west });
  if (f.active('back')) f.put('back', 'plankDoor', bowl(69.5, 14, 0.24), { yaw: west });
  if (!f.is('complete')) under(f);
  if (f.is('complete')) return;
  box(f);
  furniture(f);
  floor(f);
  overTheWall(f);
  ending(f);
  // A yielding man, and a very bright field with nobody else on it.
  if (f.recent('moment/yield', 11) && f.s.objective) f.light('judgement', bowl(9, 27, 14), 9000, 30, 0xfff1d4);
};
