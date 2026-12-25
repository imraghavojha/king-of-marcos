// Every time somebody gets into a moving car, or a horse into a player: who, in which state. A line for each beginning.
import { play, type Job } from './balance.ts';
import { levelFor } from './level.ts';
import { Game } from '../../src/sim/index.ts';
import { carMeets } from '../../src/sim/vehicles.ts';
import { handling } from '../../src/shared/vehicle.ts';
const [mission, seed, minutes = '6'] = process.argv.slice(2), level = await levelFor(mission), was = new Map<string, number>(), from = new Map<string, number>(); const tick = Game.prototype.tick, seenXZ = new Map<number, [number, number]>();
const lines = new Map<string, { n: number; line: string }>();
const one = (key: string, t: number, line: () => string) => { if ((was.get(key) ?? -9) < t - 1) { from.set(key, t); lines.set(`${key}@${t}`, { n: 0, line: line() }); } lines.get(`${key}@${from.get(key)}`)!.n++; was.set(key, t); };
Game.prototype.tick = function (this: Game) {
  const out = tick.call(this), s = this.s, a = s.army, b = a.view;
  for (let i = 0; i < b.count; i++) {
    if (!(b.flags[i] & 8) || !(a.hp[i] > 0) || a.thrown[i] || a.boss[i]) continue;
    const hx = -Math.sin(b.yaw[i]), hz = -Math.cos(b.yaw[i]), last = seenXZ.get(b.id[i]) ?? [b.x[i], b.z[i]], fast = Math.hypot(b.x[i] - last[0], b.z[i] - last[1]) * 30; seenXZ.set(b.id[i], [b.x[i], b.z[i]]);
    for (const p of s.players) { const u = p.position[0] - b.x[i], v = p.position[2] - b.z[i], q = Math.max(-1.12, Math.min(1.32, u * hx + v * hz)); if (p.vehicle === null && p.stance !== 'dead' && Math.abs(p.position[1] - b.y[i]) < 1 && Math.hypot(u - hx * q, v - hz * q) < 0.35) one(`horse ${b.id[i]} ${p.id}`, s.time, () => `horse at ${fast.toFixed(1)} m/s pose ${b.pose[i]} herd ${a.herd[i]} stun ${a.stun[i]} deck ${a.deck[i]} he ${p.stance} floored ${p.floored} deck ${p.deck} stunt ${p.stunt?.kind} goes ${Math.hypot(p.velocity[0], p.velocity[2]).toFixed(1)} on ${q.toFixed(1)}`); }
  }
  for (const v of s.vehicles) {
    const fast = Math.hypot(v.velocity[0], v.velocity[2]); if (fast < 0.3 || v.kind === 'glassBoat') continue;
    const h = handling[v.kind], fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw);
    for (const p of s.players) { const u = p.position[0] - v.position[0], w = p.position[2] - v.position[2]; if (p.vehicle === null && p.deck === undefined && p.stance !== 'dead' && Math.abs(p.position[1] - v.position[1]) < 1 && Math.abs(u * fx + w * fz) < h.length && Math.abs(w * fx - u * fz) < h.width) one(`car ${v.id} ${p.id}`, s.time, () => `car ${v.kind} ${v.tag} held ${v.held} soft ${s.softCars} at ${fast.toFixed(1)} m/s seats ${v.occupants} he ${p.stance} floored ${p.floored} stunt ${p.stunt?.kind} hooked ${p.hooked} dragged ${p.draggedBy} high ${(p.position[1] - v.position[1]).toFixed(2)} along ${(u * fx + w * fz).toFixed(1)} side ${(w * fx - u * fz).toFixed(1)} met ${JSON.stringify(carMeets(this).filter((m) => m.player === p.id).map((m) => [m.side, +m.speed.toFixed(1), m.first]))} left ${s.time - (s.counters[`car/left/${p.id}`] ?? -999)}`); }
  }
  return out;
};
play({ mission, who: 'person', crew: 4, hardness: 'regular', seed: +seed } as Job, level, +minutes * 1800);
for (const { n, line } of [...lines.values()].filter((l) => l.n > 2).sort((x, y) => y.n - x.n).slice(0, 14)) console.log(n, 'ticks', line);
process.stdout.write('', () => process.exit(0));
