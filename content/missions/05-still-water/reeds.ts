import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { fit } from '../../../src/shared/stride.ts';
import { anim } from '../../../src/sim/state.ts';
import { WITS } from '../../../src/sim/wits.ts';
import { hidden } from '../../../src/sim/director.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { cue, move, rest, squad, up, violence, type C } from '../06-home-court/small.ts';
import { along, DECK, LAKE, LAST, LONG, STRINGS, walk } from './places.ts';
import { isPulled, pull } from './pulled.ts';
import { cut, front, rings, SIDE } from './walk.ts';

// The four in the reeds. Each has his stretch of the boardwalk, up to his own string, and goes along beside whoever is on it, up to his neck in
// the water, with the end of the string in his hand. He stops when they stop, half a second late. He does nothing to anybody who walks: he is as
// afraid of what is down there as they are. Whoever runs is heard. Then he turns his head, and two seconds later he pulls. It comes for him first.
//
// And at the end, when every bell rings by itself, those who are left want to get out of the water, onto the same planks, behind them.

/** Metres beside the middle of the walk, and how far a pair of running feet is heard. */
const OFF = 4.3, HEARS = 11;
/** Where his stretch begins and where it ends. */
const FROM = (i: number) => (i ? STRINGS[i - 1] + 3 /* Nearer to the bank there is too little water to stand in up to the neck. */ : 6.5);
/** He swims as fast as somebody walks. Seconds he goes on after they have stopped, and seconds he looks at them before he pulls. */
const PACE = 3.6, LATE = 0.5, LOOKS = 2;
/** Metres in one tick, at most. */
const SWIMS = 0.2;
/** After one of them has been fetched the others think about it for so long. */
const LEARNS = 12;

/** One man's place in the army, if he lives. */
function man(c: C, group: string) {
  const { army } = host(c).s, n = army.groups.indexOf(group);
  if (n < 1) return -1;
  for (let i = 0; i < army.view.count; i++) if (army.group[i] === n && army.hp[i] > 0) return i;
  return -1;
}
/** Runs, and on the planks. Whoever only hurries (3.5 m/s) is not heard. */
const loud = (p: PlayerState) => p.stance !== 'crouch' && !p.swimming && !p.stunt && Math.hypot(p.velocity[0], p.velocity[2]) > 4.5;
const put = (c: C, i: number, s: number, side: number, y: number, look?: Vec3) => {
  const g = host(c), v = g.s.army.view, { at, yaw } = walk(s, side, y), dx = at[0] - v.x[i], dz = at[2] - v.z[i], d = Math.hypot(dx, dz), u = d > SWIMS ? SWIMS / d : 1;
  // Whoever has left his place swims back to it, and nobody stands in the bottom of the lake.
  v.x[i] += dx * u; v.z[i] += dz * u;
  const floor = Math.max(at[1], g.world.groundHeight(v.x[i], v.z[i], LAKE + 0.2));
  v.y[i] += Math.max(-0.12, Math.min(0.12, floor - v.y[i]));
  v.yaw[i] = look ? Math.atan2(at[0] - look[0], at[2] - look[2]) : yaw;
};

export function alongside(c: C) {
  const k = c.counters, { army } = host(c).s, crew = up(c).map((p) => ({ p, ...along(p.position) })).filter((w) => w.off < 4);
  if (crew.some((w) => w.off < 1 && w.p.position[1] > DECK - 0.2)) mark(c, 'walk/up');
  STRINGS.forEach((_, i) => {
    const key = 'reed/' + i, m = man(c, 'reed' + i);
    if (m < 0 || k['walk/last'] !== undefined || k['string/ram/' + i] !== undefined) return;
    army.wits[m] = Math.min(army.wits[m], WITS.sure - 40);
    k[key] ??= FROM(i);
    const s = k[key], near = crew.filter((w) => Math.abs(w.s - s) < HEARS + 4).sort((a, b) => Math.abs(a.s - s) - Math.abs(b.s - s))[0];
    // ---- A shot. The others are too far away to be sure, and keep still. Whoever has nothing left to pull at comes himself, and is a man like any other.
    if (squad(c, 'reed' + i)?.awake) {
      if (cut(c, i) && near && k['string/' + i] === undefined) return;
      // A plank that breaks is loud as well, but it is not a shot.
      if (near && (army.hp[m] < army.max[m] || violence(c, walk(s, SIDE[i] * OFF).at, 20))) k[key + '/ear'] = 20;
      rest(c, 'reed' + i);
    }
    // ---- Feet
    const runs = crew.find((w) => loud(w.p) && Math.abs(w.s - s) < HEARS && w.s > FROM(i) - 3), ear = key + '/ear';
    k[ear] = Math.max(0, Math.min(20, (k[ear] ?? 0) + (runs ? 1 : -0.5)));
    const free = !cut(c, i) && (since(c, 'rammed') < 0 || since(c, 'rammed') > LEARNS), hears = since(c, key + '/hears');
    // One at a time.
    const first = since(c, 'reed/heard') < 0 || since(c, 'reed/heard') > LOOKS + 3;
    if (hears < 0 && k[ear] > 8 && free && first) { k[key + '/hears'] = k['reed/heard'] = c.tick; cue(c, 'reed/hears'); }
    if (hears >= 0) {
      if (hears > LOOKS && k[ear] > 8 && free) { rings(c, i, s); delete k[key + '/hears']; }
      else if (hears > LOOKS + 1 && k[ear] < 1) delete k[key + '/hears'];
    }
    // ---- Along beside them
    const moves = !!near && Math.hypot(near.p.velocity[0], near.p.velocity[2]) > 0.5;
    if (moves) { k[key + '/last'] = c.tick; k[key + '/to'] = near.s; }
    const goes = since(c, key + '/last') >= 0 && since(c, key + '/last') < LATE && k['string/' + i] === undefined && hears < 0;
    if (goes) {
      // Stop at the string. The lamp stand starts 40 cm beyond it and
      // used to catch his shoulders on every step towards the next bend.
      const d = Math.max(FROM(i), Math.min(STRINGS[i], k[key + '/to'])) - s;
      if (Math.abs(d) > 0.4) {
        k[key] = s + Math.sign(d) * Math.min(Math.abs(d), PACE / 30);
        k[key + '/way'] = (k[key + '/way'] ?? 0) + PACE / 30;
        if (since(c, 'reed/moved') < 0 || since(c, 'reed/moved') > 3.5) { k['reed/moved'] = c.tick; cue(c, 'reed/along'); }
      }
    } else if (near && (k[key + '/way'] ?? 0) > 2) { k[key + '/way'] = 0; cue(c, 'reed/stops'); }
    // Nobody moves, and one of them breathes.
    if (near && since(c, key + '/last') > 3 && mark(c, key + '/breath')) cue(c, 'reed/breath');
    put(c, m, k[key], SIDE[i] * OFF, LAKE - 1.24, near && (hears >= 0 || !goes) ? near.p.position : undefined);
    if (c.tick % 3 === 0) move(c, 'reedman' + i, walk(k[key], SIDE[i] * OFF, LAKE).at);
  });
}

// ---- The last forty metres
/** How many come out of the water behind them, for one player to four. Metres between the last of the crew and the first of them, and between them. */
const MANY = [3, 4, 5, 6], BEHIND = 2.6, APART = 2.1, OUT = 0.9, RUN = 7.6;
/** They are in the water before anybody turns round to them: each comes in behind the last of the crew where nobody looks, and lies there up to his eyes. */
function gathers(c: C) {
  const k = c.counters, crew = up(c).map((p) => along(p.position)).filter((w) => w.off < 6), n = MANY[Math.min(4, c.players.length) - 1];
  if (!crew.length || Math.max(...crew.map((w) => w.s)) < LAST - 24) return;
  const g = host(c), { army } = g.s, last = Math.min(...crew.map((w) => w.s));
  for (let j = 0; j < n; j++) {
    const key = 'wet/in/' + j, side = j % 2 ? -2.4 : 2.4;
    if (k[key] !== undefined) {
      const m = man(c, 'wet' + j);
      if (m < 0) continue;
      army.wits[m] = Math.min(army.wits[m], WITS.sure - 40);
      put(c, m, k[key], side, LAKE - 1.7);
      continue;
    }
    const s = last - 13 - j * APART, { at, yaw } = walk(s, side, LAKE - 1.24);
    if (s < 3 || !hidden(g, at[0], at[1] + 1.2, at[2])) continue;
    k[key] = s;
    c.act({ spawn: { unit: 'lantern', at, group: 'wet' + j, pose: 'guard', wakes: 'seen', fixed: true, yaw, contingent: 'lantern' } });
  }
}
export function behindThem(c: C) {
  const k = c.counters, since0 = since(c, 'walk/last');
  if (since0 < 0) return gathers(c);
  if (k['walk/gone'] !== undefined) return;
  const crew = up(c).map((p) => ({ p, ...along(p.position) })).filter((w) => w.off < 6 && w.s < LONG - 1), last = crew.sort((a, b) => a.s - b.s)[0], n = MANY[Math.min(4, c.players.length) - 1];
  if (mark(c, 'wet/come')) {
    const from = Math.max(6, (last?.s ?? LAST) - 6);
    for (let j = 0; j < n; j++) {
      const { at, yaw } = walk(from - j * APART, j % 2 ? -2.4 : 2.4, LAKE - 1.24);
      k['wet/' + j] = from - j * APART;
      if (k['wet/in/' + j] === undefined) c.act({ spawn: { unit: 'lantern', at, group: 'wet' + j, pose: 'guard', wakes: 'seen', fixed: true, yaw, contingent: 'lantern' } });
    }
    cue(c, 'reed/come');
    return;
  }
  const gone = front(c), { army } = host(c).s;
  // And those who still hold a string, where they are.
  if (gone >= 0) STRINGS.forEach((_, i) => { const m = man(c, 'reed' + i); if (m >= 0 && !isPulled(c, army.view.id[m]) && gone > (k['reed/' + i] ?? STRINGS[i])) { cue(c, 'deep/takes'); pull(c, army.view.id[m]); } });
  for (let j = 0; j < n; j++) {
    const m = man(c, 'wet' + j), key = 'wet/' + j;
    if (m < 0 || k[key + '/done'] !== undefined) continue;
    const fights = k[key + '/fights'] !== undefined, s = fights ? along([army.view.x[m], 0, army.view.z[m]]).s : k[key];
    // It takes them from behind, one after the other.
    if (gone >= 0 && s < gone + 0.4) { mark(c, key + '/done'); cue(c, 'deep/takes'); pull(c, army.view.id[m]); continue; }
    if (fights) continue;
    army.wits[m] = Math.min(army.wits[m], WITS.sure - 40);
    // Whoever stands still has them on him.
    if (last && since0 > OUT + 1.5 && last.s - s < BEHIND + 0.3 && Math.hypot(last.p.velocity[0], last.p.velocity[2]) < fit(2) && mark(c, key + '/fights')) { c.act({ group: 'wet' + j, pose: 'join' }); continue; }
    const u = Math.max(0, Math.min(1, (since0 - 0.2 * j) / OUT)), to = last ? last.s - BEHIND - j * APART : LONG + 6;
    if (u >= 1) k[key] = Math.min(LONG + 3, s + Math.max(0, Math.min(to - s, RUN / 30)));
    put(c, m, k[key], (j % 2 ? -1 : 1) * (2.4 - 2 * u), LAKE - 1.24 + (DECK - LAKE + 1.24) * u);
    army.view.anim[m] = u < 1 ? anim.walk : anim.run;
  }
}
