import type { MissionContext, Objective } from '../../../src/sim/mission.ts';
import { launch } from '../../../src/sim/combat.ts';
import { host, mark } from '../06-home-court/host.ts';
import { areas } from './places.ts';
import { lines } from './lines.ts';

// Shield the team with a stolen tower. It rolls only with hands at its
// wheels. The enemy starts each volley by ranging where it expects you to be.
type Site = keyof typeof areas;
const road: Site[] = ['arch', 'trail', 'crossing', 'oaks'];
export function wheels(c: MissionContext) {
  const g = host(c),
    s = g.s,
    v = s.army.view;
  const i = v.engine.subarray(0, v.count).lastIndexOf(4);
  if (i < 0 || !s.army.hp[i]) {
    c.act({ goto: 'Cut across the arcade' });
    return;
  }
  const pos: [number, number, number] = [v.x[i], v.y[i], v.z[i]];
  const next = s.counters.wheelGoal ?? 1,
    [x, , z] = g.point(road[next]);
  const d = Math.hypot(x - pos[0], z - pos[2]);
  const hands = c.players.filter((p) => p.health && Math.hypot(p.position[0] - pos[0], p.position[2] - pos[2]) < 7);
  const speed = hands.length > 1 ? 1.14 : 0.8;
  if (hands.length && d > 1) {
    v.x[i] += ((x - pos[0]) * speed) / (30 * d);
    v.z[i] += ((z - pos[2]) * speed) / (30 * d);
    v.y[i] = g.world.groundHeight(v.x[i], v.z[i], pos[1] + 0.45);
    v.yaw[i] = Math.atan2(pos[0] - x, pos[2] - z);
  }
  s.objective!.target = pos;
  const tick = Math.round(c.elapsed * 30);
  if (tick % 570 === 360) c.act({ signal: 'quad/bows-up' });
  if (tick % 570 === 450) {
    c.act({ signal: 'quad/volley' });
    const [u, h, w] = g.point(next === 1 ? 'westWall' : 'eastWall');
    const t = 3.5;
    for (let j = -4; j <= 4; j++) {
      // The middle shafts stop in the timber. A player running ahead
      // through the two outer fans can still be hit.
      if (Math.abs(j) < 2) continue;
      launch(
        g,
        'arrow',
        [u, h + 5, w],
        [(pos[0] + j * 3 - u) / t, (pos[1] - h - 5) / t + 4.905 * t, (pos[2] + 3 - w) / t],
        true,
        22,
        9.81,
      );
    }
  }
  if (next === 1 && d < 34 && mark(c, 'intercept')) c.act({ spawn: { unit: 'hookman', at: 'kiosk', fixed: true } });
  if (next === 2 && d < 38 && mark(c, 'pitch')) {
    c.act({ spawn: { unit: 'engineer', at: 'letters', fixed: true } });
    c.act({ signal: 'quad/pitch' });
  }
  if (d > 1) return;
  if (next === 2 && c.id === 'Bring the tower around') {
    c.act({ goto: 'Cut the axle chain' });
    return;
  }
  if (next === 3) {
    c.act({ signal: 'quad/tower-bridge' });
    c.act({ goto: 'Take the low ground' });
    return;
  }
  s.counters.wheelGoal = next + 1;
}

// The ranks open a lane for a white sheet. Get the torn end through to
// the head of the column. Stop to fight and the procession closes up.
export function white(c: MissionContext) {
  const g = host(c),
    mem = g.s.counters;
  const start = g.point('westWall'),
    end = g.point('upper'),
    distance = Math.hypot(end[0] - start[0], end[2] - start[2]);
  const f = (mem.cloth ?? 0) / distance;
  const x = start[0] + (end[0] - start[0]) * f,
    z = start[2] + (end[2] - start[2]) * f;
  const point: [number, number, number] = [x, g.world.groundHeight(x, z, 0), z];
  const prop = g.s.props.find((p) => p.id === 'sheet')!;
  prop.position = point;
  g.s.objective!.target = point;
  if (!c.players.some((p) => p.health && Math.hypot(p.position[0] - x, p.position[2] - z) < 7)) return;
  if (c.noise > 30) {
    mem.stall = c.tick + 60;
    return;
  }
  if (c.tick < (mem.stall ?? 0)) return;
  mem.cloth = (mem.cloth ?? 0) + 1.36 / 30;
  if (f > 0.23 && mark(c, 'cloth/turn')) c.act({ signal: 'cloth/turn' });
  if (f > 0.51 && mark(c, 'cloth/torn')) c.act({ goto: 'Recover the fallen standard' });
  if (f > 0.8 && mark(c, 'cloth/opens')) c.act({ signal: 'cloth/opens' });
  if (f >= 1) {
    c.act({ setProp: 'sheet', active: false });
    c.act({ goto: 'Walk up the Quad' });
  }
}
export const tow: Objective[] = [
  {
    id: 'Bring the tower around',
    kind: 'script',
    area: 'arch',
    update: wheels,
    checkpoint: true,
    start: [{ spawn: { unit: 'siegeTower', at: 'arch', pose: 'work' } }, { signal: 'quad/wheels' }],
  },
  { id: 'Cut the axle chain', kind: 'interact', area: 'letters', finish: [{ signal: 'quad/chain' }] },
  { id: 'Push into the breach', kind: 'script', area: 'crossing', update: wheels },
  {
    id: 'Cut across the arcade',
    kind: 'reach',
    area: 'cat',
    start: [{ signal: 'quad/tower-lost' }, { reward: 'dynamite', at: 'crossing' }],
  },
];
export const flag: Objective[] = [
  {
    id: 'Collect the white sheet',
    kind: 'interact',
    area: 'westWall',
    checkpoint: true,
    start: [lines.sheet, { group: 'captains', pose: 'guard' }, { alert: false }, { signal: 'cloth/offer' }],
    finish: [{ setProp: 'sheet', active: true }],
  },
  { id: 'Walk between the armies', kind: 'script', area: 'westWall', update: white },
  {
    id: 'Recover the fallen standard',
    kind: 'interact',
    area: 'cat',
    start: [{ signal: 'cloth/torn' }],
    finish: [{ signal: 'cloth/raised' }],
  },
  { id: 'Lead the prisoners uphill', kind: 'script', area: 'eastCast', update: white },
];
