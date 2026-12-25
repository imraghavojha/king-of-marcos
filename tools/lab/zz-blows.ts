// Downs, falls and finished games with the blows of cars, horses and blasts, and without them. Same seeds.
// node --experimental-strip-types --no-warnings tools/lab/zz-blows.ts <mission id> <crew> <first seed> <last seed> [minutes 10]
import { play, type Job } from './balance.ts';
import { levelFor } from './level.ts';
import { existsSync } from 'node:fs';
import { Game } from '../../src/sim/index.ts';
const [mission, crew, from, to, minutes = '10'] = process.argv.slice(2), level = await levelFor(mission), variant = existsSync('src/sim/felled.ts') ? 'blows' : 'pushes';
let falls: Record<string, number> = {}, hits: string[] = [];
const tick = Game.prototype.tick;
Game.prototype.tick = function (this: Game) { const out = tick.call(this); for (const e of out.events) if (e.type === 'body' && e.player && (e.what === 'fall' || e.what === 'stagger')) { const k = `${e.what}/${e.cause}`; falls[k] = (falls[k] ?? 0) + 1; if (e.cause === 'vehicle' && e.what === 'fall') { const p = this.s.players.find((q) => q.id === e.who)!, v = [...this.s.vehicles].sort((a, b) => Math.hypot(a.position[0] - p.position[0], a.position[2] - p.position[2]) - Math.hypot(b.position[0] - p.position[0], b.position[2] - p.position[2]))[0], d = v.occupants[0]; hits.push(`${v.kind} ${v.held !== undefined ? 'mission' : d === undefined ? 'empty' : d >= 0 && this.s.players.some((q) => q.id === d) ? 'friend' : 'other'} ${Math.round(Math.hypot(v.velocity[0], v.velocity[2]) * 3.6)}km/h`); } } return out; };
for (let seed = +from; seed <= +to; seed++) {
  falls = {}; hits = [];
  const r = play({ mission, who: 'person', crew: +crew, hardness: 'regular', seed } as Job, level, +minutes * 1800), ticks = r.parts.reduce((n, p) => n + p.ticks, 0), sum = (k: 'downs' | 'restarts' | 'hurt' | 'kills' | 'helped') => r.parts.reduce((n, p) => n + p[k], 0);
  console.log('ROW', JSON.stringify({ variant, mission, seed, minutes: +(ticks / 1800).toFixed(1), downs: sum('downs'), restarts: sum('restarts'), hurt: Math.round(sum('hurt')), kills: sum('kills'), done: r.finished, crash: r.crash, cut: r.cut, falls, hits, per: r.parts.map((p) => [p.id, +(p.ticks / 1800).toFixed(1), p.downs]), acts: r.parts.map((p) => `${p.id} ${p.how} ${(p.ticks / 1800).toFixed(1)}m`).join(', ') }));
}
process.stdout.write('', () => process.exit(0));
