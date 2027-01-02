import type { MissionContext } from '../../../src/sim/mission.ts';
import type { UnitId } from '../../../src/shared/types.ts';
import { ANIMS } from '../../../src/shared/constants.ts';
import { contact } from '../../../src/sim/body.ts';
import { drop } from '../../../src/sim/kick.ts';
import { pose, poses } from '../../../src/sim/roles.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { crew, DECK, holding, HOLDS, TREES } from './lakeside.ts';
import { keep } from './lake.ts';

/**
 * Those who were quicker than the river: up the two elms at the lower footbridge, on the bridge itself and on the ridge of the shed. They
 * are what one sees over the water when one looks back. They are up there before the dam breaks, a hundred metres from anybody who could
 * see them climb. Those on the bridge hold it later, and the others come down when the lake has gone.
 */
type C = MissionContext;
type G = ReturnType<typeof host>;
interface Up { roof?: boolean; unit: UnitId; at: readonly [x: number, y: number, z: number]; yaw: number; anim: (typeof ANIMS)[number]; /** What he does now and then instead. */ also?: (typeof ANIMS)[number] }
/** Yaw 0 looks up the river, half a turn down to where whoever looks back at them stands. */
const SOUTH = Math.PI;
export const PLACES: Up[] = [
  ...TREES.map(({ at, yaw }, k): Up => ({ unit: k === 1 ? 'spearman' : 'levy', at, yaw, anim: 'climb' })),
  { unit: 'levy', roof: true, at: [476.2, -35.4, 154], yaw: SOUTH - 0.6, anim: 'kneel', also: 'shout' },
];
/** Those on the timber bridge, from west to east. They are the same men who hold it afterwards, lake.ts: nobody comes and nobody goes in between. */
const BRIDGE: [yaw: number, anim: Up['anim'], also?: Up['anim']][] = [[SOUTH - 0.4, 'cower'], [SOUTH, 'spot', 'shout'], [SOUTH + 0.3, 'kneel'], [0.4, 'point', 'idle'], [SOUTH + 0.5, 'cower', 'shout'], [SOUTH - 0.2, 'kneel'], [0.2, 'idle', 'point']];
export const berthOf = (k: number, n: number): [number, number, number] => [DECK.from[0] + ((DECK.to[0] - DECK.from[0]) * (k + 0.5)) / n, DECK.y, DECK.from[1]];
// Only the party that first reaches the bridge determines how many men stand there.
export const bridgeSize = (c: C) => c.counters['lake/guards'] ??= holding(c.players.length);
const inGroup = (g: G, i: number, name: string) => g.s.army.groups[g.s.army.group[i]] === name;
export const strands = (g: G, i: number) => inGroup(g, i, 'marooned') || inGroup(g, i, 'holdouts') || inGroup(g, i, 'lake');
export function marooned(c: C) {
  const g = host(c), m = c.counters, a = g.s.army, v = a.view;
  if (m['marooned/up'] === undefined) {
    // Nobody appears in front of anybody.
    if (c.id !== 'water' || c.tick % 10 !== 5 || !g.s.players.every((p) => p.health <= 0 || PLACES.every((o) => Math.hypot(o.at[0] - p.position[0], o.at[2] - p.position[2]) > 60))) return;
    mark(c, 'marooned/up');
    for (const o of PLACES) {
      const [x, y, z] = o.at;
      // At admission a panel may already be gone. Ask at the same precision as the army's feet.
      const floor = o.roof ? g.world.groundHeight(Math.fround(x), Math.fround(z), y + 0.4) : y;
      c.act({ spawn: { unit: o.unit, at: [x, floor, z], yaw: o.yaw, pose: 'guard', wakes: 'hurt', fixed: true, group: 'marooned', contingent: 'pilgrims' } });
    }
    const n = bridgeSize(c);
    for (let k = 0; k < n; k++) c.act({ spawn: { unit: HOLDS[k], at: berthOf(k, n), yaw: BRIDGE[k % BRIDGE.length][0], pose: 'guard', wakes: 'hurt', fixed: true, group: 'holdouts', contingent: 'redBoar' } });
    // The men of the lake as well. The four of the bus and those whose place is too near to the dam stand up on the terrace until nobody can see them go.
    crew.forEach((man, k) => { const near = man.spot === 'bus' || tooNear(g, man.at); if (!near) m['lawn/' + k] = 1; c.act({ spawn: { unit: man.unit, at: near ? terrace(k) : man.at, yaw: UP, pose: 'guard', wakes: 'hurt', fixed: true, group: 'lake', contingent: 'pilgrims' } }); });
  }
  if (m['lake/at'] === undefined) { waits(c); lawns(c); }
  if (m['marooned/down'] !== undefined) return;
  const gone = since(c, 'lake/over') >= 0;
  let down = gone;
  for (let i = 0; i < v.count; i++) {
    if (!inGroup(g, i, 'marooned') || a.hp[i] <= 0) continue;
    // By where he is and not by his number: the one before him may be gone. Whoever a blast has torn off his trunk has lost it, nobody is put back up there.
    const k = a.thrown[i] ? -1 : PLACES.findIndex((p) => Math.hypot(p.at[0] - v.x[i], p.at[2] - v.z[i]) < 0.32), o = PLACES[k];
    if (!o) { if (!a.thrown[i] && a.passive[i]) { a.passive[i] = 0; pose(g, i, 'flee'); } continue; }
    if (o.roof) {
      // bereftTick may already have taken him. Never pull him back or walk him through an intact roof.
      if (a.thrown[i] || v.pose[i] !== poses.indexOf('guard')) continue;
      const floor = g.world.groundHeight(v.x[i], v.z[i], v.y[i] + 0.4);
      if (floor < v.y[i] - 0.42) {
        if (drop(g, i)) contact(g, i, { what: 'fall', cause: 'floor', push: [0, 0, 0] });
        continue;
      }
      if (gone) { pose(g, i, 'flee'); continue; }
      v.y[i] = floor;
    } else if (gone) {
      // Down the trunk as one climbs down, on what he has under his feet, and then away.
      if (mark(c, 'marooned/hold' + k)) c.act({ piece: 'hold' + k, do: 'start' });
      const floor = g.world.groundHeight(v.x[i], v.z[i], v.y[i] + 0.4);
      if (floor > TREES[k].ground + 0.08) { v.y[i] = floor; down = false; v.anim[i] = ANIMS.indexOf('climb'); v.phase[i] = (v.phase[i] + 0.98) % 1; }
      else if (a.passive[i]) { v.y[i] = floor; a.passive[i] = 0; pose(g, i, 'flee'); }
      continue;
    }
    a.passive[i] = a.calm[i] = 1;
    a.steady[i] = 4e9;
    // placed: only the men who hold on to a trunk, their grip sets their height. Whoever is on the roof stands on what is left of it.
    if (!o.roof) { v.x[i] = o.at[0]; v.y[i] = o.at[1]; v.z[i] = o.at[2]; }
    v.yaw[i] = o.yaw;
    const now = ANIMS.indexOf(o.also && (c.tick + 47 * k) % 170 < 60 ? o.also : o.anim);
    if (v.anim[i] !== now) { v.anim[i] = now; v.phase[i] = 0; }
    // Whoever holds on to a trunk holds on. He does not climb out of the top of it.
    else v.phase[i] = o.anim === 'climb' ? 0.3 + 0.03 * Math.sin(c.tick * 0.05 + k) : (v.phase[i] + 0.012) % 1;
  }
  if (down) mark(c, 'marooned/down');
}
/** Up the river, where the noise comes from. */
const UP = 0;
const SEEN = 62;
const tooNear = (g: G, at: ArrayLike<number>) => g.s.players.some((p) => Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < SEEN);
/** In front of the river centre, where they came down this evening. */
const terrace = (k: number): [number, number, number] => [500.5 + 1.3 * (k % 4), -38, 186 + 1.4 * Math.floor(k / 4)];
/** Those the lake will find: they stand on the grass and do not know yet that it comes this far. Then lake.ts, tide.ts and edge.ts have them. */
function lawns(c: C) {
  const g = host(c), a = g.s.army, v = a.view, m = c.counters;
  let k = -1;
  for (let i = 0; i < v.count; i++) {
    if (!inGroup(g, i, 'lake')) continue;
    const man = crew[++k];
    if (!man || a.hp[i] <= 0) continue;
    keep(c, i);
    if (m['lawn/' + k] === undefined && man.spot !== 'bus' && !tooNear(g, man.at) && !tooNear(g, [v.x[i], 0, v.z[i]])) {
      m['lawn/' + k] = 1;
    }
    const [x, y, z] = m['lawn/' + k] === undefined ? terrace(k) : man.at;
    // placed: the only change of post is from terrace to lawn with every player at least 62 m from both.
    v.x[i] = x; v.z[i] = z; v.y[i] = g.world.groundHeight(x, z, y + 1);
    v.yaw[i] = UP + 0.5 * Math.sin(k * 2.7);
    const now = ANIMS.indexOf((['idle', 'spot', 'shout', 'brace'] as const)[(k + Math.floor((c.tick + 53 * k) / 190)) % 4]);
    if (v.anim[i] !== now) { v.anim[i] = now; v.phase[i] = 0; } else v.phase[i] = (v.phase[i] + 0.012) % 1;
  }
}
/** The men on the bridge, until they have seen the boat. */
export function waits(c: C) {
  const g = host(c), a = g.s.army, v = a.view;
  const n = bridgeSize(c);
  let k = -1;
  for (let i = 0; i < v.count; i++) {
    if (!inGroup(g, i, 'holdouts')) continue;
    const [yaw, anim, also] = BRIDGE[++k % BRIDGE.length];
    if (a.hp[i] <= 0) continue;
    keep(c, i);
    const [x, y, z] = berthOf(k, n);
    // placed: the bridge holds each guard at his original berth until the boat arrives.
    v.x[i] = x; v.y[i] = g.world.groundHeight(x, z, y + 0.5); v.z[i] = z; v.yaw[i] = yaw;
    const now = ANIMS.indexOf(also && (c.tick + 47 * k) % 170 < 60 ? also : anim);
    if (v.anim[i] !== now) { v.anim[i] = now; v.phase[i] = 0; } else v.phase[i] = (v.phase[i] + 0.012) % 1;
  }
}
/** From here on they do what they like. */
export function relieve(c: C) {
  const g = host(c), a = g.s.army;
  for (let i = 0; i < a.view.count; i++) if (a.hp[i] > 0 && inGroup(g, i, 'holdouts')) { a.passive[i] = a.calm[i] = 0; a.steady[i] = 0; }
}
