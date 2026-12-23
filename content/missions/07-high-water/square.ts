import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { ANIMS, UNITS } from '../../../src/shared/constants.ts';
import { hurt, wound } from '../../../src/sim/combat.ts';
import { pose } from '../../../src/sim/roles.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas } from './places.ts';

/**
 * The men the river cut off form a closed square round their drum and walk it at the party, one pace to every beat.
 * They are not fighting on their own any more: the drum does it for them. On the beat the wall opens for half a
 * second, and that is when the drummer can be hit. Stop the drum and it comes apart. Shields go down, a third of them kneel where they are and the rest run.
 */
const SIDE = 7, BEAT = 1.7, OPEN = 0.55, PACE = 0.95, FULL = 5000;
const walk = ANIMS.indexOf('walk'), brace = ANIMS.indexOf('brace'), DRUM = UNITS.indexOf('drummer');
/** Places in the wall, as steps from the middle and the way each man faces. */
export const wall: { x: number; z: number; yaw: number }[] = [0, 1, 2, 3].flatMap((k) => Array.from({ length: SIDE - 1 }, (_, i) => {
  const u = i - (SIDE - 1) / 2, a = (k * Math.PI) / 2, r = (SIDE - 1) / 2;
  return { x: u * Math.cos(a) + r * Math.sin(a), z: r * Math.cos(a) - u * Math.sin(a), yaw: a + Math.PI };
}));
export const form: Action[] = [
  { spawn: { at: 'stage', unit: 'pavise', count: wall.length, pose: 'guard', group: 'square', fixed: true } },
  { spawn: { at: 'stage', unit: 'drummer', group: 'drum', fixed: true } },
];

export function drum(c: MissionContext) {
  const g = host(c), m = c.counters, a = g.s.army, v = a.view, men = a.groups.indexOf('square'), beater = a.groups.indexOf('drum');
  if (since(c, 'square/broken') >= 0) return;
  if (m['square/x'] === undefined) { m['square/x'] = areas.stage.center[0]; m['square/z'] = areas.stage.center[2]; m['square/beat'] = c.tick; m['drum/life'] = 1100; }
  const members: number[] = [];
  let drummer = -1;
  for (let i = 0; i < v.count; i++) { if (a.group[i] === men) members.push(i); else if (a.group[i] === beater && v.unit[i] === DRUM) drummer = i; }
  const standing = members.filter((i) => a.hp[i] > 0), beat = (c.tick - m['square/beat']) / 30;
  if (drummer >= 0) {
    // Closed shields cover him from everything but a blast. What reaches him on the beat counts. His own health is kept
    // far away from zero, so nothing but this count can end him.
    if (a.hp[drummer] <= 0) m['drum/life'] = 0;
    else {
      const lost = c.elapsed < 0.1 ? 0 : FULL - a.hp[drummer];
      if (lost > 0 && (beat < OPEN + 0.1 || lost > 170)) m['drum/life'] -= lost;
      a.hp[drummer] = FULL;
      if (m['drum/life'] <= 0) wound(g, drummer, FULL * 2, [0, 0, 0], 'bullet');
    }
  }
  if (drummer < 0 || a.hp[drummer] <= 0 || standing.length < 9) {
    mark(c, 'square/broken');
    c.act({ signal: 'drum/stops' });
    c.act({ target: null });
    for (const [k, i] of standing.entries()) { v.shield[i] = 0; v.flags[i] &= ~1; pose(g, i, k % 3 ? 'flee' : 'sit'); }
    if (drummer >= 0 && a.hp[drummer] > 0) pose(g, drummer, 'sit');
    return;
  }
  // One pace to a beat, toward whoever is nearest, and never off the lawn.
  const t = beat, near = [...c.players].filter((p) => p.health > 0).sort((p, q) => Math.hypot(p.position[0] - m['square/x'], p.position[2] - m['square/z']) - Math.hypot(q.position[0] - m['square/x'], q.position[2] - m['square/z']))[0];
  const dx = near ? near.position[0] - m['square/x'] : 0, dz = near ? near.position[2] - m['square/z'] : 0, far = Math.hypot(dx, dz);
  if (t >= BEAT) { m['square/beat'] = c.tick; c.act({ signal: 'drum/beat' }); }
  const stepping = t < OPEN && c.elapsed > 2;
  if (stepping && far > 1.5) {
    m['square/x'] = Math.max(441.5, Math.min(474, m['square/x'] + ((dx / far) * PACE) / (OPEN * 30)));
    m['square/z'] = Math.max(150, Math.min(178, m['square/z'] + ((dz / far) * PACE) / (OPEN * 30)));
  }
  const [x, z] = [m['square/x'], m['square/z']], gap = 0.92 + (stepping ? 0.42 * Math.sin((t / OPEN) * Math.PI) : 0);
  const stand = (i: number, X: number, Z: number, yaw: number) => { v.x[i] = X; v.z[i] = Z; v.y[i] = g.world.groundHeight(X, Z, v.y[i] + 0.7); v.yaw[i] = yaw; v.anim[i] = stepping ? walk : brace; };
  for (const [k, i] of members.entries()) if (a.hp[i] > 0) { const w = wall[k % wall.length]; stand(i, x + w.x * gap, z + w.z * gap, w.yaw); }
  stand(drummer, x, z, far ? Math.atan2(-dx, -dz) : 0);
  const at: Vec3 = [x, v.y[drummer], z];
  c.act({ moveProp: 'square', at });
  if (c.tick % 10 === 0) c.act({ target: at });
  // The front of the wall is a wall of shields. Being in the way of a pace hurts.
  if (t < 1 / 30) for (const p of g.s.players) if (p.health > 0 && standing.some((i) => Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) < 1.35 && Math.abs(v.y[i] - p.position[1]) < 1.3)) hurt(g, p, 19, [x, at[1] + 1.2, z]);
}
