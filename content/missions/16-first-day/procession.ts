import type { MissionContext, Objective } from '../../../src/sim/mission.ts';
import { anim } from '../../../src/sim/state.ts';
import { pose } from '../../../src/sim/roles.ts';
import { host, mark } from '../06-home-court/host.ts';
import { lines } from './lines.ts';

const trail = ['booth', 'shelter', 'drink', 'south', 'ledge', 'cheek', 'wall'];
// A bearer steps forward between the ranks. Moving with him instead of
// aiming across the aisle keeps the household screening the wounded.
export function walk(c: MissionContext) {
  const g = host(c),
    s = g.s,
    v = s.army.view,
    mem = s.counters;
  const i = s.army.group.indexOf(s.army.groups.indexOf('guide'));
  if (c.inside('east') || c.inside('bend')) {
    c.act({ goto: 'Take the east stair' });
    return;
  }
  if (i < 0 || !s.army.hp[i] || c.noise > 30 || c.melee()) {
    c.act({ signal: 'host/charge' });
    c.act({ goto: 'Break the stair guard' });
    return;
  }
  const n = mem.leg ?? 1,
    [x, , z] = g.point(trail[n]);
  const dx = x - v.x[i],
    dz = z - v.z[i],
    d = Math.hypot(dx, dz);
  // A player can set a brisker pace by walking a few strides ahead.
  // A straggler or someone taking the flank cannot pull him up the hill.
  let near = false;
  let lead = 0;
  for (const p of c.players) {
    const x = p.position[0] - v.x[i],
      z = p.position[2] - v.z[i];
    if (!p.health || Math.hypot(x, z) >= 11) continue;
    near = true;
    lead = Math.max(lead, (x * dx + z * dz) / Math.max(d, 0.65));
  }
  s.objective!.target = [v.x[i], v.y[i], v.z[i]];
  if (!near) {
    v.anim[i] = anim.idle;
    return;
  }
  if (d > 0.65) {
    const speed = 0.96 + Math.min(0.69, Math.max(0, lead - 1) * 0.17);
    const step = speed / 30 / d;
    v.x[i] += dx * step;
    v.z[i] += dz * step;
    v.y[i] = g.world.groundHeight(v.x[i], v.z[i], v.y[i] + 0.45);
    v.yaw[i] = Math.atan2(-dx, -dz);
    v.anim[i] = anim.walk;
    mem.stride = ((mem.stride ?? 0) + speed / (0.96 * 38)) % 1;
    v.phase[i] = mem.stride;
    // The file nearest the flag watches it pass. After the drink the
    // men in the second file turn their backs and face the other army.
    if (c.tick % 6 === 0) {
      const group = s.army.groups.indexOf('hill');
      for (let j = 0; j < v.count; j++) {
        if (s.army.group[j] !== group || Math.abs(v.x[j] - v.x[i]) > 13 || Math.abs(v.z[j] - v.z[i]) > 12) continue;
        const side = v.x[j] - v.x[i],
          along = v.z[j] - v.z[i];
        const facing = Math.atan2(side, along) + (n > 2 && along > 1 ? Math.PI : 0);
        const turn = facing - v.yaw[j];
        v.yaw[j] += Math.max(-0.31, Math.min(0.31, Math.atan2(Math.sin(turn), Math.cos(turn))));
      }
    }
    return;
  }
  v.anim[i] = anim.idle;
  mem.leg = n + 1;
  if (n === 1) c.act({ signal: 'host/helmets' });
  if (n === 2) c.act({ goto: 'Give him water' });
  if (n === 3) c.act({ signal: 'host/part' });
  if (n === 4) c.act({ signal: 'host/one-bow' });
  if (n === 5) c.act({ goto: 'Stand between them' });
  if (n === 6) {
    pose(g, i, 'sit');
    c.act({ signal: 'host/arrow' });
    c.act({ goto: 'Break the stair guard' });
  }
}

export const hill: Objective[] = [
  {
    id: 'Walk with the standard',
    kind: 'script',
    area: 'booth',
    update: walk,
    start: [
      { weaponsLowered: true },
      lines.bus,
      { spawn: { unit: 'bearer', at: 'booth', pose: 'talk', group: 'guide', fixed: true } },
      { signal: 'host/silence' },
    ],
  },
  {
    id: 'Give him water',
    kind: 'interact',
    area: 'drink',
    finish: [{ signal: 'host/cup' }, { reward: 'heal', at: 'drink' }],
  },
  { id: 'Pass the drawn bows', kind: 'script', area: 'south', update: walk },
  {
    id: 'Stand between them',
    kind: 'script',
    area: 'cheek',
    start: [{ spawn: { unit: 'longbowman', at: 'oak', group: 'archer', pose: 'guard', fixed: true } }],
    update(c) {
      if (c.noise > 20 || c.melee()) {
        c.act({ group: 'archer', pose: 'join' });
        c.act({ goto: 'Break the stair guard' });
        return;
      }
      if (c.inside('cheek') && c.players.some((p) => p.health && c.posture(p.id) === 'lowered')) {
        c.act({ group: 'archer', pose: 'sit' });
        c.act({ signal: 'host/string' });
        c.act({ goto: 'Finish the climb' });
      }
    },
  },
  { id: 'Finish the climb', kind: 'script', area: 'wall', update: walk },
];

// The same physical men the player passed on the climb kneel in order.
// There are no more spawns after the king takes the ridge.
export function fold(c: MissionContext) {
  const g = host(c),
    a = g.s.army,
    mem = g.s.counters;
  if (!mark(c, 'fold/begun') && mem.folded >= a.view.count - 1) return;
  const end = Math.min(a.view.count - 1, (mem.folded ?? 0) + 4);
  for (let j = mem.folded ?? 0; j < end; j++) {
    if (a.hp[j] && a.groups[a.group[j]] === 'hill') pose(g, j, 'sit');
  }
  mem.folded = end;
}
