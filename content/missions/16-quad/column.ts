import { Button } from '../../../src/shared/types.ts';
import type { MissionContext, Objective } from '../../../src/sim/mission.ts';
import { pose } from '../../../src/sim/roles.ts';
import { launch } from '../../../src/sim/combat.ts';
import { host, mark } from '../06-home-court/host.ts';
import { areas, clothAt } from './places.ts';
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
  // Push hard between volleys, then slip back behind the rear wheel.
  const speed =
    (hands.length > 1 ? 1.28 : 1.04) + (hands.some((p) => (p.motion?.buttons ?? 0) & Button.sprint) ? 0.62 : 0);
  const yaw = Math.atan2(pos[0] - x, pos[2] - z);
  v.yaw[i] = yaw;
  if (hands.length && d > 1) {
    v.x[i] += ((x - pos[0]) * speed) / (30 * d);
    v.z[i] += ((z - pos[2]) * speed) / (30 * d);
    v.y[i] = g.world.groundHeight(v.x[i], v.z[i], pos[1] + 0.45);
  }
  // Put the handle beside the back wheel. The shoulder camera used
  // to follow the target inside a solid axle box for most of the push.
  const u = v.x[i] + 3.65 * Math.cos(yaw) + 2.4 * Math.sin(yaw);
  const w = v.z[i] - 3.65 * Math.sin(yaw) + 2.4 * Math.cos(yaw);
  s.objective!.target = [u, g.world.groundHeight(u, w, pos[1] + 1), w];
  const tick = Math.round(c.elapsed * 30);
  if (tick % 570 === 360) c.act({ signal: 'quad/bows-up' });
  if (tick % 570 === 450) {
    c.act({ signal: 'quad/volley' });
    const [u, h, w] = g.point(next === 1 ? 'westWall' : 'eastWall');
    const t = 3.5;
    // Rake the direction of travel. The near pair range the exposed
    // wheels, leaving a sheltered strip behind the timber. Change pace,
    // drop inside the wheel or let the tower roll on past the fan.
    const stride = hands.length ? speed * t : 0;
    const along = stride - 3.12;
    const cos = Math.cos(yaw),
      sin = Math.sin(yaw);

    for (let j = -4; j <= 4; j++) {
      // The middle shafts stop in the timber. A player running ahead
      // through the two outer fans can still be hit.
      if (Math.abs(j) < 2) continue;
      const side = j * 1.84;
      const targetX = pos[0] + side * cos - along * sin;
      const targetZ = pos[2] - side * sin - along * cos;
      launch(
        g,
        'arrow',
        [u, h + 5, w],
        [(targetX - u) / t, (pos[1] + 0.92 - h - 5) / t + 4.905 * t, (targetZ - w) / t],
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
    c.act({ goto: c.used('wheel/chain') ? 'Push into the breach' : 'Cut the axle chain' });
    return;
  }
  if (next === 3) {
    c.act({ signal: 'quad/tower-bridge' });
    c.act({ goto: 'Turn the trebuchets' });
    return;
  }
  s.counters.wheelGoal = next + 1;
  // Reaching the bend puts the tower between the company and the
  // first wall. Save the turn so a late volley cannot undo both roads.
  if (next === 1) c.act({ checkpoint: true });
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
  const [x, , z] = clothAt(f);
  const point: [number, number, number] = [x, g.world.groundHeight(x, z, 0), z];
  const prop = g.s.props.find((p) => p.id === 'sheet')!;
  prop.position = point;
  // Follow behind the right bearer so the cloth and the escort do not
  // occupy the same space. The line of prisoners goes down the centre.
  const nextPoint = clothAt(f + 0.002);
  const len = Math.hypot(nextPoint[0] - x, nextPoint[2] - z);
  const dx = (nextPoint[0] - x) / len,
    dz = (nextPoint[2] - z) / len;
  const u = x - 2.4 * dx - 1.9 * dz,
    w = z - 2.4 * dz + 1.9 * dx;
  g.s.objective!.target = [u, g.world.groundHeight(u, w, point[1] + 1), w];
  if (!c.players.some((p) => p.health && Math.hypot(p.position[0] - x, p.position[2] - z) < 7)) return;
  if (c.noise > 30) {
    mem.stall = c.tick + 60;
    return;
  }
  if (c.tick < (mem.stall ?? 0)) return;
  // Walk close to the right bearer, gun down, to get the column moving
  // at a brisk walk. The ranks ahead lower their shields in sequence.
  const together =
    g.s.weaponsLowered && c.players.some((p) => p.health && Math.hypot(p.position[0] - u, p.position[2] - w) < 2.8);
  mem.cloth = (mem.cloth ?? 0) + (together ? 1.8 : 1.36) / 30;
  if (c.tick % 6 === 0) {
    const a = g.s.army,
      v = a.view,
      reserve = a.groups.indexOf('reserve');
    for (let i = 0; i < v.count; i++) {
      if (
        !a.hp[i] ||
        a.group[i] !== reserve ||
        v.pose[i] === 1 ||
        Math.abs(v.x[i] - x) > 9 ||
        Math.abs(v.z[i] - z) > 16
      )
        continue;
      v.yaw[i] = Math.atan2(v.x[i] - x, v.z[i] - z);
      pose(g, i, 'sit');
    }
  }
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
  { id: 'Cut the axle chain', kind: 'interact', area: 'letters', finish: [{ setProp: 'wheel/chain', active: false }] },
  {
    id: 'Push into the breach',
    kind: 'script',
    area: 'crossing',
    checkpoint: true,
    start: [{ signal: 'quad/chain' }],
    update: wheels,
  },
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
    start: [
      lines.sheet,
      { weaponsLowered: true },
      { director: false },
      { group: 'captains', pose: 'guard' },
      { alert: false },
      { signal: 'cloth/offer' },
    ],
    update(c) {
      // The captains have surrendered. Their escorts must honour the
      // offer as well, including men waiting on a side street.
      if (!mark(c, 'parole')) return;
      // An absent commander may already have been released in town.
      // Record only officers who actually took the field here.
      for (const [house, id] of [
        ['orsola', 'orsolaCaptain'],
        ['pilgrims', 'pilgrimCaptain'],
        ['guild', 'guildCaptain'],
        ['redBoar', 'boarCaptain'],
      ] as const) {
        const officer = c.boss(id);
        if (officer) c.act({ signal: house + (officer.health > 0 ? '/paroled' : '/dead') });
      }
      const g = host(c),
        a = g.s.army,
        v = a.view;
      g.s.pickups.length = 0;
      for (let i = 0; i < v.count; i++) {
        if (!a.hp[i] || v.engine[i] || a.groups[a.group[i]] === 'reserve') continue;
        delete c.counters['watch' + i];
        pose(g, i, 'guard');
      }
    },
    finish: [{ weaponsLowered: true }, { setProp: 'sheet', active: true }],
  },
  { id: 'Walk between the armies', kind: 'script', area: 'westWall', update: white },
  {
    id: 'Recover the fallen standard',
    kind: 'interact',
    area: 'cat',
    start: [{ signal: 'cloth/torn' }],
    finish: [{ weaponsLowered: true }, { signal: 'cloth/raised' }],
  },
  { id: 'Lead the prisoners uphill', kind: 'script', area: 'eastCast', update: white },
];
