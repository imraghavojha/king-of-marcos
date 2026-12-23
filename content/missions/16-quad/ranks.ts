import { host } from '../06-home-court/host.ts';
import { pose } from '../../../src/sim/roles.ts';
import type { Action, Contingent, Spawn, Objective } from '../../../src/sim/mission.ts';

// Line end points are surveyed ground coordinates. Rows file away from the
// walk. The ground sampler seats each foot individually on the slope.
export type File = [number, number, number, number, number, Contingent, number?];
export function ranks(
  files: File[],
  group: string,
  limit: number,
  clear?: (x: number, z: number) => boolean,
): Action[] {
  const out: Action[] = [];
  for (const [x, z, X, Z, rows, house, wall] of files) {
    const length = Math.hypot(X - x, Z - z),
      nx = (z - Z) / length,
      nz = (X - x) / length;
    const units: Spawn['unit'][] =
      house === 'guild'
        ? ['engineer', 'sapper', 'climber']
        : house === 'redBoar'
          ? ['pavise', 'crossbowman', 'hookman']
          : house === 'household'
            ? ['knight', 'spearman', 'manAtArms']
            : ['levy', 'spearman', 'manAtArms'];
    for (let r = 0; r < Math.abs(rows); r++) {
      const d = Math.sign(rows) * r * 1.22;
      for (let i = 0; i < Math.floor(length / 1.13) && out.length < limit; i++) {
        const t = (i + 0.5 * (r % 2)) / Math.floor(length / 1.13);
        if (clear?.(x + t * (X - x) + nx * d, z + t * (Z - z) + nz * d)) continue;
        const unit = wall ? 'longbowman' : i === 7 && r === 0 ? 'bearer' : units[(r + i) % 3];
        out.push({
          spawn: {
            unit,
            group,
            contingent: house,
            fixed: true,
            pose: wall ? 'guard' : r % 3 === 1 ? 'sit' : 'guard',
            at: [x + t * (X - x) + nx * d, wall ?? -55, z + t * (Z - z) + nz * d],
            yaw: Math.atan2(nx * Math.sign(rows), nz * Math.sign(rows)),
          },
        });
      }
    }
  }
  return out;
}

// A detachment cut off on a different floor or behind a second wall stops
// chasing through masonry and holds the exit. It can rejoin as soon as
// a player appears there. Never retire a boss or a mission-critical crew.
export function watchExits(o: Objective): Objective {
  return {
    ...o,
    update(c) {
      if (c.tick % 15 === 0) {
        const g = host(c),
          a = g.s.army,
          v = a.view,
          flags = g.s.counters;
        for (let i = 0; i < v.count; i++) {
          if (!a.hp[i] || a.boss[i] || v.engine[i] || a.jam[i] < 60) continue;
          // The two library groups are named for the alarm. They still
          // have to wait for intruders to reach their floor.
          const group = a.groups[a.group[i]];
          if (group && group !== 'copyists' && group !== 'shelver') continue;
          const k = 'watch' + i;
          if (v.pose[i] && !flags[k]) continue;
          const visible = c.players.some(
            (p) =>
              p.health &&
              Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]) < 24 &&
              Math.abs(p.position[1] - v.y[i]) < 3 &&
              !g.world.covered(v.x[i], v.y[i] + 1, v.z[i], p.position[0], p.position[1] + 1, p.position[2]),
          );
          if (!visible && !flags[k]) {
            flags[k] = 1;
            pose(g, i, 'guard');
          } else if (visible && flags[k]) {
            delete flags[k];
            pose(g, i, 'join');
          }
        }
      }
      o.update?.(c);
    },
  };
}
