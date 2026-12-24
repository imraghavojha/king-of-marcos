import { registerPlan, type Plan } from '../bands.ts';
import { anim } from '../state.ts';
import type { UnitId } from '../../shared/types.ts';
import { flat, type Body } from './basis.ts';

// Whoever stands round somebody at the head of the army. Men with shields go where the danger is and stand between it and him.
// What stops the bullets can be seen, burnt, walked round and blown away. He himself is as easy to kill as ever.
//
// Weak points: they turn to one player only, and slowly, so run round them, or let a friend stand on the other side. A shield
// of that size stops a rifle, but not a blast and not a car. When he is hurt they are shaken and the shields come down for a moment. When he is beaten they have nothing to guard.

interface State {
  /** Soldier id of the one they guard. */
  him: number;
  /** Where the wall stands, seen from him. */
  yaw: number;
  /** Health he had when they last looked, and until when they are shaken. */
  hp: number;
  shaken: number;
}
/** Metres from him to the wall. His own blows reach over it. */
const RING = 2.1,
  /** How fast the wall comes round, in radians in five ticks. Walking round him at 7 m is faster, and running much faster. */
  TURN = 0.055,
  SHAKEN = 75;
const plan: Plan<State> = {
  id: 'escort',
  roles: [
    { id: 'shield', units: ['porter', 'manAtArms'], least: 1, most: 5 },
    { id: 'blade', units: ['levy', 'spearman', 'penitent', 'knight', 'sergeant'], most: 4 },
  ],
  begin(c) {
    const a = c.g.s.army, v = a.view, [x, , z] = c.centre();
    let him = -1, least = Infinity;
    for (let i = 0; i < v.count; i++) if (a.boss[i] && a.hp[i] > 0) {
      const d = (v.x[i] - x) ** 2 + (v.z[i] - z) ** 2;
      if (d < least) [him, least] = [i, d];
    }
    const p = c.player.position;
    return { him: him < 0 ? 0 : v.id[him], yaw: him < 0 ? 0 : Math.atan2(p[0] - v.x[him], p[2] - v.z[him]), hp: him < 0 ? 0 : a.hp[him], shaken: 0 };
  },
  think(c, s) {
    const a = c.g.s.army, v = a.view, i = slot(c.g, s.him);
    if (i < 0) return;
    if (a.hp[i] < s.hp) s.shaken = c.g.s.time + SHAKEN;
    s.hp = a.hp[i];
    c.enter(c.g.s.time < s.shaken ? 'shaken' : 'guard');
    const p = c.player.position, to = Math.atan2(p[0] - v.x[i], p[2] - v.z[i]), left = Math.atan2(Math.sin(to - s.yaw), Math.cos(to - s.yaw));
    s.yaw += Math.max(-TURN, Math.min(TURN, left));
  },
  place(c, i, s, out) {
    const v = c.g.s.army.view, h = slot(c.g, s.him);
    if (h < 0) return false;
    const shield = c.is(i, 'shield'), row = c.in(shield ? 'shield' : 'blade'), k = row.indexOf(i), side = k % 2 ? 1 : -1,
      // The first one right in between, the next ones at his shoulders: with two of them one side stays open, and shows it.
      // Whoever has no shield covers the flanks, a step further back.
      angle = s.yaw + side * (shield ? Math.ceil(k / 2) * 0.32 : 1.5 + 0.35 * (k >> 1)), far = shield ? RING : RING + 0.5;
    out.x = v.x[h] + Math.sin(angle) * far;
    out.z = v.z[h] + Math.cos(angle) * far;
    out.pace = 4.2;
    out.yaw = angle + Math.PI;
    if (shield) out.anim = c.phase === 'shaken' ? anim.stagger : anim.shieldWall;
  },
  // The wall only stands there. A porter who struck would throw his shield, and then there is none.
  strikes: (c, i) => c.phase === 'guard' && c.is(i, 'blade'),
  broken: (c, s) => {
    const i = slot(c.g, s.him);
    return i < 0 || c.g.s.counters['floor/' + s.him] === 0;
  },
  after: 'waver',
};
registerPlan(plan);
function slot(g: { s: { army: { view: { id: ArrayLike<number>; count: number }; hp: ArrayLike<number> } } }, id: number) {
  const { view: v, hp } = g.s.army;
  for (let i = 0; i < v.count; i++) if (v.id[i] === id) return hp[i] > 0 ? i : -1;
  return -1;
}

/** Who comes along, by the number of people he has to be guarded from: two of them never see the same wall from the front. */
export const COMPANY: readonly (readonly UnitId[])[] = [
  ['porter', 'porter'],
  ['porter', 'porter', 'porter', 'spearman'],
  ['porter', 'porter', 'porter', 'spearman', 'spearman'],
  ['porter', 'porter', 'porter', 'porter', 'spearman', 'spearman'],
];
/** Brings them, once. They stand round him from the beginning. For a boss on foot: a horse needs the room. */
export function escort(b: Body, units?: readonly UnitId[]) {
  if (b.end || b.mounted || !b.once('escort')) return;
  const { g, c } = b, group = b.def.name + '/escort', who = units ?? COMPANY[Math.min(3, Math.max(0, b.standing().length - 1))], at = b.at,
    p = [...b.standing()].sort((x, y) => flat(x.position, at) - flat(y.position, at))[0]?.position ?? at, yaw = Math.atan2(p[0] - at[0], p[2] - at[2]);
  who.forEach((unit, n) => {
    for (const far of [RING, 1.3, 3]) {
      const a = yaw + (n - (who.length - 1) / 2) * 0.5, x = at[0] + Math.sin(a) * far, z = at[2] + Math.cos(a) * far, y = g.world.groundHeight(x, z, at[1] + 0.6);
      if (g.world.blocked(x, y, z, 0.35, 1.8) || Math.abs(y - at[1]) > 0.8) continue;
      c.act({ spawn: { unit, at: [x, y, z], yaw: a + Math.PI, fixed: true, group } });
      break;
    }
  });
  // Until a band is in order each man strikes on his own if somebody is close, and a porter who strikes throws his shield away.
  const a = g.s.army, k = a.groups.indexOf(group);
  for (let i = 0; i < a.view.count; i++) if (a.group[i] === k) a.delay[i] = Math.max(a.delay[i], 90);
  c.act({ band: group, plan: 'escort', goal: 'hold' });
}
