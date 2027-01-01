import type { Contingent, MissionContext } from '../../../src/sim/mission.ts';
import { muster } from '../../../src/sim/population.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { host, since } from '../06-home-court/host.ts';
import { holes, loose } from './dam.ts';
import { lines } from './lines.ts';

/**
 * Who comes to put the pins back. With the first jet, not with the second: until 24 December they were sent after two were out, had
 * to wait until there was room for them beside the crossbows, and never came at all while somebody looked their way. So nobody ever
 * defended the dam.
 *
 * Now they come from whichever end nobody is looking at. bands.ts, `wedge`, has what they do then.
 */
type C = MissionContext;
/** Where they come from, east and west in turn: beyond the road bridge, behind its walls. Measured from nine places round the dam, these are the ones least often in sight. */
const ENDS: Vec3[] = [[507, -40, 19], [423, -40, 13], [501, -40, 7], [435, -41, 13], [513, -40, 13], [411, -40, 19]];
/** For whoever stands at the pins and looks at them: he has both ends in front of him, and the banks behind him. */
const BANKS: Vec3[] = [[506, -40, 98], [428, -40, 92], [512, -40, 112], [424, -40, 106]];
/** Nobody starts closer to a player than this. */
const APART = 30;
/** Shields one can walk behind. A tall one is too slow for somebody in a hurry. */
const CREW: UnitId[] = ['engineer', 'manAtArms', 'engineer', 'manAtArms'], SECOND: UnitId[] = ['engineer', 'manAtArms', 'spearman', 'engineer'];
/** Three and four cannot all be kept from it by two shields. */
const MANY: UnitId[] = ['spearman', 'spearman'];
/** Seconds after the first jet, and after the second. Three and four have the first one out before anybody could be there, so theirs are on the way with new wood when it begins. Alone the others only come when nobody of the first is left to hammer. */
const FIRST = 2, NEXT = [12, 10, 5, 4];

export function braces(c: C) {
  const m = c.counters, n = c.players.length;
  if (c.id !== 'dam' || loose(c) || c.tick % 10) return;
  // Named when one can see him.
  if (m['band/wedge/walk'] && !m['dam/named']) { m['dam/named'] = c.tick; c.act(lines.crew); }
  const sent = m['dam/crews'] ?? 0, t = since(c, 'dam/leaks'), late = since(c, 'dam/alarm');
  const due = sent === 0 ? t > FIRST || (n > 2 && c.elapsed > 3) : sent === 1 && late > NEXT[n - 1] && (n > 1 || !hammers(c));
  if (!due || (sent && !holes(c).length)) return;
  const g = host(c), hole = holes(c)[0] === 0 ? 1 : 0, from = sent ? 1 - (m['dam/from'] ?? 0) : hole;
    for (let k = 0; k < ENDS.length + BANKS.length; k++) {
    const list = k < ENDS.length ? ENDS : BANKS, end = (k + from) % list.length, place = list[end], at = g.land.near(place, 6);
    // Nobody appears in front of anybody. Whoever looks at one end has the other one behind him.
    if (at < 0 || g.s.players.some((p) => p.health > 0 && Math.hypot(p.position[0] - place[0], p.position[2] - place[2]) < APART) || !muster(g, sent ? SECOND.slice(0, n > 2 ? 4 : 3) : n > 2 ? [...CREW, ...MANY] : CREW, at, 'crew', 'guild', { plan: 'wedge' })) continue;
    // They know where they are going.
    c.act({ group: 'crew', pose: 'join' });
    m['dam/from'] = end % 2;
    m['dam/crews'] = sent + 1;
    return;
  }
}
/** Is anybody left who can drive in a wedge? */
export function hammers(c: C) {
  const a = host(c).s.army, crew = a.groups.indexOf('crew');
  for (let i = 0; crew >= 0 && i < a.view.count; i++) if (a.group[i] === crew && a.hp[i] > 0 && host(c).s.bands.some((b) => b.plan === 'wedge' && b.slots.includes(i))) return true;
  return false;
}
/**
 * A company with a plan sets out for the player from the first of these places that has a way to him. `send` waited twenty seconds for
 * room and then put them down anywhere on the map: behind the lake, two minutes away, and nobody ever saw a cloth in the bed. True once they are on their way.
 */
export function marches(c: C, plan: string, units: UnitId[], team: Contingent, places: (string | Vec3)[]) {
  const m = c.counters, g = host(c);
  if (m['set/' + plan]) return true;
  if (c.tick % 10) return false;
  for (const place of places) {
    const at = g.land.near(g.point(place), 4);
    if (at < 0 || !muster(g, units, at, 'sent', team, { plan: 'cloth' })) continue;
    m['set/' + plan] = c.tick;
    return true;
  }
  return false;
}
/** Behind their cloth once they are near, at once for somebody down in the bed, and in any case twenty seconds after they set out. On patrol they went past somebody who was down in the bed, and off to the west. */
export function gathers(c: C) {
  const g = host(c), v = g.s.army.view;
  if (c.tick % 10) return;
  for (const plan of ['cloth', 'cloth2']) {
    if (!c.counters['set/' + plan] || c.counters['set/' + plan + '/near']) continue;
    const near = g.s.bands.some((b) => b.plan === 'cloth' && !b.formed && b.slots.some((i) => g.s.army.hp[i] > 0 && c.players.some((p) => Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) < 36)));
    // Up on the bank they find him by themselves. Down there nobody on patrol sees him.
    const below = c.players.some((p) => p.health > 0 && p.position[1] < -42.4);
    if (!near && !below && since(c, 'set/' + plan) < 20) continue;
    c.counters['set/' + plan + '/near'] = c.tick;
    c.act({ group: 'sent', pose: 'join' });
  }
}
