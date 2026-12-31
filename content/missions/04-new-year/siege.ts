import type { MissionContext } from '../../../src/sim/mission.ts';
import { WEAPON_STATS } from '../../../src/shared/weapons.ts';
import { wound } from '../../../src/sim/combat.ts';
import { UNITS } from '../../../src/shared/constants.ts';
import { guardOf } from '../../../src/sim/pressure.ts';
import { host, since } from '../06-home-court/host.ts';
import { LEAD } from '../../../src/sim/heave.ts';
import type { Key, Piece } from '../../../src/shared/course.ts';
import { bowl, south } from './places.ts';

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
const origin = bowl(14, -24), end = bowl(...PLACE);
const RUN = 24.5;
// Follow the visible tower around its right wheel (vehicles/siege.ts).
// The course starts LEAD ticks after the release, when the hull disappears.
const hinge = 2, height = LAIN.to - hinge;
const lean = Array.from({ length: 19 }, (_, k): Key => {
  const t = (k + 1) / 10;
  return { t, turn: [0, 0, -Math.min(1.44, 0.03 * Math.expm1((t + LEAD / 30) * 1.75))], ease: 'linear' };
});
/** A moving course body, shared by the camera, feet and the army. The engine draws it. */
export const guild: Piece[] = [
  { id: 'guild', at: origin, yaw: south, gentle: true, whole: true,
    blocks: [{ at: [0, 4, 0], half: [HALF.x, 4, HALF.z], look: 'none', surface: 'wood' }],
    keys: [{ t: RUN, move: [end[0] - origin[0], 0, end[2] - origin[2]], ease: 'linear' }] },
  { id: 'guildWreck', at: [end[0] + hinge * Math.cos(south), end[1], end[2] - hinge * Math.sin(south)],
    yaw: south, late: true, whole: true, gentle: true, keys: lean,
    blocks: [{ at: [-1.6, height / 2, 0], half: [1.6, height / 2, LAIN.z], look: 'none', surface: 'wood' }] },
];
export function rolls(ctx: MissionContext) {
  const c = ctx.counters,
    i = find(ctx);
  if (i < 0 || c['tower/rolls'] === undefined) return;
  const { army } = host(ctx).s,
    v = army.view;
  if (army.hp[i] <= 0) return;
  const course = host(ctx).world.course!, piece = course.piece('guild');
  if (!course.state.starts[piece]) ctx.act({ piece: 'guild', do: 'start' });
  const { p } = course.poseAt(piece, ctx.tick);
  if (course.age(piece, ctx.tick) >= RUN && c['tower/there'] === undefined) {
    c['tower/there'] = ctx.tick;
    ctx.act({ signal: 'tower/stands' });
    for (const id of ['lashing0', 'lashing1', 'knot0', 'knot1']) ctx.act({ setProp: id, active: true });
  }
  [v.x[i], v.y[i], v.z[i]] = p;
  v.yaw[i] = south;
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
/** Each blow once, whichever half of the tick it was struck in. */
function seen(ctx: MissionContext, k: number, tick: number, now: (t: number) => boolean) {
  const c = ctx.counters;
  if (!now(tick) || c['chop/' + k] === tick) return false;
  c['chop/' + k] = tick;
  return true;
}
// Combat reach only. The course owns contact with the rolling tower and wreck.
export function solid(ctx: MissionContext) {
  const i = find(ctx);
  if (i < 0) return;
  const g = host(ctx), { army, players, kit } = g.s, v = army.view;
  players.forEach((p, k) => {
    if (p.vehicle !== null || p.position[1] > v.y[i] + 3.2) return;
    // Nobody shoots at his own tower, so its foot is the one place without bolts. Blades do come there.
    if (army.hp[i] > 0 && inTower(ctx, p.position[0], p.position[2], 2.4)) {
      const guard = guardOf(g, p);
      guard.shot = Math.max(guard.shot, ctx.tick + 25);
      for (let q = 0; q < v.count; q++) if (army.wind[q] && !v.engine[q] && BOWS.has(v.unit[q]) && army.target[q] === p.id) army.wind[q] = 0;
    }
    // melee() measures to the middle of a man. This one is four metres wide.
    const blade = p.weapon === 'knife' || p.weapon === 'poleaxe',
      now = (t: number) => t === ctx.tick || t === ctx.tick - 1,
      struck = seen(ctx, k, kit[k].meleeTick, now) ? 24 : blade && seen(ctx, k, kit[k].fireTick, now) ? WEAPON_STATS[p.weapon].damage : 0;
    if (!struck || army.hp[i] <= 0 || Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]) < WEAPON_STATS.knife.range) return;
    const reach = 1.5;
    if (inTower(ctx, p.position[0] - Math.sin(p.yaw) * reach, p.position[2] - Math.cos(p.yaw) * reach)) wound(g, i, struck, [0, 0, 0], 'melee');
  });
}
