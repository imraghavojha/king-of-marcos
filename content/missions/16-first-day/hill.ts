import type { MissionContext } from '../../../src/sim/mission.ts';
import { pose } from '../../../src/sim/roles.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { hour, slots, still } from './night.ts';
import { lines } from './lines.ts';

type C = MissionContext;
/** How far a weapon that points at the ground makes them kneel. */
const REACH = 10;

// The street beside the stockade is a step below the kerb. Once he sits the
// army stops moving his feet, even if he was in the middle of that step.
function kneel(c: C, i: number) {
  const g = host(c), a = g.s.army, v = a.view;
  if (!a.thrown[i] && !a.deck[i]) {
    const floor = g.world.groundHeight(v.x[i], v.z[i], v.y[i] + 0.42);
    if (floor < v.y[i] && floor >= v.y[i] - 0.6) {
      v.y[i] = floor;
      a.vy[i] = 0;
    }
  }
  pose(g, i, 'sit');
}

/** Whoever got up, sits down again. */
function calm(c: C) {
  const g = host(c), a = g.s.army, v = a.view;
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && !v.engine[i] && !a.boss[i]) kneel(c, i);
  g.s.missiles = g.s.missiles.filter((m) => !m.enemy);
}
/** The host on the hill. It has stopped looking at the players, and what it does next is up to them. */
export function hill(c: C) {
  const g = host(c), { s } = g, a = s.army, v = a.view, { counters } = c;
  still(c);
  if (mark(c, 'sky')) {
    c.act({ signal: 'sky/opens' });
    // Whoever is still down there stops too. Nobody hunts anybody under that.
    for (let i = 0; i < v.count; i++) {
      if (!(a.hp[i] > 0) || v.engine[i]) continue;
      a.steady[i] = 4e9;
      a.calm[i] = 1;
      a.passive[i] = 1;
      if (a.groups[a.group[i]] !== 'hill') kneel(c, i);
    }
    calm(c);
  }
  // It gets light inside the dust. When that is gone, they stand there.
  hour(c, 7.6, 0.17);
  hour(c, 7.95, 0.008);
  if (since(c, 'sky') > 3 && mark(c, 'said/sky')) c.act(lines.sky);
  if (since(c, 'sky') > 9 && mark(c, 'said/quiet')) c.act(lines.quiet);
  const fired = c.projectiles.some((m) => !m.enemy && m.ticks > 200) || g.events.some((e) => e.type === 'shot' || e.type === 'explosion') || c.melee();
  if (fired) counters.fired = c.tick;
  const quietFor = since(c, 'fired'), peace = quietFor < 0 || quietFor > 7;
  // A shot wakes the nearest of those who still stand. It is a staircase, and there is no room on it.
  if (fired && c.tick - (counters.woke ?? -999) > 75 && (counters.angry ?? 0) < 36 + 12 * c.players.length && c.remaining() < 9 + 4 * (c.players.length - 1)) {
    counters.woke = c.tick;
    const p = c.players.find((q) => q.health > 0);
    if (p) {
      const near = slots(c, 'hill')
        .filter((i) => a.hp[i] > 0 && v.pose[i] && !counters['knelt/' + i])
        .map((i) => [i, Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) + 4 * Math.abs(v.y[i] - p.position[1])])
        .filter(([, d]) => d < 34)
        .sort((x, y) => x[1] - y[1])
        .slice(0, 7);
      for (const [i] of near) {
        a.steady[i] = a.calm[i] = 0;
        pose(g, i, 'join');
      }
      counters.angry = (counters.angry ?? 0) + near.length;
      if (near.length && mark(c, 'said/angry')) c.act(lines.angry);
    }
  }
  if (!peace) return;
  if (counters.fired !== undefined && c.remaining()) calm(c);
  if (c.tick % 4) return;
  for (const i of slots(c, 'hill')) {
    if (!(a.hp[i] > 0) || !v.pose[i]) continue;
    // Whatever they hear, they stay as they are.
    a.steady[i] = 4e9;
    a.startle[i] = 0;
    if (counters['knelt/' + i]) {
      if (v.pose[i] !== 1) kneel(c, i);
      continue;
    }
    const by = c.players.find((p) => p.health > 0 && !p.aiming && Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]) < REACH - (v.id[i] % 5) * 0.8 && Math.abs(p.position[1] - v.y[i]) < 5);
    if (!by) continue;
    counters['knelt/' + i] = 1;
    kneel(c, i);
    if (mark(c, 'kneel')) c.act({ signal: 'host/kneels' });
  }
}
