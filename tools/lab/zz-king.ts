// Scratch of mission 16: how long each act takes for the lab's player who begins in `king`, and how long he is there with nothing new.
import { Game } from '../../src/sim/index.ts';
import { levelFor } from './level.ts';
import { seeker } from './players.ts';
for (const [crew, seed] of [[1, 1], [1, 2], [4, 1]]) {
  const o = (await levelFor('16-first-day'))() as any, names = ['raghav', 'aadin', 'mohit', 'dhruv'] as const;
  const g = new Game({ mission: '16-first-day', seed, players: names.slice(0, crew).map((character, id) => ({ id, name: '', character })) }, o), bot = seeker(g, seed);
  g.s.next = 'king';
  let s: any, from = 0; const said: string[] = [];
  for (let t = 0; t < 200 * 30; t++) {
    if (t === 2) g.s.players.forEach((p, i) => { p.position = [-28 + i * 0.8, 0.02, -7.4]; });
    s = { tick: g.s.time, players: g.s.players, soldiers: g.s.army.view, vehicles: g.s.vehicles, objective: g.s.objective, props: g.s.props, people: g.s.people, pickups: g.s.pickups };
    if (t > 2) for (let i = 0; i < crew; i++) g.input(i, bot.play(s, i));
    for (const e of g.tick().events) if ((e.type === 'mission' && /^(king|rope|sky|film|bench)/.test(e.phase)) || e.type === 'line') said.push(`${((g.s.time - from) / 30).toFixed(0)}:${e.type === 'line' ? '"' + e.id.slice(0, 22) + '"' : (e as any).phase}`);
    if (t < 4) from = g.s.time;
    if (g.s.objective?.id === 'class') break;
  }
  console.log(`crew ${crew} seed ${seed}: ${((g.s.time - from) / 30).toFixed(0)} s, ends in ${g.s.objective?.id}\n  ${said.join(' ')}\n  at ${g.s.players.map((p) => p.position.map((v) => v.toFixed(0)).join())}`);
}
