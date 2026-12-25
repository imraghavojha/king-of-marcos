// zz-blows.ts, and for every fall a line HIT: place, act, speed, which car, who sits in it, who pushed it, what the player did, how long he could see and hear it. For every restart a line BACK.
// node --experimental-strip-types --no-warnings tools/lab/zz-hits.ts <mission id> <crew> <first seed> <last seed> [minutes 10]
import { play, type Job } from './balance.ts';
import { levelFor } from './level.ts';
import { existsSync } from 'node:fs';
import { Game } from '../../src/sim/index.ts';
import { carMeets } from '../../src/sim/vehicles.ts';
import { withinVehicle } from '../../src/shared/vehicle.ts';
const [mission, crew, from, to, minutes = '10'] = process.argv.slice(2), level = await levelFor(mission), variant = process.env.VARIANT ?? (existsSync('src/sim/felled.ts') ? 'blows' : 'pushes');
type Car = Game['s']['vehicles'][number];
let falls: Record<string, number> = {}, seed = +from, all = 0, seen = new Map<string, number[]>(), heard = new Map<string, number[]>(), last = new Map<number, { by: number; t: number }>(), jump = new Map<number, string>(), vel = new Map<number, number[]>(), still = new Map<number, [number, number, number]>(), fell: { p: number; t: number; cause: string }[] = [], horses = new Map<number, [number, number, number]>(), was: string[] = [], backs: object[] = [];
const r1 = (n: number) => +n.toFixed(1), wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), kmh = (x: number, z: number) => Math.round(Math.hypot(x, z) * 3.6);
const note = (map: Map<string, number[]>, k: string, t: number) => { const l = map.get(k) ?? []; l.push(t); while (l[0] < t - 60) l.shift(); map.set(k, l); };
const who = (g: Game, v: Car) => { const d = v.occupants[0], b = g.s.army.view; let men = 0; for (let i = 0; i < b.count; i++) if (g.s.army.hp[i] > 0 && Math.abs(b.y[i] - v.position[1]) < 2.4 && withinVehicle(v, b.x[i], b.z[i], 0)) men++;
  return `${v.held !== undefined ? 'mission' : d === undefined ? 'empty' : g.s.players.some((q) => q.id === d) ? `player${d}` : 'thief'}${v.route ? '+route' : ''}${men ? `+${men}men` : ''}`; };
const tick = Game.prototype.tick;
Game.prototype.tick = function (this: Game) {
  const act0 = (this.s as unknown as { act?: number }).act, out = tick.call(this), s = this.s, t = s.time; all++;
  for (const p of s.players) { const w = still.get(p.id); if (!w || Math.hypot(w[0] - p.position[0], w[1] - p.position[2]) > 1) still.set(p.id, [p.position[0], p.position[2], t]); }
  const look = (key: string, p: (typeof s.players)[number], at: readonly number[], fast: number) => {
    const x = at[0] - p.position[0], z = at[2] - p.position[2], d = Math.hypot(x, z);
    if (d > 45 || fast < 1) return;
    if (d < 25) note(heard, `${key} ${p.id}`, t);
    if (Math.abs(wrap(Math.atan2(-x, -z) - p.yaw)) < 0.75 && !this.world.covered(p.position[0], p.position[1] + 1.5, p.position[2], at[0], at[1] + 1.2, at[2])) note(seen, `${key} ${p.id}`, t);
  };
  for (const v of s.vehicles) {
    const old = vel.get(v.id) ?? [0, 0], dv = Math.hypot(v.velocity[0] - old[0], v.velocity[2] - old[1]), fast = Math.hypot(v.velocity[0], v.velocity[2]);
    if (v.occupants.length) last.set(v.id, { by: v.occupants[0], t });
    if (dv > 1.2 && !v.occupants.length) { const o = s.vehicles.filter((c) => c !== v).sort((a, b) => Math.hypot(a.position[0] - v.position[0], a.position[2] - v.position[2]) - Math.hypot(b.position[0] - v.position[0], b.position[2] - v.position[2]))[0]; jump.set(v.id, `${t}:${r1(dv)}m/s nearest ${o ? `${o.id}${o.kind}/${who(this, o)}/${r1(Math.hypot(o.position[0] - v.position[0], o.position[2] - v.position[2]))}m/${kmh(o.velocity[0], o.velocity[2])}` : '-'}`); }
    vel.set(v.id, [v.velocity[0], v.velocity[2]]);
    if (fast > 1) for (const p of s.players) if (p.vehicle === null) look(`v${v.id}`, p, v.position, fast);
  }
  const b = s.army.view;
  for (let i = 0; i < b.count; i++) if (b.flags[i] & 8 && s.army.hp[i] > 0) { const o = horses.get(b.id[i]), fast = o ? Math.hypot(b.x[i] - o[0], b.z[i] - o[1]) * 30 : 0; horses.set(b.id[i], [b.x[i], b.z[i], fast]); if (fast > 1) for (const p of s.players) if (p.vehicle === null) look(`h${b.id[i]}`, p, [b.x[i], b.y[i], b.z[i]], fast); }
  for (const e of out.events) {
    if (e.type === 'mission' && e.phase === 'restore') { console.log('BACK', JSON.stringify({ variant, mission, seed, min: r1(all / 1800), act: s.objective?.id ?? act0, to: s.players.map((p) => p.position.map(Math.round)), before: was })); fell = []; seen.clear(); heard.clear(); }
    if (e.type === 'playerDowned') { const f = fell.find((x) => x.p === e.player && t - x.t < 300); if (f) console.log('AFTER', JSON.stringify({ variant, mission, seed, min: r1(all / 1800), player: e.player, cause: f.cause, ticks: t - f.t })); }
    if (e.type !== 'body' || !e.player || (e.what !== 'fall' && e.what !== 'stagger')) continue;
    const k = `${e.what}/${e.cause}`; falls[k] = (falls[k] ?? 0) + 1;
    if (e.what !== 'fall') continue;
    const p = s.players.find((q) => q.id === e.who)!, kit = s.kit[s.players.indexOf(p)]; fell.push({ p: p.id, t, cause: k });
    const row: Record<string, unknown> = { variant, mission, seed, min: r1(all / 1800), act: s.objective?.id ?? act0, cause: e.cause, player: p.id, at: p.position.map(Math.round), stance: p.stance, buttons: kit?.frame?.buttons, stick: kit?.frame && [r1(kit.frame.moveX), r1(kit.frame.moveY)], use: p.use ?? null, stood: r1((t - still.get(p.id)![2]) / 30) };
    let key = '';
    if (e.cause === 'vehicle') {
      const m = carMeets(this).filter((x) => x.player === p.id).sort((x, y) => y.speed - x.speed)[0], v = m ? s.vehicles.find((c) => c.id === m.car)! : [...s.vehicles].sort((x, y) => Math.hypot(x.position[0] - p.position[0], x.position[2] - p.position[2]) - Math.hypot(y.position[0] - p.position[0], y.position[2] - p.position[2]))[0], l = last.get(v.id);
      key = `v${v.id} ${p.id}`;
      Object.assign(row, { car: `${v.id}${v.kind}/${v.tag}`, who: who(this, v), kmh: m ? r1(m.speed * 3.6) : null, over: kmh(v.velocity[0], v.velocity[2]), side: m?.side, locked: v.throttleLocked, own: s.counters[`car/left/${p.id}`] === undefined ? null : r1((t - s.counters[`car/left/${p.id}`]) / 30), lastDriver: l ? `${l.by} ${r1((t - l.t) / 30)}s ago` : null, pushed: jump.get(v.id) ? `${r1((t - +jump.get(v.id)!.split(':')[0]) / 30)}s ago ${jump.get(v.id)!.split(':')[1]}` : null });
    } else if (e.cause === 'body' && e.by !== undefined) { key = `h${e.by} ${p.id}`; Object.assign(row, { horse: e.by, over: Math.round((horses.get(e.by)?.[2] ?? 0) * 3.6) }); }
    if (key) Object.assign(row, { sawOf60: seen.get(key)?.filter((x) => x > t - 60).length ?? 0, heardOf60: heard.get(key)?.filter((x) => x > t - 60).length ?? 0 });
    console.log('HIT', JSON.stringify(row));
  }
  was = s.players.map((p) => `${p.stance}@${p.position.map(Math.round)}`);
  return out;
};
for (; seed <= +to; seed++) {
  falls = {}; all = 0; seen = new Map(); heard = new Map(); last = new Map(); jump = new Map(); vel = new Map(); still = new Map(); fell = []; horses = new Map(); backs = [];
  const r = play({ mission, who: 'person', crew: +crew, hardness: 'regular', seed } as Job, level, +minutes * 1800), ticks = r.parts.reduce((n, p) => n + p.ticks, 0), sum = (k: 'downs' | 'restarts' | 'hurt' | 'kills' | 'helped') => r.parts.reduce((n, p) => n + p[k], 0);
  console.log('ROW', JSON.stringify({ variant, mission, seed, minutes: +(ticks / 1800).toFixed(1), downs: sum('downs'), restarts: sum('restarts'), hurt: Math.round(sum('hurt')), kills: sum('kills'), done: r.finished, crash: r.crash, cut: r.cut, falls, hits: [], per: r.parts.map((p) => [p.id, +(p.ticks / 1800).toFixed(1), p.downs, p.restarts, p.how]), fell: Object.fromEntries(r.parts.filter((p) => p.fell.length).map((p) => [p.id, p.fell])) }));
}
process.stdout.write('', () => process.exit(0));
