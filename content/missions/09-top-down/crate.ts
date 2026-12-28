import type { MissionContext } from '../../../src/sim/mission.ts';
import { wound } from '../../../src/sim/combat.ts';
import { fit } from '../../../src/shared/stride.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { floorOf, spot, TO } from './places.ts';
import { stay, turn } from './life.ts';
import { split } from './lean.ts';
import { signing } from './people.ts';
import { highest, living, lowest, warned } from './tower.ts';

// Two of theirs carry a chest down the same stairs, with a lamp on it, ten steps ahead. On the landing they put it down, and one goes
// back up for the hammer he has left at the top. One lives in the edge of their light, or goes over the low wall between the flights
// behind the back of whoever stays, or one is quicker and quieter than both. Nobody has to: whoever runs into them has two men to deal with.
type C = MissionContext;
type Step = [x: number, y: number, up: number];
export const MEN = ['crate/0', 'crate/1'];
/** The pond stairs from ten to eight and across the room there. Tower metres, and the height above nine. */
const HALFWAY = -1.83, WAY: Step[] = [
  [-6.1, -1.5, 3.66], [-6.1, -6.1, 1.83], [-7.1, -6.9, 1.83], [-8.1, -6.1, 1.83], [-8.1, -1.5, 0], [-8, -0.7, 0], [-6.2, -0.7, 0],
  [-6.1, -1.5, 0], [-6.1, -5.9, HALFWAY], [-7.1, -6.9, HALFWAY], [-8.1, -5.9, HALFWAY], [-8.1, -1.5, 2 * HALFWAY],
  // The return wall at x = -9.3 ends at y = 0.7. The box on the side of
  // the chest projects another metre back toward it. Clear both before turning.
  [-8.2, 0.8, 2 * HALFWAY], [-8.35, 1.5, 2 * HALFWAY], [-8.7, 1.92, 2 * HALFWAY],
  [-9.05, 2, 2 * HALFWAY], [-9.7, 2, 2 * HALFWAY], [-10.6, 1.5, 2 * HALFWAY],
];
const ends = WAY.map((_, k) => WAY.slice(1, k + 1).reduce((sum, b, j) => sum + Math.hypot(b[0] - WAY[j][0], b[1] - WAY[j][1], b[2] - WAY[j][2]), 0));
/** Metres along it: where the hammer lies, where they put the chest down, and where they are through. */
export const HAMMER = ends[5], LANDING = ends[9], THROUGH = ends[ends.length - 1];
/** Metres a second with the chest and without it, and how far each of them is from its middle. */
const CARRY = 1.25, FETCH = 1.7, ARM = 0.72;
/** Seconds: they set it down and talk, he looks for the hammer, and they take hold again. */
const TALK = 6, SEARCH = 2.6, HOLD = 1.4;
/** Seconds until the one beside the lamp wants to know where the other is. */
const WAITS = 5;
/** How far their light reaches a man who stands and one who crouches, and how far one of them sees without it. */
export const LIT = [3.5, 2.5] as const, DARK = [3.1, 1.7] as const;
/** Ticks somebody has to be in it until they believe their eyes. */
const DOUBT = 26;
export const where = (s: number): Step => {
  // Continue the last straight by one arm for the man walking backwards.
  // Both men keep their places when they set down the chest.
  const k = s >= THROUGH ? ends.length - 1 : Math.max(1, ends.findIndex(e => e >= s));
  const t = Math.max(0, (Math.min(s, THROUGH + ARM) - ends[k - 1]) / (ends[k] - ends[k - 1])), a = WAY[k], b = WAY[k - 1];
  return [0, 1, 2].map((i) => b[i] + (a[i] - b[i]) * t) as Step;
};
const world = ([x, y, up]: Step, more = 0): Vec3 => spot(9, x, y, up + more);
const who = (c: C, k: number) => {
  const a = host(c).s.army, code = a.groups.indexOf(MEN[k]);
  if (code >= 0) for (let i = 0; i < a.view.count; i++) if (a.group[i] === code) return a.hp[i] > 0 ? i : -1;
  return -1;
};
const began = (c: C) => since(c, 'crate') >= 0;
export const loud = (c: C) => since(c, 'crate/heard') >= 0;
/** They have put it down in the room on eight, or nobody is left to carry it. */
const over = (c: C) => since(c, 'crate/there') >= 0 || since(c, 'crate/free') >= 0;
/** On their way or on the landing, and nobody has disturbed them. */
export const ahead = (c: C) => began(c) && !loud(c) && !over(c);

/** He is about to come along, or has: everybody is on nine, and nobody up where they come from. */
function due(c: C) {
  if (c.id !== 'down' || began(c) || warned(c, 3) || highest(c) !== 9 || lowest(c) !== 9) return false;
  // At his last place, so that their light goes past the stairs when he shuts the book.
  const open = ['pane', 'book'].filter((k) => since(c, 'guard/' + k) < 0).length;
  return (!signing(c) || !open || (open < 2 && since(c, 'guard/way') > 9)) && !c.sees(world(WAY[0], 0), 40);
}
/** One of them has him in the light, or has walked into him in the dark, or has heard boots. */
function notices(c: C, i: number, p: PlayerState, lamp: Vec3) {
  const v = host(c).s.army.view, low = p.stance === 'crouch' || p.stance === 'dive' ? 1 : 0, dx = p.position[0] - v.x[i], dz = p.position[2] - v.z[i], d = Math.hypot(dx, dz), up = p.position[1] - v.y[i];
  if (d > 9 || Math.abs(up) > 3.2) return false;
  // The flights are at different heights. Use the same eye line for the
  // cone and the wall check, including when somebody jumps over the rail.
  const eye = p.position[1] + (low ? 0.9 : 1.4), theirs = v.y[i] + 1.5;
  const front = (-Math.sin(v.yaw[i]) * dx - Math.cos(v.yaw[i]) * dz) / Math.max(0.01, Math.hypot(d, eye - theirs)) > 0.35;
  const lit = Math.hypot(p.position[0] - lamp[0], p.position[1] - lamp[1], p.position[2] - lamp[2]) < LIT[low];
  const boots = !low && d < 5.5 && Math.abs(up) < 2.6 && Math.hypot(p.velocity[0], p.velocity[2]) > fit(5.2);
  if (!boots && !(front && (lit || d < DARK[low])) && !(d < 0.9 && Math.abs(up) < 1)) return false;
  return !host(c).world.covered(p.position[0], eye, p.position[2], v.x[i], theirs, v.z[i]);
}
/** By hand, from behind, and not while he already wonders. */
function struck(c: C, i: number) {
  const v = host(c).s.army.view;
  return living(c).some((p) => {
    const dx = p.position[0] - v.x[i], dz = p.position[2] - v.z[i], d = Math.hypot(dx, dz);
    return d < 2.4 && Math.abs(p.position[1] - v.y[i]) < 1.8 && c.posture(p.id) === 'melee' && Math.sin(v.yaw[i]) * dx + Math.cos(v.yaw[i]) * dz > 0.1 * d;
  });
}
function hears(c: C) {
  if (!mark(c, 'crate/heard')) return;
  c.act({ signal: 'crate/heard' });
  for (const group of MEN) c.act({ group, pose: 'join' });
}
/** He stands there, on whatever is under him, and looks at a place on the way. */
function stands(c: C, i: number, s: number, looks: number, how: 'idle' | 'walk' | 'kneel' | 'grab' | 'point' | 'carry') {
  const v = host(c).s.army.view, [x, y, z] = world(where(s)), at = where(looks);
  stay(c, i, how, how === 'walk' ? 0.045 : 0.02);
  [v.x[i], v.y[i], v.z[i]] = [x, y, z];
  turn(c, i, [at[0], at[1]]);
}
function lamp(c: C, active: boolean, at?: Vec3) {
  const q = c.prop('crate');
  if (!q) return;
  if (at && q.position.some((v, k) => Math.abs(v - at[k]) > 0.004)) c.act({ moveProp: 'crate', at });
  if (!c.used('crate') && q.active !== active) c.act({ setProp: 'crate', active });
}

export function crate(c: C) {
  const n = c.counters;
  if (due(c) && mark(c, 'crate')) {
    n['crate/s'] = ARM;
    MEN.forEach((group, k) => c.act({ spawn: { unit: k ? 'levy' : 'engineer', at: world(where(ARM + (k ? -ARM : ARM))), group, fixed: true, pose: 'work', yaw: TO.back } }));
    c.act({ signal: 'crate/steps' });
  }
  // From the moment the floor goes they are like everybody else on it.
  if (!began(c) || split(c)) return began(c) ? lamp(c, false) : undefined;
  const men = [who(c, 0), who(c, 1)], left = men.filter((i) => i >= 0), { army: a } = host(c).s;
  const free = !left.length && mark(c, 'crate/free'), at = world(where(n['crate/s']), 0.02);
  if (free) c.act({ signal: 'crate/free' });
  // Nobody has a hand on it any more. The lamp is still burning, and it can be carried.
  lamp(c, !left.length && since(c, 'lean/ready') < 0 && living(c).some((p) => Math.abs(p.position[1] - at[1]) < 2.4), at);
  if (c.used('crate') && mark(c, 'crate/taken')) {
    const p = c.nearest(at);
    if (p) c.act({ signal: 'crate/lamp/' + p.id });
  }
  if (loud(c) || !left.length) return;
  // Whoever has not seen it coming goes down with the first blow, and without a word. A knife does the same.
  for (const i of left) if (a.hp[i] < a.max[i] && struck(c, i)) wound(host(c), i, 1e4, [0, 0, 0], 'melee');
  if (left.some((i) => a.hp[i] > 0 && a.hp[i] < a.max[i]) || living(c).some((p) => c.posture(p.id) === 'fire' && floorOf(p) > 7 && Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < 26)) return hears(c);
  carry(c, men.map((i) => (i >= 0 && a.hp[i] > 0 ? i : -1)));
  // One is a shadow for a moment before one is a man. Once it is about to happen on eight nobody looks for anybody any more.
  if (since(c, 'lean/ready') >= 0) return;
  const light: Vec3 = [at[0], at[1] + 0.6, at[2]], seen = living(c).some((p) => left.some((i) => notices(c, i, p, light)));
  n['crate/eye'] = Math.max(0, (n['crate/eye'] ?? 0) + (seen ? 1 : c.tick % 3 ? 0 : -1));
  if (n['crate/eye'] > 9 && mark(c, 'crate/wonders')) c.act({ signal: 'crate/wonders' });
  if (n['crate/eye'] > DOUBT) hears(c);
}

/** Down to the landing, the hammer, and on down into the room. The first goes backwards, and has whoever comes after them in front of him. */
function carry(c: C, [first, second]: number[]) {
  const n = c.counters, s = n['crate/s'], stops = since(c, 'crate/down'), on = since(c, 'crate/up');
  if (since(c, 'crate/there') >= 0) {
    if (first >= 0) stands(c, first, THROUGH + ARM, THROUGH - ARM, 'kneel');
    if (second >= 0) stands(c, second, THROUGH - ARM, THROUGH + ARM, 'idle');
    return;
  }
  // One of them alone carries nothing. Beside the lamp he waits for a while and then goes up to look, without it. Whoever comes back finds nobody.
  if (first < 0 || second < 0) {
    const last = first >= 0 ? first : second, stood = first >= 0 ? s + ARM : s - ARM - (n['crate/back'] ?? 0);
    if (mark(c, 'crate/one')) n['crate/one/s'] = stood;
    const waits = first >= 0 && since(c, 'crate/one') < WAITS, was = n['crate/one/s'], to = waits ? was : first >= 0 ? Math.min(was, HAMMER + 1) : s - ARM, d = Math.max(-FETCH / 30, Math.min(FETCH / 30, to - was));
    n['crate/one/s'] = was + d;
    stands(c, last, was + d, waits || (first >= 0 && d) ? was - 2 : was + 2, d ? 'walk' : 'idle');
    if (!waits && Math.abs(d) < 0.01 && mark(c, 'crate/looked')) return;
    if (since(c, 'crate/looked') > 1.6) hears(c);
    return;
  }
  if (stops < 0 || on > HOLD) {
    n['crate/s'] = Math.min(stops < 0 ? LANDING : THROUGH, s + CARRY / 30);
    stands(c, first, n['crate/s'] + ARM, n['crate/s'] - ARM, 'walk');
    stands(c, second, n['crate/s'] - ARM, n['crate/s'] + ARM, 'walk');
    if (stops < 0 && n['crate/s'] >= LANDING && mark(c, 'crate/down')) c.act({ signal: 'crate/down' });
    if (n['crate/s'] >= THROUGH && mark(c, 'crate/there')) c.act({ signal: 'crate/there' });
    return;
  }
  // The one who stays sits on the lowest step beside the lamp and looks into it, or down.
  const far = LANDING - ARM - HAMMER, there = far / FETCH, t = stops - TALK, back = t < there ? t * FETCH : t < there + SEARCH ? far : far - (t - there - SEARCH) * FETCH;
  if (t > 0 && mark(c, 'crate/hammer')) c.act({ signal: 'crate/hammer' });
  if (t > there && mark(c, 'crate/found')) c.act({ signal: 'crate/found' });
  if (t > 0 && on < 0 && back <= 0 && mark(c, 'crate/up')) c.act({ signal: 'crate/up' });
  n['crate/back'] = t > 0 && on < 0 ? Math.max(0, back) : 0;
  const alone = n['crate/back'] > 1.2;
  stands(c, first, s + ARM, alone ? s + ARM + 3 : s - ARM, stops < 1 || on >= 0 ? 'grab' : alone ? 'kneel' : 'idle');
  if (!n['crate/back']) return stands(c, second, s - ARM, s + ARM, stops < 1 || on >= 0 ? 'grab' : stops > TALK - 1.2 && on < 0 ? 'point' : 'idle');
  const searches = t >= there && t < there + SEARCH, p = s - ARM - n['crate/back'];
  stands(c, second, p, t < there ? p - 1 : p + (searches ? -0.5 : 1), searches ? 'kneel' : 'walk');
}

/** The dark beside the mouth of the stairs, as long as they are on them. Whoever follows the marker waits at the edge of the light, and nobody is told to. */
export const EDGE: [number, number] = [-3.7, 1.8];
export const edge = (c: C): Vec3 | null => (ahead(c) && since(c, 'crate/up') < HOLD + 3 && lowest(c) === 9 ? spot(9, ...EDGE) : null);
/** Whoever is hidden may have seconds of nothing at all: they are not stuck. */
export const waits = (c: C) => ahead(c) && since(c, 'crate/up') < 0;
