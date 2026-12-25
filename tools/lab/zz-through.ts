// Who is inside whom, in whole games: horses and players, horses and soldiers, cars and players, cars and soldiers. Ticks a minute, and how often.
import { play, type Job } from './balance.ts';
import { levelFor } from './level.ts';
import { Game } from '../../src/sim/index.ts';
import { handling } from '../../src/shared/vehicle.ts';
const [mission, seed, minutes = '6'] = process.argv.slice(2), level = await levelFor(mission), n: Record<string, number> = {}, was = new Map<string, number>(), falls: Record<string, number> = {};
let ticks = 0, riders = 0; const tick = Game.prototype.tick;
const one = (kind: string, key: string, t: number) => { n[`${kind} ticks`] = (n[`${kind} ticks`] ?? 0) + 1; const k = kind + key; if ((was.get(k) ?? -9) < t - 1) n[`${kind} times`] = (n[`${kind} times`] ?? 0) + 1; was.set(k, t); };
Game.prototype.tick = function (this: Game) {
  const out = tick.call(this), s = this.s, a = s.army, b = a.view; ticks++;
  for (const e of out.events) if (e.type === 'body' && (e.what === 'fall' || e.what === 'stagger') && (e.cause === 'vehicle' || (e.player && (e.cause === 'body' || e.cause === 'blast')))) { const k = `${e.player ? 'player' : 'man'} ${e.what} ${e.cause}`; falls[k] = (falls[k] ?? 0) + 1; }
  for (let i = 0; i < b.count; i++) {
    if (!(b.flags[i] & 8) || !(a.hp[i] > 0) || a.thrown[i]) continue; riders++;
    const hx = -Math.sin(b.yaw[i]), hz = -Math.cos(b.yaw[i]), deep = (x: number, z: number) => { const u = x - b.x[i], v = z - b.z[i], q = Math.max(-1.12, Math.min(1.32, u * hx + v * hz)); return Math.hypot(u - hx * q, v - hz * q) < 0.35; };
    for (const p of s.players) if (p.vehicle === null && p.stance !== 'dead' && Math.abs(p.position[1] - b.y[i]) < 1 && deep(p.position[0], p.position[2])) one(a.boss[i] ? 'boss horse/player' : 'horse/player', `${b.id[i]}/${p.id}`, s.time);
    for (let j = 0; j < b.count; j++) { if (j === i || !(a.hp[j] > 0) || b.flags[j] & 8 || b.engine[j] || Math.abs(b.x[j] - b.x[i]) > 1.7 || Math.abs(b.z[j] - b.z[i]) > 1.7 || Math.abs(b.y[j] - b.y[i]) > 1) continue; if (deep(b.x[j], b.z[j])) one(b.pose[i] || b.pose[j] || a.herd[i] || a.herd[j] ? 'horse/man, led' : 'horse/man', `${b.id[i]}/${b.id[j]}`, s.time); }
  }
  for (const v of s.vehicles) {
    const fast = Math.hypot(v.velocity[0], v.velocity[2]); if (fast < 0.3 || v.kind === 'glassBoat') continue;
    const h = handling[v.kind], fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), who = v.occupants.length ? 'driven' : 'mission', deep = (x: number, y: number, z: number) => { const u = x - v.position[0], w = z - v.position[2]; return Math.abs(y - v.position[1]) < 1 && Math.abs(u * fx + w * fz) < h.length && Math.abs(w * fx - u * fz) < h.width; };
    for (const p of s.players) if (p.vehicle === null && p.deck === undefined && p.stance !== 'dead' && deep(...p.position)) one(`${who} car/player${s.softCars ? ' soft' : ''}`, `${v.id}/${p.id}`, s.time);
    for (let j = 0; j < b.count; j++) if (a.hp[j] > 0 && !a.drag[j] && !a.deck[j] && deep(b.x[j], b.y[j], b.z[j])) one(`${who} car/man`, `${v.id}/${b.id[j]}`, s.time);
  }
  return out;
};
const r = play({ mission, who: 'person', crew: 4, hardness: 'regular', seed: +seed } as Job, level, +minutes * 1800);
console.log('ROW', mission, seed, `${(ticks / 1800).toFixed(1)} min, riders ${(riders / ticks).toFixed(1)}`, JSON.stringify(n), JSON.stringify(falls), r.crash ?? '');
process.stdout.write('', () => process.exit(0));
