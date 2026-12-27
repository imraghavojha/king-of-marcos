// Who hurts the player in `run` and `wagons`, by group and unit. zz-pain.ts <crew> <seed>
import { Session } from '../../src/lab/session.ts'; import { isComplete, led } from '../../src/lab/adapter.ts'; import { person } from './person.ts'; import { levelFor } from './level.ts';
const crew = +process.argv[2], seed = +process.argv[3], names = ['raghav', 'aadin', 'mohit', 'dhruv'], session = new Session({ mission: '11-last-mile', seed, act: 'load', players: names.slice(0, crew).map((character, id) => ({ id, character, name: '' })) } as any, (await levelFor('11-last-mile'))() as any), game = session.game as any, w = names.slice(0, crew).map((_, i) => person(session.game, seed + 31 * i, i));
let g = game.s, s: any = { tick: 0, players: g.players, soldiers: g.army.view, vehicles: g.vehicles, objective: g.objective, props: g.props, people: g.people, pickups: g.pickups }, events: any[] = [], now = '', began = 0, sum: any = {}, last: string[] = [], out = '';
const end = (t: number) => { if (/chase|garage|run|wagons/.test(now)) console.log(`${now} ${(t - began).toFixed(0)} s ${JSON.stringify(sum).replace(/"/g, '')}${out}`); sum = {}; out = ''; };
while (session.tick < 900 * 30 && !isComplete(events)) {
  ({ snapshot: s, events } = session.step(w.map((x) => x.play(led(session.game, s))), ...w.map((x) => x.look))); g = game.s;
  const t = session.tick / 30, id = session.game.mission.acts![g.step]?.id ?? '', a = g.army, v = a.view; for (const e of events) if (e.type === 'brought') w[e.player]?.brought(e.yaw);
  if (id !== now) { end(t); now = id; began = t; console.log(`  ${id} begins with hp ${g.players.map((p: any) => p.health.toFixed(0))}`); if (id === 'bed') break; }
  for (const e of events) { if (e.type === 'mission' && e.phase === 'restore') out += `\n    ${(t - began).toFixed(0)} RESTART`;
    if (e.type === 'playerHurt') { const p = g.players[e.player]; let b = -1, d = 9; for (let k = 0; k < v.count; k++) { const q = Math.hypot(v.x[k] - e.from[0], v.z[k] - e.from[2]); if (q < d) (d = q, b = k); } const k = b >= 0 ? `${a.groups[a.group[b]]}/${v.unit[b]}` : '?'; sum[k] = (sum[k] ?? 0) + Math.round(e.amount); last.push(`${(t - began).toFixed(0)}:${e.amount.toFixed(0)} ${k} ${Math.hypot(e.from[0] - p.position[0], e.from[2] - p.position[2]).toFixed(0)}m ${p.vehicle === null ? 'foot' : 'car'}`); }
    if (e.type === 'playerDowned') out += `\n    ${(t - began).toFixed(0)} DOWN ${last.slice(-6).join(' | ')}`; }
}
