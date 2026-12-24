import type { MissionContext } from '../../../src/sim/mission.ts';
import { WEAPON_STATS } from '../../../src/shared/weapons.ts';
import { wound } from '../../../src/sim/combat.ts';
import { host, since } from '../06-home-court/host.ts';

// The Guild's tower as a thing one cannot walk through. The engine moves it and gives it health; it has no walls there.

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
    const move = out(p.position[0], p.position[2], 0.34);
    if (move) p.position = [p.position[0] + move[0], p.position[1], p.position[2] + move[1]];
    // melee() measures to the middle of a man. This one is four metres wide.
    const blade = p.weapon === 'knife' || p.weapon === 'poleaxe',
      struck = kit[k].meleeTick === ctx.tick ? 24 : blade && kit[k].fireTick === ctx.tick ? WEAPON_STATS[p.weapon].damage : 0;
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
