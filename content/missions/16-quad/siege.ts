import { launch } from '../../../src/sim/combat.ts';
import { pose } from '../../../src/sim/roles.ts';
import { unit, anim } from '../../../src/sim/state.ts';
import { Button } from '../../../src/shared/types.ts';
import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas, batteries } from './places.ts';
import { lines } from './lines.ts';

type Battery = (typeof batteries)[number];
// Each parapet has sight of its winch. When someone stays there, a
// real bowman ranges the spot and fires at the old position. A quick
// crew can step aside, shoot the archer, or bring the whole wall down.
function rangeWinch(c: MissionContext, b: Battery) {
  const g = host(c),
    a = g.s.army,
    v = a.view;
  const t = Math.round(c.elapsed * 30) % 135;
  if (t !== 39 && t !== 75) return;
  const k = 'watch/' + b.name;
  if (t === 39) {
    const [cx, , cz] = g.point(b.cast);
    const target = c.players.find((p) => p.health && Math.hypot(p.position[0] - cx, p.position[2] - cz) < 5);
    if (!target) return;
    const [x, , z] = g.point(b.wall);
    for (let j = 0; j < v.count; j++) {
      if (!a.hp[j] || v.unit[j] !== unit.longbowman || Math.hypot(v.x[j] - x, v.z[j] - z) > 5) continue;
      const [u, h, w] = target.position;
      c.counters[k] = j + 1;
      c.counters[k + 'x'] = u;
      c.counters[k + 'h'] = h;
      c.counters[k + 'z'] = w;
      v.yaw[j] = Math.atan2(v.x[j] - u, v.z[j] - w);
      v.anim[j] = anim.shoot;
      v.phase[j] = 0;
      g.events.push({
        type: 'rangedWarning',
        soldier: v.id[j],
        player: target.id,
        unit: 'longbowman',
        position: [v.x[j], v.y[j] + 1.5, v.z[j]],
        ticks: 36,
      });
      break;
    }
    return;
  }
  const j = (c.counters[k] ?? 0) - 1;
  delete c.counters[k];
  if (j < 0 || !a.hp[j]) return;
  v.anim[j] = anim.reload;
  const x = v.x[j],
    h = v.y[j] + 1.5,
    z = v.z[j],
    flight = 1.55;
  launch(
    g,
    'arrow',
    [x, h, z],
    [
      (c.counters[k + 'x'] - x) / flight,
      (c.counters[k + 'h'] + 0.85 - h) / flight + 4.905 * flight,
      (c.counters[k + 'z'] - z) / flight,
    ],
    true,
    31,
    9.81,
    undefined,
    0,
    115,
    v.id[j],
  );
}
export function breach(c: MissionContext, b: Battery, events: Action[]) {
  if (!mark(c, 'open/' + b.name)) return;
  c.act({ collapse: b.id });
  const g = host(c),
    a = g.s.army,
    v = a.view,
    [x, y, z] = g.point(b.wall);
  for (let j = 0; j < v.count; j++) {
    if (
      a.hp[j] &&
      v.unit[j] === unit.longbowman &&
      Math.abs(v.y[j] - y - 3.8) < 0.55 &&
      Math.hypot(v.x[j] - x, v.z[j] - z) < 8
    ) {
      pose(g, j, 'flee');
    }
  }
  c.act({ signal: 'wall/' + b.name });
  for (const a of events) c.act(a);
}

// The survey ropes give elevation. The player still has to swing the arm
// onto the bearing. Preserve misses and resolve hits on actual impacts.
export function shoot(c: MissionContext, b: Battery, events: Action[]) {
  if (since(c, 'open/' + b.name) >= 0) return;
  rangeWinch(c, b);
  const g = host(c),
    army = g.s.army,
    v = army.view;
  const [x, y, z] = areas[b.wall].center;
  const i = army.group.subarray(0, v.count).indexOf(army.groups.indexOf(b.name));
  if (i < 0) return;
  if (!army.hp[i]) {
    if (mark(c, 'powder/' + b.name)) {
      c.act(lines.charge);
      c.act({ signal: 'powder/' + b.name });
    }
    const key = 'fuse/' + b.name;
    if (
      c.players.some(
        (p) =>
          p.health && Math.hypot(p.position[0] - x, p.position[2] - z) < 6 && (p.motion?.buttons ?? 0) & Button.use,
      ) &&
      mark(c, key)
    )
      c.act({ signal: 'powder/hiss' });
    if (since(c, key) >= 6) {
      c.act({ blast: b.wall, radius: 6 });
      breach(c, b, events);
    }
    return;
  }
  if (!(v.flags[i] & 16)) {
    // Unmanned winches are pinned to the ground. Keep the generic engine
    // AI from driving the trebuchet after a player or firing it point blank.
    const pad = areas[b.cast].center;
    v.x[i] = pad[0];
    v.z[i] = pad[2];
    army.wind[i] = 0;
    army.delay[i] = 2;
    army.passive[i] = 1;
    return;
  }
  for (const stone of g.s.missiles) {
    if (
      stone.kind !== 'boulder' ||
      stone.enemy ||
      stone.ticks !== 209 ||
      Math.hypot(stone.from[0] - v.x[i], stone.from[2] - v.z[i]) > 1
    )
      continue;
    const dx = x - stone.position[0],
      dz = z - stone.position[2];
    const speed = Math.hypot(stone.velocity[0], stone.velocity[2]);
    const dot = (stone.velocity[0] * dx + stone.velocity[2] * dz) / (Math.hypot(dx, dz) * speed);
    if (dot < 0.978) {
      if (mark(c, 'miss')) c.act(lines.miss);
      continue;
    }
    const t = 3;
    const floor = g.world.groundHeight(x, z, y + 0.4);
    const vy = (floor - stone.position[1]) / t + 4.905 * (t + 1 / 30);
    stone.velocity = [dx / t, vy, dz / t];
    c.act({ signal: 'rope/' + b.name });
  }
  for (const e of g.events) {
    if (e.type !== 'explosion' || e.kind !== 'boulder' || e.radius !== 7.5) continue;
    if (Math.hypot(e.position[0] - x, e.position[2] - z) < 8) breach(c, b, events);
  }
}
