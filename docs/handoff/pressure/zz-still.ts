// Who stands about? For every act and group: man-seconds within 8 to 40 m of a living player and in his sight, and how many of them belong to
// men who for the ten seconds round it do nothing one can see from 20 m: no gesture, no walk, no turn, one of the resting poses. One line of JSON.
//   node --experimental-strip-types --no-warnings tools/lab/zz-still.ts <mission id> <seed>
import { ANIMS, UNITS } from '../../src/shared/constants.ts';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from './level.ts';
import { play } from './curve.ts';
const rest = new Set(['idle', 'brace', 'shieldWall'].map((n) => ANIMS.indexOf(n as never))), POSE = ['fights', 'sit', 'eat', 'guard', 'work', 'talk', 'spectate', 'flee', 'patrol'];
interface Man { x: number; z: number; yaw: number; anim: number; since: number }
const men = new Map<number, Man>(), rows = new Map<string, { act: string; group: string; units: Set<string>; pose: string; seen: number; still: number; at?: number[]; far: number }>(), order: string[] = [];
const proto = Game.prototype as any, tick = proto.tick;
proto.tick = function () {
  const out = tick.call(this), { s } = this, a = s.army, v = a.view;
  if (s.time % 15) return out;
  const act = this.mission.acts?.[s.step]?.id ?? 'end', gestures = v.gesture;
  if (!order.includes(act)) order.push(act);
  for (let i = 0; i < v.count; i++) {
    if (!(a.hp[i] > 0) || v.engine[i] || !v.pose[i]) { men.delete(v.id[i]); continue; }
    const m = men.get(v.id[i]), moved = !m || Math.hypot(m.x - v.x[i], m.z - v.z[i]) > 0.3 || Math.abs(Math.atan2(Math.sin(m.yaw - v.yaw[i]), Math.cos(m.yaw - v.yaw[i]))) > 0.35 || m.anim !== v.anim[i] || !rest.has(v.anim[i]) || !!gestures?.[i];
    if (moved) men.set(v.id[i], { x: v.x[i], z: v.z[i], yaw: v.yaw[i], anim: v.anim[i], since: s.time });
    const near = s.players.find((p: any) => { const d = Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]); return p.health > 0 && d > 8 && d < 40 && Math.abs(p.position[1] - v.y[i]) < 8; });
    if (!near || this.world.covered(near.position[0], near.position[1] + 1.6, near.position[2], v.x[i], v.y[i] + 1.4, v.z[i])) continue;
    const group = (a.groups[a.group[i]] ?? '').replace(/\d+$/, '#'), key = act + '|' + group + '|' + v.pose[i];
    let r = rows.get(key); if (!r) rows.set(key, (r = { act, group, units: new Set(), pose: POSE[v.pose[i]], seen: 0, still: 0, far: 0 }));
    r.seen += 0.5; r.units.add(UNITS[v.unit[i]]);
    if (!moved && s.time - m!.since > 300) { r.still += 0.5; r.at ??= [v.x[i], v.y[i], v.z[i]].map((n: number) => Math.round(n)); if (a.steady[i] > s.time + 300) r.far += 0.5; }
  }
  return out;
};
const [mission, seed] = process.argv.slice(2);
play({ mission, crew: 1, seed: Number(seed ?? 1), minutes: 20 }, await levelFor(mission), 1200);
const all = [...rows.values()].map((r) => ({ ...r, units: [...r.units].slice(0, 3) }));
console.log(JSON.stringify({ mission, seed, seen: all.reduce((n, r) => n + r.seen, 0), still: all.reduce((n, r) => n + r.still, 0), order, rows: all.filter((r) => r.still > 5).sort((p, q) => q.still - p.still).slice(0, 25) }));
