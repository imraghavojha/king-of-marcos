import type { MissionContext } from '../../../src/sim/mission.ts';
import { WEAPON_STATS } from '../../../src/shared/weapons.ts';
import { wound } from '../../../src/sim/combat.ts';
import { UNITS } from '../../../src/shared/constants.ts';
import { guardOf } from '../../../src/sim/pressure.ts';
import { host, since } from '../06-home-court/host.ts';
import { bowl, local, south } from './places.ts';

// The Guild's tower as a thing one cannot walk through. The engine moves it and gives it health; it has no walls there.

const BOWS = new Set((['crossbowman', 'pavise', 'longbowman'] as const).map((u) => UNITS.indexOf(u)));
/** Half its width and length on its wheels. */
const HALF = { x: 2.1, z: 2.5 };
/** Where it lies afterwards, in its own metres: it has gone over to its right. src/client/core/camera.ts knows the same box. */
const LAIN = { from: 1.9, to: 11.6, z: 2.6 };
/** Seconds until it is down. vehicles/siege.ts draws the fall. */
const FALLS = 2.1;

function find(ctx: MissionContext) {
  const a = host(ctx).s.army,
    group = a.groups.indexOf('tower');
  if (group < 0) return -1;
  for (let i = 0; i < a.view.count; i++) if (a.group[i] === group && a.view.engine[i]) return i;
  return -1;
}
/** In its own metres, x to its right and z backwards. */
function own(ctx: MissionContext, i: number, x: number, z: number): [number, number] {
  const v = host(ctx).s.army.view,
    dx = x - v.x[i],
    dz = z - v.z[i],
    c = Math.cos(v.yaw[i]),
    s = Math.sin(v.yaw[i]);
  return [dx * c - dz * s, dx * s + dz * c];
}
/** The box it fills right now: x from, x to, half its length. Null while it is falling. */
function box(ctx: MissionContext, i: number): [number, number, number] | null {
  if (host(ctx).s.army.hp[i] > 0) return [-HALF.x, HALF.x, HALF.z];
  return since(ctx, 'tower/down') > FALLS ? [LAIN.from, LAIN.to, LAIN.z] : null;
}
/** Is this place in the tower, or within `more` metres of it? */
export function inTower(ctx: MissionContext, x: number, z: number, more = 0): boolean {
  const i = find(ctx),
    b = i < 0 ? null : box(ctx, i);
  if (!b) return false;
  const [X, Z] = own(ctx, i, x, z);
  return X > b[0] - more && X < b[1] + more && Math.abs(Z) < b[2] + more;
}

/** Its way: from where it has stood all evening through the north gate to its place in the ring. It follows nobody. */
export const PLACE: [number, number] = [13, 17.5];
const WAY: [number, number][] = [[14.5, -6], PLACE];
const PACE = 1.7;
export function rolls(ctx: MissionContext) {
  const c = ctx.counters,
    i = find(ctx);
  if (i < 0 || c['tower/rolls'] === undefined) return;
  const { army } = host(ctx).s,
    v = army.view;
  if (army.hp[i] <= 0) return;
  let [x, z] = c['tower/ax'] === undefined ? own2(v.x[i], v.z[i]) : [c['tower/ax'], c['tower/az']];
  const [tx, tz] = WAY[c['tower/leg'] ?? 0] ?? PLACE,
    d = Math.hypot(tx - x, tz - z),
    step = PACE / 30;
  if (d > step) {
    x += ((tx - x) / d) * step;
    z += ((tz - z) / d) * step;
  } else if ((c['tower/leg'] ?? 0) < WAY.length - 1) c['tower/leg'] = (c['tower/leg'] ?? 0) + 1;
  else if (c['tower/there'] === undefined) {
    c['tower/there'] = ctx.tick;
    ctx.act({ signal: 'tower/stands' });
    for (const id of ['lashing0', 'lashing1', 'knot0', 'knot1']) ctx.act({ setProp: id, active: true });
  }
  c['tower/ax'] = x;
  c['tower/az'] = z;
  const p = bowl(x, z, 0.17),
    q = bowl(tx, tz),
    want = d > step ? Math.atan2(p[0] - q[0], p[2] - q[2]) : south,
    // Its own, like its way: the engine would turn it towards whoever stands next to it, on the spot, with him against its wall.
    old = c['tower/yaw'] ?? v.yaw[i],
    turn = Math.atan2(Math.sin(want - old), Math.cos(want - old));
  v.x[i] = p[0];
  v.z[i] = p[2];
  v.y[i] = host(ctx).world.groundHeight(p[0], p[2], p[1] + 0.6);
  v.yaw[i] = c['tower/yaw'] = old + Math.max(-0.012, Math.min(0.012, turn));
  army.orders[i] = 0;
  // A deliberate blade strike can sever a knot too. Send the same event as use, before reading both cuts below.
  if (c['tower/there'] !== undefined && c['over/3'] === undefined) {
    const g = host(ctx);
    g.s.players.forEach((player, index) => {
      const kit = g.s.kit[index];
      if (player.health <= 0 || player.vehicle !== null || (kit.meleeTick !== ctx.tick &&
          (kit.fireTick !== ctx.tick || (player.weapon !== 'knife' && player.weapon !== 'poleaxe')))) return;
      for (const id of ['lashing0', 'lashing1']) {
        const rope = ctx.prop(id);
        if (!rope?.active) continue;
        const [x, y, z] = player.position, dx = rope.position[0] - x, dz = rope.position[2] - z;
        const d = Math.hypot(dx, dz);
        if (d > 2 || Math.abs(y - rope.position[1]) > 1.4 || -dx * Math.sin(player.yaw) - dz * Math.cos(player.yaw) < d * 0.5) continue;
        if (!g.world.covered(x, y + 1, z, ...rope.position)) g.runtime.activate(g.s.props.indexOf(rope));
      }
    });
  }
  // Green oak and a great deal of rope. With one of them cut it leans, with both it is a heap of oak.
  for (const k of [0, 1])
    if (c['tower/cut' + k] === undefined && host(ctx).events.some((e) => e.type === 'mission' && e.phase === 'tower/cut' + k)) {
      c['tower/cut' + k] = ctx.tick;
      for (const id of ['lashing' + k, 'knot' + k]) ctx.act({ setProp: id, active: false });
      const last = c['tower/cut' + (1 - k)] !== undefined;
      wound(host(ctx), i, last ? army.hp[i] : Math.min(army.hp[i] - 1, army.max[i] * 0.45), [0, 0, 0], 'melee');
    }
}
const own2 = (x: number, z: number): [number, number] => {
  const [X, , Z] = local([x, 0, z]);
  return [X, Z];
};

/** Each blow once, whichever half of the tick it was struck in. */
function seen(ctx: MissionContext, k: number, tick: number, now: (t: number) => boolean) {
  const c = ctx.counters;
  if (!now(tick) || c['chop/' + k] === tick) return false;
  c['chop/' + k] = tick;
  return true;
}
/** Puts everybody who has got into it back outside, by the shortest way, and lets a blow against its wall count. */
export function solid(ctx: MissionContext) {
  const i = find(ctx),
    b = i < 0 ? null : box(ctx, i);
  if (!b) return;
  const g = host(ctx),
    { army, players, kit } = g.s,
    v = army.view,
    c = Math.cos(v.yaw[i]),
    s = Math.sin(v.yaw[i]);
  /** How far to move, in the world, or null. */
  const out = (x: number, z: number, wide: number): [number, number] | null => {
    const [X, Z] = own(ctx, i, x, z),
      ways: [number, number, number][] = [
        [X - (b[0] - wide), -1, 0],
        [b[1] + wide - X, 1, 0],
        [Z + b[2] + wide, 0, -1],
        [b[2] + wide - Z, 0, 1],
      ];
    if (ways.some(([d]) => d <= 0)) return null;
    const [d, ux, uz] = ways.reduce((p, q) => (q[0] < p[0] ? q : p));
    return [(ux * c + uz * s) * d, (-ux * s + uz * c) * d];
  };
  players.forEach((p, k) => {
    if (p.vehicle !== null || p.position[1] > v.y[i] + 3.2) return;
    // Nobody shoots at his own tower, so its foot is the one place without bolts. Blades do come there.
    if (army.hp[i] > 0 && inTower(ctx, p.position[0], p.position[2], 2.4)) {
      const guard = guardOf(g, p);
      guard.shot = Math.max(guard.shot, ctx.tick + 25);
      for (let q = 0; q < v.count; q++) if (army.wind[q] && !v.engine[q] && BOWS.has(v.unit[q]) && army.target[q] === p.id) army.wind[q] = 0;
    }
    const move = out(p.position[0], p.position[2], 0.34);
    if (move) p.position = [p.position[0] + move[0], p.position[1], p.position[2] + move[1]];
    // melee() measures to the middle of a man. This one is four metres wide.
    const blade = p.weapon === 'knife' || p.weapon === 'poleaxe',
      now = (t: number) => t === ctx.tick || t === ctx.tick - 1,
      struck = seen(ctx, k, kit[k].meleeTick, now) ? 24 : blade && seen(ctx, k, kit[k].fireTick, now) ? WEAPON_STATS[p.weapon].damage : 0;
    if (!struck || army.hp[i] <= 0 || Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]) < WEAPON_STATS.knife.range) return;
    const reach = 1.5;
    if (inTower(ctx, p.position[0] - Math.sin(p.yaw) * reach, p.position[2] - Math.cos(p.yaw) * reach)) wound(g, i, struck, [0, 0, 0], 'melee');
  });
  for (let k = 0; k < v.count; k++) {
    if (k === i || army.hp[k] <= 0 || v.engine[k] || Math.abs(v.x[k] - v.x[i]) > 14 || Math.abs(v.z[k] - v.z[i]) > 14 || v.y[k] > v.y[i] + 1) continue;
    const move = out(v.x[k], v.z[k], 0.3);
    if (move) {
      v.x[k] += move[0];
      v.z[k] += move[1];
    }
  }
}
