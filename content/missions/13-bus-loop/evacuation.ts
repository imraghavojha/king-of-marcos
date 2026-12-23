import { Button } from '../../../src/shared/types.ts';
import type { MissionContext, Objective } from '../../../src/sim/mission.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { wound } from '../../../src/sim/combat.ts';
import { areas } from './places.ts';

type Place = keyof typeof areas;
export const routes: Partial<Record<Place, Place[]>> = {
  link: ['desk', 'vault', 'link'],
  ramp: ['ballroom', 'dock', 'awning', 'stop', 'box', 'curb'],
  winch: ['winch', 'counterweight', 'cable', 'switchback'],
  terrace: ['switchback', 'pit', 'ramp', 'north', 'terrace'],
};

// Each end of the line calls for an escort before turning a blind corner.
// Nobody has to stand in a circle while the others board.
export function shepherd(c: MissionContext, destination: Place, seconds: number, next: string) {
  const path = routes[destination]!;
  const g = host(c),
    key = 'queue/' + destination,
    state = g.s.counters;
  const n = state[key] ?? 0,
    place = path[n],
    status = g.s.objective!;
  status.target = g.point(place);
  status.progress = n / path.length;
  if (!c.inside(place) || c.elapsed < (n * seconds) / (path.length - 1)) return;
  const person = destination === 'link' ? 'first-row' : destination === 'ramp' ? 'ballroom-row' : 'garage-row';
  if (n + 1 === path.length) c.act({ person, mode: 'hide' });
  else c.act({ person, mode: 'follow', player: c.nearest(place)?.id });
  c.act({ signal: 'queue/past-' + place });
  if (n + 1 === path.length) {
    if (destination !== 'winch') c.act({ signal: 'queue/knock' });
    c.act({ goto: next });
  } else state[key] = n + 1;
}

// Unlike ordinary mobile siege AI this one has a destination, even if
// everyone is hiding. Its approach clock and bridge survive checkpoints.
export function approach(o: Objective): Objective {
  return {
    ...o,
    update(c) {
      const g = host(c),
        a = g.s.army,
        v = a.view;
      // Once aboard they occupy the coach, not the pavement where another
      // use input would keep picking up the same injured passenger.
      if (o.id === 'Drive out of the loop' && mark(c, 'boarded')) {
        for (const p of c.players) if (p.carrying) c.act({ person: p.carrying, mode: 'drop' });
        g.s.people.length = 0;
        c.act({ signal: 'queue/aboard' });
      }
      const i = v.engine.subarray(0, v.count).indexOf(4);
      if (i >= 0 && a.hp[i]) {
        mark(c, 'tower/moving');
        const t = Math.min(1, since(c, 'tower/moving') / 104);
        const route = ['wheels', 'bend', 'breach', 'towerStop'] as const;
        const turns = [0, 0.45, 0.77, 1];
        const segment = t < turns[1] ? 0 : t < turns[2] ? 1 : 2;
        const from = g.point(route[segment]),
          to = g.point(route[segment + 1]);
        const f = (t - turns[segment]) / (turns[segment + 1] - turns[segment]);
        const x = from[0] + (to[0] - from[0]) * f,
          z = from[2] + (to[2] - from[2]) * f;
        v.x[i] = x;
        v.z[i] = z;
        v.y[i] = g.world.groundHeight(x, z, to[1] + 1);
        v.yaw[i] = Math.atan2(from[0] - to[0], from[2] - to[2]);
        a.passive[i] = 1;
        a.wind[i] = 0;
        // The target was null on the roof. Follow the top of the advancing
        // frame until the axle comes within reach of the brake shot.
        if (c.id === 'Break the siege tower') c.act({ target: t < 1 ? [x, v.y[i] + 10.4, z] : g.point('brakePin') });
        if (
          c.id === 'Drop the fire shutter' &&
          c.inside('switchback') &&
          c.players.some((p) => p.health && (p.motion?.buttons ?? 0) & Button.use)
        ) {
          mark(c, 'garage/shut');
          c.act({ signal: 'garage/shut' });
        }
        if (t === 1 && since(c, 'garage/shut') < 0 && mark(c, 'tower/alongside')) {
          c.act({ signal: 'tower/alongside' });
          c.act({ setProp: 'wheel-stop', active: true });
          c.act({ spawn: { unit: 'climber', at: 'upperRamp', count: 2 } });
        }
        if (c.used('wheel-stop')) wound(g, i, a.hp[i], [0, -5, 0], 'crush');
      }
      o.update?.(c);
    },
  };
}
