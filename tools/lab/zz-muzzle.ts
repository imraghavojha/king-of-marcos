// Who takes health from him on the way before the muzzle: the plan of tests/missions/way-14.test.ts "along before the muzzle", seed after seed.
// He steps six metres aside and stands (`stands`), or runs on aside as the test did until 25 December (`runs`).
//   node --experimental-strip-types --no-warnings tools/lab/zz-muzzle.ts <first seed> <last seed> [runs | stands]
import { Game } from '../../src/sim/index.ts';
import type { MissionContext } from '../../src/sim/mission.ts';
import { levelFor } from './level.ts';
import { ANIMS, UNITS } from '../../src/shared/constants.ts';
import { Button, type Vec3 } from '../../src/shared/types.ts';
import { before } from '../../content/missions/14-office-hours/way.ts';
import { barrel, fired, turned } from '../../content/missions/14-office-hours/works.ts';
const [lo = '1', hi = '3', how = 'runs'] = process.argv.slice(2), level = await levelFor('14-office-hours'), HOIST: Vec3 = [-737.6, 15.9, 81];
for (let seed = +lo; seed <= +hi; seed++) {
  const g = new Game({ seed, mission: '14-office-hours', players: [{ id: 0, name: '', character: 'raghav' }] }, level()), c = g.runtime as unknown as MissionContext;
  g.tick(); g.runtime.act({ goto: 'gun' }); g.tick();
  const p = g.s.players[0], n = g.s.counters as Record<string, number | undefined>;
  p.position = [-716, g.world.groundHeight(-716, 98, 15.5), 98]; p.velocity = [0, 0, 0];
  const lit = () => n['gun/lit'] !== undefined, real = () => lit() || (n['way/dud'] !== undefined && n['way/arm'] !== undefined);
  const rows: string[] = [], born = new Map<number, number>(), watched = new Set<number>(); let stand: Vec3 | undefined, before0 = 0, first = -1, sum = 0, chain = 0, started = -1, phase = 'start', winds: [number, number, string, number][] = [];
  for (let i = 0; i < 72 * 30; i++) {
    const runs = n['gun/first'] !== undefined;
    if (runs && started < 0) started = i;
    if (!runs && i > 360 || g.s.objective?.id !== 'gun' || p.health <= 0) break;
    const y = barrel(turned(c)), at = p.position;
    if (!real()) stand = undefined; else stand ??= [at[0] + Math.cos(y) * 6, at[1], at[2] - Math.sin(y) * 6];
    const to: Vec3 = !runs ? HOIST : real() ? (how === 'stands' ? stand! : [at[0] + Math.cos(y) * 6, at[1], at[2] - Math.sin(y) * 6]) : before(turned(c) + 0.4, 13);
    const dx = to[0] - at[0], dz = to[2] - at[2], d = Math.hypot(dx, dz), go = d > 0.5, a = g.s.army, v = a.view;
    for (let k = 0; k < v.count; k++) { const id = v.id[k]; if (!born.has(id)) born.set(id, g.s.time); if (n['way/man/' + id] !== undefined) watched.add(id); }
    winds = []; for (let k = 0; k < v.count; k++) if (a.hp[k] > 0 && (a.wind[k] > 0 || a.press[k] > 0)) winds.push([v.id[k], a.wind[k], `${UNITS[v.unit[k]]} ${ANIMS[v.anim[k]]} pose ${v.pose[k]}`, Math.hypot(v.x[k] - at[0], v.z[k] - at[2])]);
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: go ? (d < 2.5 ? 0.5 : 1) : 0, yaw: go ? Math.atan2(-dx, -dz) : 0, pitch: 0, weaponSlot: 0, buttons: (d > 5 ? Button.sprint : 0) | (!runs && Math.hypot(at[0] - HOIST[0], at[2] - HOIST[2]) < 1.6 ? Button.use : 0) });
    for (const e of g.tick().events) {
      if (e.type === 'mission' && e.phase.startsWith('way/')) { phase = e.phase.slice(4); rows.push(`   tick ${g.s.time} ${phase}, he stands at ${p.position.map((q) => q.toFixed(1))}`); }
      if (e.type === 'mission' && !e.phase.startsWith('way/')) if (e.phase.startsWith('gun/')) rows.push(`   tick ${g.s.time} ${e.phase}, he stands at ${p.position.map((q) => q.toFixed(1))}`);
      if (e.type !== 'playerHurt') continue;
      sum += e.amount; if (n['gun/fired'] === undefined) before0 += e.amount; else if (first < 0) first = (g.s.time - n['gun/fired']) / 30; if (!runs) chain += e.amount;
      const shot = n['gun/fired'] === undefined ? 'before the shot' : `${((g.s.time - n['gun/fired']!) / 30).toFixed(1)} s after the shot`, near = [...Array(v.count).keys()].map((k) => [k, Math.hypot(v.x[k] - e.from[0], v.z[k] - e.from[2])]).sort((x, y) => x[1] - y[1])[0], k = near[0];
      rows.push(`   tick ${g.s.time} (${((i - (started < 0 ? i : started)) / 30).toFixed(1)} s after the chain, ${shot}) -${e.amount.toFixed(0)} from ${e.from.map((q) => q.toFixed(1))} = ${near[1].toFixed(1)} m from ${UNITS[v.unit[k]]} #${v.id[k]} ${ANIMS[v.anim[k]]} pose ${v.pose[k]}, ${Math.hypot(e.from[0] - at[0], e.from[2] - at[2]).toFixed(1)} m away; there since tick ${born.get(v.id[k])}, ${watched.has(v.id[k]) ? 'has watched' : 'has never watched'}; was winding: ${winds.map((w) => `#${w[0]} ${w[2]} ${w[1]} ${w[3].toFixed(1)}m`).join('; ')}`);
    }
  }
  console.log(`seed ${seed}: ${sum.toFixed(0)} lost, ${chain.toFixed(0)} of it before the chain ran, ${before0.toFixed(0)} before the shot, first ${first < 0 ? 'never' : first.toFixed(1) + ' s after it'}; ${g.s.objective?.id}`); for (const r of rows) if (sum) console.log(r);
}
