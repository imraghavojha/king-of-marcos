import type { MissionContext } from '../../../src/sim/mission.ts';
import { hurt } from '../../../src/sim/combat.ts';
import { ANIMS } from '../../../src/shared/constants.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas } from './places.ts';

type Mark = keyof typeof areas;
/** He plays to the seats and keeps to his marks. Each walk passes under what can fall on him, then waits there a moment. */
const blocking: Record<string, { marks: Mark[]; pace: number; hold: number }> = {
  'act/one': { marks: ['lectern', 'fly0', 'wingL', 'fly0'], pace: 1.5, hold: 2.6 },
  'act/two': { marks: ['booth'], pace: 0, hold: 60 },
  'act/three': { marks: ['trapEast', 'lectern', 'fly1', 'fly2'], pace: 2.3, hold: 1.7 },
};

/** Where he stands is a function of the time since the act began, so a restored checkpoint plays on correctly. */
export function perform(c: MissionContext) {
  const act = blocking[c.phase], boss = c.boss('herald');
  if (!act || !boss?.health) return;
  mark(c, 'herald/' + c.phase);
  const g = host(c), a = g.s.army, v = a.view, i = v.id.indexOf(boss.id);
  const points = act.marks.map((m) => areas[m].center), legs = points.map((p, k) => {
    const q = points[(k + 1) % points.length];
    return act.pace ? Math.hypot(q[0] - p[0], q[2] - p[2]) / act.pace : 0;
  });
  let t = since(c, 'herald/' + c.phase) % legs.reduce((sum, s) => sum + s + act.hold, 0), k = 0;
  while (t > act.hold + legs[k]) { t -= act.hold + legs[k]; k++; }
  const f = Math.max(0, t - act.hold) / (legs[k] || 1), p = points[k], q = points[(k + 1) % points.length], walking = f > 0;
  v.x[i] = p[0] + (q[0] - p[0]) * f;
  v.z[i] = p[2] + (q[2] - p[2]) * f;
  v.y[i] = g.world.groundHeight(v.x[i], v.z[i], p[1] + 0.45);
  v.yaw[i] = walking ? Math.atan2(p[0] - q[0], p[2] - q[2]) : Math.atan2(v.x[i] - areas.house.center[0], v.z[i] - areas.house.center[2]);
  v.anim[i] = ANIMS.indexOf(walking ? 'walk' : 'idle');
  // His staff clears the space around him. Crowding him is the one wrong answer.
  for (const player of g.s.players) {
    if (player.health <= 0 || Math.hypot(player.position[0] - v.x[i], player.position[2] - v.z[i]) > 2 || Math.abs(player.position[1] - v.y[i]) > 1.5) continue;
    const key = 'staff/' + player.id, last = since(c, key);
    if (last >= 0 && last < 1.6) continue;
    g.s.counters[key] = c.tick;
    c.act({ signal: 'herald/staff' });
    if (last >= 0) hurt(g, player, 24, [v.x[i], v.y[i] + 1.3, v.z[i]]);
  }
}
