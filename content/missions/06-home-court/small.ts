import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { host } from './host.ts';

// What the small situations of missions 5 and 6 are made of (docs/LIFE.md): men who mind their own business, things one can press again
// and again, and rounds that go on whether anybody looks or not.
export type C = MissionContext;
export type Pose = Extract<Action, { group: string }>['pose'];
export const cue = (c: C, signal: string) => c.act({ signal });
export const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
export const up = (c: C) => c.players.filter((p) => p.health > 0);
export const nearest = (c: C, at: Vec3, all = up(c)) => [...all].sort((a, b) => flat(a.position, at) - flat(b.position, at))[0];
/** Every so many seconds since `key`, `into` seconds after the start of each round. */
export const beat = (c: C, key: string, round: number, into: number) => { const t = c.tick - (c.counters[key] ?? c.tick); return t % (round * 30) === Math.round(into * 30); };
/** A shot or a blade, now, by one of the crew within so many metres. */
export const violence = (c: C, at: Vec3, reach: number) => up(c).some((p) => flat(p.position, at) < reach && (c.posture(p.id) === 'fire' || c.posture(p.id) === 'melee'));
export const squad = (c: C, id: string) => { const { s } = host(c), n = s.army.groups.indexOf(id); return n < 1 ? undefined : s.acts.squads.find((q) => s.army.group[q.first] === n); };
/** The first man of a group, while he still minds his own business. */
export function calm(c: C, id: string) {
  const q = squad(c, id), { army } = host(c).s;
  return q && !q.awake && army.hp[q.first] > 0 ? { i: q.first, q, at: [army.view.x[q.first], army.view.y[q.first], army.view.z[q.first]] as Vec3 } : undefined;
}
/** Men who stand and wait do not stand in one another. Whoever is too close shuffles aside, a hand a second. */
export function apart(c: C, ...ids: string[]) {
  const { s, world } = host(c), a = s.army, v = a.view, men: number[] = [];
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && v.pose[i] && ids.includes(a.groups[a.group[i]])) men.push(i);
  for (let p = 0; p < men.length; p++) for (let q = p + 1; q < men.length; q++) {
    const i = men[p], j = men[q], x = v.x[j] - v.x[i], z = v.z[j] - v.z[i], d = Math.hypot(x, z);
    if (d > 0.5 || Math.abs(v.y[i] - v.y[j]) > 1) continue;
    const at = d > 0.02 ? Math.atan2(z, x) : j, X = v.x[j] + Math.cos(at) * 0.01, Z = v.z[j] + Math.sin(at) * 0.01;
    if (!world.blocked(X, v.y[j], Z, 0.26, 1.6)) { v.x[j] = X; v.z[j] = Z; }
  }
}
/** Everybody of a group stops where he is and is nobody's enemy. Old wounds do not count: the engine wakes a squad that has less life than it remembers. */
export function rest(c: C, id: string) {
  const { s } = host(c), a = s.army, n = a.groups.indexOf(id);
  for (const q of s.acts.squads) if (n > 0 && a.group[q.first] === n) {
    let life = 0;
    for (let i = q.first; i < q.first + q.count; i++) life += Math.max(0, a.hp[i]);
    Object.assign(q, { awake: false, calm: true, hired: false, going: undefined, way: [], life });
  }
  // Whoever was only put somewhere belongs to no squad, and would get up for the last bang he still has in his ears.
  if (n > 0) for (let i = 0; i < a.view.count; i++) if (a.group[i] === n) { a.calm[i] = 1; a.startle[i] = 0; }
}
/** Only for somebody who is not fighting, and only when it is new. */
export function does(c: C, id: string, pose: Pose) {
  const m = calm(c, id), n = ['sit', 'eat', 'guard', 'work', 'talk', 'spectate', 'flee', 'patrol'].indexOf(pose) + 1;
  if (m && host(c).s.army.view.pose[m.i] !== n) c.act({ group: id, pose });
}
export const faces = (c: C, id: string, to: Vec3) => { const m = calm(c, id); if (m) host(c).s.army.view.yaw[m.i] = Math.atan2(m.at[0] - to[0], m.at[2] - to[2]); };
export const on = (c: C, prop: string, active: boolean) => { if (c.prop(prop)?.active !== active) c.act({ setProp: prop, active }); };
export const move = (c: C, prop: string, at: Vec3) => c.act({ moveProp: prop, at: at.map((v) => Math.round(v * 100) / 100) as Vec3 });
export const heal = (c: C, at: Vec3, reach: number, by: number) => { for (const p of up(c)) if (flat(p.position, at) < reach) p.health = Math.min(100, p.health + by); };
/** True in the tick in which somebody has used it. For things that can be used again and again. */
export function pressed(c: C, prop: string) {
  const { used } = host(c).s, i = used.indexOf(prop);
  if (i >= 0) used.splice(i, 1);
  return i >= 0;
}
