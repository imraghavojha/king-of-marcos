import type { MissionContext } from '../../../src/sim/mission.ts';
import type { UnitId, WeaponId } from '../../../src/shared/types.ts';
import { hidden } from '../../../src/sim/director.ts';
import { run } from '../../../src/sim/nerve.ts';
import { unit as U } from '../../../src/sim/state.ts';
import { guardOf } from '../../../src/sim/pressure.ts';
import { host, mark } from '../06-home-court/host.ts';

// The first thing anybody plays. Somebody who hits with one shot in three had 16 to 24 men after him here, a crew 35 to 70, because the
// groups of the story and those who live here do not ask the director's limit. These pilgrims are as frightened as he is, and it shows:
// surplus  More than so many are never after them. Who is far and unseen is gone, who is seen and not near loses heart and runs.
// down     After somebody has fallen it is easier at once and for a while, not only after a new start: fewer men, more time between two blows.
// up       Whoever they thought dead gets up again. Those around him run, and nobody strikes at him for three seconds.
// bold     In a crew the nearest go straight at whoever nothing has touched for a while.
// aims     Alone nobody shoots at him from where he does not look. Four of ten who fell at the truck never saw the crossbow on the roof beside it.
type C = MissionContext;
/** Men after one, two, three and four players at once. After a down, and with every new start, fewer. */
const MOST = [13, 24, 44, 60], LEAST = 4, EASY = 40 * 30;
const MEN: UnitId[] = ['spearman', 'levy', 'manAtArms', 'penitent', 'spearman', 'levy', 'penitent'],
  /** For three and four a group comes from two sides at once, each half with one of these: whoever comes on foot is shot before he arrives. */
  MARKSMAN: UnitId = 'crossbowman',
  /** Seconds between two groups for a crew that has not lost anybody for a while: with a gun for each they shot everything on the way before it came near. */
  GROUPS = [24, 24, 16, 16], /** The first and the third lie across from each other, and the second and the fourth. */
  FROM = ['river', 'pool', 'north', 'front'];
/** In a crew: whoever nothing has touched for so many seconds is no longer looked at from a distance. So many of the nearest go straight at him. */
const BOLD = [{ after: 3, men: 6 }, { after: 3, men: 6 }, { after: 2, men: 9 }, { after: 2, men: 9 }], WITHIN = 26;
/** Ticks for which he has to be in the picture before a marksman begins. */
const UNSEEN = 15;
/** Ticks more between two blows after a down. */
const GAP = 36;
/** What waits beside the rifle for each friend. One rifle for four, and three ran at the line with knives. */
const RACK: [WeaponId, number, number][] = [['pistol', 3582.6, -370], ['pumpShotgun', 3584.8, -369.6], ['pistol', 3583.4, -372.2]];

/** Whoever has asked for hard gets the fight as it is, nothing easier and nobody bolder. Only the guns for friends and the rounds (guide.ts) are for everybody. */
export const hard = (c: C) => host(c).s.difficulty === 'hard';
const most = (c: C) => {
  if (hard(c)) return Infinity;
  const { retries } = host(c).s.acts, last = c.counters['ease/down'];
  const n = Math.max(LEAST, MOST[Math.min(4, c.players.length) - 1] - 2 * retries);
  return last !== undefined && c.tick - last < EASY ? Math.max(LEAST, Math.round(n * 0.6)) : n;
};
/** Somebody who takes part, belongs to no scene and has not lost heart. */
const fights = ({ s: { army: a } }: ReturnType<typeof host>, i: number) => a.hp[i] > 0 && !a.view.pose[i] && !a.passive[i] && !a.panic[i] && !a.boss[i] && !a.view.engine[i];
/** Room for so many more of the story's own groups. */
export function room(c: C) {
  const g = host(c);
  let n = most(c);
  for (let i = 0; i < g.s.army.view.count; i++) if (fights(g, i)) n--;
  return n;
}

/** Alone a marksman waits until he is in the picture. Then he winds up, as long as always: that can be seen, and there is time to step behind the truck. */
function aims(c: C) {
  const { army: a } = host(c).s, v = a.view, [p] = c.players;
  if (p.health <= 0) return;
  for (let i = 0; i < v.count; i++) {
    if (v.unit[i] !== U.crossbowman || !(a.hp[i] > 0) || a.wind[i] || a.delay[i] > UNSEEN) continue;
    const x = v.x[i] - p.position[0], z = v.z[i] - p.position[2];
    if (-x * Math.sin(p.yaw) - z * Math.cos(p.yaw) < 0.8 * Math.hypot(x, z)) a.delay[i] = UNSEEN;
  }
}

export function ease(c: C) {
  const g = host(c), { army } = g.s, v = army.view, n = c.counters,
    flat = (i: number, p: { position: readonly number[] }) => Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]);
  if (c.id === 'armed' && c.players.length > 1 && mark(c, 'ease/rack')) RACK.slice(0, c.players.length - 1).forEach(([reward, x, z]) => c.act({ reward, at: [x, -31.94, z] }));

  if (hard(c)) return;
  if (c.players.length < 2) aims(c);
  const crew = c.players.length, bold = BOLD[Math.min(4, crew) - 1];
  for (const p of c.players) {
    const guard = guardOf(g, p), low = 'ease/low/' + p.id, blow = 'ease/blow/' + p.id;
    if (p.health <= 0) {
      if (!n[low]) n['ease/down'] = c.tick;
      n[low] = 1;
      continue;
    }
    if (n[low]) {
      n[low] = 0;
      n['ease/down'] = c.tick;
      guard.strike = Math.max(guard.strike, g.s.time + 90);
      guard.shot = Math.max(guard.shot, g.s.time + 120);
      for (let i = 0; i < v.count; i++) if (fights(g, i) && flat(i, p) < 9) run(g, i, 110 + (v.look[i] % 50));
    }
    const was = 'ease/was/' + p.id, touched = 'ease/touched/' + p.id;
    if (n[touched] === undefined || p.health < (n[was] ?? 100)) n[touched] = c.tick;
    n[was] = p.health;
    if (c.players.length > 1 && c.id !== 'drive' && c.tick % 10 === 0 && p.vehicle === null && c.tick - n[touched] > bold.after * 30 && !(n['ease/down'] !== undefined && c.tick - n['ease/down'] < EASY)) {
      const near: number[] = [];
      for (let i = 0; i < v.count; i++) if (fights(g, i) && !army.calm[i] && flat(i, p) < WITHIN) near.push(i);
      for (const i of near.sort((a, b) => flat(a, p) - flat(b, p) || a - b).slice(0, bold.men)) army.rage[i] = Math.max(army.rage[i], 30);
    }
    // The engine has just set the time of the next blow. A little later, then.
    if (guard.strike > Math.max(g.s.time, n[blow] ?? 0)) {
      const last = n['ease/down'];
      guard.strike += last !== undefined && c.tick - last < EASY ? GAP : 0;
      n[blow] = guard.strike;
    }
  }

  if (c.tick % 15) return;
  const sent = n['ease/group'] ?? c.tick;
  if (n['ease/group'] === undefined) n['ease/group'] = c.tick;
  if (c.id === 'armed' && crew > 1 && c.tick - sent > GROUPS[Math.min(4, crew) - 1] * 30 && c.players.every((p) => p.health > 0) && !(n['ease/down'] !== undefined && c.tick - n['ease/down'] < EASY) && room(c) > crew + 2) {
    n['ease/group'] = c.tick;
    n['ease/groups'] = (n['ease/groups'] ?? 0) + 1;
    const from = (side: number) => FROM[(n['ease/groups'] + side * 2) % FROM.length], more = { group: 'more', contingent: 'pilgrims' } as const;
    if (crew < 3) c.act({ send: MEN.slice(0, crew + 3), from: from(0), ...more });
    else for (const side of [0, 1]) c.act({ send: [MARKSMAN, ...MEN.slice(side, side + crew + 1)], from: from(side), ...more });
  }
  let over = -room(c);
  if (over <= 0) return;
  // Those who have been sent for the truck are what the act is about, until somebody has fallen.
  const siege = c.id === 'truck' && !(n['ease/down'] !== undefined && c.tick - n['ease/down'] < EASY) ? army.groups.indexOf('siege') : -1, up = c.players.filter((p) => p.health > 0 && p.vehicle === null), men: [i: number, d: number][] = [];
  // Whoever drives is meant to be chased.
  if (!up.length || (c.id === 'drive' && c.players.some((p) => p.vehicle !== null))) return;
  for (let i = v.count - 1; i >= 0; i--) if (fights(g, i) && army.group[i] !== siege && !army.wind[i] && !army.press[i]) men.push([i, Math.min(...up.map((p) => flat(i, p)))]);
  let runs = 0;
  const gone: number[] = [];
  for (const [i, d] of men.sort((a, b) => b[1] - a[1] || a[0] - b[0])) {
    if (over <= 0 || d < 11) break;
    if (d > 95 && hidden(g, v.x[i], v.y[i], v.z[i])) gone.push(v.id[i]);
    // One or two at a time, or it looks like an order.
    else if (runs < 2) { run(g, i, 200 + (v.look[i] % 80)); runs++; } else continue;
    over--;
  }
  for (const id of gone) c.retire(id);
}
/** Alone nobody of these carries a spear: one thrust was a quarter of his blood. */
export const light = (c: C, unit: UnitId): UnitId => (c.players.length < 2 && !hard(c) && unit === 'spearman' ? 'levy' : unit);
