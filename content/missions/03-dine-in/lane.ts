import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { pose } from '../../../src/sim/roles.ts';
import { anim } from '../../../src/sim/state.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas, depthOf, HEAD, indoors, room } from './places.ts';
import { lines } from './lines.ts';
import { alive, flat } from './table.ts';
import { slotsOf, walk } from './ride.ts';

// The roof is down and the hall is dark, and everybody outside thinks they are still in there. So the whole camp runs to the
// front of the house, and they walk away from the back of it. That lasts until somebody shoots, or is seen, or a van coughs.
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });
export const loud = (c: C) => since(c, 'lane/loud');
/** Across the hall's front, in its own metres. */
const across = (p: Vec3) => { const o = room(0, 0), e = room(1, 0); return (p[0] - o[0]) * (e[0] - o[0]) + (p[2] - o[2]) * (e[2] - o[2]); };
/** Who belongs to somebody else, or has seen them. */
const OTHERS = /^(house|angry|life|eater|finder|company|mourner|posted|mess|moths|lamp|hungry|tailor|rig|roof|counted|party)/, SEES = 7.5, LOOK = 32, LASTS = 80;
export const FILES = ['company0', 'company1', 'company2', 'company3'];

/** Everybody who is loose belongs to those before the house. `all`: his guests who have got up as well. */
export function gather(c: C, all = false) {
  // Those who were sent for before still arrive one by one. In the hall not one of them may look like an enemy, not even for a moment.
  if (!all && c.tick % 10) return;
  const a = host(c).s.army, v = a.view;
  let k = a.groups.indexOf('house');
  if (k < 0) k = a.groups.push('house') - 1;
  for (let i = 0; i < v.count; i++) {
    const name = a.groups[a.group[i]] ?? '';
    // Under a roof that is coming down there is nobody who has something better to do.
    const flees = all && !/^(party|counted)/.test(name) && (!v.pose[i] || (name.includes('street') && indoors([v.x[i], v.y[i], v.z[i]], 1)));
    // A reinforcement can now still be walking in from beyond the camp.
    // Let the order reach him too, without assigning him a place in the hall.
    if (flees && a.hp[i] > 0 && !a.boss[i] && flat([v.x[i], 0, v.z[i]], areas.guests.center) > 95) {
      pose(host(c), i, 'flee');
      continue;
    }
    if (!(a.hp[i] > 0) || a.boss[i] || (!flees && ((OTHERS.test(name) && !name.includes('street')) || v.pose[i] || a.passive[i])) || flat([v.x[i], 0, v.z[i]], areas.guests.center) > 95) continue;
    a.group[i] = k;
    a.band[i] = 0;
  }
}
/** As many of the company as are not standing where they were told to. */
export const loose = (c: C) => { const { view } = host(c).s.army; return FILES.flatMap((f) => slotsOf(c, f)).filter((i) => !view.pose[i] || view.pose[i] === 8); };
/**
 * The engine keeps men apart who fight. Whoever has orders to stand, stands, and somebody who comes past may stop right inside him.
 * So whoever moves makes room for whoever stands, a hand's breadth at a time. The same for two squads that the camp leads
 * along one way: there is one place for both their leaders.
 */
export function apart(c: C) {
  if (c.tick % 3) return;
  const g = host(c), a = g.s.army, v = a.view, cells = new Map<string, number[]>(), cell = (x: number, z: number) => Math.floor(x) + ' ' + Math.floor(z);
  for (let i = 0; i < v.count; i++) {
    if (!(a.hp[i] > 0) || a.boss[i] || v.engine[i] || alive(c).every((p) => flat(p.position, [v.x[i], 0, v.z[i]]) > 95)) continue;
    const at = cell(v.x[i], v.z[i]), list = cells.get(at);
    if (list) list.push(i); else cells.set(at, [i]);
  }
  for (const i of [...cells.values()].flat()) {
    if (v.pose[i] && v.pose[i] !== 8) continue;
    for (let k = 0; k < 9; k++) for (const j of cells.get(cell(v.x[i] + (k % 3) - 1, v.z[i] + Math.floor(k / 3) - 1)) ?? []) {
      const dx = v.x[i] - v.x[j], dz = v.z[i] - v.z[j], d = Math.hypot(dx, dz);
      if (i === j || d >= 0.4 || !v.pose[j] || (v.pose[j] === 8 && (!v.pose[i] || j > i))) continue;
      const x = v.x[i] + (d > 0.01 ? dx / d : 1) * 0.12, z = v.z[i] + (d > 0.01 ? dz / d : 0) * 0.12;
      if (!g.world.covered(v.x[i], v.y[i] + 0.8, v.z[i], x, v.y[i] + 0.8, z)) { v.x[i] = x; v.z[i] = z; }
    }
  }
}
/** They share the ways through the walls. Whoever is on somebody's heels lets him get half a metre ahead. `ahead`: who has already moved in this tick. */
export function behind(c: C, i: number, ahead: number[]) {
  const v = host(c).s.army.view;
  return v.pose[i] === 8 && ahead.some((j) => Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]) < 0.5);
}
export function fooled(c: C) {
  if (c.id !== 'lane') return;
  const g = host(c), a = g.s.army, v = a.view, { counters: n } = c;
  if (n['lane/loud'] !== undefined) return;
  // The party has had a look at them, and has a voice.
  if (n['keys/seen'] !== undefined) { mark(c, 'lane/at'); return wake(c, true); }
  if (mark(c, 'lane/at')) { c.act(lines.inside); c.act(cue('lane/search')); }
  const t = since(c, 'lane/at');
  // Where it began they are still at each other's throats. A second, and those are out of sight too.
  gather(c);
  // Only what they do themselves: the sign goes on creaking up there, and that tells nobody anything.
  let seen = t > 2.5 && (c.melee() || g.events.some((e) => e.type === 'shot' || e.type === 'explosion'));
  // The company too, as many of it as had got loose: they are to surround a house.
  const files = loose(c);
  let eyes = false;
  const ahead: number[] = [];
  for (const [k, i] of [...slotsOf(c, 'house'), ...files].entries()) {
    if (behind(c, i, ahead)) continue;
    const at: Vec3 = [v.x[i], v.y[i], v.z[i]], x = across(at), d = depthOf(at), side = (x < 0 ? -1 : 1) * (10.4 + (k % 4) * 0.8);
    // Round the corner of the house, then along its front, where the windows were.
    const to = d > -11 && Math.abs(x) < 10 ? room(side, d) : d > -11 ? room(side, -14) : room(((k * 5) % 13) - 6, -13.5 - (k % 3) * 1.3);
    const runs = walk(c, i, to, 4.4, HEAD, anim.brace) > 0.4;
    if (runs) ahead.push(i);
    if (alive(c).some((p) => flat(p.position, at) < (runs ? 1.8 : p.stance === 'crouch' ? 3 : SEES) && depthOf(p.position) - d < 40 && !g.world.covered(at[0], at[1] + 1.6, at[2], p.position[0], p.position[1] + 1.2, p.position[2]))) eyes = true;
  }
  // A man who runs past in the rain has not seen anybody. One who has had a second to look, has.
  n['lane/eyes'] = Math.max(0, (n['lane/eyes'] ?? 0) + (eyes && t > 4 ? 1 : -1));
  if (t > 5 && n['lane/eyes'] > LOOK) seen = true;
  // The men he has sent to the van are not fooled by anything.
  const post = c.near('van', 11) && n['party/called'] === undefined && slotsOf(c, 'posted').length > 0;
  // Whoever ran for it with the keys was heard, and the back door is open.
  if (n['keys/early'] !== undefined && t > 14) seen = true;
  if (seen || post || (n['push/x'] !== undefined && c.work('push') > 0.3) || n['van/go'] !== undefined || t > LASTS) wake(c, seen || !!post);
}
/** As long as nobody has noticed: not across the front, where all of them are running to, but through the kitchen. */
export const SIDE: readonly Vec3[] = [areas.back.center, room(-10, 11), room(-28, 2)];
export function unseen(c: C): Vec3 | null {
  const n = c.counters, k = n['lane/leg'] ?? 0;
  if (n['lane/loud'] !== undefined || k >= SIDE.length) return null;
  if (alive(c).some((p) => flat(p.position, SIDE[k]) < 3 || (k ? flat(p.position, areas.van.center) < flat(SIDE[k], areas.van.center) : !indoors(p.position, 0.6)))) { n['lane/leg'] = k + 1; return unseen(c); }
  return SIDE[k];
}
/** Not all three hundred turn round at once. The nearest do, and then the camp's own order has them again. */
function wake(c: C, seen: boolean) {
  const g = host(c), a = g.s.army, v = a.view;
  mark(c, 'lane/loud');
  if (seen) mark(c, 'lane/seen');
  let k = a.groups.indexOf('hunt');
  if (k < 0) k = a.groups.push('hunt') - 1;
  const far = (i: number) => Math.min(...alive(c).map((p) => flat(p.position, [v.x[i], 0, v.z[i]])));
  const list = slotsOf(c, 'house').sort((x, y) => far(x) - far(y)), turn = 2 + 2 * c.players.length;
  for (const i of list.slice(0, turn)) { a.group[i] = k; a.passive[i] = 0; }
  c.act({ director: true });
  // Whoever has a post keeps it, until somebody comes to it.
  for (const group of ['hunt', 'posted']) c.act({ group, pose: 'join' });
  for (const f of FILES) { for (const i of slotsOf(c, f)) a.passive[i] = 0; c.act({ group: f, pose: 'guard' }); }
  if (list.length > turn) c.act({ group: 'house', pose: 'guard' });
  c.act(cue('lane/loud'));
  c.act(c.near('van', 14) ? lines.there : lines.outHere);
}
