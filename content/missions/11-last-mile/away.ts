import type { MissionContext } from '../../../src/sim/mission.ts';
import { hidden } from '../../../src/sim/director.ts';
import { pose } from '../../../src/sim/roles.ts';
import { anim } from '../../../src/sim/state.ts';
import { host } from '../06-home-court/host.ts';
import { forget, own } from './bed.ts';
import { walled } from './reins.ts';
import { drop } from './riders.ts';

// How the ones who come no further with you leave: they pull up or turn round, and are taken away when nobody sees them any more (docs/CONTACT.md).
type C = MissionContext;
const RIDER = 8, /** Metres in a tick, and radians. */ TROT = 0.2, TURNS = 0.12, KEY = 'away/';
/** From here on they are after nobody. */
export function done(c: C, but?: number) {
  const g = host(c), { army: a, counters } = g.s, v = a.view;
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && v.id[i] !== but) {
    // The little scenes beside the road (life.ts) lead their people themselves, and set down again whom they need.
    if (a.groups[a.group[i]].startsWith('life/')) { if (hidden(g, v.x[i], v.y[i], v.z[i])) c.retire(v.id[i]); continue; }
    forget(c, v.id[i]);
    drop(c, v.id[i]);
    counters[KEY + v.id[i]] = 1;
  }
}
/** Every tick after that. `turn`: they turn round and go. Otherwise they stay where they are, but not on this line, where a car is about to drive. */
export function away(c: C, turn: boolean, line?: { from: readonly number[]; ahead: readonly number[]; wide: number }) {
  const g = host(c), { army: a, counters, players } = g.s, v = a.view;
  for (let i = 0; i < v.count; i++) {
    const id = v.id[i];
    if (counters[KEY + id] === undefined) continue;
    if (!(a.hp[i] > 0)) { delete counters[KEY + id]; continue; }
    if ((c.tick + id) % 6 === 0 && hidden(g, v.x[i], v.y[i], v.z[i])) { delete counters[KEY + id]; c.retire(id); continue; }
    own(g, i);
    // Somebody who has just been thrown off a car comes down first.
    if (a.hurl[i] || a.thrown[i]) continue;
    const rides = (v.flags[i] & RIDER) > 0, want = turn && !rides ? 'flee' : 'guard';
    if (counters[KEY + id] === 1) { pose(g, i, want); a.passive[i] = 1; counters[KEY + id] = 2; }
    const set = (x: number, z: number, yaw: number) => {
      const y = g.world.groundHeight(x, z, v.y[i] + 0.6);
      if (Math.abs(y - v.y[i]) > 0.6 || (rides ? walled(g, x, y, z, yaw) : g.world.blocked(x, y + 0.35, z, 0.3, 1.4))) return false;
      // placed: only where walled() or blocked() finds room, and never higher than a step.
      [v.x[i], v.y[i], v.z[i], v.yaw[i]] = [x, y, z, yaw];
      return true;
    };
    let goes = false;
    if (line) {
      const dx = v.x[i] - line.from[0], dz = v.z[i] - line.from[2], [ax, az] = line.ahead, before = dx * ax + dz * az, side = dx * -az + dz * ax;
      if (before > 0 && before < 30 && Math.abs(side) < line.wide) { const s = side < 0 ? -0.1 : 0.1; goes = set(v.x[i] - az * s, v.z[i] + ax * s, v.yaw[i]); }
    } else if (turn && rides) {
      const p = players.reduce((n, o) => (Math.hypot(o.position[0] - v.x[i], o.position[2] - v.z[i]) < Math.hypot(n.position[0] - v.x[i], n.position[2] - v.z[i]) ? o : n)), off = Math.atan2(p.position[0] - v.x[i], p.position[2] - v.z[i]) - v.yaw[i], by = Math.atan2(Math.sin(off), Math.cos(off));
      const yaw = v.yaw[i] + Math.max(-TURNS, Math.min(TURNS, by)), step = Math.abs(by) < 1 ? TROT : 0;
      goes = set(v.x[i] - Math.sin(yaw) * step, v.z[i] - Math.cos(yaw) * step, yaw) && step > 0;
    }
    if (rides) {
      v.anim[i] = goes ? anim.mountedCharge : anim.mounted;
      v.phase[i] = goes ? (c.tick % 18) / 18 : (v.phase[i] + 0.01) % 1;
    }
  }
}
/** The last of them, once the picture changes. */
export const gone = (c: C) => { const { army: a, counters } = host(c).s; for (let i = 0; i < a.view.count; i++) if (counters[KEY + a.view.id[i]] !== undefined) { delete counters[KEY + a.view.id[i]]; if (a.hp[i] > 0) c.retire(a.view.id[i]); } };
