import type { Panel } from '../../../src/shared/city.ts';
import type { MissionContext } from '../../../src/sim/mission.ts';
import { hurt, wound } from '../../../src/sim/combat.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { building, levels } from './places.ts';
import { stages } from './stages.ts';

/** Drops one stage. Masonry lands on whoever is beneath it, unless a floor that is still standing is in between. */
function drop(c: MissionContext, n: number) {
  const g = host(c), w = g.world, a = g.s.army, v = a.view;
  const lands = (p: Panel, x: number, y: number, z: number) => {
    const [X, Y, Z] = p.center, dx = x - X, dz = z - Z, cos = Math.cos(p.yaw), sin = Math.sin(p.yaw);
    return y < Y && Y - y < 12 && Math.abs(dx * cos - dz * sin) < p.half[0] + 0.36 && Math.abs(dz * cos + dx * sin) < p.half[2] + 0.36 && !w.covered(x, y + 1.8, z, x, Y - 0.3, z);
  };
  w.collapse({
    events: g.events, random: () => g.random(),
    crush(p) {
      for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && lands(p, v.x[i], v.y[i], v.z[i])) wound(g, i, Math.max(115, p.mass), [0, -9, 0], 'crush');
      for (const q of g.s.players) if (q.health > 0 && lands(p, ...q.position)) hurt(g, q, Math.min(35, p.mass), p.center);
    },
  }, building, stages[n]);
}

/** Highest level somebody must have left before each stage may go. The first two and the last run on their own cues. */
const above: [stage: number, level: number][] = [[2, 11], [3, 9], [4, 7], [5, 6]];

/** Height is the timer. Once the whole party is below a stage it is hit, sheds dust, and falls close above their heads. */
export function follow(c: MissionContext) {
  const g = host(c);
  for (const e of [...g.events]) if (e.type === 'mission' && e.phase.startsWith('kellam/fall/')) drop(c, Number(e.phase.at(-1)));
  const live = c.players.filter((p) => p.health > 0);
  for (const [n, level] of above) {
    if (since(c, 'fell/' + n) >= 0) continue;
    if (!live.length || live.some((p) => p.position[1] > levels[level - 1] - 3)) return;
    if (mark(c, 'warn/' + n)) { c.act({ signal: 'stone/hit' }); c.act({ signal: 'kellam/warn/' + n }); }
    // A cut sling costs the engines the time of another stone.
    if (since(c, 'warn/' + n) > (c.used('sling') ? 16 : 7) && mark(c, 'fell/' + n)) c.act({ signal: 'kellam/fall/' + n });
    return;
  }
}
